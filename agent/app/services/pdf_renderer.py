"""Invoice PDF rendering."""

from __future__ import annotations

from datetime import datetime
from pathlib import Path
from typing import Any

from jinja2 import Environment, FileSystemLoader, select_autoescape
from xhtml2pdf import pisa

from app.config import PDF_DIR
from app.services.gst import compute_totals, currency

APP_DIR = Path(__file__).resolve().parent.parent
TEMPLATE_DIR = APP_DIR / "templates"
FONT_DIR = APP_DIR / "assets" / "fonts"
env = Environment(
    loader=FileSystemLoader(str(TEMPLATE_DIR)),
    autoescape=select_autoescape(["html", "xml"]),
)

FONT_NAME = "DejaVuSans"


def _format_date(value: str | None) -> str:
    if not value:
        return "—"
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00")).strftime("%d-%m-%Y")
    except ValueError:
        return str(value)


def render_invoice_pdf(bundle: dict[str, Any]) -> str:
    invoice = bundle["invoice"]
    seller = bundle["seller"]
    buyer = bundle["buyer"]
    items = bundle["items"]

    totals = compute_totals(
        items,
        seller.get("stateCode", ""),
        buyer.get("stateCode", ""),
        invoice.get("isExport", False),
    )

    hsn_summary: dict[str, dict[str, float]] = {}
    for item in items:
        hsn = item.get("hsn") or "—"
        gross = float(item.get("qty", 0)) * float(item.get("rate", 0))
        taxable = gross - (gross * float(item.get("discountPct", 0))) / 100
        gst = 0.0 if invoice.get("isExport") else (taxable * float(item.get("gstRate", 0))) / 100
        row = hsn_summary.setdefault(
            hsn,
            {"hsn": hsn, "taxable": 0.0, "cgst": 0.0, "sgst": 0.0, "igst": 0.0},
        )
        row["taxable"] += taxable
        if totals["intraState"]:
            row["cgst"] += gst / 2
            row["sgst"] += gst / 2
        else:
            row["igst"] += gst

    html = env.get_template("invoice.html").render(
        invoice=invoice,
        seller=seller,
        buyer=buyer,
        items=items,
        totals=totals,
        hsn_summary=list(hsn_summary.values()),
        currency=currency,
        format_date=_format_date,
        font_family=FONT_NAME,
        font_regular=str(FONT_DIR / "DejaVuSans.ttf"),
        font_bold=str(FONT_DIR / "DejaVuSans-Bold.ttf"),
    )

    safe_number = invoice["number"].replace("/", "_")
    pdf_path = PDF_DIR / f"{safe_number}.pdf"
    with pdf_path.open("wb") as output:
        result = pisa.CreatePDF(html, dest=output, encoding="utf-8")
        if result.err:
            raise RuntimeError(f"PDF rendering failed for invoice {invoice['number']}")

    return str(pdf_path)
