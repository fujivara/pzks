import { describe, expect, it } from "vitest";
import { analyze } from "../src/syntax/analyzer.ts";
import { createRandom, pick } from "./helpers.ts";

const variables = ["a", "b", "x1", "var_2", "_t", "Q"];
const numbers = ["0", "7", "3.14", ".5", "5.", "0x1F", "0b101", "125"];
const functions = ["sin", "f", "max", "g2"];
const operators = ["+", "-", "*", "/"];

const generate = (random: () => number, depth: number): string => {
  if (depth <= 0) {
    return random() < 0.6 ? pick(random, variables) : pick(random, numbers);
  }
  const choice = random();
  if (choice < 0.1) return pick(random, variables);
  if (choice < 0.16) return pick(random, numbers);
  if (choice < 0.28) return `(${generate(random, depth - 1)})`;
  if (choice < 0.36) {
    const count = Math.floor(random() * 3);
    const args = Array.from({ length: count }, () => generate(random, depth - 1));
    return `${pick(random, functions)}(${args.join(", ")})`;
  }
  if (choice < 0.42) return `-(${generate(random, depth - 1)})`;
  return `${operand(random, depth - 1)} ${pick(random, operators)} ${operand(random, depth - 1)}`;
};

const operand = (random: () => number, depth: number) => {
  const expression = generate(random, depth);
  return expression.startsWith("-") ? `(${expression})` : expression;
};

const samples = (seed: number, count: number) => {
  const random = createRandom(seed);
  return Array.from({ length: count }, () => generate(random, 4));
};

describe("властивості аналізатора на згенерованих виразах", () => {
  const valid = samples(2026, 400);

  it("згенеровані вирази достатньо великі, щоб перевірка мала сенс", () => {
    const averageLength = valid.reduce((total, expression) => total + expression.length, 0) / valid.length;
    expect(averageLength).toBeGreaterThan(30);
  });

  it("усі вирази, побудовані за граматикою, визнаються коректними", () => {
    const rejected = valid.filter((expression) => !analyze(expression).valid);
    expect(rejected).toEqual([]);
  });

  it("зайва закриваюча дужка в кінці завжди знаходиться", () => {
    valid.forEach((expression) => {
      const broken = `${expression})`;
      expect(analyze(broken).diagnostics).toContainEqual({
        position: expression.length,
        length: 1,
        message: "Зайва закриваюча дужка ')' без парної відкриваючої",
      });
    });
  });

  it("оператор у кінці завжди дає помилку незавершеного виразу", () => {
    valid.forEach((expression) => {
      const broken = `${expression} *`;
      expect(analyze(broken).diagnostics.at(-1)).toMatchObject({
        position: broken.length,
        message: "Неочікуваний кінець виразу після оператора '*'",
      });
    });
  });

  it("видалена остання закриваюча дужка дає незакриту відкриваючу", () => {
    valid
      .filter((expression) => expression.endsWith(")"))
      .forEach((expression) => {
        const result = analyze(expression.slice(0, -1));
        expect(result.valid).toBe(false);
        expect(result.diagnostics.map((diagnostic) => diagnostic.message)).toContain(
          "Відкриваюча дужка '(' не має парної закриваючої",
        );
      });
  });

  it("подвоєний бінарний оператор знаходиться на своїй позиції", () => {
    valid
      .filter((expression) => expression.includes(" * "))
      .forEach((expression) => {
        const index = expression.indexOf(" * ");
        const broken = `${expression.slice(0, index)} ** ${expression.slice(index + 3)}`;
        expect(analyze(broken).diagnostics).toContainEqual({
          position: index + 2,
          length: 1,
          message: "Неочікуваний оператор '*' після оператора '*'",
        });
      });
  });
});

describe("інваріанти на випадкових рядках", () => {
  const alphabet = [..."ab1.2x_+-*/(),^# \t", "sin", "0x", "0b"];
  const random = createRandom(7);
  const garbage = Array.from({ length: 1500 }, () =>
    Array.from({ length: 1 + Math.floor(random() * 25) }, () => pick(random, alphabet)).join(""),
  );

  it("аналізатор ніколи не завершується аварійно", () => {
    garbage.forEach((expression) => expect(() => analyze(expression)).not.toThrow());
  });

  it("позиції помилок не виходять за межі виразу та впорядковані", () => {
    garbage.forEach((expression) => {
      const positions = analyze(expression).diagnostics.map((diagnostic) => diagnostic.position);
      expect(positions.every((position) => position >= 0 && position <= expression.length)).toBe(true);
      expect(positions).toEqual([...positions].sort((left, right) => left - right));
    });
  });

  it("вираз коректний тоді й лише тоді, коли помилок немає", () => {
    garbage.forEach((expression) => {
      const result = analyze(expression);
      expect(result.valid).toBe(result.diagnostics.length === 0);
    });
  });

  it("кількість дужок у коректному виразі збалансована", () => {
    garbage
      .filter((expression) => analyze(expression).valid)
      .forEach((expression) => {
        expect(expression.split("(").length).toBe(expression.split(")").length);
      });
  });
});
