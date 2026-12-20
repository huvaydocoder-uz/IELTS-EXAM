import { z } from "zod";
import { describeChartData, TASK_RULES, type WritingPrompt } from "./content/writing-bank";
import type { TFunction } from "./i18n/translate";
import { roundHalf } from "./scoring";

// IELTS Writing baholash: 4 rasmiy mezon (Task Achievement/Response, Coherence & Cohesion,
// Lexical Resource, Grammatical Range & Accuracy), umumiy band, xatolar tuzatilishi va Band 8+ namuna.

export interface WritingCriteria {
  task: number;
  coherence: number;
  lexical: number;
  grammar: number;
}

export interface WritingCorrection {
  original: string;
  corrected: string;
  explanation: string;
}

export interface WritingReport {
  attemptId: string | null;
  promptId: string;
  task: 1 | 2;
  words: number;
  minWords: number;
  overall: number;
  criteria: WritingCriteria;
  comments: Record<keyof WritingCriteria, string>;
  strengths: string[];
  improvements: string[];
  corrections: WritingCorrection[];
  modelAnswer: string;
  offline: boolean;
  createdAt: string;
}

const band = z.number().min(0).max(9);

export const WritingReportSchema = z.object({
  criteria: z.object({ task: band, coherence: band, lexical: band, grammar: band }),
  comments: z.object({ task: z.string(), coherence: z.string(), lexical: z.string(), grammar: z.string() }),
  strengths: z.array(z.string()),
  improvements: z.array(z.string()),
  corrections: z
    .array(z.object({ original: z.string(), corrected: z.string(), explanation: z.string() }))
    .describe("Up to 8 of the most important errors, quoted exactly from the essay"),
  modelAnswer: z.string().describe("A complete Band 8+ answer to the same task, in English"),
});

export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
}

/** IELTS Writing umumiy bandi: 4 mezon o'rtachasi, 0.5 ga yaxlitlanadi (.25 → .5, .75 → yuqoriga) */
export function writingOverall(c: WritingCriteria): number {
  const avg = (c.task + c.coherence + c.lexical + c.grammar) / 4;
  return roundHalf(Math.floor(avg * 2 + 0.5 + 1e-9) / 2);
}

export function writingSystemPrompt(feedbackLang: string, task: 1 | 2): string {
  const first = task === 1 ? "Task Achievement" : "Task Response";
  return `You are a senior IELTS Academic Writing examiner. Assess the candidate's Writing Task ${task} response strictly, following the public IELTS band descriptors.
- Criteria: "task" = ${first}, "coherence" = Coherence and Cohesion, "lexical" = Lexical Resource, "grammar" = Grammatical Range and Accuracy. Each 0–9 in 0.5 steps.
- Responses under ${TASK_RULES[task].minWords} words must be penalised in "task". Off-topic or memorised text must be penalised heavily.
${task === 1 ? "- Task 1: check for a clear overview, accurate key features and comparisons supported by the data. Opinions are not expected." : "- Task 2: check that every part of the question is answered, the position is clear throughout and ideas are extended and supported."}
- "comments", "strengths", "improvements" and every correction "explanation" must be written IN ${feedbackLang}.
- "corrections": quote the candidate's wording exactly in "original"; give the corrected English in "corrected".
- "modelAnswer": write a complete Band 8+ answer in English (${task === 1 ? "170–200" : "270–320"} words).`;
}

export function writingUserPrompt(p: WritingPrompt, text: string): string {
  const data = p.task === 1 ? `\nCHART TYPE: ${p.type}\nTITLE: ${p.title}\nDATA:\n${describeChartData(p)}` : "";
  return `TASK ${p.task} QUESTION:\n${p.prompt}${data}\n\nCANDIDATE'S RESPONSE (${countWords(text)} words):\n"""${text}"""`;
}

const LINKERS = /\b(however|moreover|furthermore|in addition|therefore|consequently|although|whereas|while|on the other hand|in contrast|overall|in conclusion|for example|for instance|as a result|nevertheless|similarly|firstly|secondly|finally)\b/gi;
const COMPLEX = /\b(which|who|whom|whose|if|unless|because|since|although|though|when|whereas|so that|in order to|despite|having)\b/gi;
const OVERVIEW = /\b(overall|in general|it is clear|it can be seen|the most striking|noticeable)\b/i;
const POSITION = /\b(i (strongly )?(believe|think|agree|disagree)|in my (opinion|view)|this essay|i would argue)\b/i;

/** Gemini kaliti bo'lmaganda taxminiy baho: hajm, paragraflar, bog'lovchilar, so'z xilma-xilligi */
export function offlineWritingReport(p: WritingPrompt, text: string, t: TFunction): Omit<WritingReport, "attemptId" | "createdAt"> {
  const rules = TASK_RULES[p.task];
  const words = countWords(text);
  const tokens = text.toLowerCase().match(/[a-z']+/g) ?? [];
  const unique = new Set(tokens).size;
  const ttr = tokens.length ? unique / tokens.length : 0;
  const paragraphs = text.split(/\n\s*\n/).filter((s) => s.trim()).length;
  const sentences = text.split(/[.!?]+/).filter((s) => s.trim().split(/\s+/).length > 2);
  const avgLen = sentences.length ? words / sentences.length : 0;
  const linkers = text.match(LINKERS)?.length ?? 0;
  const complex = text.match(COMPLEX)?.length ?? 0;
  const lengthRatio = Math.min(1, words / rules.minWords);
  const keyFeature = p.task === 1 ? OVERVIEW.test(text) : POSITION.test(text);

  const criteria: WritingCriteria = {
    task: roundHalf(3 + lengthRatio * 2.5 + (keyFeature ? 1 : 0) + Math.min(0.5, paragraphs * 0.15)),
    coherence: roundHalf(3.5 + Math.min(1.5, paragraphs * 0.4) + Math.min(1.5, linkers * 0.2) - (paragraphs <= 1 ? 1 : 0)),
    lexical: roundHalf(3.5 + ttr * 3 + Math.min(1, words / 300)),
    grammar: roundHalf(4 + Math.min(1.5, complex * 0.12) + (avgLen > 12 && avgLen < 28 ? 0.5 : 0) + lengthRatio * 0.5),
  };
  if (words < rules.minWords * 0.5) criteria.task = Math.min(criteria.task, 4);

  const improvements = [t("wr.off.setKey")];
  if (words < rules.minWords) improvements.unshift(t("wr.off.tooShort", { min: rules.minWords }));
  if (paragraphs <= 1) improvements.push(t("wr.off.paragraphs"));
  if (!keyFeature) improvements.push(t(p.task === 1 ? "wr.off.overview" : "wr.off.position"));
  if (linkers < 4) improvements.push(t("wr.off.linkers"));

  return {
    promptId: p.id,
    task: p.task,
    words,
    minWords: rules.minWords,
    criteria,
    overall: writingOverall(criteria),
    comments: {
      task: t("wr.off.task", { words, min: rules.minWords }),
      coherence: t("wr.off.coherence", { paragraphs, linkers }),
      lexical: t("wr.off.lexical", { percent: Math.round(ttr * 100) }),
      grammar: t("wr.off.grammar", { complex }),
    },
    strengths: words >= rules.minWords ? [t("wr.off.lengthOk")] : [],
    improvements,
    corrections: [],
    modelAnswer: "",
    offline: true,
  };
}
