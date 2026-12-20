import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRate, handleError, jsonError } from "@/lib/api";
import { examsLeftToday } from "@/lib/auth/quota";
import { assertSessionAccess, requireUser } from "@/lib/auth/service";
import { safeDb } from "@/lib/db";
import { getExaminer } from "@/lib/examiners";
import { createSpeakingPlan, scriptedQuestion, type SpeakingPlan } from "@/lib/content/speaking-bank";
import { planTurn } from "@/lib/exam-machine";
import { generateJson, hasGeminiKey, TurnSchema } from "@/lib/gemini";
import { detectUzbek, heuristicFeedback, offlineReply } from "@/lib/offline";
import { createT } from "@/lib/i18n/translate";
import { langFromRequest, langInfo } from "@/lib/i18n/config";
import { buildExaminerSystemPrompt, buildTurnPrompt, looksNonEnglish } from "@/lib/prompts";
import { applyUzbekPenalty, overallBand, roundHalf } from "@/lib/scoring";
import { STAGES, type CueCard, type TurnFeedback } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CueCardSchema = z.object({
  topic: z.string().max(300),
  bullets: z.array(z.string().max(200)).max(6),
  closing: z.string().max(300),
});

const PlanSchema = z.object({
  part1: z.array(z.object({ topic: z.string().max(100), questions: z.array(z.string().max(300)).max(6) })).max(5),
  cardId: z.string().max(64),
  cueCard: CueCardSchema,
  part3: z.array(z.string().max(300)).max(8),
});

const Body = z.object({
  plan: PlanSchema.nullable().optional(),
  avoidCardIds: z.array(z.string().max(64)).max(50).optional(),
  sessionId: z.string().max(64).nullable().optional(),
  examinerId: z.string().max(64),
  stage: z.enum(STAGES),
  askedInStage: z.number().int().min(0).max(50),
  history: z
    .array(z.object({ role: z.enum(["examiner", "candidate"]), text: z.string().max(5000) }))
    .max(80),
  answer: z.string().max(5000).nullable(),
  cueCard: CueCardSchema.nullable().optional(),
  stt: z
    .object({
      languageDetected: z.string().max(20).optional(),
      uzbekFragments: z.array(z.string().max(100)).max(100).optional(),
      englishRatio: z.number().min(0).max(1).optional(),
      pronunciationBand: z.number().min(0).max(9).optional(),
    })
    .nullable()
    .optional(),
});

const FALLBACK_LINE = "Thank you. Let's continue. Could you tell me a little more about that, in English please?";

