import { ObjectId } from "mongodb";

export const COLLECTIONS = {
  users: "users",
  organizations: "organizations",
  customers: "customers",
  invoices: "invoices",
  invoiceSequences: "invoice_sequences",
} as const;

export type CustomerType = "B2B" | "B2C" | "Export";

export type InvoiceStatus =
  | "Draft"
  | "Generated"
  | "Sent"
  | "Pending"
  | "Overdue"
  | "Partially Paid"
  | "Paid"
  | "Cancelled";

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

export type UserDoc = {
  _id?: ObjectId;
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  organizationId: ObjectId;
  role: "owner" | "admin" | "member";
  isEmailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export type OrganizationDoc = {
  _id?: ObjectId;
  name: string;
  settings: {
    companyName: string;
    gstin: string;
    stateCode: string;
    address: string;
    email: string;
    phone: string;
    invoicePrefix: string;
    resetSequenceYearly: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
};

export type CustomerDoc = {
  _id?: ObjectId;
  organizationId: ObjectId;
  name: string;
  gstin?: string;
  stateCode: string;
  billingAddress: string;
  shippingAddress?: string;
  contact?: string;
  email: string;
  phone: string;
  type: CustomerType;
  notes?: string;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export type InvoiceDoc = {
  _id?: ObjectId;
  organizationId: ObjectId;
  customerId: ObjectId;
  number: string;
  status: InvoiceStatus;
  buyerSnapshot: {
    name: string;
    gstin?: string;
    stateCode: string;
    billingAddress: string;
    email: string;
    phone: string;
  };
  invoiceDate: Date;
  dueDate: Date;
  placeOfSupply: string;
  items: LineItem[];
  paidAmount: number;
  isExport: boolean;
  notes?: string;
  pdfUrl?: string;
  createdAt: Date;
  updatedAt: Date;
};

export type InvoiceSequenceDoc = {
  _id?: ObjectId;
  organizationId: ObjectId;
  financialYear: string;
  lastNumber: number;
  updatedAt: Date;
};

export function financialYear(d = new Date()): string {
  const y = d.getFullYear();
  const start = d.getMonth() >= 3 ? y : y - 1;
  return `${start}-${String(start + 1).slice(2)}`;
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function formatInvoiceNumber(prefix: string, fy: string, seq: number): string {
  return `${prefix}/${fy}/${String(seq).padStart(4, "0")}`;
}
