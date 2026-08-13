import type { ObjectId } from "mongodb";
import type { CustomerDoc, InvoiceDoc, OrganizationDoc } from "../db/schemas.js";

export function iso(d: Date | string | undefined): string {
  if (!d) return new Date().toISOString();
  return d instanceof Date ? d.toISOString() : new Date(d).toISOString();
}

export function idStr(id: ObjectId | string | undefined): string {
  return id?.toString() ?? "";
}

export function toSettings(org: OrganizationDoc) {
  return org.settings;
}

export function toCustomer(doc: CustomerDoc & { _id: ObjectId }) {
  return {
    id: doc._id.toString(),
    name: doc.name,
    gstin: doc.gstin,
    stateCode: doc.stateCode,
    billingAddress: doc.billingAddress,
    shippingAddress: doc.shippingAddress,
    contact: doc.contact,
    email: doc.email,
    phone: doc.phone,
    type: doc.type,
    notes: doc.notes,
    isDeleted: doc.isDeleted,
    createdAt: iso(doc.createdAt),
  };
}

export function toInvoice(doc: InvoiceDoc & { _id: ObjectId }) {
  return {
    id: doc._id.toString(),
    number: doc.number,
    status: doc.status,
    customerId: idStr(doc.customerId as ObjectId),
    buyerSnapshot: doc.buyerSnapshot,
    invoiceDate: iso(doc.invoiceDate),
    dueDate: iso(doc.dueDate),
    placeOfSupply: doc.placeOfSupply,
    items: doc.items,
    paidAmount: doc.paidAmount,
    isExport: doc.isExport,
    notes: doc.notes,
    createdAt: iso(doc.createdAt),
  };
}
