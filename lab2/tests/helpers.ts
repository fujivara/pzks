import { createRandom, pick } from "../../lab1/tests/helpers.ts";
import { format } from "../src/algebra/format.ts";
import { Outcome, parallelize, type Parallelized, type PipelineResult } from "../src/pipeline.ts";
import { toInfix } from "../src/tree/render.ts";

export { createRandom, pick };

export const parallelized = (expression: string): Parallelized => {
  const result = parallelize(expression);
  if (result.outcome !== Outcome.Parallelized) {
    throw new Error(`Expected a tree for ${expression}, got ${result.outcome}`);
  }
  return result;
};

export const formOf = (expression: string) => toInfix(parallelized(expression).tree);

export const simplifiedOf = (expression: string) => {
  const result: PipelineResult = parallelize(expression);
  if (result.outcome === Outcome.SyntaxErrors) {
    throw new Error(`Syntax errors in ${expression}`);
  }
  return format(result.simplified);
};

export const rewritesOf = (expression: string) => {
  const result = parallelize(expression);
  if (result.outcome === Outcome.SyntaxErrors) {
    throw new Error(`Syntax errors in ${expression}`);
  }
  return result.rewrites.map((rewrite) => `${rewrite.rule}: ${rewrite.before} -> ${rewrite.after}`);
};

export const shapeOf = (expression: string) => {
  const { metrics } = parallelized(expression);
  return { height: metrics.height, operations: metrics.operations, width: metrics.width };
};

const variables = ["a", "b", "c", "x", "y", "k"];
const numbers = ["0", "1", "2", "7", "3.5", ".5", "0x1F", "0b11"];
const functions = ["sin", "f", "max"];
const operators = ["+", "-", "*", "/"];

const generate = (random: () => number, depth: number): string => {
  if (depth <= 0) {
    return random() < 0.7 ? pick(random, variables) : pick(random, numbers);
  }
  const choice = random();
  if (choice < 0.1) return pick(random, variables);
  if (choice < 0.16) return pick(random, numbers);
  if (choice < 0.26) return `(${generate(random, depth - 1)})`;
  if (choice < 0.32) {
    const count = Math.floor(random() * 3);
    return `${pick(random, functions)}(${Array.from({ length: count }, () => generate(random, depth - 1)).join(", ")})`;
  }
  if (choice < 0.38) return `-(${generate(random, depth - 1)})`;
  return `${operand(random, depth - 1)}${pick(random, operators)}${operand(random, depth - 1)}`;
};

const operand = (random: () => number, depth: number) => {
  const expression = generate(random, depth);
  return expression.startsWith("-") ? `(${expression})` : expression;
};

export const randomExpressions = (seed: number, count: number, depth = 5) => {
  const random = createRandom(seed);
  return Array.from({ length: count }, () => generate(random, depth));
};

export const randomEnvironment = (seed: number) => {
  const random = createRandom(seed);
  return new Map(variables.map((name) => [name, 0.5 + random() * 2.5]));
};

export const variableNames = variables;

export const environmentFor = (source: string, seed: number) => {
  const random = createRandom(seed);
  const names = [...new Set(source.match(/[A-Za-z_]\w*(?!\s*\()/g) ?? [])];
  return new Map(names.map((name) => [name, 0.5 + random() * 2.5]));
};
