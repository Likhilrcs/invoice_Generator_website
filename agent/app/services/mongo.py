"""MongoDB access for the invoice agent."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from bson import ObjectId
from pymongo import MongoClient

from app.config import settings

_client: MongoClient | None = None


def get_client() -> MongoClient:
    global _client
    if _client is None:
        _client = MongoClient(settings.mongodb_uri)
    return _client


def get_db():
    return get_client()[settings.mongodb_db_name]


def _serialize_doc(doc: dict[str, Any] | None) -> dict[str, Any] | None:
    if not doc:
        return None
    result = dict(doc)
    if "_id" in result:
        result["id"] = str(result.pop("_id"))
    for key, value in list(result.items()):
        if isinstance(value, ObjectId):
            result[key] = str(value)
        elif isinstance(value, datetime):
            result[key] = value.isoformat()
    return result


def fetch_invoice_bundle(invoice_id: str) -> dict[str, Any]:
    db = get_db()
    invoice = db.invoices.find_one({"_id": ObjectId(invoice_id)})
    if not invoice:
        raise ValueError(f"Invoice not found: {invoice_id}")

    organization = db.organizations.find_one({"_id": invoice["organizationId"]})
    if not organization:
        raise ValueError(f"Organization not found for invoice {invoice_id}")

    return {
        "invoice": _serialize_doc(invoice),
        "seller": organization.get("settings", {}),
        "buyer": invoice.get("buyerSnapshot", {}),
        "items": invoice.get("items", []),
    }


def update_invoice(invoice_id: str, patch: dict[str, Any]) -> dict[str, Any]:
    db = get_db()
    patch = {**patch, "updatedAt": datetime.utcnow()}
    db.invoices.update_one({"_id": ObjectId(invoice_id)}, {"$set": patch})
    updated = db.invoices.find_one({"_id": ObjectId(invoice_id)})
    return _serialize_doc(updated) or {}


def log_agent_action(
    invoice_id: str,
    step: str,
    status: str,
    input_payload: dict[str, Any] | None = None,
    output_payload: dict[str, Any] | None = None,
) -> None:
    db = get_db()
    db.agent_run_log.insert_one(
        {
            "invoice_id": invoice_id,
            "step": step,
            "status": status,
            "input_payload": input_payload or {},
            "output_payload": output_payload or {},
            "created_at": datetime.utcnow(),
        }
    )
