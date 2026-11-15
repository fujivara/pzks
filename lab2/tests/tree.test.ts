import { describe, expect, it } from "vitest";
import { toAsciiTree, toInfix } from "../src/tree/render.ts";
import { formOf, parallelized, shapeOf } from "./helpers.ts";

const minimalHeight = (operands: number) => Math.ceil(Math.log2(operands));

describe("мінімальна висота для однорідних ланцюжків", () => {
  const names = Array.from({ length: 40 }, (_, index) => `x${index}`);

  it.each(Array.from({ length: 39 }, (_, index) => index + 2))("сума з %i доданків", (count) => {
    const expression = names.slice(0, count).join("+");
    expect(shapeOf(expression)).toEqual({
      height: minimalHeight(count),
      operations: count - 1,
      width: Math.floor(count / 2),
    });
  });

  it.each(Array.from({ length: 39 }, (_, index) => index + 2))("різниця з %i операндів", (count) => {
    expect(shapeOf(names.slice(0, count).join("-")).height).toBe(minimalHeight(count));
  });

  it.each(Array.from({ length: 39 }, (_, index) => index + 2))("добуток з %i множників", (count) => {
    expect(shapeOf(names.slice(0, count).join("*")).height).toBe(minimalHeight(count));
  });

  it.each(Array.from({ length: 39 }, (_, index) => index + 2))("частка з %i операндів", (count) => {
    expect(shapeOf(names.slice(0, count).join("/")).height).toBe(minimalHeight(count));
  });
});

describe("форма дерева", () => {
  it.each([
    ["a+b", "a+b"],
    ["a-b", "a-b"],
    ["a+b+c", "(a+b)+c"],
    ["a-b-c", "(a-b)-c"],
    ["a-b-c-d", "(a-b)-(c+d)"],
    ["a/b/c/d", "(a/b)/(c*d)"],
    ["a*b/c/d", "(a*b)/(c*d)"],
    ["a+b*c+d", "(a+d)+(b*c)"],
    ["a+b*c", "a+(b*c)"],
    ["-a-b", "-(a+b)"],
    ["-a+b", "b-a"],
    ["1/x/y", "1/(x*y)"],
    ["f(a+b, c)", "f(a+b, c)"],
    ["f()+g()", "f()+g()"],
    ["a*(b+c)", "a*(b+c)"],
  ])("'%s' -> %s", (expression, expected) => {
    expect(formOf(expression)).toBe(expected);
  });

  it("підвирази в дужках з множенням теж розпаралелюються", () => {
    expect(formOf("x*(a+b+c+d)")).toBe("x*((a+b)+(c+d))");
  });

  it("функція є операцією, а її аргументи будуються окремо", () => {
    expect(shapeOf("sin(a+b+c+d)")).toEqual({ height: 3, operations: 4, width: 2 });
    expect(shapeOf("rand()")).toEqual({ height: 1, operations: 1, width: 1 });
  });

  it("складна гілка об'єднується з легшими першими", () => {
    expect(formOf("a*b*c*d*e*f*g*h + x + y")).toBe("(((a*b)*(c*d))*((e*f)*(g*h)))+(x+y)");
  });
});

describe("яруси дерева", () => {
  it("приклад з пам'ятки: a+b*c + k - x - d - e - f/g/h/q", () => {
    const { metrics, tree } = parallelized("a+b*c + k - x - d - e - f/g/h/q");
    expect(metrics.levels.map((level) => level.map((node) => node.label))).toEqual([
      ["+", "*", "+", "/", "*"],
      ["-", "-", "/"],
      ["+"],
      ["-"],
    ]);
    expect(toInfix(tree)).toBe("(((a+k)-e)+((b*c)-(x+d)))-((f/g)/(h*q))");
  });
});

describe("текстове зображення дерева", () => {
  it("малює гілки з відступами", () => {
    expect(toAsciiTree(parallelized("a-b*c").tree)).toBe(["-", "├── a", "└── *", "    ├── b", "    └── c"].join("\n"));
  });

  it("позначає функції дужками", () => {
    expect(toAsciiTree(parallelized("f(x)").tree)).toBe(["f()", "└── x"].join("\n"));
  });
});
