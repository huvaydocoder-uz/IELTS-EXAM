// Umumiy turlar: client va server ikkalasi ham foydalanadi.

export const STAGES = [
  "IDLE",
  "PART_1",
  "PART_2_PREP",
  "PART_2_SPEAK",
  "PART_3",
  "EVALUATION",
] as const;
export type Stage = (typeof STAGES)[number];

export type Gender = "male" | "female";

export interface VoiceConfig {
  /** Gemini TTS oldindan tayyorlangan ovoz nomi */
  geminiVoice: string;
  /** Brauzer speechSynthesis uchun til/aksent (masalan en-GB) */
  lang: string;
  /** Brauzer ovozini tanlashda afzal ko'rilgan nom bo'laklari */
  preferredVoiceNames: string[];
  rate: number; // 0.5 – 2
  pitch: number; // 0 – 2
  /** Gemini TTS uchun uslub ko'rsatmasi (inglizcha) */
  styleHint: string;
}

export interface Examiner {
  id: string;
  name: string;
  gender: Gender;
  accent: string;
  /** UI uchun o'zbekcha tavsif */
  description: string;
  voiceConfig: VoiceConfig;
  avatar: { initials: string; color: string; emoji: string };
  /** Tizim promptiga qo'shiladigan shaxsiyat (inglizcha) */
  systemPromptModifier: string;
  strictness: "lenient" | "standard" | "strict";
}

export type Role = "examiner" | "candidate" | "system";

export interface SttMeta {
  languageDetected?: string;
  uzbekMixing?: boolean;
  uzbekFragments?: string[];
  sttLatencyMs?: number;
  source?: "voice" | "text";
}

export interface ChatMessage {
  id: string;
  role: Role;
  text: string;
  stage: Stage;
  createdAt: number;
  meta?: SttMeta;
  feedback?: TurnFeedback;
}

export interface CriteriaScores {
  fluency: number;
  lexical: number;
  grammar: number;
  pronunciation: number;
}

export interface TurnFeedback {
  scores: CriteriaScores;
  band: number;
  comment: string; // o'zbekcha qisqa tahlil
  uzbekMixingNote: string | null;
}

export interface CueCard {
  topic: string;
  bullets: string[];
  closing: string;
}

export interface AnswerAnalysis {
  stage: Stage;
  question: string;
  answer: string;
  analysis: string; // o'zbekcha
  band: number;
  modelAnswer: string; // Band 8+ inglizcha namunaviy javob
}

export interface FinalReport {
  sessionId: string | null;
  examinerId: string;
  createdAt: string;
  overall: number;
  criteria: CriteriaScores;
  criteriaComments: Record<keyof CriteriaScores, string>;
  uzbekMixing: { count: number; fragments: string[]; note: string };
  strengths: string[];
  improvements: string[];
  answers: AnswerAnalysis[];
}

export interface SessionSummary {
  id: string;
  examinerId: string;
  createdAt: number;
  overall: number | null;
  title: string;
  messages: ChatMessage[];
  report: FinalReport | null;
}
