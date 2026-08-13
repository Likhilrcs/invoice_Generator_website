// India state codes (first 2 digits of GSTIN)
export const STATES: { code: string; name: string }[] = [
  { code: "01", name: "Jammu & Kashmir" },
  { code: "02", name: "Himachal Pradesh" },
  { code: "03", name: "Punjab" },
  { code: "04", name: "Chandigarh" },
  { code: "05", name: "Uttarakhand" },
  { code: "06", name: "Haryana" },
  { code: "07", name: "Delhi" },
  { code: "08", name: "Rajasthan" },
  { code: "09", name: "Uttar Pradesh" },
  { code: "10", name: "Bihar" },
  { code: "19", name: "West Bengal" },
  { code: "21", name: "Odisha" },
  { code: "22", name: "Chhattisgarh" },
  { code: "23", name: "Madhya Pradesh" },
  { code: "24", name: "Gujarat" },
  { code: "27", name: "Maharashtra" },
  { code: "29", name: "Karnataka" },
  { code: "32", name: "Kerala" },
  { code: "33", name: "Tamil Nadu" },
  { code: "36", name: "Telangana" },
  { code: "37", name: "Andhra Pradesh" },
];

export const stateName = (code: string) => STATES.find((s) => s.code === code)?.name ?? "—";

export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export const GST_RATES = [0, 5, 12, 18, 28] as const;

export const UNITS = ["Nos", "Kg", "Hrs", "Box", "Ltr", "Mtr", "Set"];

export const CUSTOMER_TYPES = ["B2B", "B2C", "Export"] as const;

export type LineItem = {
  id: string;
  description: string;
  hsn: string;
  qty: number;
  unit: string;
  rate: number;
  discountPct: number;
  gstRate: number;
};

export type InvoiceTotals = {
  subTotal: number;
  discountTotal: number;
  taxableTotal: number;
  cgst: number;
  sgst: number;
  igst: number;
  grandTotal: number;
  roundOff: number;
  intraState: boolean;
};

// Core CGST/SGST/IGST engine — single source of truth
export function computeTotals(
  items: LineItem[],
  sellerState: string,
  buyerState: string,
  isExport = false,
): InvoiceTotals {
  const intraState = !isExport && sellerState === buyerState && !!sellerState;
  let subTotal = 0,
    discountTotal = 0,
    taxableTotal = 0,
    cgst = 0,
    sgst = 0,
    igst = 0;
  for (const it of items) {
    const gross = it.qty * it.rate;
    const disc = (gross * it.discountPct) / 100;
    const taxable = gross - disc;
    const gstAmt = isExport ? 0 : (taxable * it.gstRate) / 100;
    subTotal += gross;
    discountTotal += disc;
    taxableTotal += taxable;
    if (intraState) {
      cgst += gstAmt / 2;
      sgst += gstAmt / 2;
    } else {
      igst += gstAmt;
    }
  }
  const raw = taxableTotal + cgst + sgst + igst;
  const rounded = Math.round(raw);
  const roundOff = +(rounded - raw).toFixed(2);
  return {
    subTotal: +subTotal.toFixed(2),
    discountTotal: +discountTotal.toFixed(2),
    taxableTotal: +taxableTotal.toFixed(2),
    cgst: +cgst.toFixed(2),
    sgst: +sgst.toFixed(2),
    igst: +igst.toFixed(2),
    grandTotal: rounded,
    roundOff,
    intraState,
  };
}

export const currency = (n: number) =>
  "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function financialYear(d = new Date()): string {
  const y = d.getFullYear();
  const start = d.getMonth() >= 3 ? y : y - 1;
  return `${start}-${String(start + 1).slice(2)}`;
}
