import { getExaminer } from "./examiners";
import type { MessageKey } from "./i18n/messages";
import type { TFunction } from "./i18n/translate";
import { CRITERIA, bandKey } from "./scoring";
import type { FinalReport } from "./types";

// Hisobotni JSON / Markdown ko'rinishida yuklab olish va chop etish.

export function reportToMarkdown(r: FinalReport, t: TFunction, locale: string): string {
  const ex = getExaminer(r.examinerId);
  const lines: string[] = [
    `# ${t("rep.md.title")}`,
    ``,
    `- **${t("rep.md.date")}:** ${new Date(r.createdAt).toLocaleString(locale)}`,
    `- **${t("examiner.label")}:** ${ex.name} (${t(`ex.${ex.id}.accent` as MessageKey)})`,
    `- **${t("rep.md.overall")}:** **${r.overall.toFixed(1)}** — ${t(bandKey(r.overall))}`,
    ``,
    `## ${t("rep.md.criteria")}`,
    ``,
    `| ${t("rep.md.criterion")} | Band | ${t("rep.md.comment")} |`,
    `|---|---|---|`,
    ...CRITERIA.map((c) => `| ${t(`crit.${c.key}`)} (${c.en}) | ${r.criteria[c.key].toFixed(1)} | ${r.criteriaComments[c.key].replace(/\|/g, "/")} |`),
    ``,
    `## ${t("ins.lang.uz")}`,
    ``,
    `${t("rep.md.uzWords", { n: r.uzbekMixing.count })} ${r.uzbekMixing.note}`,
    r.uzbekMixing.fragments.length ? `\n${t("rep.md.words")}: ${r.uzbekMixing.fragments.map((f) => `\`${f}\``).join(", ")}` : "",
    ``,
    `## ${t("rep.strengths")}`,
    ...r.strengths.map((x) => `- ${x}`),
    ``,
    `## ${t("rep.improve")}`,
    ...r.improvements.map((x) => `- ${x}`),
    ``,
    `## ${t("rep.answers")}`,
  ];
  r.answers.forEach((a, i) => {
    lines.push(
      ``,
      `### ${i + 1}. ${t(`stage.${a.stage}`)} — Band ${a.band.toFixed(1)}`,
      ``,
      `**${t("rep.md.question")}:** ${a.question}`,
      ``,
      `**${t("rep.yourAnswer")}:** ${a.answer}`,
      ``,
      `**${t("rep.analysis")}:** ${a.analysis}`,
    );
    if (a.modelAnswer) lines.push(``, `**${t("rep.model")}:**`, ``, `> ${a.modelAnswer.replace(/\n/g, "\n> ")}`);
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
