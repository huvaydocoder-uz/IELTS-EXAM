import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRate, handleError, jsonError } from "@/lib/api";
import { assertSessionAccess, requireUser } from "@/lib/auth/service";
import { safeDb } from "@/lib/db";
import { getExaminer } from "@/lib/examiners";
import { generateJson, hasGeminiKey, ReportSchema } from "@/lib/gemini";
import { detectUzbek } from "@/lib/offline";
import { buildReportPrompt, REPORT_SYSTEM_PROMPT } from "@/lib/prompts";
import { averageScores, normalizeScores, overallBand, roundHalf } from "@/lib/scoring";
import { STAGES, type CriteriaScores, type FinalReport } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const Scores = z.object({
  fluency: z.number(),
  lexical: z.number(),
  grammar: z.number(),
  pronunciation: z.number(),
});

const Body = z.object({
  sessionId: z.string().max(64).nullable().optional(),
  examinerId: z.string().max(64),
  turns: z
    .array(
      z.object({
        stage: z.enum(STAGES),
        question: z.string().max(3000),
        answer: z.string().max(6000),
        languageDetected: z.string().max(20).optional(),
        uzbekFragments: z.array(z.string().max(100)).max(100).optional(),
        scores: Scores.optional(),
      }),
    )
    .min(1)
    .max(40),
});

// POST /api/exam/report — yakuniy hisobot: 4 mezon, umumiy band, har bir javob tahlili, Band 8+ namunalar
export async function POST(req: Request) {
  try {
    const user = await requireUser(req);
    const limited = checkRate(req, "report", 10, user.id);
    if (limited) return limited;
    const body = Body.parse(await req.json());
    if (body.sessionId) await assertSessionAccess(body.sessionId, user);
    const examiner = getExaminer(body.examinerId);
    const turns = body.turns.map((t, index) => {
      const local = detectUzbek(t.answer);
      return { ...t, index, uzbekFragments: [...new Set([...(t.uzbekFragments ?? []), ...local.fragments])] };
    });
    const allFragments = [...new Set(turns.flatMap((t) => t.uzbekFragments))];
    const mixedCount = turns.filter((t) => t.uzbekFragments.length > 0).length;

    let report: FinalReport;

    if (hasGeminiKey()) {
      const out = await generateJson({
        system: `${REPORT_SYSTEM_PROMPT}\nExaminer persona strictness: ${examiner.strictness}.`,
        parts: [{ text: buildReportPrompt(turns) }],
        schema: ReportSchema,
        timeoutMs: 90_000,
        temperature: 0.4,
      });
      const criteria = normalizeScores(out.criteria);
      report = {
        sessionId: body.sessionId ?? null,
        examinerId: examiner.id,
        createdAt: new Date().toISOString(),
        overall: overallBand(criteria),
        criteria,
        criteriaComments: out.criteriaComments,
        uzbekMixing: {
          count: mixedCount,
          fragments: allFragments,
          note: out.uzbekMixingNote || (mixedCount ? "" : "O'zbekcha aralashuv aniqlanmadi. Ajoyib!"),
        },
        strengths: out.strengths,
        improvements: out.improvements,
        answers: turns.map((t) => {
          const a = out.answers.find((x) => x.index === t.index);
          return {
            stage: t.stage,
            question: t.question,
            answer: t.answer,
            analysis: a?.analysis ?? "",
            band: roundHalf(a?.band ?? 0),
            modelAnswer: a?.modelAnswer ?? "",
          };
        }),
      };
    } else {
      // Oflayn rejim: har bir javob bahosining o'rtachasi
      const scored = turns.map((t) => t.scores).filter((s): s is CriteriaScores => Boolean(s));
      const criteria = averageScores(scored) ?? { fluency: 5, lexical: 5, grammar: 5, pronunciation: 5 };
      report = {
        sessionId: body.sessionId ?? null,
        examinerId: examiner.id,
        createdAt: new Date().toISOString(),
        overall: overallBand(criteria),
        criteria,
        criteriaComments: {
          fluency: "Oflayn taxmin: javob uzunligi va bog'lovchilar asosida.",
          lexical: "Oflayn taxmin: so'z xilma-xilligi asosida.",
          grammar: "Oflayn taxmin: murakkab tuzilmalar soni asosida.",
          pronunciation: "Matnli rejimda talaffuz aniq baholanmaydi.",
        },
        uzbekMixing: {
          count: mixedCount,
          fragments: allFragments,
          note: mixedCount ? "O'zbekcha so'zlar lug'at boyligi balini pasaytirdi." : "O'zbekcha aralashuv aniqlanmadi.",
        },
        strengths: ["Imtihonni oxirigacha yakunladingiz."],
        improvements: [
          "To'liq AI tahlili va Band 8+ namunalar uchun GEMINI_API_KEY ni sozlang.",
          "Javoblarni sabab + misol + xulosa tuzilmasida kengaytiring.",
        ],
        answers: turns.map((t) => ({
          stage: t.stage,
          question: t.question,
          answer: t.answer,
          analysis: "Oflayn rejim — batafsil tahlil mavjud emas.",
          band: t.scores ? overallBand(normalizeScores(t.scores)) : 0,
          modelAnswer: "",
        })),
      };
    }

    if (body.sessionId) {
      const sid = body.sessionId;
      const data = {
        overall: report.overall,
        fluency: report.criteria.fluency,
        lexical: report.criteria.lexical,
        grammar: report.criteria.grammar,
        pronunciation: report.criteria.pronunciation,
        reportJson: JSON.stringify(report),
      };
      await safeDb((db) =>
        db.examResult.upsert({ where: { sessionId: sid }, create: { sessionId: sid, ...data }, update: data }),
      );
      await safeDb((db) => db.examSession.update({ where: { id: sid }, data: { stage: "EVALUATION" } }));
    }

    return NextResponse.json(report);
  } catch (err) {
    return handleError(err);
  }
}

// GET /api/exam/report?sessionId=... — saqlangan hisobotni olish
export async function GET(req: Request) {
  try {
    const user = await requireUser(req);
    const id = new URL(req.url).searchParams.get("sessionId");
    if (!id) return jsonError("sessionId kerak", 400);
    // Egasi yoki MANAGER/ADMIN ko'ra oladi
    await assertSessionAccess(id, user, true);
    const row = await safeDb((db) => db.examResult.findUnique({ where: { sessionId: id } }));
    if (!row) return jsonError("Hisobot topilmadi", 404);
    return new NextResponse(row.reportJson, { headers: { "Content-Type": "application/json" } });
  } catch (err) {
    return handleError(err);
  }
}
