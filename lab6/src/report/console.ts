import { styleText } from "node:util";
import { formatRatio } from "../../../lab5/src/messages.ts";
import { Column, Messages, sourceTitles } from "../messages.ts";
import { sweep, type Measured, type Research } from "../research.ts";

enum Glyph {
  Indent = "  ",
  Gap = "  ",
}

export const defaultShown = 15;

const sweepCounts = [1, 2, 3, 4, 6, 8];

const columns: readonly { readonly title: Column; readonly value: (item: Measured, rank: number) => string }[] = [
  { title: Column.Rank, value: (_, rank) => String(rank) },
  { title: Column.Label, value: (item) => item.label },
  { title: Column.Source, value: (item) => sourceTitles[item.source] },
  { title: Column.Operations, value: (item) => String(item.schedule.tasks.length) },
  { title: Column.Sequential, value: (item) => String(item.schedule.sequentialTime) },
  { title: Column.Parallel, value: (item) => String(item.schedule.parallelTime) },
  { title: Column.Speedup, value: (item) => formatRatio(item.schedule.speedup) },
  { title: Column.Efficiency, value: (item) => formatRatio(item.schedule.efficiency) },
  { title: Column.Text, value: (item) => item.text },
];

const table = (rows: readonly { item: Measured; rank: number }[], highlight: ReadonlySet<Measured>) => {
  const cells = rows.map(({ item, rank }) => columns.map((column) => column.value(item, rank)));
  const widths = columns.map((column, position) =>
    Math.max(column.title.length, ...cells.map((row) => row[position]!.length)),
  );
  const line = (row: readonly string[]) =>
    Glyph.Indent +
    row
      .map((cell, position) => cell.padEnd(widths[position]!))
      .join(Glyph.Gap)
      .trimEnd();
  return [
    styleText("bold", line(columns.map((column) => column.title))),
    ...cells.map((row, index) =>
      highlight.has(rows[index]!.item) ? styleText(["green", "bold"], line(row)) : line(row),
    ),
  ];
};

const sweepTable = (research: Research, items: readonly Measured[]) => {
  const header = [Column.Label, ...sweepCounts.map((count) => `P=${count}`)];
  const rows = items.map((item) => [
    item.label,
    ...sweep(item, sweepCounts, research.config).map(({ schedule }) => String(schedule.parallelTime)),
  ]);
  const widths = header.map((title, position) => Math.max(title.length, ...rows.map((row) => row[position]!.length)));
  const line = (row: readonly string[]) =>
    Glyph.Indent +
    row
      .map((cell, position) => cell.padEnd(widths[position]!))
      .join(Glyph.Gap)
      .trimEnd();
  return [styleText("bold", line(header)), ...rows.map(line)];
};

const describe = (title: string, item: Measured) =>
  `${title}: ${item.label} ${styleText(["green", "bold"], item.text)} (T1 = ${item.schedule.sequentialTime}, Tp = ${item.schedule.parallelTime}, S = ${formatRatio(item.schedule.speedup)}, E = ${formatRatio(item.schedule.efficiency)})`;

export const renderResearch = (research: Research, shown = defaultShown): string => {
  if (!research.best || !research.baseline) {
    return [`Вираз: ${research.expression}`, styleText("red", Messages.noForms())].join("\n");
  }
  const ranked = research.ranking.map((item, index) => ({ item, rank: index + 1 }));
  const top = ranked.slice(0, shown);
  const baselineRow = ranked.find(({ item }) => item === research.baseline)!;
  const rows = top.includes(baselineRow) ? top : [...top, baselineRow];
  const sweepItems = [...new Set([research.baseline, ...research.ranking.slice(0, 3)])];
  return [
    `Вираз: ${research.expression}`,
    Messages.system(research.config.processors),
    Messages.formsTitle(research.measured.length),
    ...(ranked.length > shown ? [Messages.shownFirst(top.length, ranked.length)] : []),
    ...table(rows, new Set([research.best])),
    describe(Messages.best(), research.best),
    describe(Messages.baseline(), research.baseline),
    Messages.gain(research.baseline.schedule.parallelTime, research.best.schedule.parallelTime),
    Messages.sweepTitle(),
    ...sweepTable(research, sweepItems),
  ].join("\n");
};
