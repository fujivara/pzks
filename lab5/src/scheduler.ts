import { transferTime, type SystemConfig } from "./system.ts";
import type { Task } from "./tasks.ts";

export interface Slot {
  readonly task: Task;
  readonly processor: number;
  readonly start: number;
  readonly end: number;
}

export interface Transfer {
  readonly consumer: Task;
  readonly producer: Task;
  readonly from: number;
  readonly to: number;
  readonly start: number;
  readonly end: number;
}

export interface Step {
  readonly start: number;
  readonly end: number;
  readonly type: string;
  readonly slots: readonly Slot[];
}

export interface Schedule {
  readonly config: SystemConfig;
  readonly tasks: readonly Task[];
  readonly slots: readonly Slot[];
  readonly transfers: readonly Transfer[];
  readonly steps: readonly Step[];
  readonly sequentialTime: number;
  readonly parallelTime: number;
  readonly speedup: number;
  readonly efficiency: number;
  readonly usedProcessors: number;
  readonly usedEfficiency: number;
}

export enum Policy {
  Priority = "priority",
  Lookahead = "lookahead",
}

const byPriority = (left: Task, right: Task) => right.priority - left.priority || left.id - right.id;

class Simulation {
  private constructor(
    readonly tasks: readonly Task[],
    readonly config: SystemConfig,
    readonly placements: Map<number, Slot>,
    readonly slots: Slot[],
    readonly transfers: Transfer[],
    readonly steps: Step[],
    public pending: Task[],
    public time: number,
  ) {}

  static start(tasks: readonly Task[], config: SystemConfig) {
    return new Simulation(tasks, config, new Map(), [], [], [], [...tasks], 0);
  }

  clone() {
    return new Simulation(
      this.tasks,
      this.config,
      new Map(this.placements),
      [...this.slots],
      [...this.transfers],
      [...this.steps],
      [...this.pending],
      this.time,
    );
  }

  get done() {
    return this.pending.length === 0;
  }

  private get processors() {
    return Array.from({ length: this.config.processors }, (_, index) => index);
  }

  private arrival(task: Task, processor: number) {
    return Math.max(
      0,
      ...task.dependencies.map((dependency) => {
        const placed = this.placements.get(dependency)!;
        return placed.end + transferTime(this.config, placed.processor, processor);
      }),
    );
  }

  private closeness(task: Task, processor: number) {
    return task.dependencies.reduce(
      (total, dependency) => total + transferTime(this.config, this.placements.get(dependency)!.processor, processor),
      0,
    );
  }

  private ready() {
    return this.pending.filter((task) => task.dependencies.every((dependency) => this.placements.has(dependency)));
  }

  eligible(): Task[] {
    for (;;) {
      const ready = this.ready();
      const eligible = ready.filter((task) =>
        this.processors.some((processor) => this.arrival(task, processor) <= this.time),
      );
      if (eligible.length > 0) {
        return eligible.sort(byPriority);
      }
      this.time = Math.min(
        ...ready.flatMap((task) => this.processors.map((processor) => this.arrival(task, processor))),
      );
    }
  }

  execute(type: string) {
    const eligible = this.eligible().filter((task) => task.type === type);
    const free = new Set(this.processors);
    const duration = eligible[0]!.duration;
    const chosen: Slot[] = [];
    eligible.forEach((task) => {
      const options = [...free].filter((processor) => this.arrival(task, processor) <= this.time);
      if (options.length === 0) return;
      const processor = options.reduce((best, option) =>
        this.closeness(task, option) < this.closeness(task, best) ? option : best,
      );
      free.delete(processor);
      chosen.push({ task, processor, start: this.time, end: this.time + duration });
    });
    chosen.forEach((slot) => {
      slot.task.dependencies.forEach((dependency) => {
        const placed = this.placements.get(dependency)!;
        if (placed.processor !== slot.processor) {
          this.transfers.push({
            consumer: slot.task,
            producer: placed.task,
            from: placed.processor,
            to: slot.processor,
            start: placed.end,
            end: placed.end + transferTime(this.config, placed.processor, slot.processor),
          });
        }
      });
      this.placements.set(slot.task.id, slot);
    });
    this.slots.push(...chosen);
    this.steps.push({ start: this.time, end: this.time + duration, type, slots: chosen });
    this.pending = this.pending.filter((task) => !this.placements.has(task.id));
    this.time += duration;
  }
}

const priorityType = (simulation: Simulation) => simulation.eligible()[0]!.type;

const runToEnd = (simulation: Simulation) => {
  while (!simulation.done) {
    simulation.execute(priorityType(simulation));
  }
  return simulation.time;
};

const lookaheadType = (simulation: Simulation) => {
  const types = [...new Set(simulation.eligible().map((task) => task.type))];
  return types
    .map((type, order) => {
      const trial = simulation.clone();
      trial.execute(type);
      return { type, order, finish: runToEnd(trial) };
    })
    .reduce((best, candidate) =>
      candidate.finish < best.finish || (candidate.finish === best.finish && candidate.order < best.order)
        ? candidate
        : best,
    ).type;
};

const choosers: Record<Policy, (simulation: Simulation) => string> = {
  [Policy.Priority]: priorityType,
  [Policy.Lookahead]: lookaheadType,
};

export const simulate = (tasks: readonly Task[], config: SystemConfig, policy = Policy.Lookahead): Schedule => {
  const simulation = Simulation.start(tasks, config);
  while (!simulation.done) {
    simulation.execute(choosers[policy](simulation));
  }
  const sequentialTime = tasks.reduce((total, task) => total + task.duration, 0);
  const parallelTime = simulation.time;
  const speedup = parallelTime === 0 ? 1 : sequentialTime / parallelTime;
  const usedProcessors = new Set(simulation.slots.map((slot) => slot.processor)).size;
  return {
    config,
    tasks,
    slots: simulation.slots,
    transfers: simulation.transfers,
    steps: simulation.steps,
    sequentialTime,
    parallelTime,
    speedup,
    efficiency: speedup / config.processors,
    usedProcessors,
    usedEfficiency: usedProcessors === 0 ? 1 : speedup / usedProcessors,
  };
};
