import { getDb } from "@/lib/db";
import { isUnlimited, type AuthUser } from "./roles";

// Avtorizatsiya qoidasi: oddiy USER kuniga FREE_EXAMS_PER_DAY ta urinish (Speaking yoki Writing) qila oladi,
// PREMIUM / MANAGER / ADMIN — cheksiz. 0 qiymati limitni o'chiradi.

export function dailyLimit(): number {
  const n = Number(process.env.FREE_EXAMS_PER_DAY ?? 3);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 3;
}

export async function examsLeftToday(user: AuthUser): Promise<{ limit: number | null; used: number; left: number | null }> {
  const limit = dailyLimit();
  if (isUnlimited(user.rights) || limit === 0) return { limit: null, used: 0, left: null };
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  const db = getDb();
  const where = { userId: user.id, createdAt: { gte: since } };
  // Speaking va Writing urinishlari bitta umumiy kunlik limitga kiradi (Reading — cheksiz, AI talab qilmaydi)
  const used = db
    ? (await Promise.all([db.examSession.count({ where }), db.writingAttempt.count({ where })])).reduce((a, b) => a + b, 0)
    : 0;
  return { limit, used, left: Math.max(0, limit - used) };
}
