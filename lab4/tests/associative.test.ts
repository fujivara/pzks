import { describe, expect, it } from "vitest";
import { canonical } from "../../lab2/src/algebra/format.ts";
import { dividesByZero, evaluateAst, evaluateTree } from "../../lab2/src/evaluate.ts";
import { Outcome } from "../../lab2/src/pipeline.ts";
import { environmentFor, randomExpressions } from "../../lab2/tests/helpers.ts";
import { lab4Samples } from "../src/samples.ts";
import { associate, derivation } from "../src/pipeline.ts";

const texts = (source: string) => associate(source).forms.map((form) => form.text);
const sample = (code: string) => lab4Samples.find((item) => item.code === code)!.expression;

describe("винесення спільного множника", () => {
  it.each([
    ["a*b+a*c", ["a*b+a*c", "a*(b+c)"]],
    ["a*b-a*c", ["a*b-a*c", "a*(b-c)"]],
    ["a+a*b", ["a+a*b", "a*(1+b)"]],
    ["2*x+2*y", ["2*x+2*y", "2*(x+y)"]],
    ["-a*x-a*y", ["-a*x-a*y", "-a*(x+y)"]],
    ["x/a+y/a", ["x/a+y/a", "(x+y)/a"]],
    ["a*b+c", ["a*b+c"]],
    ["a*b*c+a*b*d", ["a*b*c+a*b*d", "a*(b*c+b*d)", "b*(a*c+a*d)", "a*b*(c+d)", "b*a*(c+d)"]],
  ])("'%s'", (source, expected) => {
    expect(texts(source)).toEqual(expected);
  });

  it("множник у дужках впізнається незалежно від знака", () => {
    expect(texts("x*(a-b)+y*(b-a)")).toContain("(a-b)*(x-y)");
  });

  it("спільний множник шукається і всередині функцій та дужок", () => {
    expect(texts("f(a*b+a*c)")).toEqual(["f(a*b+a*c)", "f(a*(b+c))"]);
    expect(texts("x*(a*b+a*c)")).toEqual(["x*(a*b+a*c)", "x*a*(b+c)"]);
  });

  it("форми не повторюються", () => {
    const forms = associate(sample("A7")).forms;
    expect(new Set(forms.map((form) => canonical(form.term))).size).toBe(forms.length);
  });
});

describe("тести з пам'ятки", () => {
  it("A1: можна винести a, b або c", () => {
    expect(texts(sample("A1"))).toEqual(["a*b+a*c+b*c", "a*(b+c)+b*c", "b*(a+c)+a*c", "a*b+c*(a+b)"]);
  });

  it("A2: виноситься множник у дужках", () => {
    expect(texts(sample("A2"))).toEqual(["a*(b-2)+c*(b-2)", "(b-2)*(a+c)"]);
  });

  it("A3: дворівневе винесення приводить до (b-2)*(a+c)", () => {
    const result = associate(sample("A3"));
    expect(result.best!.text).toBe("(b-2)*(a+c)");
    expect(derivation(result.forms, result.best!)).toEqual(["a", "c", "(b-2)"]);
    expect(result.forms[0]!.metrics.operations).toBe(7);
    expect(result.best!.metrics.operations).toBe(3);
  });

  it("A4 і A5: виноситься спільний дільник", () => {
    expect(associate(sample("A4")).best!.text).toBe("(a-c+2)/b");
    expect(associate(sample("A5")).best!.text).toBe("(a-c+2)/(b-1)-t");
  });

  it("A6: кількість операцій зменшується з 22 до 15", () => {
    const result = associate(sample("A6"));
    expect(result.forms[0]!.metrics.operations).toBe(22);
    expect(result.compact!.metrics.operations).toBe(15);
    expect(result.forms.map((form) => form.text)).toContain("a-b*k+b*t-5.9*f*f+f*q+5.9*g*f-g*q-(f+g)/(d+q-w)");
  });

  it("A7: спочатку однакові доданки зводяться оптимізаціями ЛР2", () => {
    const result = associate(sample("A7"));
    expect(result.forms[0]!.text).toContain("6*x/(d+q-w)+9/(d+q-w)");
    expect(result.compact!.metrics.operations).toBeLessThan(result.forms[0]!.metrics.operations);
  });
});

describe("властивості", () => {
  const expressions = [...lab4Samples.map((item) => item.expression), ...randomExpressions(404, 200, 4)];
  const results = expressions.map((expression) => associate(expression, 40));

  it("кожна форма має те саме значення, що й вихідний вираз", () => {
    const mismatches = results.flatMap((result) => {
      if (result.prepared.outcome !== Outcome.Parallelized) return [];
      const ast = result.prepared.ast;
      const environments = [21, 22].map((seed) => environmentFor(result.source, seed));
      return result.forms.flatMap((form) =>
        environments
          .filter((environment) => !dividesByZero(() => evaluateAst(ast, environment)))
          .filter((environment) => {
            const expected = evaluateAst(ast, environment);
            const actual = evaluateTree(form.tree, environment);
            return Math.abs(expected - actual) > 1e-9 * Math.max(1, Math.abs(expected));
          })
          .map(() => `${result.source} | ${form.text}`),
      );
    });
    expect(mismatches).toEqual([]);
  });

  it("кожна нова форма отримана з попередньої одним винесенням", () => {
    results.forEach((result) =>
      result.forms.slice(1).forEach((form) => {
        expect(form.parent).toBeLessThan(form.index);
        expect(form.step).toBeDefined();
        expect(form.depth).toBe(result.forms[form.parent!]!.depth + 1);
      }),
    );
  });

  it("найкоротша форма має не більше операцій, ніж вихідна", () => {
    results.forEach((result) => {
      if (result.forms.length === 0) return;
      expect(result.compact!.metrics.operations).toBeLessThanOrEqual(result.forms[0]!.metrics.operations);
      expect(result.best!.metrics.criticalTime).toBeLessThanOrEqual(result.forms[0]!.metrics.criticalTime);
    });
  });

  it("вирази з діленням на нуль не обробляються", () => {
    expect(associate("a/0+b*c").forms).toEqual([]);
  });
});
