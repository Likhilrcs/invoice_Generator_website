import type { Db } from "mongodb";
import { COLLECTIONS } from "./schemas.js";

const invoiceStatusEnum = [
  "Draft",
  "Generated",
  "Sent",
  "Pending",
  "Overdue",
  "Partially Paid",
  "Paid",
  "Cancelled",
];

const customerTypeEnum = ["B2B", "B2C", "Export"];

const lineItemSchema = {
  bsonType: "object",
  required: ["id", "description", "hsn", "qty", "unit", "rate", "discountPct", "gstRate"],
  properties: {
    id: { bsonType: "string" },
    description: { bsonType: "string" },
    hsn: { bsonType: "string" },
    qty: { bsonType: ["double", "int", "long", "decimal"] },
    unit: { bsonType: "string" },
    rate: { bsonType: ["double", "int", "long", "decimal"] },
    discountPct: { bsonType: ["double", "int", "long", "decimal"] },
    gstRate: { bsonType: ["double", "int", "long", "decimal"] },
  },
};

export async function ensureCollections(db: Db): Promise<void> {
  const existing = new Set((await db.listCollections().toArray()).map((c) => c.name));

  if (!existing.has(COLLECTIONS.organizations)) {
    await db.createCollection(COLLECTIONS.organizations, {
      validator: {
        $jsonSchema: {
          bsonType: "object",
          required: ["name", "settings", "createdAt", "updatedAt"],
          properties: {
            name: { bsonType: "string" },
            settings: {
              bsonType: "object",
              required: [
                "companyName",
                "gstin",
                "stateCode",
                "address",
                "email",
                "phone",
                "invoicePrefix",
                "resetSequenceYearly",
              ],
              properties: {
                companyName: { bsonType: "string" },
                gstin: { bsonType: "string" },
                stateCode: { bsonType: "string" },
                address: { bsonType: "string" },
                email: { bsonType: "string" },
                phone: { bsonType: "string" },
                invoicePrefix: { bsonType: "string" },
                resetSequenceYearly: { bsonType: "bool" },
              },
            },
            createdAt: { bsonType: "date" },
            updatedAt: { bsonType: "date" },
          },
        },
      },
    });
  }

  if (!existing.has(COLLECTIONS.users)) {
    await db.createCollection(COLLECTIONS.users, {
      validator: {
        $jsonSchema: {
          bsonType: "object",
          required: [
            "email",
            "passwordHash",
            "firstName",
            "lastName",
            "organizationId",
            "role",
            "isEmailVerified",
            "createdAt",
            "updatedAt",
          ],
          properties: {
            email: { bsonType: "string" },
            passwordHash: { bsonType: "string" },
            firstName: { bsonType: "string" },
            lastName: { bsonType: "string" },
            organizationId: { bsonType: "objectId" },
            role: { enum: ["owner", "admin", "member"] },
            isEmailVerified: { bsonType: "bool" },
            createdAt: { bsonType: "date" },
            updatedAt: { bsonType: "date" },
          },
        },
      },
    });
  }

  if (!existing.has(COLLECTIONS.customers)) {
    await db.createCollection(COLLECTIONS.customers, {
      validator: {
        $jsonSchema: {
          bsonType: "object",
          required: [
            "organizationId",
            "name",
            "stateCode",
            "billingAddress",
            "email",
            "phone",
            "type",
            "isDeleted",
            "createdAt",
            "updatedAt",
          ],
          properties: {
            organizationId: { bsonType: "objectId" },
            name: { bsonType: "string" },
            gstin: { bsonType: "string" },
            stateCode: { bsonType: "string" },
            billingAddress: { bsonType: "string" },
            shippingAddress: { bsonType: "string" },
            contact: { bsonType: "string" },
            email: { bsonType: "string" },
            phone: { bsonType: "string" },
            type: { enum: customerTypeEnum },
            notes: { bsonType: "string" },
            isDeleted: { bsonType: "bool" },
            createdAt: { bsonType: "date" },
            updatedAt: { bsonType: "date" },
          },
        },
      },
    });
  }

  if (!existing.has(COLLECTIONS.invoices)) {
    await db.createCollection(COLLECTIONS.invoices, {
      validator: {
        $jsonSchema: {
          bsonType: "object",
          required: [
            "organizationId",
            "customerId",
            "number",
            "status",
            "buyerSnapshot",
            "invoiceDate",
            "dueDate",
            "placeOfSupply",
            "items",
            "paidAmount",
            "isExport",
            "createdAt",
            "updatedAt",
          ],
          properties: {
            organizationId: { bsonType: "objectId" },
            customerId: { bsonType: "objectId" },
            number: { bsonType: "string" },
            status: { enum: invoiceStatusEnum },
            buyerSnapshot: {
              bsonType: "object",
              required: ["name", "stateCode", "billingAddress", "email", "phone"],
              properties: {
                name: { bsonType: "string" },
                gstin: { bsonType: "string" },
                stateCode: { bsonType: "string" },
                billingAddress: { bsonType: "string" },
                email: { bsonType: "string" },
                phone: { bsonType: "string" },
              },
            },
            invoiceDate: { bsonType: "date" },
            dueDate: { bsonType: "date" },
            placeOfSupply: { bsonType: "string" },
            items: { bsonType: "array", items: lineItemSchema },
            paidAmount: { bsonType: ["double", "int", "long", "decimal"] },
            isExport: { bsonType: "bool" },
            notes: { bsonType: "string" },
            createdAt: { bsonType: "date" },
            updatedAt: { bsonType: "date" },
          },
        },
      },
    });
  }

  if (!existing.has(COLLECTIONS.invoiceSequences)) {
    await db.createCollection(COLLECTIONS.invoiceSequences, {
      validator: {
        $jsonSchema: {
          bsonType: "object",
          required: ["organizationId", "financialYear", "lastNumber", "updatedAt"],
          properties: {
            organizationId: { bsonType: "objectId" },
            financialYear: { bsonType: "string" },
            lastNumber: { bsonType: ["int", "long", "double", "decimal"] },
            updatedAt: { bsonType: "date" },
          },
        },
      },
    });
  }
}

export async function ensureIndexes(db: Db): Promise<void> {
  await db.collection(COLLECTIONS.users).createIndex({ email: 1 }, { unique: true });
  await db.collection(COLLECTIONS.users).createIndex({ organizationId: 1 });

  await db.collection(COLLECTIONS.customers).createIndex({ organizationId: 1, isDeleted: 1 });
  await db.collection(COLLECTIONS.customers).createIndex({ organizationId: 1, name: 1 });

  await db
    .collection(COLLECTIONS.invoices)
    .createIndex({ organizationId: 1, number: 1 }, { unique: true });
  await db.collection(COLLECTIONS.invoices).createIndex({ organizationId: 1, status: 1 });
  await db.collection(COLLECTIONS.invoices).createIndex({ organizationId: 1, customerId: 1 });
  await db.collection(COLLECTIONS.invoices).createIndex({ organizationId: 1, invoiceDate: -1 });

  await db
    .collection(COLLECTIONS.invoiceSequences)
    .createIndex({ organizationId: 1, financialYear: 1 }, { unique: true });
}
