import { getExaminer } from "./examiners";
import { STAGE_LABELS } from "./exam-machine";
import { CRITERIA, bandLabel } from "./scoring";
import type { FinalReport } from "./types";

// Hisobotni JSON / Markdown ko'rinishida yuklab olish va chop etish.

export function reportToMarkdown(r: FinalReport): string {
  const ex = getExaminer(r.examinerId);
  const lines: string[] = [
    `# IELTS Speaking hisoboti`,
    ``,
    `- **Sana:** ${new Date(r.createdAt).toLocaleString("uz-UZ")}`,
    `- **Imtihon oluvchi:** ${ex.name} (${ex.accent})`,
    `- **Umumiy Band:** **${r.overall.toFixed(1)}** — ${bandLabel(r.overall)}`,
    ``,
    `## Mezonlar`,
    ``,
    `| Mezon | Band | Izoh |`,
    `|---|---|---|`,
    ...CRITERIA.map((c) => `| ${c.uz} (${c.en}) | ${r.criteria[c.key].toFixed(1)} | ${r.criteriaComments[c.key].replace(/\|/g, "/")} |`),
    ``,
    `## O'zbekcha aralashuv`,
    ``,
    `${r.uzbekMixing.count} ta javobda o'zbekcha so'z ishlatilgan. ${r.uzbekMixing.note}`,
    r.uzbekMixing.fragments.length ? `\nSo'zlar: ${r.uzbekMixing.fragments.map((f) => `\`${f}\``).join(", ")}` : "",
    ``,
    `## Kuchli tomonlar`,
    ...r.strengths.map((s) => `- ${s}`),
    ``,
    `## Yaxshilash kerak`,
    ...r.improvements.map((s) => `- ${s}`),
    ``,
    `## Javoblar tahlili`,
  ];
  r.answers.forEach((a, i) => {
    lines.push(
      ``,
      `### ${i + 1}. ${STAGE_LABELS[a.stage]} — Band ${a.band.toFixed(1)}`,
      ``,
      `**Savol:** ${a.question}`,
      ``,
      `**Sizning javobingiz:** ${a.answer}`,
      ``,
      `**Tahlil:** ${a.analysis}`,
    );
    if (a.modelAnswer) lines.push(``, `**Band 8+ namunaviy javob:**`, ``, `> ${a.modelAnswer.replace(/\n/g, "\n> ")}`);
  });
  return lines.join("\n");
}

export function downloadFile(content: string, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function reportFilename(r: FinalReport, ext: string) {
  return `ielts-speaking-${r.createdAt.slice(0, 10)}-band-${r.overall.toFixed(1)}.${ext}`;
}
