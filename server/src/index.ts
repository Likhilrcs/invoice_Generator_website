import cors from "cors";
import bcrypt from "bcryptjs";
import express from "express";
import { ObjectId, type Db, type WithId } from "mongodb";
import type { Request } from "express";
import { env } from "./config/env.js";
import { connectDb, closeDb } from "./db/connection.js";
import { ensureCollections, ensureIndexes } from "./db/init-collections.js";
import { seedDemoData } from "./db/seed.js";
import { optionalAuth, requireAuth, signToken } from "./middleware/auth.js";
import {
  COLLECTIONS,
  financialYear,
  formatInvoiceNumber,
  type CustomerDoc,
  type InvoiceDoc,
  type InvoiceSequenceDoc,
  type OrganizationDoc,
  type UserDoc,
} from "./db/schemas.js";

let initialized = false;
let organizationId: ObjectId | null = null;

function ensureOrganizationId(): ObjectId {
  if (!organizationId) {
    throw new Error("Organization is not initialized");
  }
  return organizationId;
}

async function initializeDb() {
  if (initialized) return;

  const { db } = await connectDb();
  await ensureCollections(db);
  await ensureIndexes(db);
  await seedDemoData(db);

  const organization = await db.collection<OrganizationDoc>(COLLECTIONS.organizations).findOne({}, { sort: { createdAt: 1 } });
  if (!organization?._id) {
    throw new Error("No organization found in the database");
  }

  organizationId = organization._id;
  initialized = true;
}

async function getDb(): Promise<Db> {
  await initializeDb();
  const { db } = await connectDb();
  return db;
}

function serializeCustomer(doc: WithId<CustomerDoc>) {
  return {
    id: doc._id!.toString(),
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
    createdAt: doc.createdAt.toISOString(),
  };
}

function serializeInvoice(doc: WithId<InvoiceDoc>) {
  return {
    id: doc._id!.toString(),
    number: doc.number,
    status: doc.status,
    customerId: doc.customerId.toString(),
    buyerSnapshot: doc.buyerSnapshot,
    invoiceDate: doc.invoiceDate.toISOString(),
    dueDate: doc.dueDate.toISOString(),
    placeOfSupply: doc.placeOfSupply,
    items: doc.items,
    paidAmount: doc.paidAmount,
    isExport: doc.isExport,
    notes: doc.notes,
    pdfUrl: doc.pdfUrl,
    createdAt: doc.createdAt.toISOString(),
  };
}

function activeOrganizationId(req: Request): ObjectId {
  return req.auth?.organizationId ? new ObjectId(req.auth.organizationId) : ensureOrganizationId();
}

function cleanOptionalStrings<T extends Record<string, unknown>>(payload: T): T {
  return Object.fromEntries(
    Object.entries(payload).filter(([, value]) => value !== undefined && value !== ""),
  ) as T;
}

function buildInvoiceUpdate(body: Record<string, unknown>) {
  const update: Record<string, unknown> = { ...body, updatedAt: new Date() };

  if (typeof body.customerId === "string") {
    update.customerId = new ObjectId(body.customerId);
  }
  if (typeof body.invoiceDate === "string") {
    update.invoiceDate = new Date(body.invoiceDate);
  }
  if (typeof body.dueDate === "string") {
    update.dueDate = new Date(body.dueDate);
  }

  return cleanOptionalStrings(update);
}

async function getOrganization(db: Db) {
  const orgId = ensureOrganizationId();
  const organization = await db.collection<OrganizationDoc>(COLLECTIONS.organizations).findOne({ _id: orgId });
  if (!organization) {
    throw new Error("Organization not found");
  }
  return organization;
}

async function getOrganizationForRequest(db: Db, req: Request) {
  const organization = await db
    .collection<OrganizationDoc>(COLLECTIONS.organizations)
    .findOne({ _id: activeOrganizationId(req) });
  if (!organization) {
    throw new Error("Organization not found");
  }
  return organization;
}

function serializeUser(doc: WithId<UserDoc>) {
  return {
    id: doc._id.toString(),
    email: doc.email,
    firstName: doc.firstName,
    lastName: doc.lastName,
    organizationId: doc.organizationId.toString(),
    role: doc.role,
  };
}

function defaultSettings(companyName: string, email: string): OrganizationDoc["settings"] {
  return {
    companyName,
    gstin: "",
    stateCode: "29",
    address: "",
    email,
    phone: "",
    invoicePrefix: "INV",
    resetSequenceYearly: true,
  };
}

