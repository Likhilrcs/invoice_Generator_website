import bcrypt from "bcryptjs";
import { ObjectId, type Db } from "mongodb";
import {
  COLLECTIONS,
  financialYear,
  formatInvoiceNumber,
  uid,
  type CustomerDoc,
  type InvoiceDoc,
  type OrganizationDoc,
  type UserDoc,
} from "./schemas.js";

export async function seedDemoData(db: Db): Promise<void> {
  const orgCount = await db.collection(COLLECTIONS.organizations).countDocuments();
  if (orgCount > 0) {
    console.log("Seed skipped — organizations collection already has data.");
    return;
  }

  const now = new Date();
  const fy = financialYear();

  const settings: OrganizationDoc["settings"] = {
    companyName: "Anvaya Exports Pvt. Ltd.",
    gstin: "29ABCDE1234F1Z5",
    stateCode: "29",
    address: "12, MG Road, Bengaluru, Karnataka 560001",
    email: "billing@anvaya.in",
    phone: "+91 98765 43210",
    invoicePrefix: "INV",
    resetSequenceYearly: true,
  };

  const orgInsert = await db.collection<OrganizationDoc>(COLLECTIONS.organizations).insertOne({
    name: settings.companyName,
    settings,
    createdAt: now,
    updatedAt: now,
  });
  const organizationId = orgInsert.insertedId;

  const passwordHash = await bcrypt.hash("demo1234", 10);
  await db.collection<UserDoc>(COLLECTIONS.users).insertOne({
    email: "priya@anvaya.in",
    passwordHash,
    firstName: "Priya",
    lastName: "Nair",
    organizationId,
    role: "owner",
    isEmailVerified: true,
    createdAt: now,
    updatedAt: now,
  });

  const customerPayloads: Omit<CustomerDoc, "_id" | "organizationId">[] = [
    {
      name: "Rekha Traders",
      gstin: "29AABCR1234M1Z1",
      stateCode: "29",
      billingAddress: "45 Commercial St, Bengaluru 560001",
      email: "accounts@rekha.in",
      phone: "+91 90000 11111",
      type: "B2B",
      isDeleted: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      name: "Mumbai Textiles Ltd.",
      gstin: "27AACCM5678K1Z2",
      stateCode: "27",
      billingAddress: "Andheri West, Mumbai 400058",
      email: "ap@mumbaitex.in",
      phone: "+91 90000 22222",
      type: "B2B",
      isDeleted: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      name: "Chennai Silks",
      gstin: "33AAECC0987L1Z9",
      stateCode: "33",
      billingAddress: "T Nagar, Chennai 600017",
      email: "billing@chennaisilks.in",
      phone: "+91 90000 33333",
      type: "B2B",
      isDeleted: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      name: "Global Weaves Inc. (USA)",
      stateCode: "97",
      billingAddress: "500 Market St, San Francisco, CA 94105",
      email: "ap@globalweaves.com",
      phone: "+1 415 555 0100",
      type: "Export",
      isDeleted: false,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const customerIds: ObjectId[] = [];
  for (const c of customerPayloads) {
    const res = await db.collection<CustomerDoc>(COLLECTIONS.customers).insertOne({
      ...c,
      organizationId,
    });
    customerIds.push(res.insertedId);
  }

  const [c1, c2, c3, c4] = customerIds;
  const daysAgo = (d: number) => new Date(Date.now() - d * 86400000);
  const daysAhead = (d: number) => new Date(Date.now() + d * 86400000);

  const inv = (n: number) => formatInvoiceNumber(settings.invoicePrefix, fy, n);

  const invoices: Omit<InvoiceDoc, "_id">[] = [
    {
      organizationId,
      customerId: c1,
      number: inv(1),
      status: "Paid",
      buyerSnapshot: {
        name: customerPayloads[0].name,
        gstin: customerPayloads[0].gstin,
        stateCode: customerPayloads[0].stateCode,
        billingAddress: customerPayloads[0].billingAddress,
        email: customerPayloads[0].email,
        phone: customerPayloads[0].phone,
      },
      invoiceDate: daysAgo(45),
      dueDate: daysAgo(15),
      placeOfSupply: "29",
      items: [
        {
          id: uid(),
          description: "Cotton Bedsheets — Queen",
          hsn: "6302",
          qty: 20,
          unit: "Nos",
          rate: 1200,
          discountPct: 5,
          gstRate: 12,
        },
      ],
      paidAmount: 25536,
      isExport: false,
      createdAt: daysAgo(45),
      updatedAt: daysAgo(15),
    },
    {
      organizationId,
      customerId: c2,
      number: inv(2),
      status: "Overdue",
      buyerSnapshot: {
        name: customerPayloads[1].name,
        gstin: customerPayloads[1].gstin,
        stateCode: customerPayloads[1].stateCode,
        billingAddress: customerPayloads[1].billingAddress,
        email: customerPayloads[1].email,
        phone: customerPayloads[1].phone,
      },
      invoiceDate: daysAgo(60),
      dueDate: daysAgo(30),
      placeOfSupply: "27",
      items: [
        {
          id: uid(),
          description: "Silk Sarees",
          hsn: "5007",
          qty: 15,
          unit: "Nos",
          rate: 4500,
          discountPct: 0,
          gstRate: 5,
        },
        {
          id: uid(),
          description: "Cotton Kurtas",
          hsn: "6205",
          qty: 40,
          unit: "Nos",
          rate: 850,
          discountPct: 10,
          gstRate: 12,
        },
      ],
      paidAmount: 0,
      isExport: false,
      createdAt: daysAgo(60),
      updatedAt: daysAgo(60),
    },
    {
      organizationId,
      customerId: c3,
      number: inv(3),
      status: "Partially Paid",
      buyerSnapshot: {
        name: customerPayloads[2].name,
        gstin: customerPayloads[2].gstin,
        stateCode: customerPayloads[2].stateCode,
        billingAddress: customerPayloads[2].billingAddress,
        email: customerPayloads[2].email,
        phone: customerPayloads[2].phone,
      },
      invoiceDate: daysAgo(20),
      dueDate: daysAhead(10),
      placeOfSupply: "33",
      items: [
        {
          id: uid(),
          description: "Zari Border Sarees",
          hsn: "5007",
          qty: 25,
          unit: "Nos",
          rate: 6800,
          discountPct: 0,
          gstRate: 5,
        },
      ],
      paidAmount: 100000,
      isExport: false,
      createdAt: daysAgo(20),
      updatedAt: daysAgo(5),
    },
    {
      organizationId,
      customerId: c4,
      number: inv(4),
      status: "Sent",
      buyerSnapshot: {
        name: customerPayloads[3].name,
        stateCode: customerPayloads[3].stateCode,
        billingAddress: customerPayloads[3].billingAddress,
        email: customerPayloads[3].email,
        phone: customerPayloads[3].phone,
      },
      invoiceDate: daysAgo(5),
      dueDate: daysAhead(25),
      placeOfSupply: "97",
      items: [
        {
          id: uid(),
          description: "Handwoven Cotton Throws — Export",
          hsn: "6304",
          qty: 200,
          unit: "Nos",
          rate: 950,
          discountPct: 0,
          gstRate: 0,
        },
      ],
      paidAmount: 0,
      isExport: true,
      createdAt: daysAgo(5),
      updatedAt: daysAgo(5),
    },
    {
      organizationId,
      customerId: c1,
      number: inv(5),
      status: "Pending",
      buyerSnapshot: {
        name: customerPayloads[0].name,
        gstin: customerPayloads[0].gstin,
        stateCode: customerPayloads[0].stateCode,
        billingAddress: customerPayloads[0].billingAddress,
        email: customerPayloads[0].email,
        phone: customerPayloads[0].phone,
      },
      invoiceDate: daysAgo(2),
      dueDate: daysAhead(28),
      placeOfSupply: "29",
      items: [
        {
          id: uid(),
          description: "Table Linen — 6 seater",
          hsn: "6302",
          qty: 12,
          unit: "Set",
          rate: 2400,
          discountPct: 0,
          gstRate: 12,
        },
      ],
      paidAmount: 0,
      isExport: false,
      createdAt: daysAgo(2),
      updatedAt: daysAgo(2),
    },
  ];

  await db.collection<InvoiceDoc>(COLLECTIONS.invoices).insertMany(invoices);

  await db.collection(COLLECTIONS.invoiceSequences).insertOne({
    organizationId,
    financialYear: fy,
    lastNumber: 5,
    updatedAt: now,
  });

  console.log("Seed complete:");
  console.log(`  Organization: ${settings.companyName}`);
  console.log("  Demo login: priya@anvaya.in / demo1234");
  console.log(`  Customers: ${customerIds.length}, Invoices: ${invoices.length}`);
}
