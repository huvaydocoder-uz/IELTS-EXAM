import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRate, handleError } from "@/lib/api";
import { requireUser } from "@/lib/auth/service";
import { getExaminer } from "@/lib/examiners";
import { hasGeminiKey, MODELS, pcmToWav, synthesizeSpeech } from "@/lib/gemini";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({
  text: z.string().min(1).max(1500),
  examinerId: z.string().max(64),
});

// POST /api/tts — WAV audio qaytaradi.
// Sozlanmagan yoki xato bo'lsa { fallback: true } — client brauzer speechSynthesis'ga o'tadi.
export async function POST(req: Request) {
  let userId: string;
  try {
    userId = (await requireUser(req)).id;
  } catch (err) {
    return handleError(err);
  }
  const limited = checkRate(req, "tts", 60, userId);
  if (limited) return limited;

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "So'rov noto'g'ri" }, { status: 400 });

  if (!hasGeminiKey() || !MODELS.tts) {
    return NextResponse.json({ fallback: true, reason: "TTS sozlanmagan" }, { status: 501 });
  }

  try {
    const examiner = getExaminer(parsed.data.examinerId);
    const { pcm, sampleRate, mime } = await synthesizeSpeech(
      parsed.data.text,
      examiner.voiceConfig.geminiVoice,
      examiner.voiceConfig.styleHint,
    );
    const body = mime.includes("wav") ? pcm : pcmToWav(pcm, sampleRate);
    return new NextResponse(new Uint8Array(body), {
      headers: { "Content-Type": "audio/wav", "Cache-Control": "private, max-age=3600" },
    });
  } catch (err) {
    console.warn("[tts] zaxiraga o'tildi:", (err as Error).message);
    return NextResponse.json({ fallback: true, reason: "TTS xatosi" }, { status: 502 });
  }
}
