import { PrismaClient } from "@prisma/client";

const g = globalThis as unknown as { __betiqPrisma?: PrismaClient };

function getClient(): PrismaClient {
  if (!g.__betiqPrisma) {
    if (!process.env.DATABASE_URL) {
      throw new Error(
        "DATABASE_URL is not set. Copy .env.example to .env and configure PostgreSQL (docker compose up -d)."
      );
    }
    g.__betiqPrisma = new PrismaClient({
      log:
        process.env.NODE_ENV === "development"
          ? ["warn", "error"]
          : ["error"],
    });
  }
  return g.__betiqPrisma;
}

/**
 * Lazy proxy so that importing this module during `next build`
 * never instantiates a client or touches the database.
 */
export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getClient() as unknown as Record<
      string | symbol,
      unknown
    >;
    const value = client[prop];
    return typeof value === "function" ? value.bind(client) : value;
  },
});
