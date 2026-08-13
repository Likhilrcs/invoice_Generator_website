import { MongoClient, type Db } from "mongodb";
import { env, normalizeMongoUri } from "../config/env.js";

let client: MongoClient | null = null;

async function connectWithUri(uri: string): Promise<MongoClient> {
  const c = new MongoClient(normalizeMongoUri(uri), {
    connectTimeoutMS: 10000,
    serverSelectionTimeoutMS: 10000,
  });
  await c.connect();
  return c;
}

function toHelpfulMongoError(err: unknown): Error {
  if (!(err instanceof Error)) {
    return new Error("MongoDB connection failed. Check server/.env and MongoDB Atlas Network Access.");
  }

  if (err.message.includes("bad auth") || err.message.includes("Authentication failed")) {
    return new Error("MongoDB authentication failed. Check the username and new password in server/.env.");
  }

  if (err.message.includes("tlsv1 alert internal error")) {
    return new Error(
      "MongoDB Atlas rejected the TLS connection before login. In Atlas, open Network Access and add your current IP address, then retry npm start.",
    );
  }

  if (err.message.includes("querySrv") || err.message.includes("ENOTFOUND") || err.message.includes("queryTxt")) {
    return new Error(
      "MongoDB SRV DNS lookup failed. Check your internet/DNS, or use the standard non-SRV Atlas connection string in MONGODB_URI.",
    );
  }

  return err;
}

export async function connectDb(): Promise<{ client: MongoClient; db: Db }> {
  if (!client) {
    try {
      client = await connectWithUri(env.mongodbUri);
    } catch (err) {
      throw toHelpfulMongoError(err);
    }
  }
  return { client, db: client.db(env.dbName) };
}

export async function closeDb(): Promise<void> {
  if (client) {
    await client.close();
    client = null;
  }
}
