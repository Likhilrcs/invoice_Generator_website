"""GST total calculations mirroring the website logic."""

from __future__ import annotations

from typing import Any


def compute_totals(
    items: list[dict[str, Any]],
    seller_state: str,
    buyer_state: str,
    is_export: bool = False,
) -> dict[str, Any]:
    intra_state = not is_export and seller_state == buyer_state and bool(seller_state)
    sub_total = discount_total = taxable_total = cgst = sgst = igst = 0.0

    for item in items:
        gross = float(item.get("qty", 0)) * float(item.get("rate", 0))
        discount_pct = float(item.get("discountPct", 0))
        disc = (gross * discount_pct) / 100
        taxable = gross - disc
        gst_rate = float(item.get("gstRate", 0))
        gst_amt = 0.0 if is_export else (taxable * gst_rate) / 100

        sub_total += gross
        discount_total += disc
        taxable_total += taxable
        if intra_state:
            cgst += gst_amt / 2
            sgst += gst_amt / 2
        else:
            igst += gst_amt

    raw = taxable_total + cgst + sgst + igst
    rounded = round(raw)
    round_off = round(rounded - raw, 2)

    return {
        "subTotal": round(sub_total, 2),
        "discountTotal": round(discount_total, 2),
        "taxableTotal": round(taxable_total, 2),
        "cgst": round(cgst, 2),
        "sgst": round(sgst, 2),
        "igst": round(igst, 2),
        "grandTotal": rounded,
        "roundOff": round_off,
        "intraState": intra_state,
    }


def currency(amount: float) -> str:
    return f"₹{amount:,.2f}"
