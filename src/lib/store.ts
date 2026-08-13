import { useSyncExternalStore } from "react";
import { api, type ApiCustomer, type ApiInvoice, type ApiSettings } from "./api";
import { financialYear, type LineItem } from "./gst";

export type Customer = {
  id: string;
  name: string;
  gstin?: string;
  stateCode: string;
  billingAddress: string;
  shippingAddress?: string;
  contact?: string;
  email: string;
  phone: string;
  type: "B2B" | "B2C" | "Export";
  notes?: string;
  isDeleted: boolean;
  createdAt: string;
};

export type InvoiceStatus =
  "Draft" | "Generated" | "Sent" | "Pending" | "Overdue" | "Partially Paid" | "Paid" | "Cancelled";

export type Invoice = {
  id: string;
  number: string;
  status: InvoiceStatus;
  customerId: string;
  buyerSnapshot: {
    name: string;
    gstin?: string;
    stateCode: string;
    billingAddress: string;
    email: string;
    phone: string;
  };
  invoiceDate: string;
  dueDate: string;
  placeOfSupply: string;
  items: LineItem[];
  paidAmount: number;
  isExport: boolean;
  notes?: string;
  pdfUrl?: string;
  createdAt: string;
};

export type Settings = {
  companyName: string;
  gstin: string;
  stateCode: string;
  address: string;
  email: string;
  phone: string;
  invoicePrefix: string;
  resetSequenceYearly: boolean;
};

type DB = {
  customers: Customer[];
  invoices: Invoice[];
  settings: Settings;
  sequences: Record<string, number>;
};

function defaultSettings(): Settings {
  return {
    companyName: "",
    gstin: "",
    stateCode: "",
    address: "",
    email: "",
    phone: "",
    invoicePrefix: "INV",
    resetSequenceYearly: true,
  };
}

function createEmptyState(): DB {
  return {
    customers: [],
    invoices: [],
    settings: defaultSettings(),
    sequences: {},
  };
}

function normalizeCustomer(input: ApiCustomer): Customer {
  return {
    ...input,
    createdAt: input.createdAt ?? new Date().toISOString(),
  };
}

function normalizeInvoice(input: ApiInvoice): Invoice {
  return {
    ...input,
    createdAt: input.createdAt ?? new Date().toISOString(),
  };
}

function normalizeSettings(input: ApiSettings): Settings {
  return input;
}

let db: DB | null = null;
const listeners = new Set<() => void>();
let hydratePromise: Promise<void> | null = null;

function ensure(): DB {
  if (!db) {
    db = createEmptyState();
    void hydrateFromApi();
  }
  return db;
}

function setDb(next: DB) {
  db = next;
  listeners.forEach((listener) => listener());
}

async function hydrateFromApi() {
  if (hydratePromise) return hydratePromise;

  hydratePromise = (async () => {
    const state = await api.getState();
    const next: DB = {
      customers: state.customers.map(normalizeCustomer),
      invoices: state.invoices.map(normalizeInvoice),
      settings: normalizeSettings(state.settings),
      sequences: { [financialYear()]: state.invoices.length },
    };
    setDb(next);
  })();

  try {
    await hydratePromise;
  } finally {
    hydratePromise = null;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useDB(): DB {
  return useSyncExternalStore(subscribe, ensure, createEmptyState);
}

export const store = {
  async refresh() {
    await hydrateFromApi();
  },

  async updateSettings(s: Partial<Settings>) {
    const current = ensure();
    const nextSettings = { ...current.settings, ...s };
    const updated = await api.updateSettings(nextSettings);
    setDb({ ...current, settings: normalizeSettings(updated) });
    await hydrateFromApi();
  },

  async addCustomer(c: Omit<Customer, "id" | "createdAt" | "isDeleted">) {
    const created = await api.createCustomer({
      ...c,
      type: c.type,
    });
    await hydrateFromApi();
    return ensure().customers.find((customer) => customer.id === created.id) ?? normalizeCustomer(created);
  },

  async updateCustomer(id: string, patch: Partial<Customer>) {
    const current = ensure();
    const updated = await api.updateCustomer(id, patch);
    const nextCustomers = current.customers.map((customer) =>
      customer.id === id ? normalizeCustomer(updated) : customer,
    );
    setDb({ ...current, customers: nextCustomers });
    await hydrateFromApi();
  },

  async softDeleteCustomer(id: string) {
    await api.softDeleteCustomer(id);
    await hydrateFromApi();
  },

  nextInvoiceNumber(): string {
    const current = ensure();
    const fy = financialYear();
    const prefix = current.settings.invoicePrefix;
    const pattern = new RegExp(`^${prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/${fy}/(\\d+)$`);
    let seq = 0;

    for (const invoice of current.invoices) {
      const match = invoice.number.match(pattern);
      if (match) {
        const value = Number(match[1]);
        seq = Math.max(seq, value);
      }
    }

    return `${prefix}/${fy}/${String(seq + 1).padStart(4, "0")}`;
  },

  async addInvoice(inv: Omit<Invoice, "id" | "createdAt" | "number"> & { number?: string }) {
    const created = await api.createInvoice({
      ...inv,
      number: inv.number as string,
    });
    await hydrateFromApi();
    return ensure().invoices.find((invoice) => invoice.id === created.id) ?? normalizeInvoice(created);
  },

  async updateInvoice(id: string, patch: Partial<Invoice>) {
    const current = ensure();
    const updated = await api.updateInvoice(id, patch);
    setDb({
      ...current,
      invoices: current.invoices.map((invoice) => (invoice.id === id ? normalizeInvoice(updated) : invoice)),
    });
    await hydrateFromApi();
  },

  async deleteInvoice(id: string) {
    await api.deleteInvoice(id);
    await hydrateFromApi();
  },

  async recordPayment(id: string, amount: number, total: number) {
    const current = ensure();
    const updated = await api.recordPayment(id, { amount, total });
    setDb({
      ...current,
      invoices: current.invoices.map((invoice) => (invoice.id === id ? normalizeInvoice(updated) : invoice)),
    });
    await hydrateFromApi();
  },

  async cancelInvoice(id: string) {
    const current = ensure();
    const updated = await api.cancelInvoice(id);
    setDb({
      ...current,
      invoices: current.invoices.map((invoice) => (invoice.id === id ? normalizeInvoice(updated) : invoice)),
    });
    await hydrateFromApi();
  },

  async markSent(id: string) {
    const current = ensure();
    const updated = await api.markSent(id);
    setDb({
      ...current,
      invoices: current.invoices.map((invoice) => (invoice.id === id ? normalizeInvoice(updated) : invoice)),
    });
    await hydrateFromApi();
  },

  async sendInvoice(id: string) {
    const result = await api.sendInvoice(id);
    await hydrateFromApi();
    return result;
  },
};
