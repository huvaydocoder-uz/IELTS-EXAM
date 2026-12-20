import { NextResponse } from "next/server";
import { handleError } from "@/lib/api";
import { getDb } from "@/lib/db";
import { requireUser } from "@/lib/auth/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/manager/stats — barcha foydalanuvchilar natijalari (MANAGER yoki ADMIN)
export async function GET(req: Request) {
  try {
    await requireUser(req, ["MANAGER"]);
    const db = getDb()!;
    const [users, sessions, writing, reading, results] = await Promise.all([
      db.user.count(),
      db.examSession.count(),
      db.writingAttempt.count(),
      db.readingAttempt.count({ where: { band: { not: null } } }),
      db.examResult.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        include: { session: { select: { examinerId: true, user: { select: { email: true, name: true } } } } },
      }),
    ]);
    const avg = (k: "overall" | "fluency" | "lexical" | "grammar" | "pronunciation") =>
      results.length ? Math.round((results.reduce((s, r) => s + r[k], 0) / results.length) * 10) / 10 : null;
    return NextResponse.json({
      totals: { users, sessions, completed: results.length, writing, reading },
      averages: {
        overall: avg("overall"),
        fluency: avg("fluency"),
        lexical: avg("lexical"),
        grammar: avg("grammar"),
        pronunciation: avg("pronunciation"),
      },
      recent: results.map((r) => ({
        id: r.id,
        sessionId: r.sessionId,
        createdAt: r.createdAt,
        overall: r.overall,
        fluency: r.fluency,
        lexical: r.lexical,
        grammar: r.grammar,
        pronunciation: r.pronunciation,
        examinerId: r.session.examinerId,
        user: r.session.user ? { email: r.session.user.email, name: r.session.user.name } : null,
      })),
    });
  } catch (err) {
    return handleError(err);
  }
}
