import type { CueCard, Stage } from "./types";

// IELTS Speaking qismlari va taymerlar mantiqi (sof funksiyalar — client va server uchun).

export const EXAM_CONFIG = {
  part1Questions: 5, // salomlashish + 4 ta kundalik savol
  part3Questions: 4,
  part2PrepSeconds: 60,
  part2SpeakSeconds: 120,
  part2MinSpeakSeconds: 30,
  /** 1- va 3-qismlarda bitta javob uchun tavsiya etilgan maksimal vaqt */
  answerSoftLimitSeconds: { PART_1: 45, PART_3: 90 } as Record<string, number>,
} as const;

export const STAGE_LABELS: Record<Stage, string> = {
  IDLE: "Boshlanmagan",
  PART_1: "1-qism · Tanishuv",
  PART_2_PREP: "2-qism · Tayyorlanish",
  PART_2_SPEAK: "2-qism · Gapirish",
  PART_3: "3-qism · Muhokama",
  EVALUATION: "Baholash",
};

export const STAGE_ORDER: Stage[] = [
  "IDLE",
  "PART_1",
  "PART_2_PREP",
  "PART_2_SPEAK",
  "PART_3",
  "EVALUATION",
];

/** Ruxsat etilgan o'tishlar */
const TRANSITIONS: Record<Stage, Stage[]> = {
  IDLE: ["PART_1"],
  PART_1: ["PART_1", "PART_2_PREP"],
  PART_2_PREP: ["PART_2_SPEAK"],
  PART_2_SPEAK: ["PART_3"],
  PART_3: ["PART_3", "EVALUATION"],
  EVALUATION: ["IDLE"],
};

export function canTransition(from: Stage, to: Stage): boolean {
  return TRANSITIONS[from].includes(to);
}

/** Nomzod javob bera oladigan bosqichlar */
export function acceptsAnswers(stage: Stage): boolean {
  return stage === "PART_1" || stage === "PART_2_SPEAK" || stage === "PART_3";
}

export interface TurnPlan {
  nextStage: Stage;
  /** Modelga inglizcha ko'rsatma: keyingi replikada nima qilish kerak */
  instruction: string;
  /** Javob baholanishi kerakmi (start uchun yo'q) */
  evaluateAnswer: boolean;
  needsCueCard: boolean;
}

/**
 * Hozirgi bosqich va shu bosqichda berilgan savollar soniga qarab
 * keyingi qadamni rejalashtiradi.
 */
export function planTurn(stage: Stage, askedInStage: number): TurnPlan {
  switch (stage) {
    case "IDLE":
      return {
        nextStage: "PART_1",
        evaluateAnswer: false,
        needsCueCard: false,
        instruction:
          "Open the test: greet the candidate, introduce yourself by name, say this is the IELTS Speaking test, and ask for their full name and where they are from. Keep it to 2–3 sentences.",
      };
    case "PART_1":
      if (askedInStage < EXAM_CONFIG.part1Questions) {
        return {
          nextStage: "PART_1",
          evaluateAnswer: askedInStage > 1, // salomlashuvga javob baholanmaydi
          needsCueCard: false,
          instruction:
            askedInStage === 1
              ? "Thank the candidate briefly, then start Part 1: introduce a familiar topic (work/studies, hometown, home, hobbies, daily routine) and ask ONE short question about it."
              : "Ask ONE new short Part 1 question. Either a follow-up on the same familiar topic or move to a new familiar topic (max 2 questions per topic). Do not comment on the answer.",
        };
      }
      return {
        nextStage: "PART_2_PREP",
        evaluateAnswer: true,
        needsCueCard: true,
        instruction:
          "Close Part 1 politely. Introduce Part 2: say you will give a topic, they have one minute to prepare and may make notes, then should talk for one to two minutes. Then read out the cue card topic (given below) in one sentence. Do NOT list the bullet points.",
      };
    case "PART_2_PREP":
      return {
        nextStage: "PART_2_SPEAK",
        evaluateAnswer: false,
        needsCueCard: false,
        instruction: "Tell the candidate their preparation time is over and ask them to start speaking now.",
      };
    case "PART_2_SPEAK":
      return {
        nextStage: "PART_3",
        evaluateAnswer: true,
        needsCueCard: false,
        instruction:
          "Thank the candidate for the Part 2 talk. Introduce Part 3: say you will now discuss some more general questions related to the Part 2 topic, and ask the first abstract discussion question.",
      };
    case "PART_3":
      if (askedInStage < EXAM_CONFIG.part3Questions) {
        return {
          nextStage: "PART_3",
          evaluateAnswer: true,
          needsCueCard: false,
          instruction:
            "Ask ONE deeper Part 3 discussion question (compare, evaluate, speculate about the future, or ask why). If the answer was short, probe it with a 'Why do you think that is?' style follow-up.",
        };
      }
      return {
        nextStage: "EVALUATION",
        evaluateAnswer: true,
        needsCueCard: false,
        instruction: "Thank the candidate and say that is the end of the speaking test. One or two sentences only.",
      };
    case "EVALUATION":
      return {
        nextStage: "EVALUATION",
        evaluateAnswer: false,
        needsCueCard: false,
        instruction: "The test is over. Reply only with a short closing courtesy.",
      };
  }
}

// ── Cue Card banki ──
export const CUE_CARDS: CueCard[] = [
  {
    topic: "Describe a book that you have recently read.",
    bullets: ["what the book was", "who wrote it", "what it was about"],
    closing: "and explain why you would or would not recommend it to others.",
  },
  {
    topic: "Describe a place you visited that left a strong impression on you.",
    bullets: ["where it was", "when you went there", "what you did there"],
    closing: "and explain why it made such an impression on you.",
  },
  {
    topic: "Describe a skill you learned that you think is useful.",
    bullets: ["what the skill is", "how you learned it", "how long it took"],
    closing: "and explain why you think it is useful.",
  },
  {
    topic: "Describe a person who has influenced you a lot.",
    bullets: ["who this person is", "how you know them", "what they are like"],
    closing: "and explain how this person has influenced you.",
  },
  {
    topic: "Describe a piece of technology you use every day.",
    bullets: ["what it is", "when you started using it", "what you use it for"],
    closing: "and explain how your life would be different without it.",
  },
  {
    topic: "Describe a festival or celebration that is important in your country.",
    bullets: ["what it is called", "when it takes place", "what people do"],
    closing: "and explain why it is important to people.",
  },
];

export function pickCueCard(seed?: number): CueCard {
  const i = Math.abs(Math.floor(seed ?? Math.random() * 1e9)) % CUE_CARDS.length;
  return CUE_CARDS[i]!;
}

export function formatTime(totalSeconds: number): string {
  const s = Math.max(0, Math.ceil(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Imtihon jarayoni foizi (progress bar uchun) */
export function examProgress(stage: Stage, askedInStage: number): number {
  switch (stage) {
    case "IDLE":
      return 0;
    case "PART_1":
      return Math.min(30, (askedInStage / EXAM_CONFIG.part1Questions) * 30);
    case "PART_2_PREP":
      return 35;
    case "PART_2_SPEAK":
      return 50;
    case "PART_3":
      return 60 + Math.min(35, (askedInStage / EXAM_CONFIG.part3Questions) * 35);
    case "EVALUATION":
      return 100;
  }
}
