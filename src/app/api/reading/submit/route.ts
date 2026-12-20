import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRate, handleError, jsonError } from "@/lib/api";
import { requireUser } from "@/lib/auth/service";
import { getPassage, gradePassage, readingBand, type ReadingPassage } from "@/lib/content/reading-bank";
import { safeDb } from "@/lib/db";

const Body = z.object({
  passageId: z.string().min(1).max(80),
  answers: z.record(z.string().max(10), z.string().max(80)),
});

// POST /api/reading/submit — javoblarni tekshirish, band hisoblash va saqlash
export async function POST(req: Request) {
  try {
    const user = await requireUser(req);
    const limited = checkRate(req, "reading", 20, user.id);
    if (limited) return limited;
    const body = Body.parse(await req.json());

    let passage: ReadingPassage | undefined;
    let attemptId: string | null = null;
    if (body.passageId.startsWith("ai:")) {
      // AI matni: urinish generate paytida yaratilgan, faqat egasi va bir marta topshira oladi
      const row = await safeDb((db) => db.readingAttempt.findUnique({ where: { id: body.passageId.slice(3) } }));
      if (!row || row.userId !== user.id) return jsonError("Matn topilmadi", 404, { code: "NOT_FOUND" });
      if (row.band !== null) return jsonError("Bu matn allaqachon topshirilgan", 409, { code: "ALREADY_SUBMITTED" });
      passage = JSON.parse(row.passageJson ?? "{}") as ReadingPassage;
      attemptId = row.id;
    } else {
      passage = getPassage(body.passageId);
      if (!passage) return jsonError("Matn topilmadi", 404, { code: "NOT_FOUND" });
    }

    const graded = gradePassage(passage, body.answers);
    const band = readingBand(graded.correct, graded.total);
    const data = { correct: graded.correct, total: graded.total, band, answersJson: JSON.stringify(body.answers) };
    if (attemptId) {
      await safeDb((db) => db.readingAttempt.update({ where: { id: attemptId! }, data }));
    } else {
      const row = await safeDb((db) => db.readingAttempt.create({ data: { userId: user.id, passageId: passage!.id, ...data }, select: { id: true } }));
      attemptId = row?.id ?? null;
    }
    return NextResponse.json({ attemptId, band, correct: graded.correct, total: graded.total, results: graded.results });
  } catch (err) {
    return handleError(err);
  }
}
