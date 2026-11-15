import type { Schedule } from "../scheduler.ts";

enum Cell {
  Empty = "    ",
  Busy = "────",
  Transfer = "~~~~",
  Separator = "|",
}

const cellWidth = Cell.Empty.length;
const rowLabelWidth = 4;

const processorLabel = (processor: number) => `P${processor + 1}`.padEnd(rowLabelWidth);

export const toAsciiGantt = (schedule: Schedule): string => {
  const ticks = schedule.parallelTime;
  const axis =
    " ".repeat(rowLabelWidth) +
    Array.from({ length: ticks }, (_, tick) => String(tick).padEnd(cellWidth + Cell.Separator.length)).join("");
  const rows = Array.from({ length: schedule.config.processors }, (_, processor) => {
    const cells = Array.from({ length: ticks }, (_, tick) => {
      const slot = schedule.slots.find(
        (candidate) => candidate.processor === processor && candidate.start <= tick && tick < candidate.end,
      );
      if (slot) {
        return tick === slot.start ? slot.task.label.slice(0, cellWidth).padEnd(cellWidth) : Cell.Busy;
      }
      const incoming = schedule.transfers.some(
        (transfer) => transfer.to === processor && transfer.start <= tick && tick < transfer.end,
      );
      return incoming ? Cell.Transfer : Cell.Empty;
    });
    return processorLabel(processor) + Cell.Separator + cells.join(Cell.Separator) + Cell.Separator;
  });
  return [axis, ...rows].join("\n");
};
