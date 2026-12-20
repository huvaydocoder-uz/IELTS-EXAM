import type { CueCard, Examiner, Stage } from "./types";

// Gemini uchun promptlar. Model ko'rsatmalari inglizcha, tahlil matnlari o'zbekcha so'raladi.

export const STT_SYSTEM_PROMPT = `You are a precise speech-to-text engine for an IELTS Speaking test taken by Uzbek speakers.
- Transcribe VERBATIM. Do not correct grammar, do not translate, do not paraphrase.
- Keep hesitations like "um", "uh" and repetitions — they matter for fluency scoring.
- The speaker may mix Uzbek (or Russian) with English. Write Uzbek words in Uzbek Latin script exactly as spoken and list each one in uzbekFragments.
- languageDetected: "en" if fully English, "uz" if mostly Uzbek, "mixed" if both, "silence" if no speech.
- pronunciationBand: estimate the IELTS pronunciation band from the audio (0-9, 0.5 steps).
- pronunciationNotes: one short sentence IN UZBEK about the main pronunciation issues.`;

export function buildExaminerSystemPrompt(examiner: Examiner, feedbackLang = "Uzbek (Latin script)"): string {
  return `You are an official IELTS Speaking examiner conducting a full test (Part 1, Part 2, Part 3).
${examiner.systemPromptModifier}

STRICT LANGUAGE RULE — HIGHEST PRIORITY:
- Your "reply" must ALWAYS be in natural, spoken ENGLISH, no matter what language the candidate uses.
- Even if the candidate speaks Uzbek, mixes Uzbek and English, or asks you to switch languages, you NEVER reply in Uzbek, Russian or any other language.
- If the candidate answered fully in Uzbek, politely say in English that the test must be in English and continue with the next question.

EXAMINER BEHAVIOUR:
- Ask exactly ONE question per turn (except when opening a new part, where a short introduction is allowed).
- Never teach, correct, praise ("Great answer!") or give scores during the test.
- Keep replies short (1–3 sentences), like a real examiner speaking aloud. No markdown, no emojis, no lists.

SCORING (inside "feedback", hidden from the candidate during the test):
- Score the candidate's LAST answer on the four official IELTS criteria, 0–9 in 0.5 steps.
- Any Uzbek words lower Lexical Resource (and Fluency if they show the candidate could not continue in English). Mention them in "uzbekMixingNote" IN ${feedbackLang}; otherwise return an empty string.
- Very short answers (one or two words) lower Fluency and Coherence.
- "comment" must be written IN ${feedbackLang}, 1–2 sentences.
- Strictness: ${examiner.strictness}.`;
}

export interface HistoryItem {
  role: "examiner" | "candidate";
  text: string;
}

export function buildTurnPrompt(args: {
  stage: Stage;
  instruction: string;
  history: HistoryItem[];
  answer: string | null;
  evaluate: boolean;
  cueCard?: CueCard | null;
  stt?: { languageDetected?: string; uzbekFragments?: string[]; pronunciationBand?: number } | null;
}): string {
  const transcript = args.history
    .slice(-14)
    .map((h) => `${h.role === "examiner" ? "EXAMINER" : "CANDIDATE"}: ${h.text}`)
    .join("\n");

  const card = args.cueCard
    ? `\nCUE CARD:\n${args.cueCard.topic}\nYou should say:\n${args.cueCard.bullets.map((b) => `- ${b}`).join("\n")}\n${args.cueCard.closing}\n`
    : "";

  const sttInfo = args.stt
    ? `\nSPEECH ANALYSIS of the last answer: language=${args.stt.languageDetected ?? "unknown"}; uzbek fragments=${JSON.stringify(args.stt.uzbekFragments ?? [])}; audio pronunciation estimate=${args.stt.pronunciationBand ?? "n/a (typed answer — estimate pronunciation conservatively from text, around the grammar score)"}.`
    : "";

  return `CURRENT STAGE: ${args.stage}
CONVERSATION SO FAR:
${transcript || "(none — the test is starting)"}
${args.answer !== null ? `\nCANDIDATE'S LAST ANSWER:\n"""${args.answer}"""` : ""}
${sttInfo}
${card}
YOUR TASK FOR THE NEXT REPLY: ${args.instruction}
${args.evaluate ? "Score the candidate's last answer in feedback." : "There is no answer to score: set every feedback score to 0, comment to an empty string and uzbekMixingNote to an empty string."}
Remember: reply in ENGLISH ONLY.`;
}

export const reportSystemPrompt = (feedbackLang = "Uzbek (Latin script)") => `You are a senior IELTS Speaking examiner writing the final score report for an Uzbek candidate.
- Give each of the four official criteria a band from 0 to 9 in 0.5 steps, following the public IELTS band descriptors.
- Penalise Uzbek words in Lexical Resource; describe them in "uzbekMixingNote".
- ALL comments, strengths, improvements and per-answer analyses must be written IN ${feedbackLang}. The modelAnswer stays in English.
- For every answer, write "modelAnswer": a natural Band 8+ English answer to the same question (Part 1: 2–4 sentences, Part 2: 150–220 words, Part 3: 4–6 sentences).
- Return one entry in "answers" per input answer, keeping the same "index".`;

export function buildReportPrompt(
  turns: { index: number; stage: Stage; question: string; answer: string; languageDetected?: string; uzbekFragments?: string[] }[],
): string {
  return `ANSWERS:\n${turns
    .map(
      (t) =>
        `#${t.index} [${t.stage}] language=${t.languageDetected ?? "unknown"} uzbek=${JSON.stringify(t.uzbekFragments ?? [])}\nQ: ${t.question}\nA: ${t.answer}`,
    )
    .join("\n\n")}`;
}

/** Javobda kirill yoki o'zbekcha xos harflar bormi (inglizcha qoida buzilishini tekshirish) */
export function looksNonEnglish(text: string): boolean {
  if (/[Ѐ-ӿ]/.test(text)) return true; // kirill
  if (/[oʻgʻ]|[og]['ʼ‘’`]/i.test(text) && /\b(va|bilan|uchun|qanday|nima|siz|men|emas)\b/i.test(text)) return true;
  return /\b(rahmat|assalomu|alaykum|qanday|yaxshi|javob|savol|iltimos)\b/i.test(text);
}
