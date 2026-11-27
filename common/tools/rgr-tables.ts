import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { toTikzGantt } from "../../lab5/src/gantt/tikz.ts";
import { formatRatio } from "../../lab5/src/messages.ts";
import { sourceTitles } from "../../lab6/src/messages.ts";
import { research, sweep, type Measured, type Research } from "../../lab6/src/research.ts";
import { lab6Samples, mainExpression } from "../../lab6/src/samples.ts";

const reportDir = resolve(import.meta.dirname, "../../lab6/report");
const sweepCounts = [1, 2, 3, 4, 5, 6, 7, 8];

const breakable = (text: string) => `\\texttt{\\seqsplit{${text}}}`;

const row = (item: Measured, rank: number) =>
  [
    rank,
    item.label,
    sourceTitles[item.source],
    item.schedule.tasks.length,
    item.schedule.sequentialTime,
    item.schedule.parallelTime,
    formatRatio(item.schedule.speedup),
    formatRatio(item.schedule.efficiency),
    breakable(item.text),
  ].join(" & ") + " \\\\ \\hline";

const header = "№ & Форма & Джерело & Оп. & $T_1$ & $T_p$ & $S$ & $E$ & Вираз \\\\ \\hline";

const resultsTable = (study: Research, caption: string, label: string, limit = Number.POSITIVE_INFINITY) => {
  const ranked = study.ranking.map((item, index) => ({ item, rank: index + 1 }));
  const shown = ranked.filter(({ item, rank }) => rank <= limit || item === study.baseline);
  return [
    "\\begin{footnotesize}",
    "\\begin{longtable}{|c|c|p{1.9cm}|c|c|c|c|c|p{6.2cm}|}",
    `\\caption{${caption}}\\label{${label}} \\\\`,
    "\\hline",
    header,
    "\\endfirsthead",
    `\\multicolumn{9}{l}{Продовження таблиці \\ref{${label}}} \\\\`,
    "\\hline",
    header,
    "\\endhead",
    ...shown.map(({ item, rank }) => row(item, rank)),
    "\\end{longtable}",
    "\\end{footnotesize}",
  ].join("\n");
};

const sweepTable = (study: Research, items: readonly Measured[], caption: string, label: string) =>
  [
    "\\begin{table}[H]",
    `\\caption{${caption}}\\label{${label}}`,
    "\\centering",
    `\\begin{tabular}{|c|${"c|".repeat(sweepCounts.length)}}`,
    "\\hline",
    `Форма & ${sweepCounts.map((count) => `$P=${count}$`).join(" & ")} \\\\ \\hline`,
    ...items.map(
      (item) =>
        `${item.label} & ${sweep(item, sweepCounts, study.config)
          .map(({ schedule }) => schedule.parallelTime)
          .join(" & ")} \\\\ \\hline`,
    ),
    "\\end{tabular}",
    "\\end{table}",
  ].join("\n");

const main = research(mainExpression);
const leaders = [
  ...new Set([main.baseline!, ...main.ranking.slice(0, 3), main.ranking.find((item) => item.label === "А60")!]),
];

writeFileSync(
  resolve(reportDir, "results-main.tex"),
  resultsTable(main, "Результати моделювання всіх форм досліджуваного виразу ($P = 8$, кільце)", "tab:results") + "\n",
);
writeFileSync(
  resolve(reportDir, "sweep-main.tex"),
  sweepTable(main, leaders, "Час $T_p$ для кращих форм при різній кількості процесорів", "tab:sweep") + "\n",
);
writeFileSync(resolve(reportDir, "gantt/baseline.tex"), toTikzGantt(main.baseline!.schedule) + "\n");
writeFileSync(resolve(reportDir, "gantt/best.tex"), toTikzGantt(main.best!.schedule) + "\n");

lab6Samples.slice(1).forEach((sample, index) => {
  const study = research(sample.expression);
  writeFileSync(
    resolve(reportDir, `results-${index + 1}.tex`),
    resultsTable(study, `Результати моделювання форм виразу ${sample.code}`, `tab:results-${index + 1}`) + "\n",
  );
});

console.log(
  JSON.stringify({
    forms: main.measured.length,
    baseline: main.baseline!.schedule.parallelTime,
    best: [main.best!.label, main.best!.schedule.parallelTime],
    leaders: leaders.map((item) => item.label),
  }),
);
