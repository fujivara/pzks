import { Outcome, parallelize } from "../../lab2/src/pipeline.ts";
import type { TreeNode } from "../../lab2/src/tree/tree.ts";
import { toInfix } from "../../lab2/src/tree/render.ts";
import { commute } from "../../lab3/src/pipeline.ts";
import { toMinimalInfix } from "../../lab3/src/infix.ts";
import { associate } from "../../lab4/src/pipeline.ts";
import { modelTree } from "../../lab5/src/pipeline.ts";
import type { Schedule } from "../../lab5/src/scheduler.ts";
import { variant13, type SystemConfig } from "../../lab5/src/system.ts";

export enum FormSource {
  Parallel = "parallel",
  Commutative = "commutative",
  Associative = "associative",
  Combined = "combined",
}

export interface Candidate {
  readonly source: FormSource;
  readonly label: string;
  readonly text: string;
  readonly tree: TreeNode;
}

export interface Measured extends Candidate {
  readonly schedule: Schedule;
}

export interface Research {
  readonly expression: string;
  readonly config: SystemConfig;
  readonly measured: readonly Measured[];
  readonly ranking: readonly Measured[];
  readonly best?: Measured;
  readonly baseline?: Measured;
}

const parallelCandidate = (expression: string): Candidate[] => {
  const result = parallelize(expression);
  return result.outcome === Outcome.Parallelized
    ? [{ source: FormSource.Parallel, label: "ЛР2", text: toMinimalInfix(result.tree), tree: result.tree }]
    : [];
};

const commutativeCandidates = (expression: string): Candidate[] =>
  commute(expression).forms.map((form, index) => ({
    source: FormSource.Commutative,
    label: `К${index}`,
    text: form.text,
    tree: form.tree,
  }));

const associativeCandidates = (expression: string): Candidate[] =>
  associate(expression).forms.flatMap((form) => {
    const grouped = commute(form.text).best;
    const associative: Candidate = {
      source: FormSource.Associative,
      label: `А${form.index}`,
      text: form.text,
      tree: form.tree,
    };
    return grouped
      ? [
          associative,
          { source: FormSource.Combined, label: `А${form.index}+К`, text: grouped.text, tree: grouped.tree },
        ]
      : [associative];
  });

const uniqueByTree = (candidates: readonly Candidate[]) => {
  const seen = new Set<string>();
  return candidates.filter((candidate) => {
    const key = toInfix(candidate.tree);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const byResult = (left: Measured, right: Measured) =>
  left.schedule.parallelTime - right.schedule.parallelTime ||
  left.schedule.sequentialTime - right.schedule.sequentialTime ||
  left.schedule.tasks.length - right.schedule.tasks.length;

export const candidatesOf = (expression: string): Candidate[] =>
  uniqueByTree([
    ...parallelCandidate(expression),
    ...commutativeCandidates(expression),
    ...associativeCandidates(expression),
  ]);

export const research = (expression: string, config: SystemConfig = variant13): Research => {
  const measured = candidatesOf(expression).map((candidate) => ({
    ...candidate,
    schedule: modelTree(candidate.tree, config),
  }));
  const ranking = [...measured].sort(byResult);
  return {
    expression,
    config,
    measured,
    ranking,
    best: ranking[0],
    baseline: measured.find((candidate) => candidate.source === FormSource.Parallel),
  };
};

export const sweep = (candidate: Candidate, counts: readonly number[], config: SystemConfig = variant13) =>
  counts.map((processors) => ({ processors, schedule: modelTree(candidate.tree, { ...config, processors }) }));
