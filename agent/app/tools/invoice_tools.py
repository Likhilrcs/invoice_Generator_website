"""LangChain tools for the invoice delivery agent."""

from __future__ import annotations

import re
from typing import Any

from langchain_core.tools import tool
from pydantic import BaseModel, Field

from app.config import settings
from app.services.email_service import send_email_with_attachment
from app.services.gst import compute_totals, currency
from app.services.mongo import fetch_invoice_bundle, log_agent_action, update_invoice
from app.services.pdf_renderer import render_invoice_pdf


class FetchInvoiceInput(BaseModel):
    invoice_id: str = Field(description="MongoDB invoice id")


class RenderPdfInput(BaseModel):
    invoice_id: str = Field(description="Invoice id used to fetch and render PDF")


class SendEmailInput(BaseModel):
    invoice_id: str
    to_email: str
    subject: str
    body: str
    pdf_path: str


class UpdateInvoiceInput(BaseModel):
    invoice_id: str
    status: str = "Sent"
    pdf_url: str | None = None


class DecideChannelsInput(BaseModel):
    buyer_email: str = ""
    buyer_phone: str = ""
    preferred_channel: str | None = None
    whatsapp_opt_in: bool = False


class ComposeEmailInput(BaseModel):
    invoice_id: str = Field(description="Invoice id to compose email for")


@tool(args_schema=FetchInvoiceInput)
def fetch_invoice_data(invoice_id: str) -> dict[str, Any]:
    """Fetch invoice, line items, buyer snapshot, and seller settings from MongoDB."""
    bundle = fetch_invoice_bundle(invoice_id)
    log_agent_action(invoice_id, "fetch_invoice_data", "success", {"invoice_id": invoice_id})
    return bundle


@tool(args_schema=RenderPdfInput)
def render_invoice_pdf_tool(invoice_id: str) -> dict[str, Any]:
    """Render a GST invoice PDF and return the local file path."""
    bundle = fetch_invoice_bundle(invoice_id)
    pdf_path = render_invoice_pdf(bundle)
    log_agent_action(
        invoice_id,
        "render_invoice_pdf",
        "success",
        {"invoice_id": invoice_id},
        {"pdf_path": pdf_path},
    )
    return {"pdf_path": pdf_path, "invoice_number": bundle["invoice"]["number"]}


@tool(args_schema=DecideChannelsInput)
def decide_delivery_channels(
    buyer_email: str = "",
    buyer_phone: str = "",
    preferred_channel: str | None = None,
    whatsapp_opt_in: bool = False,
) -> list[str]:
    """Return delivery channels to use: email, whatsapp, or both."""
    has_email = bool(buyer_email and re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", buyer_email))
    has_phone = bool(re.sub(r"\D", "", buyer_phone)) and whatsapp_opt_in

    if preferred_channel == "email":
        return ["email"] if has_email else []
    if preferred_channel == "whatsapp":
        return ["whatsapp"] if has_phone else []
    if preferred_channel == "both":
        channels = []
        if has_email:
            channels.append("email")
        if has_phone:
            channels.append("whatsapp")
        return channels
    channels = []
    if has_email:
        channels.append("email")
    if has_phone:
        channels.append("whatsapp")
    return channels


@tool(args_schema=ComposeEmailInput)
def compose_email(invoice_id: str) -> dict[str, str]:
    """Compose a professional email subject and body for invoice delivery."""
    bundle = fetch_invoice_bundle(invoice_id)
    subject, body = compose_default_email(bundle)
    log_agent_action(
        invoice_id,
        "compose_email",
        "success",
        {"invoice_id": invoice_id},
        {"subject": subject},
    )
    return {"subject": subject, "body": body}


@tool(args_schema=SendEmailInput)
def send_email_invoice(
    invoice_id: str,
    to_email: str,
    subject: str,
    body: str,
    pdf_path: str,
) -> dict[str, Any]:
    """Send the invoice PDF to the customer by email."""
    cc = settings.default_cc or None
    result = send_email_with_attachment(to_email, subject, body, pdf_path, cc)
    log_agent_action(
        invoice_id,
        "send_email_invoice",
        "success",
        {"to_email": to_email, "subject": subject},
        result,
    )
    return result


@tool(args_schema=UpdateInvoiceInput)
def update_invoice_record(
    invoice_id: str,
    status: str = "Sent",
    pdf_url: str | None = None,
) -> dict[str, Any]:
    """Update invoice status and optional pdf_url after successful delivery."""
    patch: dict[str, Any] = {"status": status}
    if pdf_url:
        patch["pdfUrl"] = pdf_url
    updated = update_invoice(invoice_id, patch)
    log_agent_action(
        invoice_id,
        "update_invoice_record",
        "success",
        {"status": status, "pdf_url": pdf_url},
        {"invoice_id": invoice_id},
    )
    return updated


def compose_default_email(bundle: dict[str, Any]) -> tuple[str, str]:
    invoice = bundle["invoice"]
    seller = bundle["seller"]
    buyer = bundle["buyer"]
    totals = compute_totals(
        bundle["items"],
        seller.get("stateCode", ""),
        buyer.get("stateCode", ""),
        invoice.get("isExport", False),
    )
    company = seller.get("companyName") or "Bahikhata"
    subject = f"Invoice {invoice['number']} from {company}"
    body = "\n".join(
        [
            f"Hello {buyer.get('name', 'Customer')},",
            "",
            f"Please find attached invoice {invoice['number']} from {company}.",
            f"Amount due: {currency(totals['grandTotal'])}",
            f"Due date: {invoice.get('dueDate', '')[:10]}",
            "",
            "Thank you for your business.",
            "",
            company,
        ]
    )
    return subject, body


ALL_TOOLS = [
    fetch_invoice_data,
    render_invoice_pdf_tool,
    decide_delivery_channels,
    compose_email,
    send_email_invoice,
    update_invoice_record,
]
