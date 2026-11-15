import { analyze, type AnalysisResult } from "../../lab1/src/syntax/analyzer.ts";
import { format } from "../../lab2/src/algebra/format.ts";
import { normalize } from "../../lab2/src/algebra/normalize.ts";
import { TermKind, type Term } from "../../lab2/src/algebra/terms.ts";
import type { Ast } from "../../lab2/src/syntax/ast.ts";
import { parse } from "../../lab2/src/syntax/parser.ts";
import type { TreeNode } from "../../lab2/src/tree/tree.ts";
import { chainTree } from "./chain.ts";
import { groupedTree, permutations, weightOf } from "./commutative.ts";
import { formMetrics, type FormMetrics } from "./costs.ts";
import { toMinimalInfix } from "./infix.ts";

export enum FormKind {
  Original = "original",
  Permuted = "permuted",
  Grouped = "grouped",
}

export interface Form {
  readonly kind: FormKind;
  readonly text: string;
  readonly tree: TreeNode;
  readonly metrics: FormMetrics;
  readonly change?: { readonly before: string; readonly after: string };
}

export interface WeightedOperand {
  readonly text: string;
  readonly weight: number;
}

export interface CommutativeResult {
  readonly source: string;
  readonly analysis: AnalysisResult;
  readonly ast?: Ast;
  readonly forms: readonly Form[];
  readonly best?: Form;
  readonly weights: readonly WeightedOperand[];
}

const formOf = (kind: FormKind, tree: TreeNode, change?: Form["change"]): Form => ({
  kind,
  text: toMinimalInfix(tree),
  tree,
  metrics: formMetrics(tree),
  change,
});

const better = (left: Form, right: Form) =>
  left.metrics.criticalTime - right.metrics.criticalTime ||
  left.metrics.height - right.metrics.height ||
  left.metrics.operations - right.metrics.operations;

const topLevelWeights = (term: Term): WeightedOperand[] => {
  const operands =
    term.kind === TermKind.Sum
      ? term.addends.map(({ term: inner }) => inner)
      : term.kind === TermKind.Product
        ? term.factors.map(({ term: inner }) => inner)
        : [term];
  return operands.map((operand) => ({ text: format(operand), weight: weightOf(operand) }));
};

const unique = (forms: readonly Form[]) =>
  forms.filter((form, index) => forms.findIndex((other) => other.text === form.text) === index);

export const commute = (source: string): CommutativeResult => {
  const analysis = analyze(source);
  if (!analysis.valid) {
    return { source, analysis, forms: [], weights: [] };
  }
  const ast = parse(analysis.tokens);
  const term = normalize(ast);
  const steps = permutations(term);
  const sorted = steps.at(-1)?.term ?? term;
  const forms = unique([
    formOf(FormKind.Original, chainTree(term)),
    ...steps.map((step) => formOf(FormKind.Permuted, chainTree(step.term), { before: step.before, after: step.after })),
    formOf(FormKind.Grouped, groupedTree(sorted)),
  ]);
  const best = [...forms].sort(better)[0];
  return { source, analysis, ast, forms, best, weights: topLevelWeights(term) };
};
