import { Prisma } from "@prisma/client";

export function mapDatabaseError(error: unknown, fallback = "Unable to complete request. Please try again later.") {
  if (!process.env.DATABASE_URL?.trim()) {
    return "Database is not configured. Add DATABASE_URL to .env.local and run npm run db:push.";
  }

  if (error instanceof Prisma.PrismaClientInitializationError) {
    return "Database connection failed. Check DATABASE_URL on the server.";
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2021") {
      return "Database tables are missing. Run npm run db:push.";
    }
    if (error.code === "ECONNREFUSED" || error.code === "P1001") {
      return "Database connection refused. Check DATABASE_URL and ensure Postgres is reachable.";
    }
  }

  return fallback;
}

export function getDatabaseErrorStatus(error: unknown) {
  if (error instanceof Prisma.PrismaClientInitializationError) {
    return 503;
  }
  return 500;
}
