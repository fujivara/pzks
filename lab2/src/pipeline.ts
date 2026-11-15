import { analyze, type AnalysisResult } from "../../lab1/src/syntax/analyzer.ts";
import { format } from "./algebra/format.ts";
import { normalize } from "./algebra/normalize.ts";
import { simplify, type DivisionByZero, type Rewrite } from "./algebra/simplify.ts";
import type { Term } from "./algebra/terms.ts";
import type { Ast } from "./syntax/ast.ts";
import { parse } from "./syntax/parser.ts";
import { buildTree } from "./tree/build.ts";
import { metricsOf, type TreeMetrics, type TreeNode } from "./tree/tree.ts";

export enum Outcome {
  SyntaxErrors = "syntaxErrors",
  DivisionByZero = "divisionByZero",
  Parallelized = "parallelized",
}

interface Base {
  readonly source: string;
  readonly analysis: AnalysisResult;
}

export interface SyntaxFailure extends Base {
  readonly outcome: Outcome.SyntaxErrors;
}

export interface Prepared extends Base {
  readonly ast: Ast;
  readonly simplified: Term;
  readonly simplifiedText: string;
  readonly rewrites: readonly Rewrite[];
}

export interface ZeroDivisionFailure extends Prepared {
  readonly outcome: Outcome.DivisionByZero;
  readonly errors: readonly DivisionByZero[];
}

export interface Parallelized extends Prepared {
  readonly outcome: Outcome.Parallelized;
  readonly tree: TreeNode;
  readonly metrics: TreeMetrics;
}

export type PipelineResult = SyntaxFailure | ZeroDivisionFailure | Parallelized;

export const parallelize = (source: string): PipelineResult => {
  const analysis = analyze(source);
  if (!analysis.valid) {
    return { outcome: Outcome.SyntaxErrors, source, analysis };
  }
  const ast = parse(analysis.tokens);
  const { term, rewrites, errors } = simplify(normalize(ast), source);
  const prepared = { source, analysis, ast, simplified: term, simplifiedText: format(term), rewrites };
  if (errors.length > 0) {
    return { ...prepared, outcome: Outcome.DivisionByZero, errors };
  }
  const tree = buildTree(term);
  return { ...prepared, outcome: Outcome.Parallelized, tree, metrics: metricsOf(tree) };
};
