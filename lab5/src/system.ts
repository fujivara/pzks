import { OperationKind } from "../../lab2/src/tree/tree.ts";
import { durations } from "../../lab3/src/costs.ts";

export enum Topology {
  Ring = "ring",
  Line = "line",
  Complete = "complete",
}

export interface SystemConfig {
  readonly processors: number;
  readonly topology: Topology;
  readonly hopTime: number;
  readonly durations: Readonly<Record<OperationKind, number>>;
}

export const variant13: SystemConfig = {
  processors: 8,
  topology: Topology.Ring,
  hopTime: 1,
  durations,
};

const distances: Record<Topology, (from: number, to: number, processors: number) => number> = {
  [Topology.Ring]: (from, to, processors) => {
    const direct = Math.abs(from - to);
    return Math.min(direct, processors - direct);
  },
  [Topology.Line]: (from, to) => Math.abs(from - to),
  [Topology.Complete]: (from, to) => (from === to ? 0 : 1),
};

export const distance = (config: SystemConfig, from: number, to: number) =>
  distances[config.topology](from, to, config.processors);

export const transferTime = (config: SystemConfig, from: number, to: number) =>
  distance(config, from, to) * config.hopTime;
