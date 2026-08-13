import type { LineItem } from "./gst";

export type ApiCustomer = {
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

export type ApiInvoiceStatus =
  | "Draft"
  | "Generated"
  | "Sent"
  | "Pending"
  | "Overdue"
  | "Partially Paid"
  | "Paid"
  | "Cancelled";

export type ApiInvoice = {
  id: string;
  number: string;
  status: ApiInvoiceStatus;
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

export type ApiSettings = {
  companyName: string;
  gstin: string;
  stateCode: string;
  address: string;
  email: string;
  phone: string;
  invoicePrefix: string;
  resetSequenceYearly: boolean;
};

export type ApiUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  organizationId: string;
  role: "owner" | "admin" | "member";
};

export type AuthResponse = {
  token: string;
  user: ApiUser;
};

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "/api";
const TOKEN_KEY = "bahikhata_token";

export function getAuthToken() {
  return typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY);
}

export function setAuthSession(auth: AuthResponse) {
  localStorage.setItem(TOKEN_KEY, auth.token);
  localStorage.setItem("bahikhata_auth", "true");
  localStorage.setItem("bahikhata_user", JSON.stringify(auth.user));
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem("bahikhata_auth");
  localStorage.removeItem("bahikhata_user");
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(init.headers ?? {}),
    },
    ...init,
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload?.message ?? payload?.error ?? "Request failed");
  }

  return payload as T;
}

export const api = {
  async login(payload: { email: string; password: string }) {
    return request<AuthResponse>("/auth/login", { method: "POST", body: JSON.stringify(payload) });
  },
  async signup(payload: {
    firstName: string;
    lastName: string;
    business: string;
    email: string;
    password: string;
  }) {
    return request<AuthResponse>("/auth/signup", { method: "POST", body: JSON.stringify(payload) });
  },
  async me() {
    return request<{ user: ApiUser }>("/auth/me");
  },
  async health() {
    return request<{ ok: boolean }>("/health");
  },
  async getState() {
    const [settings, customers, invoices] = await Promise.all([
      this.getSettings(),
      this.listCustomers(),
      this.listInvoices(),
    ]);
    return { settings, customers, invoices };
  },
  async getSettings() {
    return request<ApiSettings>("/settings");
  },
  async updateSettings(settings: ApiSettings) {
    return request<ApiSettings>("/settings", { method: "PUT", body: JSON.stringify(settings) });
  },
  async listCustomers() {
    return request<ApiCustomer[]>("/customers");
  },
  async getCustomer(id: string) {
    return request<ApiCustomer>(`/customers/${id}`);
  },
  async createCustomer(payload: Omit<ApiCustomer, "id" | "createdAt" | "isDeleted">) {
    return request<ApiCustomer>("/customers", { method: "POST", body: JSON.stringify(payload) });
  },
  async updateCustomer(id: string, payload: Partial<ApiCustomer>) {
    return request<ApiCustomer>(`/customers/${id}`, { method: "PUT", body: JSON.stringify(payload) });
  },
  async softDeleteCustomer(id: string) {
    return request<ApiCustomer>(`/customers/${id}`, { method: "DELETE" });
  },
  async listInvoices() {
    return request<ApiInvoice[]>("/invoices");
  },
  async getInvoice(id: string) {
    return request<ApiInvoice>(`/invoices/${id}`);
  },
  async createInvoice(payload: Omit<ApiInvoice, "id" | "createdAt"> & { number?: string }) {
    return request<ApiInvoice>("/invoices", { method: "POST", body: JSON.stringify(payload) });
  },
  async updateInvoice(id: string, payload: Partial<ApiInvoice>) {
    return request<ApiInvoice>(`/invoices/${id}`, { method: "PUT", body: JSON.stringify(payload) });
  },
  async deleteInvoice(id: string) {
    return request<ApiInvoice>(`/invoices/${id}`, { method: "DELETE" });
  },
  async recordPayment(id: string, payload: { amount: number; total: number }) {
    return request<ApiInvoice>(`/invoices/${id}/payment`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async markSent(id: string) {
    return request<ApiInvoice>(`/invoices/${id}/sent`, { method: "POST" });
  },
  async sendInvoice(id: string) {
    return request<{ ok: boolean; invoice: ApiInvoice; delivery: Record<string, unknown> }>(
      `/invoices/${id}/send`,
      { method: "POST" },
    );
  },
  async cancelInvoice(id: string) {
    return request<ApiInvoice>(`/invoices/${id}/cancel`, { method: "POST" });
  },
};
