import { describe, expect, it } from "vitest";
import { toInfix } from "../../lab2/src/tree/render.ts";
import { dividesByZero, evaluateAst, evaluateTree } from "../../lab2/src/evaluate.ts";
import { Outcome, parallelize } from "../../lab2/src/pipeline.ts";
import { environmentFor } from "../../lab2/tests/helpers.ts";
import { variant13 } from "../../lab5/src/system.ts";
import { candidatesOf, FormSource, research, sweep } from "../src/research.ts";
import { lab6Samples, mainExpression } from "../src/samples.ts";

describe("множина форм", () => {
  it("містить дерево ЛР2, комутативні, асоціативні і комбіновані форми", () => {
    const sources = new Set(candidatesOf(mainExpression).map((candidate) => candidate.source));
    expect(sources).toEqual(
      new Set([FormSource.Parallel, FormSource.Commutative, FormSource.Associative, FormSource.Combined]),
    );
  });

  it("форми не повторюються", () => {
    const keys = candidatesOf(mainExpression).map((candidate) => toInfix(candidate.tree));
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("кожна форма має те саме значення, що й вихідний вираз", () => {
    lab6Samples.forEach(({ expression }) => {
      const result = parallelize(expression);
      if (result.outcome !== Outcome.Parallelized) throw new Error(expression);
      [1, 2, 3].forEach((seed) => {
        const environment = environmentFor(expression, seed);
        if (dividesByZero(() => evaluateAst(result.ast, environment))) return;
        const expected = evaluateAst(result.ast, environment);
        candidatesOf(expression).forEach((candidate) => {
          expect(evaluateTree(candidate.tree, environment)).toBeCloseTo(expected, 9);
        });
      });
    });
  });

  it("некоректний вираз не дає форм", () => {
    expect(research("a+*b").best).toBeUndefined();
  });
});

describe("дослідження на моделі", () => {
  const result = research(mainExpression);

  it("рейтинг відсортований за часом паралельного виконання", () => {
    const times = result.ranking.map((item) => item.schedule.parallelTime);
    expect(times).toEqual([...times].sort((left, right) => left - right));
  });

  it("найкраща форма не гірша за дерево ЛР2", () => {
    expect(result.best!.schedule.parallelTime).toBeLessThanOrEqual(result.baseline!.schedule.parallelTime);
  });

  it("для досліджуваного виразу асоціативна форма виграє в дерева ЛР2", () => {
    expect(result.baseline!.schedule.parallelTime).toBe(15);
    expect(result.best!.schedule.parallelTime).toBe(13);
    expect(result.best!.source).toBe(FormSource.Associative);
  });

  it("для A3 найкраща форма (b-2)*(a+c) виконується за 4 такти", () => {
    const small = research("a*b-2*a+b*c-c*2");
    expect(small.best!.text).toBe("(b-2)*(a+c)");
    expect(small.best!.schedule.parallelTime).toBe(4);
  });

  it("на одному процесорі час кожної форми дорівнює послідовному", () => {
    result.ranking.slice(0, 10).forEach((item) => {
      const [single] = sweep(item, [1], variant13);
      expect(single!.schedule.parallelTime).toBe(item.schedule.sequentialTime);
    });
  });

  it("усі форми промодельовані з однаковими параметрами системи", () => {
    result.measured.forEach((item) => expect(item.schedule.config).toEqual(variant13));
  });
});
