import { NextResponse } from "next/server";
import { checkRate, handleError, jsonError } from "@/lib/api";
import { requireUser } from "@/lib/auth/service";
import { publicPassage } from "@/lib/content/reading-bank";
import { safeDb } from "@/lib/db";
import { generateJson, hasGeminiKey } from "@/lib/gemini";
import { GeneratedPassageSchema, READING_SYSTEM_PROMPT, READING_TOPICS, toPassage } from "@/lib/reading-ai";

export const runtime = "nodejs";
export const maxDuration = 120;

// POST /api/reading/generate — Premium: AI yangi matn yaratadi; javoblar faqat bazada saqlanadi
export async function POST(req: Request) {
  try {
    const user = await requireUser(req, ["PREMIUM", "MANAGER"]);
    const limited = checkRate(req, "reading-ai", 6, user.id);
    if (limited) return limited;
    if (!hasGeminiKey()) return jsonError("GEMINI_API_KEY sozlanmagan", 503, { code: "NOT_CONFIGURED" });

    const topic = READING_TOPICS[Math.floor(Math.random() * READING_TOPICS.length)];
    const out = await generateJson({
      system: READING_SYSTEM_PROMPT,
      parts: [{ text: `Write a new passage about: ${topic}.` }],
      schema: GeneratedPassageSchema,
      timeoutMs: 90_000,
      temperature: 0.9,
    });

    const row = await safeDb((db) =>
      db.readingAttempt.create({ data: { userId: user.id, passageId: "ai", passageJson: "{}" }, select: { id: true } }),
    );
    if (!row) return jsonError("Ma'lumotlar bazasi ulanmagan", 503, { code: "NO_DATABASE" });
    const passage = toPassage(`ai:${row.id}`, out);
    await safeDb((db) => db.readingAttempt.update({ where: { id: row.id }, data: { passageId: passage.id, passageJson: JSON.stringify(passage) } }));
    return NextResponse.json({ passage: publicPassage(passage) });
  } catch (err) {
    return handleError(err);
  }
}
