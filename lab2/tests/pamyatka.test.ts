import { describe, expect, it } from "vitest";
import { evaluateAst } from "../src/evaluate.ts";
import { Outcome, parallelize } from "../src/pipeline.ts";
import { formOf, parallelized, rewritesOf, shapeOf, simplifiedOf } from "./helpers.ts";

describe("зелені тести", () => {
  it("М1 a+b+c+d+e+f+g+h: паралельне додавання", () => {
    expect(formOf("a+b+c+d+e+f+g+h")).toBe("((a+b)+(c+d))+((e+f)+(g+h))");
    expect(shapeOf("a+b+c+d+e+f+g+h")).toEqual({ height: 3, operations: 7, width: 4 });
  });

  it("М2 a-b-c-d-e-f-g-h: віднімання замінюється додаванням", () => {
    expect(formOf("a-b-c-d-e-f-g-h")).toBe("((a-b)-(c+d))-((e+f)+(g+h))");
    expect(shapeOf("a-b-c-d-e-f-g-h")).toEqual({ height: 3, operations: 7, width: 4 });
  });

  it("М3 a/b/c/d/e/f/g/h: ділення замінюється множенням", () => {
    expect(formOf("a/b/c/d/e/f/g/h")).toBe("((a/b)/(c*d))/((e*f)*(g*h))");
    expect(shapeOf("a/b/c/d/e/f/g/h")).toEqual({ height: 3, operations: 7, width: 4 });
  });

  it("М4: пріоритет операцій зберігається", () => {
    const expression = "a*(b-4) - 2*b*c - c*d - a*c*d/e/f/g - g-h-i-j";
    expect(formOf(expression)).toBe("(((a*(b-4))-(i+j))-(((2*b)*c)+((c*d)+(g+h))))-(((a*c)*(d/e))/(f*g))");
    expect(shapeOf(expression)).toEqual({ height: 5, operations: 17, width: 8 });
  });
});

describe("жовті тести", () => {
  it("P1 a+(b+c+d+(e+f)+g)+h збігається з М1", () => {
    expect(simplifiedOf("a+(b+c+d+(e+f)+g)+h")).toBe("a+b+c+d+e+f+g+h");
    expect(formOf("a+(b+c+d+(e+f)+g)+h")).toBe(formOf("a+b+c+d+e+f+g+h"));
  });

  it("P2 a-((b-c-d)-(e-f)-g)-h -> a-b+c+d+e-f+g-h", () => {
    expect(simplifiedOf("a-((b-c-d)-(e-f)-g)-h")).toBe("a-b+c+d+e-f+g-h");
    expect(formOf("a-((b-c-d)-(e-f)-g)-h")).toBe("((a-b)+(c+d))+((e-f)+(g-h))");
    expect(shapeOf("a-((b-c-d)-(e-f)-g)-h").height).toBe(3);
  });
});

describe("сині тести", () => {
  it.each([
    ["5040/8/7/6/5/4/3/2", "0.125"],
    ["10-9-8-7-6-5-4-3-2-1", "-35"],
    ["64-(32-16)-8-(4-2-1)", "39"],
  ])("%s = %s", (expression, expected) => {
    expect(formOf(expression)).toBe(expected);
    expect(String(evaluateAst(parallelized(expression).ast, new Map()))).toBe(expected);
  });
});

describe("червоні тести", () => {
  it("S1 спрощується до i-0.4+e/2", () => {
    const expression = "-(-i)/1.0 + 0 - 0*k*h + 2 - 4.8/2 + 1*e/2";
    expect(simplifiedOf(expression)).toBe("i-0.4+e/2");
    expect(formOf(expression)).toBe("(i-0.4)+(e/2)");
    expect(rewritesOf(expression)).toEqual([
      "extractSign: (-i) -> -i",
      "divideByOne: /1.0 -> ",
      "doubleNegation: -(-i)/1.0 -> i",
      "multiplyByZero: 0*k*h -> 0",
      "foldConstants: 4.8/2 -> 2.4",
      "multiplyByOne: *1 -> ",
      "addZero: +0 -> ",
      "foldConstants: 2-2.4 -> -0.4",
    ]);
  });

  it("S2: знаходяться всі три ділення на нуль", () => {
    const result = parallelize("a*2/0 + b/(b+b*0-1*b) - 1/(c*2*4.76*(1-2+1))");
    expect(result.outcome).toBe(Outcome.DivisionByZero);
    expect(result.outcome === Outcome.DivisionByZero && result.errors).toEqual([
      { position: 4, term: "a*2/0", divisor: "0" },
      { position: 10, term: "b/(b+b*0-1*b)", divisor: "(b+b*0-1*b)" },
      { position: 26, term: "1/(c*2*4.76*(1-2+1))", divisor: "(c*2*4.76*(1-2+1))" },
    ]);
  });

  it("S2: після виправлення по одному терму помилок стає менше", () => {
    const errorsCount = (expression: string) => {
      const result = parallelize(expression);
      return result.outcome === Outcome.DivisionByZero ? result.errors.length : 0;
    };
    expect(errorsCount("a*2 + b/(b+b*0-1*b) - 1/(c*2*4.76*(1-2+1))")).toBe(2);
    expect(errorsCount("a*2 + b/(b+b*0-1*b+1) - 1/(c*2*4.76*(1-2+1))")).toBe(1);
    expect(errorsCount("a*2 + b/(b+b*0-1*b+1) - 1/(c*2*4.76*(1-2+2))")).toBe(0);
  });
});
