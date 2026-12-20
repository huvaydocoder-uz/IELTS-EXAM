import { z } from "zod";
import type { ReadingPassage } from "./content/reading-bank";

// Premium: Gemini yangi Reading matni va savollarini yaratadi (bankdagi formatda)

export const READING_TOPICS = [
  "urban farming", "the history of chocolate", "deep-sea exploration", "renewable energy storage", "animal migration",
  "the psychology of habits", "ancient irrigation systems", "volcanoes", "the invention of printing", "coral reefs",
  "artificial intelligence in medicine", "the economics of tourism", "bird song", "glaciers", "the history of tea",
  "noise pollution", "honeybees", "space debris", "traditional crafts", "memory and learning",
];

const q = z.object({ text: z.string(), answer: z.string() });

export const GeneratedPassageSchema = z.object({
  title: z.string(),
  topic: z.string(),
  paragraphs: z.array(z.string()).describe("5 or 6 paragraphs, 650-800 words in total"),
  tfng: z.array(q).describe("5 statements; answer is exactly TRUE, FALSE or NOT GIVEN; include at least one of each"),
  mcq: z
    .array(z.object({ text: z.string(), options: z.array(z.string()).describe("Exactly 4 options without letters"), answer: z.enum(["A", "B", "C", "D"]) }))
    .describe("3 questions"),
  gap: z.array(q).describe("4 sentences containing ________ ; answer is ONE or TWO words copied exactly from the passage"),
});

export const READING_SYSTEM_PROMPT = `You write original IELTS Academic Reading practice passages and questions.
- Academic, neutral style like IELTS; B2–C1 vocabulary; factual content that is broadly accurate and not controversial.
- Questions must be answerable only from the passage, in passage order, and unambiguous.
- NOT GIVEN statements must be plausible but genuinely not covered by the passage.
- Gap answers must appear word-for-word in the passage.`;

export function toPassage(id: string, g: z.infer<typeof GeneratedPassageSchema>): ReadingPassage {
  const L = ["A", "B", "C", "D"];
  return {
    id,
    title: g.title,
    topic: g.topic,
    minutes: 20,
    paragraphs: g.paragraphs.slice(0, 8),
    groups: [
      {
        type: "tfng",
        instructions:
          "Do the following statements agree with the information given in the passage? Write TRUE if the statement agrees with the information, FALSE if the statement contradicts the information, or NOT GIVEN if there is no information on this.",
        questions: g.tfng.slice(0, 6).map((x, i) => ({ id: `q${i + 1}`, text: x.text, answer: [x.answer.toUpperCase().trim()] })),
      },
      {
        type: "mcq",
        instructions: "Choose the correct letter, A, B, C or D.",
        questions: g.mcq.slice(0, 4).map((x, i) => ({
          id: `q${g.tfng.slice(0, 6).length + i + 1}`,
          text: x.text,
          options: x.options.slice(0, 4).map((o, j) => `${L[j]} ${o.replace(/^[A-D][).]?\s+/, "")}`),
          answer: [x.answer],
        })),
      },
      {
        type: "gap",
        instructions: "Complete the sentences below. Choose NO MORE THAN TWO WORDS from the passage for each answer.",
        questions: g.gap.slice(0, 5).map((x, i) => ({
          id: `q${g.tfng.slice(0, 6).length + g.mcq.slice(0, 4).length + i + 1}`,
          text: x.text,
          answer: [x.answer.toLowerCase().trim()],
        })),
      },
    ],
  };
}
