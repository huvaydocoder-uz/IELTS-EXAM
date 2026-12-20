import type { CriteriaScores } from "./types";

/** 0–9 oralig'ida 0.5 qadamga yaxlitlash */
export function roundHalf(n: number): number {
  if (!Number.isFinite(n)) return 0;
  const clamped = Math.min(9, Math.max(0, n));
  return Math.round(clamped * 2) / 2;
}

/**
 * IELTS umumiy band qoidasi: 4 mezon o'rtachasi;
 * .25 → .5 ga, .75 → keyingi butun songa ko'tariladi.
 */
export function overallBand(s: CriteriaScores): number {
  const avg = (s.fluency + s.lexical + s.grammar + s.pronunciation) / 4;
  const floor = Math.floor(avg);
  const frac = avg - floor;
  const result = frac < 0.25 ? floor : frac < 0.75 ? floor + 0.5 : floor + 1;
  return roundHalf(result);
}

export function normalizeScores(s: CriteriaScores): CriteriaScores {
  return {
    fluency: roundHalf(s.fluency),
    lexical: roundHalf(s.lexical),
    grammar: roundHalf(s.grammar),
    pronunciation: roundHalf(s.pronunciation),
  };
}

/** O'zbekcha aralashuv uchun jarima (lug'at boyligi va ravonlikdan) */
export function applyUzbekPenalty(s: CriteriaScores, mixingRatio: number): CriteriaScores {
  if (mixingRatio <= 0) return normalizeScores(s);
  const penalty = mixingRatio >= 0.5 ? 2 : mixingRatio >= 0.2 ? 1 : 0.5;
  return normalizeScores({
    ...s,
    lexical: s.lexical - penalty,
    fluency: s.fluency - penalty / 2,
  });
}

/** O'rtacha mezonlar (bir nechta javob bo'yicha) */
export function averageScores(list: CriteriaScores[]): CriteriaScores | null {
  if (list.length === 0) return null;
  const sum = list.reduce(
    (a, s) => ({
      fluency: a.fluency + s.fluency,
      lexical: a.lexical + s.lexical,
      grammar: a.grammar + s.grammar,
      pronunciation: a.pronunciation + s.pronunciation,
    }),
    { fluency: 0, lexical: 0, grammar: 0, pronunciation: 0 },
  );
  const n = list.length;
  return normalizeScores({
    fluency: sum.fluency / n,
    lexical: sum.lexical / n,
    grammar: sum.grammar / n,
    pronunciation: sum.pronunciation / n,
  });
}

export const CRITERIA: { key: keyof CriteriaScores; uz: string; en: string; hint: string }[] = [
  {
    key: "fluency",
    uz: "Ravonlik va bog'liqlik",
    en: "Fluency and Coherence",
    hint: "To'xtamasdan, mantiqiy ketma-ketlikda gapirish, bog'lovchilardan foydalanish.",
  },
  {
    key: "lexical",
    uz: "Lug'at boyligi",
    en: "Lexical Resource",
    hint: "So'z xilma-xilligi, iboralar, aniq so'z tanlash. O'zbekcha so'zlar ballni pasaytiradi.",
  },
  {
    key: "grammar",
    uz: "Grammatika xilma-xilligi va aniqligi",
    en: "Grammatical Range and Accuracy",
    hint: "Murakkab gaplar, turli zamonlar va xatosiz tuzilmalar.",
  },
  {
    key: "pronunciation",
    uz: "Talaffuz",
    en: "Pronunciation",
    hint: "Aniq tovushlar, urg'u, intonatsiya va tushunarlilik.",
  },
];

export const BAND_DESCRIPTORS: { band: number; uz: string }[] = [
  { band: 9, uz: "Mukammal — to'liq ravon va aniq." },
  { band: 8, uz: "Juda yaxshi — kamdan-kam xatolar." },
  { band: 7, uz: "Yaxshi — murakkab tilni samarali ishlatadi." },
  { band: 6, uz: "Malakali — xatolar bor, lekin tushunarli." },
  { band: 5, uz: "O'rtacha — oddiy mavzularda gapira oladi." },
  { band: 4, uz: "Cheklangan — tez-tez tushunmovchilik." },
];

export function bandLabel(band: number): string {
  return BAND_DESCRIPTORS.find((x) => band >= x.band)?.uz ?? "Boshlang'ich daraja.";
}

/** Band tavsifi uchun tarjima kaliti */
export function bandKey(band: number): "band.9" | "band.8" | "band.7" | "band.6" | "band.5" | "band.4" | "band.low" {
  const b = BAND_DESCRIPTORS.find((x) => band >= x.band)?.band;
  return b ? (`band.${b}` as "band.9") : "band.low";
}
