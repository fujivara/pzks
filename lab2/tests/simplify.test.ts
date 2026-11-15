import { describe, expect, it } from "vitest";
import { Outcome, parallelize } from "../src/pipeline.ts";
import { rewritesOf, simplifiedOf } from "./helpers.ts";

describe("оптимізації з повідомлення викладача", () => {
  it.each([
    ["a+b+0", "a+b"],
    ["a+1*b", "a+b"],
    ["a+b/1", "a+b"],
    ["a+b+c*0", "a+b"],
    ["a+1+2+3+4", "a+10"],
  ])("'%s' -> %s", (expression, expected) => {
    expect(simplifiedOf(expression)).toBe(expected);
  });

  it("a+b/0 -> помилка на позиції 4", () => {
    const result = parallelize("a+b/0");
    expect(result.outcome).toBe(Outcome.DivisionByZero);
    expect(result.outcome === Outcome.DivisionByZero && result.errors).toEqual([
      { position: 4, term: "b/0", divisor: "0" },
    ]);
  });
});

describe("розкриття дужок", () => {
  it.each([
    ["a+(b+c)", "a+b+c"],
    ["a-(b+c)", "a-b-c"],
    ["a-(b-c)", "a-b+c"],
    ["a-(b-(c-d))", "a-b+c-d"],
    ["-(a+b)", "-a-b"],
    ["-(-a)", "a"],
    ["-(-(-a))", "-a"],
    ["(a+b)+(c+d)", "a+b+c+d"],
    ["a/(b*c)", "a/b/c"],
    ["a/(b/c)", "a/b*c"],
    ["a*(b*c)", "a*b*c"],
  ])("'%s' -> %s", (expression, expected) => {
    expect(simplifiedOf(expression)).toBe(expected);
  });

  it.each([
    ["a*(b+c)", "a*(b+c)"],
    ["(a+b)/(c-d)", "(a+b)/(c-d)"],
    ["f(a+(b+c))", "f(a+b+c)"],
  ])("дужки з множенням чи діленням не розкриваються: '%s'", (expression, expected) => {
    expect(simplifiedOf(expression)).toBe(expected);
  });

  it("журнал фіксує кожне розкриття", () => {
    expect(rewritesOf("a-((b-c-d)-(e-f)-g)-h")).toEqual([
      "openBrackets: +(b-c-d) -> b-c-d",
      "openBrackets: -(e-f) -> -e+f",
      "openBrackets: -((b-c-d)-(e-f)-g) -> -b+c+d+e-f+g",
    ]);
  });
});

describe("нейтральні елементи і нуль", () => {
  it.each([
    ["a*1", "a"],
    ["1*a", "a"],
    ["a/1", "a"],
    ["a/1.0", "a"],
    ["a+0", "a"],
    ["0+a", "a"],
    ["a-0", "a"],
    ["0-a", "-a"],
    ["a*0", "0"],
    ["0*a*b*c", "0"],
    ["0/a", "0"],
    ["0/a/b", "0"],
    ["a*0+b", "b"],
    ["(a+b)*0", "0"],
    ["f(x)*0", "0"],
    ["1/x", "1/x"],
    ["1/x/y", "1/x/y"],
  ])("'%s' -> %s", (expression, expected) => {
    expect(simplifiedOf(expression)).toBe(expected);
  });

  it("ділення нуля відрізняється від множення на нуль у журналі", () => {
    expect(rewritesOf("0/x")).toEqual(["zeroDividend: 0/x -> 0"]);
    expect(rewritesOf("x*0")).toEqual(["multiplyByZero: x*0 -> 0"]);
  });
});

describe("обчислення констант", () => {
  it.each([
    ["5040/8/7/6/5/4/3/2", "0.125"],
    ["10-9-8-7-6-5-4-3-2-1", "-35"],
    ["64-(32-16)-8-(4-2-1)", "39"],
    ["2*3*4", "24"],
    ["0x10+0b1", "17"],
    ["0.1+0.2", "0.3"],
    ["1/3", "0.333333333333"],
    ["2*a*3", "6*a"],
    ["a*4/2", "2*a"],
    ["a*2/4", "2*a/4"],
    ["4.8/2", "2.4"],
    ["a/2/2", "a/4"],
    ["a+2-2", "a"],
    ["2-a-2", "-a"],
    ["-(2)", "-2"],
  ])("'%s' -> %s", (expression, expected) => {
    expect(simplifiedOf(expression)).toBe(expected);
  });
});

describe("зведення подібних доданків", () => {
  it.each([
    ["a+a", "2*a"],
    ["a-a", "0"],
    ["a*b+b*a", "2*a*b"],
    ["a*b+b*a-2*a*b", "0"],
    ["2*a+3*a", "5*a"],
    ["a-2*a", "-a"],
    ["b+b*0-1*b", "0"],
    ["f(x)+f(x)", "2*f(x)"],
    ["a/b+a/b", "2*a/b"],
    ["2+2", "4"],
  ])("'%s' -> %s", (expression, expected) => {
    expect(simplifiedOf(expression)).toBe(expected);
  });
});

describe("знак", () => {
  it.each([
    ["a*(-b)", "-a*b"],
    ["(-a)*(-b)", "a*b"],
    ["(-a)/b", "-a/b"],
    ["-(-i)/1.0", "i"],
  ])("'%s' -> %s", (expression, expected) => {
    expect(simplifiedOf(expression)).toBe(expected);
  });
});

describe("ділення на нуль", () => {
  const errorsOf = (expression: string) => {
    const result = parallelize(expression);
    return result.outcome === Outcome.DivisionByZero ? result.errors : [];
  };

  it.each([
    ["a/0", [{ position: 2, term: "a/0", divisor: "0" }]],
    ["a/(1-1)", [{ position: 2, term: "a/(1-1)", divisor: "(1-1)" }]],
    ["a/(b-b)", [{ position: 2, term: "a/(b-b)", divisor: "(b-b)" }]],
    ["a/(0*x)", [{ position: 2, term: "a/(0*x)", divisor: "(0*x)" }]],
    ["0/0", [{ position: 2, term: "0/0", divisor: "0" }]],
    ["f(1/0)", [{ position: 4, term: "1/0", divisor: "0" }]],
    ["a/b/0/c", [{ position: 4, term: "a/b/0/c", divisor: "0" }]],
    [
      "(a/0)*(b/0)",
      [
        { position: 3, term: "(a/0)", divisor: "0" },
        { position: 9, term: "(b/0)", divisor: "0" },
      ],
    ],
  ])("'%s'", (expression, expected) => {
    expect(errorsOf(expression)).toEqual(expected);
  });

  it("ділення на ненульову константу не є помилкою", () => {
    expect(parallelize("a/0.5").outcome).toBe(Outcome.Parallelized);
    expect(parallelize("a/(1-2)").outcome).toBe(Outcome.Parallelized);
  });
});

describe("синтаксично некоректний вираз", () => {
  it("повертає помилки першої лабораторної", () => {
    const result = parallelize("a+*b");
    expect(result.outcome).toBe(Outcome.SyntaxErrors);
    expect(result.analysis.diagnostics.map((diagnostic) => diagnostic.position)).toEqual([2]);
  });
});
