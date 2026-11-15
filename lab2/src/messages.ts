import { RewriteRule } from "./algebra/simplify.ts";

const quote = (text: string) => `'${text}'`;

export const ruleTitles: Record<RewriteRule, string> = {
  [RewriteRule.OpenBrackets]: "Розкриття дужок",
  [RewriteRule.DoubleNegation]: "Подвійне заперечення",
  [RewriteRule.AddZero]: "Додавання/віднімання нуля",
  [RewriteRule.MultiplyByOne]: "Множення на 1",
  [RewriteRule.DivideByOne]: "Ділення на 1",
  [RewriteRule.MultiplyByZero]: "Множення на 0",
  [RewriteRule.ZeroDividend]: "Ділення нуля",
  [RewriteRule.ExtractSign]: "Винесення знака",
  [RewriteRule.FoldConstants]: "Обчислення констант",
  [RewriteRule.CombineLikeTerms]: "Зведення подібних доданків",
};

export const Messages = {
  syntaxInvalid: () => "Вираз містить синтаксичні помилки, дерево не будується:",
  syntaxValid: () => "вираз коректний",
  noRewrites: () => "оптимізацій не знайдено",
  removed: () => "видалено",
  divisionByZeroTitle: (count: number) => `Знайдено ділення на 0: ${count}. Дерево не будується, виправте вираз.`,
  divisionByZero: (term: string, divisor: string) =>
    `Ділення на 0 у доданку ${quote(term)}: дільник ${quote(divisor)} дорівнює нулю`,
  summary: (height: number, operations: number, width: number) =>
    `Висота дерева: ${height}, операцій: ${operations}, максимальна ширина ярусу: ${width}`,
  noOperations: () => "Вираз зводиться до одного операнда, операцій немає",
} as const;
