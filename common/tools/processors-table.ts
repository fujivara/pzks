import { writeFileSync } from "node:fs";
import { formatRatio } from "../../lab5/src/messages.ts";
import { model } from "../../lab5/src/pipeline.ts";
import { variant13 } from "../../lab5/src/system.ts";

const [output, ...expressions] = process.argv.slice(2);
if (!output || expressions.length === 0) {
  throw new Error("Usage: processors-table <output.tex> <expression>...");
}

const counts = Array.from({ length: variant13.processors }, (_, index) => index + 1);
const rows = expressions.flatMap((expression) => [
  `\\multicolumn{6}{|l|}{\\texttt{${expression}}} \\\\ \\hline`,
  ...counts.map((processors) => {
    const schedule = model(expression, { ...variant13, processors }).schedule!;
    return `${processors} & ${schedule.sequentialTime} & ${schedule.parallelTime} & ${formatRatio(schedule.speedup)} & ${formatRatio(schedule.efficiency)} & ${schedule.usedProcessors} \\\\ \\hline`;
  }),
]);

writeFileSync(
  output,
  [
    "\\begin{longtable}{|c|c|c|c|c|c|}",
    "\\caption{Залежність характеристик від кількості процесорів}\\label{tab:processors} \\\\",
    "\\hline",
    "P & $T_1$ & $T_p$ & $S$ & $E$ & задіяно \\\\ \\hline",
    "\\endhead",
    ...rows,
    "\\end{longtable}",
  ].join("\n") + "\n",
);
