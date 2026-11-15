import { Outcome, parallelize, type PipelineResult } from "../../lab2/src/pipeline.ts";
import type { TreeNode } from "../../lab2/src/tree/tree.ts";
import { simulate, type Schedule } from "./scheduler.ts";
import { variant13, type SystemConfig } from "./system.ts";
import { buildTasks } from "./tasks.ts";

export interface ModelResult {
  readonly source: string;
  readonly prepared: PipelineResult;
  readonly schedule?: Schedule;
}

export const modelTree = (tree: TreeNode, config: SystemConfig = variant13): Schedule =>
  simulate(buildTasks(tree, config), config);

export const model = (source: string, config: SystemConfig = variant13): ModelResult => {
  const prepared = parallelize(source);
  if (prepared.outcome !== Outcome.Parallelized) {
    return { source, prepared };
  }
  return { source, prepared, schedule: modelTree(prepared.tree, config) };
};