// POST /api/exam/turn — imtihon oluvchining keyingi replikasi (faqat inglizcha) + javob bahosi
export async function POST(req: Request) {
  try {
    const user = await requireUser(req);
    const limited = checkRate(req, "turn", undefined, user.id);
    if (limited) return limited;
    const body = Body.parse(await req.json());
    const lang = langFromRequest(req);

    // Avtorizatsiya: mavjud sessiya faqat egasiga; yangi imtihon — kunlik limit bo'yicha
    if (body.sessionId) {
      await assertSessionAccess(body.sessionId, user);
    } else {
      const quota = await examsLeftToday(user);
      if (quota.left === 0) {
        return jsonError(
          `Bugungi bepul imtihonlar limiti (${quota.limit} ta) tugadi. Premium rejimda cheksiz topshirish mumkin.`,
          402,
          { code: "QUOTA_EXCEEDED", quota },
        );
      }
    }
    const examiner = getExaminer(body.examinerId);
    const plan = planTurn(body.stage, body.askedInStage);
    // Har bir imtihon uchun tasodifiy savollar rejasi (boshida yaratiladi, keyin client qaytarib yuboradi)
    const speakingPlan: SpeakingPlan = body.plan ?? createSpeakingPlan(body.avoidCardIds);
    const cueCard: CueCard | null = plan.needsCueCard ? speakingPlan.cueCard : (body.cueCard ?? null);
    const scripted = scriptedQuestion(speakingPlan, body.stage, body.askedInStage, plan.nextStage);
    const instruction = scripted
      ? `${plan.instruction}\nUse this question (rephrase naturally if you like, keep its meaning)${scripted.newTopic ? `, introducing the new topic "${scripted.newTopic}" in a few words` : ""}: "${scripted.question}"`
      : plan.instruction;
    const evaluate = plan.evaluateAnswer && Boolean(body.answer?.trim());

    // O'zbekcha aralashuvni aniqlash: STT natijasi + matnli evristika
    const local = body.answer ? detectUzbek(body.answer) : { fragments: [], ratio: 0, language: "en" as const };
    const fragments = [...new Set([...(body.stt?.uzbekFragments ?? []), ...local.fragments])];
    const mixingRatio = Math.max(
      local.ratio,
      body.stt?.englishRatio !== undefined ? 1 - body.stt.englishRatio : 0,
    );

    let reply: string;
    let feedback: TurnFeedback | null = null;
    let offline = false;

    if (!hasGeminiKey()) {
      offline = true;
      reply = offlineReply(body.stage, body.askedInStage, cueCard, speakingPlan);
      if (evaluate && body.answer) feedback = heuristicFeedback(body.answer, fragments, body.stt?.pronunciationBand, createT(lang));
    } else {
      const system = buildExaminerSystemPrompt(examiner, langInfo(lang).aiName);
      const prompt = buildTurnPrompt({
        stage: body.stage,
        instruction,
        history: body.history,
        answer: body.answer,
        evaluate,
        cueCard: plan.needsCueCard ? cueCard : body.stage === "PART_2_SPEAK" ? cueCard : null,
        stt: body.answer
          ? {
              languageDetected: body.stt?.languageDetected ?? local.language,
              uzbekFragments: fragments,
              pronunciationBand: body.stt?.pronunciationBand,
            }
          : null,
      });

      let out = await generateJson({ system, parts: [{ text: prompt }], schema: TurnSchema, timeoutMs: 30_000 });

      // Qat'iy til qoidasi: inglizcha bo'lmasa bir marta qayta so'raymiz, keyin xavfsiz jumla
      if (looksNonEnglish(out.reply)) {
        out = await generateJson({
          system,
          parts: [{ text: `${prompt}\n\nYOUR PREVIOUS REPLY WAS NOT IN ENGLISH. Rewrite it in ENGLISH ONLY.` }],
          schema: TurnSchema,
        });
        if (looksNonEnglish(out.reply)) out.reply = FALLBACK_LINE;
      }
      reply = out.reply.trim();

      if (evaluate) {
        const f = out.feedback;
        let scores = { fluency: f.fluency, lexical: f.lexical, grammar: f.grammar, pronunciation: f.pronunciation };
        // Audio asosidagi talaffuz bahosi bo'lsa, model bahosi bilan o'rtachalaymiz
        if (body.stt?.pronunciationBand !== undefined) {
          scores.pronunciation = roundHalf((scores.pronunciation + body.stt.pronunciationBand) / 2);
        }
        scores = applyUzbekPenalty(scores, mixingRatio);
        feedback = {
          scores,
          band: overallBand(scores),
          comment: f.comment,
          uzbekMixingNote:
            f.uzbekMixingNote?.trim() ||
            (fragments.length ? `O'zbekcha so'zlar: ${fragments.slice(0, 8).join(", ")} — lug'at boyligi balidan ayirildi.` : null),
        };
      }
    }

    const askedInStage = plan.nextStage === body.stage ? body.askedInStage + 1 : 1;

    // ── Bazaga saqlash (ixtiyoriy) ──
    let sessionId = body.sessionId ?? null;
    if (!sessionId) {
      const created = await safeDb((db) => db.examSession.create({ data: { examinerId: examiner.id, userId: user.id } }));
      sessionId = created?.id ?? null;
    }
    if (sessionId) {
      const sid = sessionId;
      await safeDb((db) =>
        db.examSession.update({
          where: { id: sid },
          data: { stage: plan.nextStage, ...(plan.needsCueCard && cueCard ? { cueCard: JSON.stringify(cueCard) } : {}) },
        }),
      );
      if (body.answer) {
        const lastQuestion = [...body.history].reverse().find((h) => h.role === "examiner")?.text ?? "";
        await safeDb((db) =>
          db.examTurn.create({
            data: {
              sessionId: sid,
              stage: body.stage,
              question: lastQuestion,
              answer: body.answer!,
              languageDetected: body.stt?.languageDetected ?? local.language,
              uzbekMixing: fragments.length > 0,
              feedbackJson: feedback ? JSON.stringify(feedback) : null,
            },
          }),
        );
      }
    }

    return NextResponse.json({
      sessionId,
      plan: speakingPlan,
      reply,
      nextStage: plan.nextStage,
      askedInStage,
      cueCard,
      feedback,
      offline,
      uzbekFragments: fragments,
    });
  } catch (err) {
    return handleError(err);
  }
}
