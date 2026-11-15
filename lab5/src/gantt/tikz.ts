import type { Schedule } from "../scheduler.ts";

const tickWidth = 1.0;
const rowHeight = 0.62;

const palette = ["blue!25", "orange!35", "green!30", "red!25", "violet!25", "yellow!45", "cyan!25", "brown!25"];

const escape = (text: string) => text.replace(/_/g, "\\_");

export const toTikzGantt = (schedule: Schedule): string => {
  const types = [...new Set(schedule.tasks.map((task) => task.type))];
  const colorOf = (type: string) => palette[types.indexOf(type) % palette.length]!;
  const y = (processor: number) => -(processor + 1) * rowHeight;
  const x = (tick: number) => tick * tickWidth;
  const processors = Array.from({ length: schedule.config.processors }, (_, processor) => processor);
  const ticks = Array.from({ length: schedule.parallelTime + 1 }, (_, tick) => tick);

  const grid = [
    ...processors.map(
      (processor) =>
        `  \\node[anchor=east, font=\\small] at (-0.1, ${(y(processor) + rowHeight / 2).toFixed(2)}) {P${processor + 1}};`,
    ),
    ...ticks.map(
      (tick) =>
        `  \\draw[black!15] (${x(tick).toFixed(2)}, 0) -- (${x(tick).toFixed(2)}, ${y(schedule.config.processors - 1).toFixed(2)});\n` +
        `  \\node[font=\\scriptsize, anchor=south] at (${x(tick).toFixed(2)}, 0) {${tick}};`,
    ),
  ];
  const transfers = schedule.transfers
    .filter((transfer) => transfer.end > transfer.start)
    .map(
      (transfer) =>
        `  \\fill[pattern=north east lines, pattern color=black!45] (${x(transfer.start).toFixed(2)}, ${(y(transfer.to) + 0.12).toFixed(2)}) rectangle (${x(transfer.end).toFixed(2)}, ${(y(transfer.to) + rowHeight - 0.12).toFixed(2)});`,
    );
  const slots = schedule.slots.map(
    (slot) =>
      `  \\draw[fill=${colorOf(slot.task.type)}] (${x(slot.start).toFixed(2)}, ${(y(slot.processor) + 0.06).toFixed(2)}) rectangle node[font=\\scriptsize] {${escape(slot.task.label)}} (${x(slot.end).toFixed(2)}, ${(y(slot.processor) + rowHeight - 0.06).toFixed(2)});`,
  );
  return ["\\begin{tikzpicture}", ...grid, ...transfers, ...slots, "\\end{tikzpicture}"].join("\n");
};