async function getNextInvoiceNumber(db: Db, orgId: ObjectId, prefix: string) {
  const fy = financialYear();
  const sequenceCollection = db.collection<InvoiceSequenceDoc>(COLLECTIONS.invoiceSequences);
  const existing = await sequenceCollection.findOne({ organizationId: orgId, financialYear: fy });

  if (!existing) {
    await sequenceCollection.insertOne({
      organizationId: orgId,
      financialYear: fy,
      lastNumber: 1,
      updatedAt: new Date(),
    });
    return formatInvoiceNumber(prefix, fy, 1);
  }

  const updated = await sequenceCollection.findOneAndUpdate(
    { organizationId: orgId, financialYear: fy },
    { $inc: { lastNumber: 1 }, $set: { updatedAt: new Date() } },
    { returnDocument: "after", upsert: true },
  );

  return formatInvoiceNumber(prefix, fy, updated?.lastNumber ?? 1);
}

const app = express();
app.use(cors());
app.use(express.json());
app.use(optionalAuth);

app.get("/", (_req, res) => {
  res.json({
    ok: true,
    message: "Bahikhata API is running",
    endpoints: {
      health: "/api/health",
      settings: "/api/settings",
      customers: "/api/customers",
      invoices: "/api/invoices",
    },
  });
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.post("/api/auth/signup", async (req, res) => {
  try {
    const db = await getDb();
    const email = String(req.body.email ?? "").trim().toLowerCase();
    const password = String(req.body.password ?? "");
    const firstName = String(req.body.firstName ?? "").trim();
    const lastName = String(req.body.lastName ?? "").trim();
    const business = String(req.body.business ?? "").trim();

    if (!email || !password || !firstName || !lastName || !business) {
      return res.status(400).json({ message: "Please fill all required fields" });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: "Password must be at least 8 characters" });
    }

    const existing = await db.collection<UserDoc>(COLLECTIONS.users).findOne({ email });
    if (existing) {
      return res.status(409).json({ message: "An account already exists for this email" });
    }

    const now = new Date();
    const organization = await db.collection<OrganizationDoc>(COLLECTIONS.organizations).insertOne({
      name: business,
      settings: defaultSettings(business, email),
      createdAt: now,
      updatedAt: now,
    });

    const passwordHash = await bcrypt.hash(password, 10);
    const userResult = await db.collection<UserDoc>(COLLECTIONS.users).insertOne({
      email,
      passwordHash,
      firstName,
      lastName,
      organizationId: organization.insertedId,
      role: "owner",
      isEmailVerified: false,
      createdAt: now,
      updatedAt: now,
    });

    await db.collection<InvoiceSequenceDoc>(COLLECTIONS.invoiceSequences).insertOne({
      organizationId: organization.insertedId,
      financialYear: financialYear(),
      lastNumber: 0,
      updatedAt: now,
    });

    const user = await db.collection<UserDoc>(COLLECTIONS.users).findOne({ _id: userResult.insertedId });
    const token = signToken({
      userId: userResult.insertedId.toString(),
      organizationId: organization.insertedId.toString(),
      email,
    });

    return res.status(201).json({ token, user: serializeUser(user!) });
  } catch (error) {
    res.status(500).json({ message: error instanceof Error ? error.message : "Failed to create account" });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const db = await getDb();
    const email = String(req.body.email ?? "").trim().toLowerCase();
    const password = String(req.body.password ?? "");
    const user = await db.collection<UserDoc>(COLLECTIONS.users).findOne({ email });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = signToken({
      userId: user._id!.toString(),
      organizationId: user.organizationId.toString(),
      email: user.email,
    });

    return res.json({ token, user: serializeUser(user as WithId<UserDoc>) });
  } catch (error) {
    res.status(500).json({ message: error instanceof Error ? error.message : "Failed to sign in" });
  }
});

app.get("/api/auth/me", requireAuth, async (req, res) => {
  try {
    const db = await getDb();
    const user = await db.collection<UserDoc>(COLLECTIONS.users).findOne({ _id: new ObjectId(req.auth!.userId) });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    return res.json({ user: serializeUser(user) });
  } catch (error) {
    res.status(500).json({ message: error instanceof Error ? error.message : "Failed to load user" });
  }
});

app.use(["/api/settings", "/api/customers", "/api/invoices"], requireAuth);

