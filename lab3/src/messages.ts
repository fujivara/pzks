import { OperationKind } from "../../lab2/src/tree/tree.ts";
import { durations } from "./costs.ts";
import { FormKind } from "./pipeline.ts";

export const formTitles: Record<FormKind, string> = {
  [FormKind.Original]: "вихідна",
  [FormKind.Permuted]: "перестановка",
  [FormKind.Grouped]: "групування",
};

export const Messages = {
  syntaxInvalid: () => "Вираз містить синтаксичні помилки, перетворення не виконуються:",
  weightsTitle: () =>
    `Ваги операндів верхнього рівня (час послідовного обчислення: +,- = ${durations[OperationKind.Add]}, * = ${durations[OperationKind.Multiply]}, / = ${durations[OperationKind.Divide]}, функція = ${durations[OperationKind.Call]}):`,
  formsTitle: (count: number) => `Еквівалентні форми (${count}):`,
  permutation: (before: string, after: string) => `перестановка: ${before} -> ${after}`,
  best: () => "Найкраща форма",
  treeOf: (title: string) => `Дерево (${title}):`,
  noOperations: () => "Вираз не містить операцій, переставляти нічого",
} as const;

export enum Column {
  Number = "№",
  Kind = "Тип",
  Height = "Висота",
  Operations = "Операцій",
  Sequential = "T посл.",
  Critical = "T крит.",
  Form = "Форма",
}
