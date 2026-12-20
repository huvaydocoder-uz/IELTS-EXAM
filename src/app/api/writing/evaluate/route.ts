import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRate, handleError, jsonError } from "@/lib/api";
import { examsLeftToday } from "@/lib/auth/quota";
import { requireUser } from "@/lib/auth/service";
import { getWritingPrompt, TASK_RULES } from "@/lib/content/writing-bank";
import { safeDb } from "@/lib/db";
import { generateJson, hasGeminiKey } from "@/lib/gemini";
import { langFromRequest, langInfo } from "@/lib/i18n/config";
import { createT } from "@/lib/i18n/translate";
import { roundHalf } from "@/lib/scoring";
import {
  countWords,
  offlineWritingReport,
  writingOverall,
  WritingReportSchema,
  writingSystemPrompt,
  writingUserPrompt,
  type WritingReport,
} from "@/lib/writing";

export const runtime = "nodejs";
export const maxDuration = 120;

const Body = z.object({
  promptId: z.string().min(1).max(80),
  text: z.string().max(12_000),
});

// POST /api/writing/evaluate — Task 1 / Task 2 javobini baholash va saqlash
export async function POST(req: Request) {
  try {
    const user = await requireUser(req);
    const limited = checkRate(req, "writing", 10, user.id);
    if (limited) return limited;
    const body = Body.parse(await req.json());
    const lang = langFromRequest(req);
    const t = createT(lang);

    const prompt = getWritingPrompt(body.promptId);
    if (!prompt) return jsonError("Topshiriq topilmadi", 404, { code: "NOT_FOUND" });
    const words = countWords(body.text);
    if (words < 20) return jsonError("Javob juda qisqa", 400, { code: "TOO_SHORT" });

    const quota = await examsLeftToday(user);
    if (quota.left === 0) {
      return jsonError(`Bugungi bepul limit (${quota.limit} ta) tugadi.`, 402, { code: "QUOTA_EXCEEDED", quota });
    }

    let result: Omit<WritingReport, "attemptId" | "createdAt">;
    if (hasGeminiKey()) {
      const out = await generateJson({
        system: writingSystemPrompt(langInfo(lang).aiName, prompt.task),
        parts: [{ text: writingUserPrompt(prompt, body.text) }],
        schema: WritingReportSchema,
        timeoutMs: 90_000,
        temperature: 0.3,
      });
      const criteria = {
        task: roundHalf(out.criteria.task),
        coherence: roundHalf(out.criteria.coherence),
        lexical: roundHalf(out.criteria.lexical),
        grammar: roundHalf(out.criteria.grammar),
      };
      result = {
        promptId: prompt.id,
        task: prompt.task,
        words,
        minWords: TASK_RULES[prompt.task].minWords,
        criteria,
        overall: writingOverall(criteria),
        comments: out.comments,
        strengths: out.strengths.slice(0, 6),
        improvements: out.improvements.slice(0, 6),
        corrections: out.corrections.slice(0, 8),
        modelAnswer: out.modelAnswer,
        offline: false,
      };
    } else {
      result = offlineWritingReport(prompt, body.text, t);
    }

    const createdAt = new Date().toISOString();
    const saved = await safeDb((db) =>
      db.writingAttempt.create({
        data: {
          userId: user.id,
          task: prompt.task,
          promptId: prompt.id,
          text: body.text,
          words,
          band: result.overall,
          reportJson: JSON.stringify(result),
        },
        select: { id: true },
      }),
    );

    const report: WritingReport = { ...result, attemptId: saved?.id ?? null, createdAt };
    return NextResponse.json({ report });
  } catch (err) {
    return handleError(err);
  }
}
