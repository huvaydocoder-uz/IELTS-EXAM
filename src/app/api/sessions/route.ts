import { NextResponse } from "next/server";
import { checkRate, handleError } from "@/lib/api";
import { requireUser } from "@/lib/auth/service";
import { safeDb } from "@/lib/db";
import { hasGeminiKey, MODELS } from "@/lib/gemini";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/sessions — bazadagi oxirgi sessiyalar + server holati (kalit sozlanganmi)
export async function GET(req: Request) {
  let userId: string;
  try {
    userId = (await requireUser(req)).id;
  } catch (err) {
    return handleError(err);
  }
  const limited = checkRate(req, "sessions", 60, userId);
  if (limited) return limited;

  // Faqat joriy foydalanuvchining sessiyalari
  const sessions = await safeDb((db) =>
    db.examSession.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 30,
      include: { result: { select: { overall: true } }, _count: { select: { turns: true } } },
    }),
  );

  return NextResponse.json({
    status: {
      gemini: hasGeminiKey(),
      ttsModel: MODELS.tts || null,
      sttModel: MODELS.stt,
      database: sessions !== null,
    },
    sessions: (sessions ?? []).map((s) => ({
      id: s.id,
      examinerId: s.examinerId,
      stage: s.stage,
      createdAt: s.createdAt,
      overall: s.result?.overall ?? null,
      turns: s._count.turns,
    })),
  });
}
