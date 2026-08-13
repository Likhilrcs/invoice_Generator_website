"""FastAPI entrypoint for the invoice delivery agent."""

from __future__ import annotations

import hashlib
import hmac

import structlog
import uvicorn
from fastapi import BackgroundTasks, FastAPI, Header, HTTPException, Request
from pydantic import BaseModel, Field

from app.agent.executor import run_invoice_agent
from app.config import settings

structlog.configure(processors=[structlog.processors.JSONRenderer()])
logger = structlog.get_logger()

app = FastAPI(title="Bahikhata Invoice Agent", version="1.0.0")


class InvoiceReadyPayload(BaseModel):
    event: str = Field(default="invoice.ready_for_send")
    invoice_id: str
    invoice_number: str | None = None
    organization_id: str | None = None


class RunPayload(BaseModel):
    invoice_id: str


def verify_signature(raw_body: bytes, signature: str | None) -> None:
    if not settings.agent_webhook_secret or settings.agent_webhook_secret == "change-me-in-production":
        return
    if not signature:
        raise HTTPException(status_code=401, detail="Missing webhook signature")
    expected = hmac.new(
        settings.agent_webhook_secret.encode(),
        raw_body,
        hashlib.sha256,
    ).hexdigest()
    if not hmac.compare_digest(expected, signature):
        raise HTTPException(status_code=401, detail="Invalid webhook signature")


@app.get("/health")
def health():
    return {"ok": True, "service": "invoice-agent", "mode": settings.agent_mode}


@app.post("/webhook/invoice-ready")
async def invoice_ready(
    request: Request,
    background_tasks: BackgroundTasks,
    x_signature: str | None = Header(default=None),
):
    raw = await request.body()
    verify_signature(raw, x_signature)
    payload = InvoiceReadyPayload.model_validate_json(raw)
    background_tasks.add_task(run_invoice_agent, payload.invoice_id)
    return {"accepted": True, "invoice_id": payload.invoice_id}


@app.post("/run")
def run_invoice(payload: RunPayload):
    try:
        result = run_invoice_agent(payload.invoice_id)
    except Exception as exc:
        logger.exception("run_failed", invoice_id=payload.invoice_id)
        raise HTTPException(status_code=500, detail={"error": str(exc), "invoice_id": payload.invoice_id}) from exc

    if not result.get("ok", True):
        raise HTTPException(status_code=422, detail=result)
    return result


if __name__ == "__main__":
    uvicorn.run("app.main:app", host="0.0.0.0", port=settings.agent_port, reload=True)
