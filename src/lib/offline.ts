import { createT, type TFunction } from "./i18n/translate";
import { scriptedQuestion, type SpeakingPlan } from "./content/speaking-bank";
import { planTurn } from "./exam-machine";
import { applyUzbekPenalty, overallBand } from "./scoring";
import type { CriteriaScores, CueCard, Stage, TurnFeedback } from "./types";

// GEMINI_API_KEY bo'lmaganda UI'ni sinash uchun oflayn (demo) rejim.
// Savollar oldindan yozilgan, baholash oddiy evristika asosida — taxminiy!

const PART1: string[] = [
  "Let's talk about your hometown. Where are you from, and what do you like about it?",
  "Do you work or are you a student?",
  "What do you usually do in your free time?",
  "How often do you use public transport? Why?",
  "Do you prefer mornings or evenings? Why?",
];
const PART3: string[] = [
  "Why do you think some people find this topic more important than others?",
  "How has this changed compared to your parents' generation?",
  "What role should the government play in this area?",
  "How do you think this will change in the next twenty years?",
];

export function offlineReply(stage: Stage, asked: number, cueCard: CueCard | null, speakingPlan?: SpeakingPlan | null): string {
  const plan = planTurn(stage, asked);
  const scripted = scriptedQuestion(speakingPlan, stage, asked, plan.nextStage);
  if (scripted) {
    if (stage === "PART_2_SPEAK") {
      return `Thank you. We've been talking about your Part 2 topic, and now I'd like to discuss some more general questions related to it. ${scripted.question}`;
    }
    const intro = scripted.newTopic ? `Now let's talk about ${scripted.newTopic.toLowerCase()}. ` : "";
    return `${stage === "PART_1" && asked === 1 ? "Thank you. " : ""}${intro}${scripted.question}`;
  }
  if (stage === "IDLE") {
    return "Good afternoon. I will be your examiner today, and this is the IELTS Speaking test. Could you tell me your full name and where you are from, please?";
  }
  if (plan.nextStage === "PART_1") return `Thank you. ${PART1[(asked - 1) % PART1.length]}`;
  if (plan.nextStage === "PART_2_PREP") {
    return `Thank you. Now, I'm going to give you a topic, and I'd like you to talk about it for one to two minutes. You have one minute to prepare. Your topic is: ${cueCard?.topic ?? "Describe a memorable day."}`;
  }
  if (stage === "PART_2_SPEAK") {
    return `Thank you. We've been talking about your Part 2 topic, and now I'd like to discuss some more general questions related to it. ${PART3[0]}`;
  }
  if (plan.nextStage === "PART_3") return PART3[asked % PART3.length]!;
  return "Thank you. That is the end of the speaking test.";
}

const LINKERS = /\b(however|although|moreover|furthermore|because|therefore|for example|for instance|on the other hand|in addition|whereas|while|actually|personally)\b/gi;
const COMPLEX = /\b(which|who|whose|if|unless|would|had been|have been|being|whereas|since)\b/gi;

export function heuristicFeedback(answer: string, uzbekFragments: string[], pronunciationBand?: number, t: TFunction = createT("uz")): TurnFeedback {
  const words = answer.trim().split(/\s+/).filter(Boolean);
  const n = words.length;
  const unique = new Set(words.map((w) => w.toLowerCase().replace(/[^a-z']/g, ""))).size;
  const ttr = n ? unique / n : 0;
  const linkers = answer.match(LINKERS)?.length ?? 0;
  const complex = answer.match(COMPLEX)?.length ?? 0;
  const fillers = answer.match(/\b(um+|uh+|er+|hmm+)\b/gi)?.length ?? 0;

  const lengthScore = n < 5 ? 3 : n < 15 ? 4.5 : n < 35 ? 5.5 : n < 70 ? 6.5 : 7;
  const scores: CriteriaScores = {
    fluency: lengthScore + Math.min(1, linkers * 0.3) - Math.min(1.5, fillers * 0.3),
    lexical: 4 + ttr * 3 + Math.min(1, n / 100),
    grammar: 4.5 + Math.min(2, complex * 0.4) + (n > 20 ? 0.5 : 0),
    pronunciation: pronunciationBand ?? 5.5,
  };
  const ratio = n ? Math.min(1, uzbekFragments.join(" ").split(/\s+/).filter(Boolean).length / n) : 0;
  const final = applyUzbekPenalty(scores, ratio);
  return {
    scores: final,
    band: overallBand(final),
    comment: n < 15 ? t("off.short") : t("off.ok"),
    uzbekMixingNote: uzbekFragments.length
      ? t("off.mixed", { words: uzbekFragments.slice(0, 6).join(", ") })
      : null,
  };
}

// Oddiy o'zbekcha so'z aniqlagich (matnli rejim va oflayn rejim uchun)
const UZ_WORDS =
  /\b(va|lekin|ammo|chunki|menga|meni|mening|sizga|siz|biz|ular|bu|shu|nima|qanday|qachon|qayer(da|ga)?|yo'q|yaxshi|rahmat|kerak|bor|yo'q|edi|emas|uchun|bilan|juda|ko'p|hamma|endi|keyin|oldin|uyda|maktab|ish(la(yman|dim))?|o'qiyman|yoqadi|qilaman|bo'ladi|degan|xullas|ya'ni|mana)\b/gi;

export function detectUzbek(text: string): { fragments: string[]; ratio: number; language: "en" | "uz" | "mixed" } {
  const words = text.split(/\s+/).filter(Boolean);
  const found = text.match(UZ_WORDS) ?? [];
  const cyr = text.match(/[Ѐ-ӿ]+/g) ?? [];
  const fragments = [...new Set([...found, ...cyr].map((w) => w.toLowerCase()))];
  const ratio = words.length ? Math.min(1, (found.length + cyr.length) / words.length) : 0;
  const language = ratio === 0 ? "en" : ratio > 0.6 ? "uz" : "mixed";
  return { fragments, ratio, language };
}
