import { stripVTControlCharacters } from "node:util";
import { describe, expect, it } from "vitest";
import { renderAnalysis } from "../src/report/console.ts";
import { analyze } from "../src/syntax/analyzer.ts";

const render = (expression: string, trace = false) =>
  stripVTControlCharacters(renderAnalysis(analyze(expression), { trace })).split("\n");

describe("виведення результатів аналізу", () => {
  it("вказівники стоять під позиціями помилок", () => {
    const lines = render("a-+(t*5.81.8 - ))/");
    const expressionLine = lines[0]!;
    const pointerLine = lines[3]!;
    const offset = expressionLine.indexOf("a-+");
    const marked = [...pointerLine].flatMap((char, index) => (char === "^" ? [index - offset] : []));
    expect(marked).toEqual([2, 10, 15, 16, 18]);
  });

  it("лінійка позицій має десятки та одиниці для довгих виразів", () => {
    const lines = render("a+b+c+d+e+f");
    expect(lines[1]!.trim()).toBe("0         1");
    expect(lines[2]).toBe("Позиція   01234567890");
  });

  it("помилки пронумеровані у порядку позицій", () => {
    const lines = render("*a + nb -");
    expect(lines.slice(-3)).toEqual([
      "Знайдено помилок: 2",
      "  1. Позиція 0: Некоректний початок виразу: оператор '*'",
      "  2. Позиція 9: Неочікуваний кінець виразу після оператора '-'",
    ]);
  });

  it("для коректного виразу виводяться токени та стани автомата", () => {
    const lines = render("f(x)+1", true);
    expect(lines).toContain("Вираз коректний, помилок не знайдено");
    expect(lines).toContain("Токени    FN(f) LP(() VAR(x) RP()) OP(+) NUM(1)");
    expect(lines.at(-1)).toBe(
      "Стани     start -> afterFunctionName -> afterFunctionOpen -> afterOperand -> afterOperand -> afterOperator -> afterOperand -> afterOperand",
    );
  });
});
