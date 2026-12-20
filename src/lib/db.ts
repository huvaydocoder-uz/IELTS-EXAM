import { PrismaClient } from "@prisma/client";

// Prisma singleton. Baza sozlanmagan bo'lsa ilova baribir ishlaydi (saqlash o'tkazib yuboriladi).
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export function getDb(): PrismaClient | null {
  if (!process.env.DATABASE_URL) return null;
  // Vercel Postgres (Neon) ikkala o'zgaruvchini beradi; boshqa joyda pooled ulanish yetarli
  process.env.DATABASE_URL_UNPOOLED ??= process.env.DATABASE_URL;
  try {
    globalForPrisma.prisma ??= new PrismaClient({ log: ["error"] });
    return globalForPrisma.prisma;
  } catch {
    return null;
  }
}

/** Bazaga yozishni xavfsiz bajarish: xato bo'lsa null qaytaradi va asosiy oqimni to'xtatmaydi */
export async function safeDb<T>(fn: (db: PrismaClient) => Promise<T>): Promise<T | null> {
  const db = getDb();
  if (!db) return null;
  try {
    return await fn(db);
  } catch (err) {
    console.warn("[db] o'tkazib yuborildi:", (err as Error).message);
    return null;
  }
}
