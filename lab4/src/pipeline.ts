import { canonical, format } from "../../lab2/src/algebra/format.ts";
import type { Rewrite } from "../../lab2/src/algebra/simplify.ts";
import type { Term } from "../../lab2/src/algebra/terms.ts";
import { Outcome, parallelize, type PipelineResult } from "../../lab2/src/pipeline.ts";
import { buildTree } from "../../lab2/src/tree/build.ts";
import type { TreeNode } from "../../lab2/src/tree/tree.ts";
import { formMetrics, type FormMetrics } from "../../lab3/src/costs.ts";
import { factorings, type Factoring } from "./associative.ts";

export const defaultLimit = 60;

const greedyReserve = 20;

export interface AssociativeForm {
  readonly index: number;
  readonly text: string;
  readonly term: Term;
  readonly tree: TreeNode;
  readonly metrics: FormMetrics;
  readonly depth: number;
  readonly parent?: number;
  readonly step?: Factoring;
}

export interface AssociativeResult {
  readonly source: string;
  readonly prepared: PipelineResult;
  readonly rewrites: readonly Rewrite[];
  readonly forms: readonly AssociativeForm[];
  readonly best?: AssociativeForm;
  readonly compact?: AssociativeForm;
  readonly truncated: boolean;
}

const formOf = (index: number, term: Term, depth: number, parent?: number, step?: Factoring): AssociativeForm => {
  const tree = buildTree(term);
  return { index, text: format(term), term, tree, metrics: formMetrics(tree), depth, parent, step };
};

const compare = (left: AssociativeForm, right: AssociativeForm) =>
  left.metrics.criticalTime - right.metrics.criticalTime ||
  left.metrics.operations - right.metrics.operations ||
  left.metrics.sequentialTime - right.metrics.sequentialTime ||
  left.metrics.height - right.metrics.height ||
  left.index - right.index;

const byOperations = (left: AssociativeForm, right: AssociativeForm) =>
  left.metrics.operations - right.metrics.operations ||
  left.metrics.sequentialTime - right.metrics.sequentialTime ||
  left.metrics.criticalTime - right.metrics.criticalTime ||
  left.index - right.index;

export const explore = (root: Term, limit = defaultLimit) => {
  const forms: AssociativeForm[] = [formOf(0, root, 0)];
  const seen = new Set([canonical(root)]);
  let truncated = false;
  for (let cursor = 0; cursor < forms.length; cursor += 1) {
    const current = forms[cursor]!;
    for (const derived of factorings(current.term)) {
      const key = canonical(derived.term);
      if (seen.has(key)) continue;
      if (forms.length >= limit) {
        truncated = true;
        break;
      }
      seen.add(key);
      forms.push(formOf(forms.length, derived.term, current.depth + 1, current.index, derived.step));
    }
    if (truncated) break;
  }
  return { forms, truncated };
};

const greedyChain = (forms: AssociativeForm[], seen: Set<string>, start: AssociativeForm, limit: number) => {
  let current = start;
  for (;;) {
    const options = factorings(current.term).map((derived) => ({ derived, form: formOf(-1, derived.term, 0) }));
    if (options.length === 0) return;
    const chosen = options.reduce((best, option) =>
      option.form.metrics.operations < best.form.metrics.operations ||
      (option.form.metrics.operations === best.form.metrics.operations &&
        option.form.metrics.criticalTime < best.form.metrics.criticalTime)
        ? option
        : best,
    );
    const key = canonical(chosen.derived.term);
    const known = forms.find((form) => canonical(form.term) === key);
    if (known) {
      current = known;
      continue;
    }
    if (forms.length >= limit) return;
    seen.add(key);
    const next = formOf(forms.length, chosen.derived.term, current.depth + 1, current.index, chosen.derived.step);
    forms.push(next);
    current = next;
  }
};

export const derivation = (forms: readonly AssociativeForm[], form: AssociativeForm): string[] =>
  form.parent === undefined ? [] : [...derivation(forms, forms[form.parent]!), form.step!.factor];

export const associate = (source: string, limit = defaultLimit): AssociativeResult => {
  const prepared = parallelize(source);
  if (prepared.outcome !== Outcome.Parallelized) {
    return { source, prepared, rewrites: [], forms: [], truncated: false };
  }
  const { forms, truncated } = explore(prepared.simplified, limit);
  greedyChain(forms, new Set(forms.map((form) => canonical(form.term))), forms[0]!, limit + greedyReserve);
  const best = [...forms].sort(compare)[0];
  const compact = [...forms].sort(byOperations)[0];
  return { source, prepared, rewrites: prepared.rewrites, forms, best, compact, truncated };
};