app.get("/api/settings", async (req, res) => {
  try {
    const db = await getDb();
    const organization = await getOrganizationForRequest(db, req);
    res.json(organization.settings);
  } catch (error) {
    res.status(500).json({ message: error instanceof Error ? error.message : "Failed to load settings" });
  }
});

app.put("/api/settings", async (req, res) => {
  try {
    const db = await getDb();
    const organization = await getOrganizationForRequest(db, req);
    const nextSettings = { ...organization.settings, ...req.body };
    await db.collection<OrganizationDoc>(COLLECTIONS.organizations).updateOne(
      { _id: organization._id },
      { $set: { settings: nextSettings, updatedAt: new Date() } },
    );
    res.json(nextSettings);
  } catch (error) {
    res.status(500).json({ message: error instanceof Error ? error.message : "Failed to update settings" });
  }
});

app.get("/api/customers", async (req, res) => {
  try {
    const db = await getDb();
    const orgId = activeOrganizationId(req);
    const items = await db
      .collection<CustomerDoc>(COLLECTIONS.customers)
      .find({ organizationId: orgId, isDeleted: false })
      .sort({ createdAt: -1 })
      .toArray();
    res.json(items.map(serializeCustomer));
  } catch (error) {
    res.status(500).json({ message: error instanceof Error ? error.message : "Failed to load customers" });
  }
});

app.get("/api/customers/:id", async (req, res) => {
  try {
    const db = await getDb();
    const orgId = activeOrganizationId(req);
    const customer = await db.collection<CustomerDoc>(COLLECTIONS.customers).findOne({
      _id: new ObjectId(req.params.id),
      organizationId: orgId,
    });
    if (!customer) {
      return res.status(404).json({ message: "Customer not found" });
    }
    return res.json(serializeCustomer(customer));
  } catch (error) {
    res.status(500).json({ message: error instanceof Error ? error.message : "Failed to load customer" });
  }
});

