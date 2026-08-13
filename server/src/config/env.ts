import { config } from "dotenv";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, "../../.env") });

export const env = {
  mongodbUri: process.env.MONGODB_URI ?? "",
  /** Standard (non-SRV) URI — used when Node DNS cannot resolve mongodb+srv. */
  mongodbUriDirect: process.env.MONGODB_URI_DIRECT ?? "",
  dbName: process.env.MONGODB_DB_NAME ?? "bahikhata",
  jwtSecret: process.env.JWT_SECRET ?? "",
  port: Number(process.env.PORT ?? 5000),
  agentServiceUrl: process.env.AGENT_SERVICE_URL ?? "http://localhost:8000",
};

/** Encode password segment when URI contains unescaped @ in credentials. */
export function normalizeMongoUri(uri: string): string {
  if (!uri.startsWith("mongodb")) return uri;

  const schemeEnd = uri.indexOf("://");
  if (schemeEnd === -1) return uri;

  const rest = uri.slice(schemeEnd + 3);
  const atHost = rest.lastIndexOf("@");
  if (atHost === -1) return uri;

  const creds = rest.slice(0, atHost);
  const hostPart = rest.slice(atHost + 1);
  if (!creds.includes(":")) return uri;

  const colon = creds.indexOf(":");
  const user = creds.slice(0, colon);
  const pass = creds.slice(colon + 1);
  if (!pass.includes("@")) return uri;

  const encoded = `${encodeURIComponent(user)}:${encodeURIComponent(pass)}`;
  return `${uri.slice(0, schemeEnd + 3)}${encoded}@${hostPart}`;
}
