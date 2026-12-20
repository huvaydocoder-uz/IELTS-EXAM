import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

// ── Gemini mijozi: qayta urinishlar, taym-autlar va tuzilgan JSON sxemalar ──

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

export class UpstreamError extends Error {
  constructor(
    message: string,
    public status = 502,
  ) {
    super(message);
    this.name = "UpstreamError";
  }
}

export const MODELS = {
  text: process.env.GEMINI_MODEL || "gemini-flash-latest",
  stt: process.env.GEMINI_STT_MODEL || process.env.GEMINI_MODEL || "gemini-flash-latest",
  tts: process.env.GEMINI_TTS_MODEL ?? "gemini-2.5-flash-preview-tts",
};

let client: GoogleGenAI | null = null;

export function hasGeminiKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

export function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new ConfigError("GEMINI_API_KEY sozlanmagan (.env faylini tekshiring).");
  client ??= new GoogleGenAI({ apiKey });
  return client;
}

export async function withTimeout<T>(p: Promise<T>, ms: number, label = "Gemini"): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new UpstreamError(`${label}: ${ms} ms ichida javob kelmadi`, 504)), ms);
  });
  try {
    return await Promise.race([p, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

function isRetryable(err: unknown): boolean {
  if (err instanceof ConfigError) return false;
  if (err instanceof z.ZodError) return true; // noto'g'ri JSON — qayta so'raymiz
  const msg = String((err as { message?: string })?.message ?? err);
  const status = (err as { status?: number })?.status;
  if (status && [408, 429, 500, 502, 503, 504].includes(status)) return true;
  return /timeout|ECONNRESET|ETIMEDOUT|fetch failed|429|503|UNAVAILABLE|RESOURCE_EXHAUSTED|JSON/i.test(msg);
}

export async function withRetry<T>(
  fn: (attempt: number) => Promise<T>,
  { retries = 2, baseDelayMs = 600 }: { retries?: number; baseDelayMs?: number } = {},
): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn(attempt);
    } catch (err) {
      lastErr = err;
      if (attempt === retries || !isRetryable(err)) break;
      const delay = baseDelayMs * 2 ** attempt + Math.random() * 200;
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  if (lastErr instanceof ConfigError || lastErr instanceof UpstreamError) throw lastErr;
  throw new UpstreamError(
    `Gemini xatosi: ${String((lastErr as { message?: string })?.message ?? lastErr).slice(0, 300)}`,
  );
}

/** zod → Gemini uchun soddalashtirilgan JSON Schema */
function toGeminiSchema(schema: z.ZodType): Record<string, unknown> {
  const json = z.toJSONSchema(schema) as Record<string, unknown>;
  const clean = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(clean);
    if (node && typeof node === "object") {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(node)) {
        if (k === "$schema" || k === "additionalProperties") continue;
        out[k] = clean(v);
      }
      return out;
    }
    return node;
  };
  return clean(json) as Record<string, unknown>;
}

type Part = { text: string } | { inlineData: { data: string; mimeType: string } };

export async function generateJson<S extends z.ZodType>(opts: {
  model?: string;
  system: string;
  parts: Part[];
  schema: S;
  timeoutMs?: number;
  temperature?: number;
  retries?: number;
}): Promise<z.infer<S>> {
  const ai = getClient();
  const responseJsonSchema = toGeminiSchema(opts.schema);
  return withRetry(
    async () => {
      const res = await withTimeout(
        ai.models.generateContent({
          model: opts.model ?? MODELS.text,
          contents: [{ role: "user", parts: opts.parts }],
          config: {
            systemInstruction: opts.system,
            responseMimeType: "application/json",
            responseJsonSchema,
            temperature: opts.temperature ?? 0.6,
          },
        }),
        opts.timeoutMs ?? 30_000,
      );
      const text = res.text ?? "";
      const cleaned = text.replace(/^```(?:json)?\s*|\s*```$/g, "").trim();
      return opts.schema.parse(JSON.parse(cleaned));
    },
    { retries: opts.retries ?? 2 },
  );
}

// ── Sxemalar ──

const band = z.number().min(0).max(9);

export const TranscriptionSchema = z.object({
  rawTranscript: z.string().describe("Verbatim transcript exactly as spoken, keeping Uzbek words as spoken (Latin script)."),
  languageDetected: z.enum(["en", "uz", "mixed", "other", "silence"]),
  uzbekFragments: z.array(z.string()).describe("Every Uzbek (or Russian) word/phrase found in the speech."),
  englishRatio: z.number().min(0).max(1).describe("Share of words that are English, 0..1"),
  pronunciationBand: band.describe("IELTS pronunciation band estimate from the audio, 0-9 in 0.5 steps"),
  pronunciationNotes: z.string().describe("One short sentence in Uzbek about pronunciation issues."),
});
export type Transcription = z.infer<typeof TranscriptionSchema>;

export const TurnSchema = z.object({
  reply: z.string().describe("The examiner's next spoken line. ENGLISH ONLY."),
  feedback: z.object({
    fluency: band,
    lexical: band,
    grammar: band,
    pronunciation: band,
    comment: z.string().describe("1-2 sentence analysis of the candidate's last answer, in Uzbek."),
    uzbekMixingNote: z.string().describe("Uzbek-language note about Uzbek words used, or empty string if none."),
  }),
});
export type TurnOutput = z.infer<typeof TurnSchema>;

export const ReportSchema = z.object({
  criteria: z.object({ fluency: band, lexical: band, grammar: band, pronunciation: band }),
  criteriaComments: z.object({
    fluency: z.string(),
    lexical: z.string(),
    grammar: z.string(),
    pronunciation: z.string(),
  }),
  uzbekMixingNote: z.string(),
  strengths: z.array(z.string()),
  improvements: z.array(z.string()),
  answers: z.array(
    z.object({
      index: z.number().int(),
      analysis: z.string().describe("Short analysis in Uzbek"),
      band,
      modelAnswer: z.string().describe("A Band 8+ model answer in natural English"),
    }),
  ),
});
export type ReportOutput = z.infer<typeof ReportSchema>;

// ── TTS ──

export async function synthesizeSpeech(text: string, voiceName: string, styleHint: string) {
  if (!MODELS.tts) throw new ConfigError("GEMINI_TTS_MODEL bo'sh — brauzer zaxirasi ishlatiladi.");
  const ai = getClient();
  return withRetry(
    async () => {
      const res = await withTimeout(
        ai.models.generateContent({
          model: MODELS.tts,
          contents: [{ role: "user", parts: [{ text: `${styleHint}: ${text}` }] }],
          config: {
            responseModalities: ["AUDIO"],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } },
          },
        }),
        30_000,
        "Gemini TTS",
      );
      const part = res.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
      const data = part?.inlineData?.data;
      if (!data) throw new UpstreamError("TTS audio qaytarmadi");
      const mime = part?.inlineData?.mimeType ?? "audio/L16;rate=24000";
      const rate = Number(/rate=(\d+)/.exec(mime)?.[1] ?? 24000);
      return { pcm: Buffer.from(data, "base64"), sampleRate: rate, mime };
    },
    { retries: 1 },
  );
}

/** 16-bit mono PCM → WAV */
export function pcmToWav(pcm: Buffer, sampleRate = 24000, channels = 1, bitsPerSample = 16): Buffer {
  const header = Buffer.alloc(44);
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE((channels * bitsPerSample) / 8, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}
