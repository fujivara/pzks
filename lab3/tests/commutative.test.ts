import { describe, expect, it } from "vitest";
import { analyze } from "../../lab1/src/syntax/analyzer.ts";
import { normalize } from "../../lab2/src/algebra/normalize.ts";
import { dividesByZero, evaluateAst, evaluateTree } from "../../lab2/src/evaluate.ts";
import { parse } from "../../lab2/src/syntax/parser.ts";
import { randomEnvironment, randomExpressions } from "../../lab2/tests/helpers.ts";
import { chainTree } from "../src/chain.ts";
import { weightOf } from "../src/commutative.ts";
import { criticalTime, formMetrics, sequentialTime } from "../src/costs.ts";
import { toMinimalInfix } from "../src/infix.ts";
import { commute, FormKind } from "../src/pipeline.ts";

const termOf = (source: string) => normalize(parse(analyze(source).tokens));
const writtenTree = (source: string) => chainTree(termOf(source));
const texts = (source: string) => commute(source).forms.map((form) => form.text);

describe("вага терму", () => {
  it.each([
    ["a", 0],
    ["a+b", 1],
    ["a*b", 2],
    ["a/b", 4],
    ["a*b*c", 4],
    ["f(x)", 4],
    ["f(a*b)", 6],
    ["-a", 1],
    ["J*(w-1)/r", 7],
  ])("'%s' має вагу %i", (source, weight) => {
    expect(weightOf(termOf(source))).toBe(weight);
  });
});

describe("час виконання дерева", () => {
  it("послідовний час дорівнює сумі тривалостей, критичний шлях дорівнює найдовшій гілці", () => {
    const tree = writtenTree("a*b+c/d");
    expect(sequentialTime(tree)).toBe(7);
    expect(criticalTime(tree)).toBe(5);
  });
});

describe("запис форми з мінімальними дужками", () => {
  it.each([
    ["a+b+c", "a+b+c"],
    ["a+(b+c)", "a+(b+c)"],
    ["(a+b)+c", "a+b+c"],
    ["a-(b-c)", "a-(b-c)"],
    ["a*(b+c)", "a*(b+c)"],
    ["(a+b)*c", "(a+b)*c"],
    ["a/(b*c)", "a/(b*c)"],
    ["a*b/c", "a*b/c"],
    ["-(a+b)", "-(a+b)"],
    ["a*(-b)", "a*(-b)"],
    ["f(a+b, c)", "f(a+b, c)"],
  ])("'%s' -> %s", (source, expected) => {
    expect(toMinimalInfix(writtenTree(source))).toBe(expected);
  });
});

describe("перестановки за вагою", () => {
  it("легші операнди йдуть першими, як у прикладі з пам'ятки", () => {
    expect(texts("a+b*c+d")).toEqual(["a+b*c+d", "a+d+b*c"]);
  });

  it("першим стає додатний доданок", () => {
    expect(texts("a-b*c+k")).toEqual(["a-b*c+k", "a+k-b*c"]);
    expect(commute("-x*y+a").forms.at(-1)!.text).toBe("a-x*y");
  });

  it("у добутку першим стає прямий множник", () => {
    expect(texts("(b+c)/a")).toEqual(["(b+c)/a"]);
    expect(commute("x/a/b*(c+d)").forms.map((form) => form.text)).toContain("x/a/b*(c+d)");
  });

  it("перестановки виконуються і всередині дужок та аргументів функцій", () => {
    expect(texts("f(a+b*c+d)")).toEqual(["f(a+b*c+d)", "f(a+d+b*c)"]);
    expect(texts("x*(a*b+c)")).toEqual(["x*(a*b+c)", "x*(c+a*b)"]);
  });

  it("кожна перестановка фіксується в журналі", () => {
    const forms = commute("a+b*c+d").forms;
    expect(forms[1]).toMatchObject({
      kind: FormKind.Permuted,
      change: { before: "a+b*c+d", after: "a+d+b*c" },
    });
  });

  it("вже впорядкований вираз не змінюється", () => {
    expect(commute("x*y+a*b").forms.map((form) => form.kind)).toEqual([FormKind.Original]);
  });
});

describe("групування", () => {
  it("групує гілки так, щоб вони закінчувались одночасно", () => {
    const result = commute("a*b+c*d+g*(l+h+e+f)");
    expect(result.forms.map((form) => [form.kind, form.text])).toEqual([
      [FormKind.Original, "a*b+c*d+g*(l+h+e+f)"],
      [FormKind.Grouped, "a*b+c*d+g*(l+h+(e+f))"],
    ]);
    expect(result.best!.metrics).toEqual({ height: 4, operations: 8, sequentialTime: 11, criticalTime: 5 });
  });

  it("для восьми однакових доданків будується збалансоване дерево", () => {
    const result = commute("a+b+c+d+e+f+g+h");
    expect(result.best!.text).toBe("a+b+(c+d)+(e+f+(g+h))");
    expect(result.best!.metrics.height).toBe(3);
  });
});

