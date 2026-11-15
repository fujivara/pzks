import { OperationKind } from "../../lab2/src/tree/tree.ts";
import { Topology, type SystemConfig } from "./system.ts";

export const topologyTitles: Record<Topology, string> = {
  [Topology.Ring]: "кільце",
  [Topology.Line]: "лінійка",
  [Topology.Complete]: "повнозв'язна",
};

const decimals = 3;

export const formatRatio = (value: number) => value.toFixed(decimals);

export const Messages = {
  notParallelizable: () => "Вираз не пройшов обробку другої лабораторної, модель не запускається:",
  parallelForm: () => "Паралельна форма (ЛР2)",
  system: (config: SystemConfig) =>
    `Система: матрична, процесорів ${config.processors}, топологія ${topologyTitles[config.topology]}, пересилка ${config.hopTime} такт на крок`,
  durations: (config: SystemConfig) =>
    `Тривалості: + і - ${config.durations[OperationKind.Add]}, * ${config.durations[OperationKind.Multiply]}, / ${config.durations[OperationKind.Divide]}, функція ${config.durations[OperationKind.Call]}`,
  tasksTitle: (count: number) => `Операції (${count}):`,
  stepsTitle: () => "Кроки виконання:",
  transfersTitle: (count: number) => `Пересилки (${count}):`,
  noTransfers: () => "Пересилок немає",
  ganttTitle: () => "Діаграма Ганта (~ пересилка даних):",
  noOperations: () => "Вираз не містить операцій, моделювати нічого",
  metrics: () => "Характеристики:",
  sequential: (value: number) => `T1 (послідовно) = ${value}`,
  parallel: (value: number) => `Tp (паралельно) = ${value}`,
  speedup: (value: number) => `S = T1 / Tp = ${formatRatio(value)}`,
  efficiency: (value: number, processors: number) => `E = S / P = ${formatRatio(value)} (P = ${processors})`,
  usedEfficiency: (value: number, processors: number) =>
    `E відносно задіяних процесорів = ${formatRatio(value)} (задіяно ${processors})`,
  step: (start: number, end: number, type: string, placements: string) =>
    `такти ${start}-${end}: ${type} -> ${placements}`,
  transfer: (label: string, from: number, to: number, start: number, end: number) =>
    `${label}: P${from + 1} -> P${to + 1}, такти ${start}-${end}`,
  task: (label: string, expression: string, priority: number) => `${label} = ${expression} (пріоритет ${priority})`,
} as const;
