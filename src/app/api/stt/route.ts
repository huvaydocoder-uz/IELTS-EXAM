import { NextResponse } from "next/server";
import { checkRate, handleError, jsonError } from "@/lib/api";
import { requireUser } from "@/lib/auth/service";
import { generateJson, MODELS, TranscriptionSchema } from "@/lib/gemini";
import { STT_SYSTEM_PROMPT } from "@/lib/prompts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = Number(process.env.MAX_AUDIO_MB ?? 10) * 1024 * 1024;
const ALLOWED = /^(audio\/(webm|ogg|mp4|mpeg|mp3|wav|x-wav|aac|flac|m4a)|video\/webm)$/;

// POST /api/stt — multipart/form-data, maydon: "audio"
// Javob: { rawTranscript, languageDetected, uzbekMixing, uzbekFragments, pronunciationBand, latencyMs, ... }
export async function POST(req: Request) {
  try {
    const user = await requireUser(req);
    const limited = checkRate(req, "stt", undefined, user.id);
    if (limited) return limited;

    const len = Number(req.headers.get("content-length") ?? 0);
    if (len > MAX_BYTES + 64 * 1024) return jsonError("Audio fayl juda katta", 413);

    const form = await req.formData();
    const file = form.get("audio");
    if (!(file instanceof Blob)) return jsonError("'audio' maydoni topilmadi", 400);
    if (file.size === 0) return jsonError("Audio bo'sh", 400);
    if (file.size > MAX_BYTES) {
      return jsonError(`Audio ${MAX_BYTES / 1024 / 1024} MB dan oshmasligi kerak`, 413);
    }

    const mimeType = (file.type || "audio/webm").split(";")[0]!.trim().replace("video/webm", "audio/webm");
    if (!ALLOWED.test(mimeType)) return jsonError(`Qo'llab-quvvatlanmaydigan format: ${mimeType}`, 415);

    const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    const started = Date.now();
    const result = await generateJson({
      model: MODELS.stt,
      system: STT_SYSTEM_PROMPT,
      schema: TranscriptionSchema,
      temperature: 0,
      timeoutMs: 45_000,
      parts: [
        { text: "Transcribe this IELTS Speaking answer and analyse it." },
        { inlineData: { data: base64, mimeType } },
      ],
    });

    return NextResponse.json({
      ...result,
      uzbekMixing:
        result.uzbekFragments.length > 0 ||
        result.languageDetected === "uz" ||
        result.languageDetected === "mixed",
      latencyMs: Date.now() - started,
      model: MODELS.stt,
    });
  } catch (err) {
    return handleError(err);
  }
}