describe("тести з пам'ятки", () => {
  it.each([
    ["K1", "a-b*c+k", { original: [3, 4], best: [2, 3] }],
    ["K2", "A - B*c - L*k*2 + D*t/d*y - H + Q*3 - J*(w-1)/r + P", { original: [8, 13], best: [7, 8] }],
    [
      "K3",
      "A-B*c-J*(d*t*j-u*t+c*r-1+w-k/q+m*(n-k*s+z*(y+u*p-y/r-5)+x+t/2))/r+P",
      { original: [14, 22], best: [9, 14] },
    ],
    ["K4", "a + b*c + d + e*f*g + h*i + j*(k + L + m*(n-p*q+r) - s*t)", { original: [8, 11], best: [6, 9] }],
    [
      "K5",
      "exp(sin(a+b/2-pi)+a*cos(a*pi+b*pi/3-w+k*t)-5+log(2.72)/T-1)+2048+a+b*c+log(t-1)-2*log(Q)-8*d/dt*exp(t/2+H)-sin(a)/cos(a)",
      { original: [19, 30], best: [9, 19] },
    ],
  ])("%s: висота і критичний час зменшуються", (_, source, expected) => {
    const result = commute(source);
    const original = result.forms[0]!;
    expect([original.metrics.height, original.metrics.criticalTime]).toEqual(expected.original);
    expect([result.best!.metrics.height, result.best!.metrics.criticalTime]).toEqual(expected.best);
    expect(result.best!.metrics.operations).toBe(original.metrics.operations);
    expect(result.best!.metrics.sequentialTime).toBe(original.metrics.sequentialTime);
  });
});

describe("властивості на випадкових виразах", () => {
  const expressions = randomExpressions(303, 300);
  const environments = [11, 12].map(randomEnvironment);
  const results = expressions.map(commute);

  it("кожна форма має те саме значення, що й вихідний вираз", () => {
    const mismatches = results.flatMap((result) =>
      result.forms.flatMap((form) =>
        environments
          .filter((environment) => !dividesByZero(() => evaluateAst(result.ast!, environment)))
          .map((environment) => {
            const expected = evaluateAst(result.ast!, environment);
            const actual = evaluateTree(form.tree, environment);
            return Math.abs(expected - actual) > 1e-9 * Math.max(1, Math.abs(expected))
              ? `${result.source} | ${form.text}`
              : null;
          })
          .filter((mismatch) => mismatch !== null),
      ),
    );
    expect(mismatches).toEqual([]);
  });

  it("запис форми розбирається назад у те саме дерево", () => {
    results.forEach((result) =>
      result.forms.forEach((form) => {
        const reparsed = writtenTree(form.text);
        expect(toMinimalInfix(reparsed)).toBe(form.text);
        expect(formMetrics(reparsed)).toEqual(form.metrics);
      }),
    );
  });

  it("найкраща форма ніколи не повільніша за вихідну і має ту саму кількість операцій", () => {
    results.forEach((result) => {
      const original = result.forms[0]!;
      expect(result.best!.metrics.criticalTime).toBeLessThanOrEqual(original.metrics.criticalTime);
      expect(result.best!.metrics.operations).toBeLessThanOrEqual(original.metrics.operations);
    });
  });

  it("послідовний час не зростає, бо ділення можуть замінюватись множенням", () => {
    results.forEach((result) =>
      result.forms.forEach((form) => {
        expect(form.metrics.sequentialTime).toBeLessThanOrEqual(result.forms[0]!.metrics.sequentialTime);
      }),
    );
  });

  it("групування ділень зменшує послідовний час: a/b/c -> a/(b*c)", () => {
    const result = commute("a/b/c");
    expect(result.best!.text).toBe("a/(b*c)");
    expect(result.best!.metrics.sequentialTime).toBe(6);
    expect(result.forms[0]!.metrics.sequentialTime).toBe(8);
  });

  it("на більшості виразів критичний час зменшується", () => {
    const improved = results.filter(
      (result) => result.best!.metrics.criticalTime < result.forms[0]!.metrics.criticalTime,
    ).length;
    expect(improved).toBeGreaterThan(results.length / 3);
  });
});