app.post("/api/customers", async (req, res) => {
  try {
    const db = await getDb();
    const orgId = activeOrganizationId(req);
    const createdDoc: CustomerDoc = cleanOptionalStrings({
      organizationId: orgId,
      name: req.body.name,
      gstin: req.body.gstin,
      stateCode: req.body.stateCode,
      billingAddress: req.body.billingAddress,
      shippingAddress: req.body.shippingAddress,
      contact: req.body.contact,
      email: req.body.email,
      phone: req.body.phone,
      type: req.body.type,
      notes: req.body.notes,
      isDeleted: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const result = await db.collection<CustomerDoc>(COLLECTIONS.customers).insertOne(createdDoc);
    const created = await db.collection<CustomerDoc>(COLLECTIONS.customers).findOne({ _id: result.insertedId });
    res.status(201).json(serializeCustomer(created!));
  } catch (error) {
    res.status(500).json({ message: error instanceof Error ? error.message : "Failed to create customer" });
  }
});

app.put("/api/customers/:id", async (req, res) => {
  try {
    const db = await getDb();
    const orgId = activeOrganizationId(req);
    const objectId = new ObjectId(req.params.id);
    const update = cleanOptionalStrings({ ...req.body, updatedAt: new Date() });
    await db.collection<CustomerDoc>(COLLECTIONS.customers).updateOne({ _id: objectId, organizationId: orgId }, { $set: update });
    const updated = await db.collection<CustomerDoc>(COLLECTIONS.customers).findOne({ _id: objectId, organizationId: orgId });
    if (!updated) {
      return res.status(404).json({ message: "Customer not found" });
    }
    res.json(serializeCustomer(updated));
  } catch (error) {
    res.status(500).json({ message: error instanceof Error ? error.message : "Failed to update customer" });
  }
});

app.delete("/api/customers/:id", async (req, res) => {
  try {
    const db = await getDb();
    const orgId = activeOrganizationId(req);
    const objectId = new ObjectId(req.params.id);
    await db.collection<CustomerDoc>(COLLECTIONS.customers).updateOne(
      { _id: objectId, organizationId: orgId },
      { $set: { isDeleted: true, updatedAt: new Date() } },
    );
    const updated = await db.collection<CustomerDoc>(COLLECTIONS.customers).findOne({ _id: objectId, organizationId: orgId });
    if (!updated) {
      return res.status(404).json({ message: "Customer not found" });
    }
    res.json(serializeCustomer(updated));
  } catch (error) {
    res.status(500).json({ message: error instanceof Error ? error.message : "Failed to delete customer" });
  }
});

app.get("/api/invoices", async (req, res) => {
  try {
    const db = await getDb();
    const orgId = activeOrganizationId(req);
    const items = await db
      .collection<InvoiceDoc>(COLLECTIONS.invoices)
      .find({ organizationId: orgId })
      .sort({ invoiceDate: -1 })
      .toArray();
    res.json(items.map(serializeInvoice));
  } catch (error) {
    res.status(500).json({ message: error instanceof Error ? error.message : "Failed to load invoices" });
  }
});

app.get("/api/invoices/:id", async (req, res) => {
  try {
    const db = await getDb();
    const orgId = activeOrganizationId(req);
    const invoice = await db.collection<InvoiceDoc>(COLLECTIONS.invoices).findOne({
      _id: new ObjectId(req.params.id),
      organizationId: orgId,
    });
    if (!invoice) {
      return res.status(404).json({ message: "Invoice not found" });
    }
    res.json(serializeInvoice(invoice));
  } catch (error) {
    res.status(500).json({ message: error instanceof Error ? error.message : "Failed to load invoice" });
  }
});

app.post("/api/invoices", async (req, res) => {
  try {
    const db = await getDb();
    const organization = await getOrganizationForRequest(db, req);
    const orgId = activeOrganizationId(req);
    const createdDoc: InvoiceDoc = cleanOptionalStrings({
      organizationId: orgId,
      customerId: new ObjectId(req.body.customerId),
      number: req.body.number ?? (await getNextInvoiceNumber(db, orgId, organization.settings.invoicePrefix)),
      status: req.body.status ?? "Draft",
      buyerSnapshot: req.body.buyerSnapshot,
      invoiceDate: new Date(req.body.invoiceDate ?? Date.now()),
      dueDate: new Date(req.body.dueDate ?? Date.now()),
      placeOfSupply: req.body.placeOfSupply,
      items: req.body.items ?? [],
      paidAmount: req.body.paidAmount ?? 0,
      isExport: Boolean(req.body.isExport),
      notes: req.body.notes,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const result = await db.collection<InvoiceDoc>(COLLECTIONS.invoices).insertOne(createdDoc);
    const created = await db.collection<InvoiceDoc>(COLLECTIONS.invoices).findOne({ _id: result.insertedId });
    res.status(201).json(serializeInvoice(created!));
  } catch (error) {
    res.status(500).json({ message: error instanceof Error ? error.message : "Failed to create invoice" });
  }
});

app.put("/api/invoices/:id", async (req, res) => {
  try {
    const db = await getDb();
    const orgId = activeOrganizationId(req);
    const objectId = new ObjectId(req.params.id);
    const update = buildInvoiceUpdate(req.body);
    await db.collection<InvoiceDoc>(COLLECTIONS.invoices).updateOne({ _id: objectId, organizationId: orgId }, { $set: update });
    const updated = await db.collection<InvoiceDoc>(COLLECTIONS.invoices).findOne({ _id: objectId, organizationId: orgId });
    if (!updated) {
      return res.status(404).json({ message: "Invoice not found" });
    }
    res.json(serializeInvoice(updated));
  } catch (error) {
    res.status(500).json({ message: error instanceof Error ? error.message : "Failed to update invoice" });
  }
});

app.delete("/api/invoices/:id", async (req, res) => {
  try {
    const db = await getDb();
    const orgId = activeOrganizationId(req);
    const objectId = new ObjectId(req.params.id);
    const deleted = await db
      .collection<InvoiceDoc>(COLLECTIONS.invoices)
      .findOneAndDelete({ _id: objectId, organizationId: orgId });

    if (!deleted) {
      return res.status(404).json({ message: "Invoice not found" });
    }

    res.json(serializeInvoice(deleted));
  } catch (error) {
    res.status(500).json({ message: error instanceof Error ? error.message : "Failed to delete invoice" });
  }
});

app.post("/api/invoices/:id/payment", async (req, res) => {
  try {
    const db = await getDb();
    const orgId = activeOrganizationId(req);
    const objectId = new ObjectId(req.params.id);
    const invoice = await db.collection<InvoiceDoc>(COLLECTIONS.invoices).findOne({ _id: objectId, organizationId: orgId });
    if (!invoice) {
      return res.status(404).json({ message: "Invoice not found" });
    }
    const amount = Number(req.body.amount ?? 0);
    const total = Number(req.body.total ?? invoice.paidAmount);
    const nextPaidAmount = Math.min(total, invoice.paidAmount + amount);
    const nextStatus = nextPaidAmount >= total ? "Paid" : nextPaidAmount > 0 ? "Partially Paid" : invoice.status;
    await db.collection<InvoiceDoc>(COLLECTIONS.invoices).updateOne(
      { _id: objectId, organizationId: orgId },
      { $set: { paidAmount: nextPaidAmount, status: nextStatus, updatedAt: new Date() } },
    );
    const updated = await db.collection<InvoiceDoc>(COLLECTIONS.invoices).findOne({ _id: objectId, organizationId: orgId });
    res.json(serializeInvoice(updated!));
  } catch (error) {
    res.status(500).json({ message: error instanceof Error ? error.message : "Failed to record payment" });
  }
});

app.post("/api/invoices/:id/send", async (req, res) => {
  try {
    const db = await getDb();
    const orgId = activeOrganizationId(req);
    const objectId = new ObjectId(req.params.id);
    const invoice = await db.collection<InvoiceDoc>(COLLECTIONS.invoices).findOne({ _id: objectId, organizationId: orgId });
    if (!invoice) {
      return res.status(404).json({ message: "Invoice not found" });
    }
    if (!invoice.buyerSnapshot?.email) {
      return res.status(422).json({ message: "Customer has no email address saved" });
    }

    const agentResponse = await fetch(`${env.agentServiceUrl}/run`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ invoice_id: req.params.id }),
    });
    const payload = await agentResponse.json().catch(() => ({}));
    if (!agentResponse.ok) {
      return res.status(agentResponse.status).json({
        message: payload?.detail?.error ?? payload?.detail ?? payload?.message ?? "Invoice agent failed to send email",
        detail: payload?.detail ?? payload,
      });
    }

    const updated = await db.collection<InvoiceDoc>(COLLECTIONS.invoices).findOne({ _id: objectId, organizationId: orgId });
    res.json({
      ok: true,
      invoice: serializeInvoice(updated!),
      delivery: payload,
    });
  } catch (error) {
    res.status(500).json({
      message: error instanceof Error ? error.message : "Failed to send invoice",
    });
  }
});

app.post("/api/invoices/:id/sent", async (req, res) => {
  try {
    const db = await getDb();
    const orgId = activeOrganizationId(req);
    const objectId = new ObjectId(req.params.id);
    const invoice = await db.collection<InvoiceDoc>(COLLECTIONS.invoices).findOne({ _id: objectId, organizationId: orgId });
    if (!invoice) {
      return res.status(404).json({ message: "Invoice not found" });
    }
    const nextStatus = invoice.status === "Draft" || invoice.status === "Generated" ? "Sent" : invoice.status;
    await db.collection<InvoiceDoc>(COLLECTIONS.invoices).updateOne(
      { _id: objectId, organizationId: orgId },
      { $set: { status: nextStatus, updatedAt: new Date() } },
    );
    const updated = await db.collection<InvoiceDoc>(COLLECTIONS.invoices).findOne({ _id: objectId, organizationId: orgId });
    res.json(serializeInvoice(updated!));
  } catch (error) {
    res.status(500).json({ message: error instanceof Error ? error.message : "Failed to mark invoice as sent" });
  }
});

app.post("/api/invoices/:id/cancel", async (req, res) => {
  try {
    const db = await getDb();
    const orgId = activeOrganizationId(req);
    const objectId = new ObjectId(req.params.id);
    await db.collection<InvoiceDoc>(COLLECTIONS.invoices).updateOne(
      { _id: objectId, organizationId: orgId },
      { $set: { status: "Cancelled", updatedAt: new Date() } },
    );
    const updated = await db.collection<InvoiceDoc>(COLLECTIONS.invoices).findOne({ _id: objectId, organizationId: orgId });
    res.json(serializeInvoice(updated!));
  } catch (error) {
    res.status(500).json({ message: error instanceof Error ? error.message : "Failed to cancel invoice" });
  }
});

async function start() {
  await initializeDb();
  const server = app.listen(env.port, () => {
    console.log(`Bahikhata API running on http://localhost:${env.port}`);
  });

  process.on("SIGINT", async () => {
    server.close(async () => {
      await closeDb();
      process.exit(0);
    });
  });
}

void start();
