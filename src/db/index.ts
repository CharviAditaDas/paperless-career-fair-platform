import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

/**
 * A single pooled client is reused across hot reloads and warm serverless
 * invocations. Point DATABASE_URL at a pooled connection string in production
 * (Supabase transaction pooler / Neon pooled endpoint).
 */
const globalForDb = globalThis as unknown as { __pool?: Pool };

const isLocal = /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL ?? "");

const pool =
  globalForDb.__pool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: Number(process.env.DB_POOL_MAX ?? 10),
    // Local databases speak plaintext; every managed provider requires TLS.
    // Certificate verification stays on by default because Neon, Supabase and
    // Railway all present publicly-trusted certificates. Set
    // DB_SSL_INSECURE=true only for a provider using a self-signed cert.
    ssl: isLocal
      ? undefined
      : { rejectUnauthorized: process.env.DB_SSL_INSECURE !== "true" },
  });

if (process.env.NODE_ENV !== "production") globalForDb.__pool = pool;

export const db = drizzle(pool, { schema });
export { schema };
