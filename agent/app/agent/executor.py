"""LangChain agent executor and deterministic pipeline."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import structlog

from app.agent.prompts import INVOICE_AGENT_SYSTEM_PROMPT
from app.config import settings
from app.services.email_service import send_email_with_attachment
from app.services.mongo import fetch_invoice_bundle, log_agent_action, update_invoice
from app.services.pdf_renderer import render_invoice_pdf
from app.tools.invoice_tools import (
    ALL_TOOLS,
    compose_default_email,
    decide_delivery_channels,
)

logger = structlog.get_logger()


def _get_llm():
    if settings.llm_provider == "anthropic" and settings.anthropic_api_key:
        from langchain_anthropic import ChatAnthropic

        return ChatAnthropic(model=settings.llm_model, temperature=0, api_key=settings.anthropic_api_key)

    if settings.openai_api_key:
        from langchain_openai import ChatOpenAI

        return ChatOpenAI(model=settings.llm_model, temperature=0, api_key=settings.openai_api_key)

    return None


def _compose_email_with_llm(bundle: dict[str, Any]) -> tuple[str, str]:
    """Use LangChain LLM to compose email subject/body, with template fallback."""
    subject, body = compose_default_email(bundle)
    llm = _get_llm()
    if not llm:
        return subject, body

    invoice = bundle["invoice"]
    seller = bundle["seller"]
    buyer = bundle["buyer"]
    prompt = (
        "Write a professional invoice delivery email.\n"
        f"Company: {seller.get('companyName')}\n"
        f"Customer: {buyer.get('name')}\n"
        f"Invoice number: {invoice.get('number')}\n"
        f"Due date: {invoice.get('dueDate')}\n"
        "Return JSON with keys subject and body only. Do not invent amounts or dates."
    )
    try:
        response = llm.invoke(prompt)
        text = getattr(response, "content", str(response))
        if "subject" in text.lower() and "body" in text.lower():
            parsed = json.loads(text[text.find("{") : text.rfind("}") + 1])
            subject = parsed.get("subject", subject)
            body = parsed.get("body", body)
    except Exception as exc:
        logger.warning("llm_email_parse_failed", error=str(exc))
    return subject, body


def _resolve_pdf_path(bundle: dict[str, Any]) -> str:
    """Reuse an existing PDF when available (idempotent re-runs)."""
    invoice = bundle["invoice"]
    existing = invoice.get("pdfUrl") or invoice.get("pdf_url")
    if existing and Path(existing).exists():
        log_agent_action(
            invoice["id"],
            "render_invoice_pdf",
            "skipped",
            {"invoice_id": invoice["id"]},
            {"pdf_path": existing, "reason": "PDF already exists"},
        )
        return existing
    return render_invoice_pdf(bundle)


def run_deterministic_pipeline(invoice_id: str) -> dict[str, Any]:
    """Reliable pipeline: fetch data, render PDF, compose email, send with attachment."""
    try:
        bundle = fetch_invoice_bundle(invoice_id)
    except ValueError as exc:
        log_agent_action(invoice_id, "fetch_invoice_data", "failed", {"invoice_id": invoice_id}, {"error": str(exc)})
        return {"ok": False, "invoice_id": invoice_id, "error": str(exc)}

    buyer = bundle["buyer"]
    invoice = bundle["invoice"]

    channels = decide_delivery_channels.invoke(
        {
            "buyer_email": buyer.get("email", ""),
            "buyer_phone": buyer.get("phone", ""),
            "preferred_channel": buyer.get("preferred_channel"),
            "whatsapp_opt_in": buyer.get("whatsapp_opt_in", False),
        }
    )
    if "email" not in channels:
        log_agent_action(
            invoice_id,
            "decide_delivery_channels",
            "failed",
            {"channels": channels},
            {"reason": "No valid email channel available"},
        )
        update_invoice(invoice_id, {"status": "delivery_failed"})
        return {
            "ok": False,
            "invoice_id": invoice_id,
            "error": "Customer has no valid email address for delivery",
            "channels": channels,
        }

    try:
        pdf_path = _resolve_pdf_path(bundle)
    except Exception as exc:
        log_agent_action(
            invoice_id,
            "render_invoice_pdf",
            "failed",
            {"invoice_id": invoice_id},
            {"error": str(exc)},
        )
        update_invoice(invoice_id, {"status": "pdf_failed"})
        return {"ok": False, "invoice_id": invoice_id, "error": f"PDF generation failed: {exc}"}

    subject, body = _compose_email_with_llm(bundle)
    send_result = send_email_with_attachment(
        buyer["email"],
        subject,
        body,
        pdf_path,
        settings.default_cc or None,
    )
    updated = update_invoice(
        invoice_id,
        {
            "status": "Sent"
            if invoice.get("status") in ("Draft", "Generated", "Pending", "ready_for_pdf")
            else invoice.get("status"),
            "pdfUrl": pdf_path,
        },
    )
    log_agent_action(
        invoice_id,
        "pipeline_complete",
        "success",
        {"invoice_id": invoice_id},
        {"send_result": send_result, "pdf_path": pdf_path, "subject": subject},
    )
    return {
        "ok": True,
        "invoice_id": invoice_id,
        "channels": channels,
        "pdf_path": pdf_path,
        "email": {"subject": subject, "body": body, "to": buyer["email"]},
        "send_result": send_result,
        "invoice": updated,
    }


def _run_langchain_agent(invoice_id: str) -> dict[str, Any]:
    """LangChain tool-calling agent per PRD (Phase 2–3)."""
    from langchain.agents import AgentExecutor, create_tool_calling_agent
    from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder

    llm = _get_llm()
    if not llm:
        raise RuntimeError("LLM not configured")

    prompt = ChatPromptTemplate.from_messages(
        [
            ("system", INVOICE_AGENT_SYSTEM_PROMPT),
            ("human", "{input}"),
            MessagesPlaceholder("agent_scratchpad"),
        ]
    )
    agent = create_tool_calling_agent(llm, ALL_TOOLS, prompt)
    executor = AgentExecutor(agent=agent, tools=ALL_TOOLS, max_iterations=12, verbose=False)
    result = executor.invoke({"input": f"Generate and deliver invoice {invoice_id} by email with PDF attachment"})
    log_agent_action(
        invoice_id,
        "agent_run",
        "success",
        {"invoice_id": invoice_id},
        {"output": str(result.get("output", ""))[:500]},
    )
    return {"ok": True, "invoice_id": invoice_id, "agent_output": result.get("output")}


def run_invoice_agent(invoice_id: str) -> dict[str, Any]:
    """
    Entry point for invoice delivery.

    Uses the deterministic pipeline by default (reliable email + PDF attachment).
    When AGENT_MODE=langchain and an LLM key is set, runs the full LangChain agent
    with fallback to the pipeline on failure.
    """
    if settings.agent_mode == "langchain" and _get_llm():
        try:
            agent_result = _run_langchain_agent(invoice_id)
            bundle = fetch_invoice_bundle(invoice_id)
            if bundle["invoice"].get("status") == "Sent":
                return {
                    "ok": True,
                    "invoice_id": invoice_id,
                    "agent_output": agent_result.get("agent_output"),
                    "mode": "langchain",
                }
            logger.warning("agent_incomplete_fallback", invoice_id=invoice_id)
        except Exception as exc:
            logger.warning("langchain_agent_failed", invoice_id=invoice_id, error=str(exc))
            log_agent_action(invoice_id, "agent_run", "failed", {"invoice_id": invoice_id}, {"error": str(exc)})

    return run_deterministic_pipeline(invoice_id)
