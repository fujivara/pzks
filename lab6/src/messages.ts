import { FormSource } from "./research.ts";

export const sourceTitles: Record<FormSource, string> = {
  [FormSource.Parallel]: "ЛР2",
  [FormSource.Commutative]: "комутативна",
  [FormSource.Associative]: "асоціативна",
  [FormSource.Combined]: "асоц.+комут.",
};

export const Messages = {
  noForms: () => "Вираз не пройшов перевірку, форми не будуються",
  system: (processors: number) => `Модель: матрична система, ${processors} процесорів, кільце`,
  formsTitle: (count: number) => `Промодельовано форм: ${count}`,
  shownFirst: (shown: number, total: number) => `Показано найкращі ${shown} з ${total} і вихідну форму ЛР2`,
  best: () => "Найкраща форма",
  baseline: () => "Форма ЛР2",
  gain: (before: number, after: number) =>
    `Виграш відносно ЛР2: Tp ${before} -> ${after} (${(((before - after) / before) * 100).toFixed(1)}%)`,
  sweepTitle: () => "Залежність Tp від кількості процесорів:",
} as const;

export enum Column {
  Rank = "№",
  Label = "Форма",
  Source = "Джерело",
  Operations = "Оп.",
  Sequential = "T1",
  Parallel = "Tp",
  Speedup = "S",
  Efficiency = "E",
  Text = "Вираз",
}
