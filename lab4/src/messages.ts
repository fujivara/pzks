export const Messages = {
  notParallelizable: () => "Вираз не пройшов перевірку другої лабораторної, форми не будуються:",
  rewritesTitle: () => "Попередні оптимізації (ЛР2):",
  formsTitle: (count: number, truncated: boolean) =>
    `Еквівалентні форми: ${count}${truncated ? " (пошук обмежено)" : ""}`,
  shownFirst: (shown: number, total: number) => `Показано перші ${shown} з ${total}`,
  best: () => "Найшвидша форма (мінімальний T крит.)",
  compact: () => "Найкоротша форма (мінімум операцій)",
  noFactors: () => "Спільних множників немає, вираз має одну форму",
  original: () => "вихідна",
} as const;

export enum Column {
  Number = "№",
  Operations = "Операцій",
  Sequential = "T посл.",
  Critical = "T крит.",
  Height = "Висота",
  Steps = "Винесено",
  Form = "Форма",
}

export enum Glyph {
  Indent = "  ",
  Gap = "  ",
  StepSeparator = " > ",
}
