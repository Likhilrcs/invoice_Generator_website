import { closeDb, connectDb } from "../db/connection.js";
import { ensureCollections, ensureIndexes } from "../db/init-collections.js";
import { seedDemoData } from "../db/seed.js";
import { COLLECTIONS } from "../db/schemas.js";
import { env } from "../config/env.js";

async function main() {
  console.log(`Connecting to MongoDB (database: ${env.dbName})…`);
  const { db } = await connectDb();

  console.log("Creating collections with validators…");
  await ensureCollections(db);

  console.log("Creating indexes…");
  await ensureIndexes(db);

  console.log("Seeding demo data (if empty)…");
  await seedDemoData(db);

  const summary = await Promise.all(
    Object.values(COLLECTIONS).map(async (name) => ({
      name,
      count: await db.collection(name).countDocuments(),
    })),
  );

  console.log("\nDatabase init complete:");
  for (const { name, count } of summary) {
    console.log(`  ${name}: ${count} document(s)`);
  }
}

main()
  .catch((err) => {
    console.error("Database init failed:", err);
    process.exit(1);
  })
  .finally(() => closeDb());
