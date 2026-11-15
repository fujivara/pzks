import { describe, expect, it } from "vitest";
import { Operator } from "../../lab1/src/lexer/tokens.ts";
import { analyze } from "../../lab1/src/syntax/analyzer.ts";
import { NodeKind, type Ast } from "../src/syntax/ast.ts";
import { parse } from "../src/syntax/parser.ts";

const parsed = (source: string) => parse(analyze(source).tokens);

const show = (node: Ast): string => {
  switch (node.kind) {
    case NodeKind.Number:
      return node.text;
    case NodeKind.Variable:
      return node.name;
    case NodeKind.Call:
      return `${node.name}[${node.args.map(show).join(" ")}]`;
    case NodeKind.Unary:
      return `(${node.operator}u ${show(node.operand)})`;
    case NodeKind.Binary:
      return `(${node.operator} ${show(node.left)} ${show(node.right)})`;
  }
};

describe("побудова синтаксичного дерева", () => {
  it.each([
    ["a+b*c", "(+ a (* b c))"],
    ["a*b+c", "(+ (* a b) c)"],
    ["a-b-c", "(- (- a b) c)"],
    ["a/b/c", "(/ (/ a b) c)"],
    ["a-b*c/d+e", "(+ (- a (/ (* b c) d)) e)"],
    ["(a+b)*c", "(* (+ a b) c)"],
    ["-a+b", "(+ (-u a) b)"],
    ["-a*b", "(-u (* a b))"],
    ["+a", "(+u a)"],
    ["f()", "f[]"],
    ["f(a, b+c, -d)", "f[a (+ b c) (-u d)]"],
    ["sin(x)*cos(y)", "(* sin[x] cos[y])"],
    ["((a))", "a"],
    ["0x1F+0b11", "(+ 0x1F 0b11)"],
  ])("'%s' -> %s", (source, expected) => {
    expect(show(parsed(source))).toBe(expected);
  });

  it("зберігає позиції вузлів і позначає дужки", () => {
    const node = parsed("a*(b+c)");
    expect(node).toMatchObject({ kind: NodeKind.Binary, operator: Operator.Multiply, span: { start: 0, end: 7 } });
    const right = (node as Extract<Ast, { kind: NodeKind.Binary }>).right;
    expect(right).toMatchObject({ grouped: true, span: { start: 2, end: 7 } });
  });

  it("числа зберігають значення в будь-якому форматі", () => {
    expect(parsed("0x1F")).toMatchObject({ kind: NodeKind.Number, value: 31 });
    expect(parsed("0b101")).toMatchObject({ kind: NodeKind.Number, value: 5 });
    expect(parsed(".5")).toMatchObject({ kind: NodeKind.Number, value: 0.5 });
  });
});
