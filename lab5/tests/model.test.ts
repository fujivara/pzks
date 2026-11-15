import { describe, expect, it } from "vitest";
import { Outcome, parallelize } from "../../lab2/src/pipeline.ts";
import { randomExpressions } from "../../lab2/tests/helpers.ts";
import { criticalTime } from "../../lab3/src/costs.ts";
import { model, modelTree } from "../src/pipeline.ts";
import { Policy, simulate, type Schedule } from "../src/scheduler.ts";
import { distance, Topology, variant13 } from "../src/system.ts";
import { buildTasks } from "../src/tasks.ts";
import { toAsciiGantt } from "../src/gantt/ascii.ts";

const scheduleOf = (expression: string, config = variant13) => model(expression, config).schedule!;

const treeOf = (expression: string) => {
  const result = parallelize(expression);
  if (result.outcome !== Outcome.Parallelized) throw new Error(expression);
  return result.tree;
};

describe("топологія", () => {
  it.each([
    [0, 0, 0],
    [0, 1, 1],
    [0, 4, 4],
    [0, 5, 3],
    [0, 7, 1],
    [2, 6, 4],
    [6, 1, 3],
  ])("кільце з 8 процесорів: відстань від P%i до P%i дорівнює %i", (from, to, expected) => {
    expect(distance(variant13, from, to)).toBe(expected);
  });

  it("лінійка і повнозв'язна топологія", () => {
    expect(distance({ ...variant13, topology: Topology.Line }, 0, 7)).toBe(7);
    expect(distance({ ...variant13, topology: Topology.Complete }, 0, 7)).toBe(1);
    expect(distance({ ...variant13, topology: Topology.Complete }, 3, 3)).toBe(0);
  });
});

describe("граф задач", () => {
  it("кожна операція дерева стає задачею з тривалістю і залежностями", () => {
    const tasks = buildTasks(treeOf("a*b+c/d"), variant13);
    expect(tasks.map((task) => [task.label, task.duration, task.dependencies, task.expression])).toEqual([
      ["*1", 2, [], "a*b"],
      ["/2", 4, [], "c/d"],
      ["+3", 1, [0, 1], "a*b+c/d"],
    ]);
  });

  it("пріоритет дорівнює довжині шляху від задачі до кореня", () => {
    const tasks = buildTasks(treeOf("a*b+c/d"), variant13);
    expect(tasks.map((task) => task.priority)).toEqual([3, 5, 1]);
  });

  it("функції мають власний тип операції", () => {
    const tasks = buildTasks(treeOf("sin(x)+cos(y)"), variant13);
    expect(tasks.map((task) => task.type)).toEqual(["sin()", "cos()", "+"]);
  });
});

describe("моделювання на матричній системі", () => {
  it("вісім доданків на кільці: два обміни між сусідами", () => {
    const schedule = scheduleOf("a+b+c+d+e+f+g+h");
    expect(schedule.parallelTime).toBe(5);
    expect(schedule.sequentialTime).toBe(7);
    expect(schedule.steps.map((step) => step.slots.length)).toEqual([4, 2, 1]);
    expect(schedule.transfers).toHaveLength(4);
  });

  it("на одному процесорі паралельний час дорівнює послідовному", () => {
    ["a+b*c-d/e", "a+b+c+d+e+f+g+h", "sin(a*b)+c"].forEach((expression) => {
      const schedule = scheduleOf(expression, { ...variant13, processors: 1 });
      expect(schedule.parallelTime).toBe(schedule.sequentialTime);
      expect(schedule.transfers).toEqual([]);
    });
  });

  it("на повнозв'язній системі з нульовою пересилкою час дорівнює кількості ярусів з урахуванням типів", () => {
    const schedule = scheduleOf("a+b+c+d+e+f+g+h", { ...variant13, topology: Topology.Complete, hopTime: 0 });
    expect(schedule.parallelTime).toBe(3);
  });

  it("вираз без операцій моделюється за нуль тактів", () => {
    const schedule = scheduleOf("x");
    expect(schedule.parallelTime).toBe(0);
    expect(schedule.speedup).toBe(1);
  });

  it("характеристики рахуються за формулами", () => {
    const schedule = scheduleOf("a+b+c*d+d/e-g*h+i/j");
    expect(schedule.sequentialTime).toBe(17);
    expect(schedule.speedup).toBeCloseTo(17 / schedule.parallelTime);
    expect(schedule.efficiency).toBeCloseTo(schedule.speedup / 8);
    expect(schedule.usedEfficiency).toBeCloseTo(schedule.speedup / schedule.usedProcessors);
  });

  it("діаграма Ганта має рядок на кожен процесор", () => {
    const lines = toAsciiGantt(scheduleOf("a*b+c*d")).split("\n");
    expect(lines).toHaveLength(9);
    expect(lines[1]).toMatch(/^P1 {2}\|\*1/);
  });
});

const checkInvariants = (schedule: Schedule) => {
  const { tasks, slots, steps, config } = schedule;
  expect(slots.map((slot) => slot.task.id).sort((left, right) => left - right)).toEqual(tasks.map((task) => task.id));

  slots.forEach((slot) => {
    expect(slot.end - slot.start).toBe(slot.task.duration);
    slot.task.dependencies.forEach((dependency) => {
      const producer = slots.find((candidate) => candidate.task.id === dependency)!;
      expect(slot.start).toBeGreaterThanOrEqual(
        producer.end + distance(config, producer.processor, slot.processor) * config.hopTime,
      );
    });
  });

  steps.forEach((step, index) => {
    expect(new Set(step.slots.map((slot) => slot.task.type)).size).toBe(1);
    expect(new Set(step.slots.map((slot) => slot.processor)).size).toBe(step.slots.length);
    step.slots.forEach((slot) => expect([slot.start, slot.end]).toEqual([step.start, step.end]));
    if (index > 0) expect(step.start).toBeGreaterThanOrEqual(steps[index - 1]!.end);
  });

  expect(schedule.parallelTime).toBe(steps.at(-1)?.end ?? 0);
};

describe("інваріанти розкладу на випадкових виразах", () => {
  const trees = randomExpressions(505, 150, 4)
    .map(parallelize)
    .flatMap((result) => (result.outcome === Outcome.Parallelized ? [result.tree] : []));

  it("усі задачі виконані один раз, залежності і пересилки дотримані, у кроці один тип операцій", () => {
    trees.forEach((tree) => checkInvariants(modelTree(tree)));
  });

  it("інваріанти виконуються і для інших топологій та кількості процесорів", () => {
    [
      { ...variant13, processors: 3 },
      { ...variant13, processors: 5, topology: Topology.Line },
      { ...variant13, topology: Topology.Complete },
    ].forEach((config) => trees.forEach((tree) => checkInvariants(modelTree(tree, config))));
  });

  it("паралельний час не менший за критичний шлях і за T1/P", () => {
    trees.forEach((tree) => {
      const schedule = modelTree(tree);
      expect(schedule.parallelTime).toBeGreaterThanOrEqual(criticalTime(tree));
      expect(schedule.parallelTime).toBeGreaterThanOrEqual(schedule.sequentialTime / variant13.processors);
    });
  });

  it("вибір кроку з передбаченням не гірший за вибір за пріоритетом", () => {
    trees.forEach((tree) => {
      const tasks = buildTasks(tree, variant13);
      expect(simulate(tasks, variant13, Policy.Lookahead).parallelTime).toBeLessThanOrEqual(
        simulate(tasks, variant13, Policy.Priority).parallelTime,
      );
    });
  });
});
