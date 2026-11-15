import { describe, expect, it } from "vitest";
import { tokenize } from "../src/lexer/lexer.ts";
import { TokenKind } from "../src/lexer/tokens.ts";

const kinds = (source: string) => tokenize(source).map((token) => [token.kind, token.text]);

describe("лексичний аналіз: числа", () => {
  it.each([
    ["0", 0],
    ["7", 7],
    ["007", 7],
    ["125", 125],
    ["3.14", 3.14],
    ["0.5", 0.5],
    [".5", 0.5],
    ["5.", 5],
    ["0x1F", 31],
    ["0XfF", 255],
    ["0b101", 5],
    ["0B0", 0],
  ])("'%s' -> число зі значенням %d", (source, value) => {
    const [token] = tokenize(source);
    expect(token).toMatchObject({ kind: TokenKind.Number, text: source, position: 0, value });
  });

  it.each([
    ["1.2.3", 3, "Зайва десяткова крапка в числі '1.2.3'"],
    ["127.0.0.1", 5, "Зайва десяткова крапка в числі '127.0.0.1'"],
    ["1..2", 2, "Зайва десяткова крапка в числі '1..2'"],
    ["6.07ab", 4, "Недопустимий символ 'a' у числі '6.07ab'"],
    ["9f.89", 1, "Недопустимий символ 'f' у числі '9f.89'"],
    ["0x0R", 3, "Недопустима цифра 'R' у шістнадцятковій константі '0x0R'"],
    ["0xG1", 2, "Недопустима цифра 'G' у шістнадцятковій константі '0xG1'"],
    ["0b20", 2, "Недопустима цифра '2' у двійковій константі '0b20'"],
    ["0b1012", 5, "Недопустима цифра '2' у двійковій константі '0b1012'"],
    ["0x", 0, "Порожня константа у шістнадцятковій формі '0x'"],
    ["0b", 0, "Порожня константа у двійковій формі '0b'"],
  ])("'%s' -> некоректне число, помилка на позиції %d", (source, position, message) => {
    const [token] = tokenize(source);
    expect(token).toMatchObject({ kind: TokenKind.InvalidNumber, issue: { position, message } });
  });

  it.each(["2v", "6var_", "2nb", "4more_errors", "010b", "1_000"])(
    "'%s' -> ідентифікатор, що починається з цифри",
    (source) => {
      const [token] = tokenize(source);
      expect(token?.kind).toBe(TokenKind.InvalidIdentifier);
      expect(token?.issue?.message).toBe(`Некоректний ідентифікатор '${source}': ім'я не може починатися з цифри`);
    },
  );

  it("число з позиційним зсувом зберігає абсолютну позицію помилки", () => {
    const tokens = tokenize("a + 1.2.3");
    expect(tokens[2]).toMatchObject({ kind: TokenKind.InvalidNumber, position: 4, issue: { position: 7 } });
  });
});

describe("лексичний аналіз: ідентифікатори та функції", () => {
  it.each(["a", "x1", "var_2", "_var_3", "ABh", "_", "__a__9", "Z"])("'%s' -> змінна", (source) => {
    expect(tokenize(source)[0]).toMatchObject({ kind: TokenKind.Identifier, text: source });
  });

  it.each([
    ["sin(x)", "sin"],
    ["f1(x)", "f1"],
    ["rand()", "rand"],
    ["max (a, b)", "max"],
    ["g\t(x)", "g"],
  ])("'%s' -> функція %s", (source, name) => {
    expect(tokenize(source)[0]).toMatchObject({ kind: TokenKind.Function, text: name });
  });

  it("крапка в імені робить ідентифікатор некоректним", () => {
    expect(tokenize("x.y")[0]).toMatchObject({
      kind: TokenKind.InvalidIdentifier,
      issue: { position: 1, message: "Некоректний ідентифікатор 'x.y': крапка в імені" },
    });
  });

  it("некоректне ім'я перед дужкою позначається як виклик", () => {
    expect(tokenize("sin1.2(x)")[0]).toMatchObject({ kind: TokenKind.InvalidIdentifier, call: true });
    expect(tokenize("2v(x)")[0]).toMatchObject({ kind: TokenKind.InvalidIdentifier, call: true });
  });
});

describe("лексичний аналіз: оператори, дужки, невідомі символи", () => {
  it("розбиває вираз на токени з позиціями", () => {
    expect(tokenize("a+(b*2)/f(c,d)-1").map((token) => [token.kind, token.position])).toEqual([
      [TokenKind.Identifier, 0],
      [TokenKind.Operator, 1],
      [TokenKind.LeftParen, 2],
      [TokenKind.Identifier, 3],
      [TokenKind.Operator, 4],
      [TokenKind.Number, 5],
      [TokenKind.RightParen, 6],
      [TokenKind.Operator, 7],
      [TokenKind.Function, 8],
      [TokenKind.LeftParen, 9],
      [TokenKind.Identifier, 10],
      [TokenKind.Comma, 11],
      [TokenKind.Identifier, 12],
      [TokenKind.RightParen, 13],
      [TokenKind.Operator, 14],
      [TokenKind.Number, 15],
      [TokenKind.End, 16],
    ]);
  });

  it("пропускає пробіли, табуляції та переводи рядка", () => {
    expect(kinds(" a \t+\n b ")).toEqual([
      [TokenKind.Identifier, "a"],
      [TokenKind.Operator, "+"],
      [TokenKind.Identifier, "b"],
      [TokenKind.End, ""],
    ]);
  });

  it("групує сусідні невідомі символи в один токен", () => {
    expect(kinds("a==b")).toEqual([
      [TokenKind.Identifier, "a"],
      [TokenKind.Unknown, "=="],
      [TokenKind.Identifier, "b"],
      [TokenKind.End, ""],
    ]);
    expect(kinds("a][b")).toEqual([
      [TokenKind.Identifier, "a"],
      [TokenKind.Unknown, "]["],
      [TokenKind.Identifier, "b"],
      [TokenKind.End, ""],
    ]);
  });

  it.each([
    "^",
    "$",
    "#",
    "%",
    "!",
    "&",
    "|",
    "?",
    ":",
    "[",
    "]",
    "{",
    "}",
    "=",
    "<",
    ">",
    "@",
    "~",
    '"',
    "'",
    ";",
    "й",
  ])("'%s' -> невідомий символ", (symbol) => {
    expect(tokenize(`a${symbol}b`)[1]).toMatchObject({ kind: TokenKind.Unknown, text: symbol, position: 1 });
  });

  it("окрема крапка не є числом", () => {
    expect(tokenize("a . b")[1]).toMatchObject({
      kind: TokenKind.Unknown,
      issue: { position: 2, message: "Неочікувана крапка '.' поза числом" },
    });
  });

  it("порожній рядок дає лише токен кінця", () => {
    expect(kinds("")).toEqual([[TokenKind.End, ""]]);
    expect(tokenize("   ")[0]).toMatchObject({ kind: TokenKind.End, position: 3 });
  });
});
