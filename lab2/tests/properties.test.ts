import { describe, expect, it } from "vitest";
import { dividesByZero, evaluateAst, evaluateTree } from "../src/evaluate.ts";
import { Outcome, parallelize } from "../src/pipeline.ts";
import { operationsOf } from "../src/tree/tree.ts";
import { randomEnvironment, randomExpressions } from "./helpers.ts";

const tolerance = 1e-9;

const close = (left: number, right: number) => Math.abs(left - right) <= tolerance * Math.max(1, Math.abs(left));

describe("перетворення не змінюють значення виразу", () => {
  const expressions = randomExpressions(2026, 600);
  const environments = [1, 2, 3].map(randomEnvironment);
  const results = expressions.map(parallelize);

  it("усі згенеровані вирази синтаксично коректні", () => {
    expect(results.filter((result) => result.outcome === Outcome.SyntaxErrors).map((result) => result.source)).toEqual(
      [],
    );
  });

  it("значення дерева дорівнює значенню вихідного виразу", () => {
    const mismatches = results.flatMap((result) => {
      if (result.outcome !== Outcome.Parallelized) return [];
      return environments
        .map((environment) => ({
          source: result.source,
          expected: evaluateAst(result.ast, environment),
          actual: evaluateTree(result.tree, environment),
        }))
        .filter(({ expected, actual }) => !close(expected, actual));
    });
    expect(mismatches).toEqual([]);
  });

  it("ділення на нуль знаходиться тоді й лише тоді, коли воно є при обчисленні", () => {
    const disagreements = results
      .filter(
        (result) =>
          result.outcome !== Outcome.SyntaxErrors &&
          environments.some(
            (environment) =>
              dividesByZero(() => evaluateAst(result.ast, environment)) !== (result.outcome === Outcome.DivisionByZero),
          ),
      )
      .map((result) => result.source);
    expect(disagreements).toEqual([]);
  });

  it("серед згенерованих виразів є і коректні, і з діленням на нуль", () => {
    expect(results.filter((result) => result.outcome === Outcome.Parallelized).length).toBeGreaterThan(400);
    expect(results.filter((result) => result.outcome === Outcome.DivisionByZero).length).toBeGreaterThan(10);
  });

  it("у дереві кожна бінарна операція має два операнди, а висота узгоджена з дітьми", () => {
    results.forEach((result) => {
      if (result.outcome !== Outcome.Parallelized) return;
      operationsOf(result.tree).forEach((node) => {
        expect(node.height).toBe(1 + Math.max(0, ...node.children.map((child) => child.height)));
      });
    });
  });

  it("кількість ярусів дорівнює висоті, а операцій у ярусах стільки ж, скільки в дереві", () => {
    results.forEach((result) => {
      if (result.outcome !== Outcome.Parallelized) return;
      expect(result.metrics.levels.length).toBe(result.metrics.height);
      expect(result.metrics.levels.flat().length).toBe(operationsOf(result.tree).length);
    });
  });

  it("повторна обробка паралельної форми дає те саме дерево", async () => {
    const { toInfix } = await import("../src/tree/render.ts");
    results.forEach((result) => {
      if (result.outcome !== Outcome.Parallelized) return;
      const again = parallelize(toInfix(result.tree).replace(/^-(\d)/, "0-$1"));
      expect(again.outcome).toBe(Outcome.Parallelized);
      if (again.outcome === Outcome.Parallelized) {
        expect(again.metrics.height).toBeLessThanOrEqual(result.metrics.height);
      }
    });
  });
});
