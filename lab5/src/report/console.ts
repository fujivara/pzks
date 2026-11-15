import { styleText } from "node:util";
import { Outcome } from "../../../lab2/src/pipeline.ts";
import { renderResult } from "../../../lab2/src/report/console.ts";
import { toInfix } from "../../../lab2/src/tree/render.ts";
import { toAsciiGantt } from "../gantt/ascii.ts";
import { Messages } from "../messages.ts";
import type { ModelResult } from "../pipeline.ts";
import type { Schedule } from "../scheduler.ts";

enum Glyph {
  Indent = "  ",
  ListSeparator = ", ",
}

const list = (items: readonly string[]) => items.map((item) => Glyph.Indent + item);

const steps = (schedule: Schedule) =>
  schedule.steps.map((step) =>
    Messages.step(
      step.start,
      step.end,
      step.type,
      step.slots.map((slot) => `${slot.task.label}@P${slot.processor + 1}`).join(Glyph.ListSeparator),
    ),
  );

const transfers = (schedule: Schedule) =>
  schedule.transfers.map((transfer) =>
    Messages.transfer(transfer.producer.label, transfer.from, transfer.to, transfer.start, transfer.end),
  );

const metrics = (schedule: Schedule) => [
  Messages.sequential(schedule.sequentialTime),
  Messages.parallel(schedule.parallelTime),
  Messages.speedup(schedule.speedup),
  Messages.efficiency(schedule.efficiency, schedule.config.processors),
  Messages.usedEfficiency(schedule.usedEfficiency, schedule.usedProcessors),
];

export const renderModel = (result: ModelResult, options: { brief?: boolean } = {}): string => {
  if (!result.schedule || result.prepared.outcome !== Outcome.Parallelized) {
    return [styleText("red", Messages.notParallelizable()), renderResult(result.prepared)].join("\n");
  }
  const schedule = result.schedule;
  const header = [
    `Вираз: ${result.source}`,
    `${Messages.parallelForm()}: ${toInfix(result.prepared.tree)}`,
    Messages.system(schedule.config),
    Messages.durations(schedule.config),
  ];
  if (schedule.tasks.length === 0) {
    return [...header, Messages.noOperations()].join("\n");
  }
  return [
    ...header,
    ...(options.brief
      ? []
      : [
          Messages.tasksTitle(schedule.tasks.length),
          ...list(schedule.tasks.map((task) => Messages.task(task.label, task.expression, task.priority))),
        ]),
    Messages.stepsTitle(),
    ...list(steps(schedule)),
    schedule.transfers.length === 0 ? Messages.noTransfers() : Messages.transfersTitle(schedule.transfers.length),
    ...list(transfers(schedule)),
    Messages.ganttTitle(),
    toAsciiGantt(schedule),
    styleText("bold", Messages.metrics()),
    ...list(metrics(schedule)).map((line) => styleText("green", line)),
  ].join("\n");
};
