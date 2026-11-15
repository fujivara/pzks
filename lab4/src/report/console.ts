import { styleText } from "node:util";
import { renderResult } from "../../../lab2/src/report/console.ts";
import { ruleTitles } from "../../../lab2/src/messages.ts";
import { Column, Glyph, Messages } from "../messages.ts";
import { derivation, type AssociativeForm, type AssociativeResult } from "../pipeline.ts";

export const defaultShown = 20;

const columns: readonly {
  readonly title: Column;
  readonly value: (form: AssociativeForm, forms: readonly AssociativeForm[]) => string;
}[] = [
  { title: Column.Number, value: (form) => String(form.index) },
  { title: Column.Operations, value: (form) => String(form.metrics.operations) },
  { title: Column.Sequential, value: (form) => String(form.metrics.sequentialTime) },
  { title: Column.Critical, value: (form) => String(form.metrics.criticalTime) },
  { title: Column.Height, value: (form) => String(form.metrics.height) },
  {
    title: Column.Steps,
    value: (form, forms) => derivation(forms, form).join(Glyph.StepSeparator) || Messages.original(),
  },
  { title: Column.Form, value: (form) => form.text },
];

const table = (
  forms: readonly AssociativeForm[],
  shown: readonly AssociativeForm[],
  marked: ReadonlySet<AssociativeForm>,
) => {
  const cells = shown.map((form) => columns.map((column) => column.value(form, forms)));
  const widths = columns.map((column, position) =>
    Math.max(column.title.length, ...cells.map((row) => row[position]!.length)),
  );
  const line = (row: readonly string[]) =>
    Glyph.Indent +
    row
      .map((cell, position) => cell.padEnd(widths[position]!))
      .join(Glyph.Gap)
      .trimEnd();
  return [
    styleText("bold", line(columns.map((column) => column.title))),
    ...cells.map((row, index) => (marked.has(shown[index]!) ? styleText(["green", "bold"], line(row)) : line(row))),
  ];
};

const describe = (title: string, form: AssociativeForm, forms: readonly AssociativeForm[]) =>
  `${title}: №${form.index} ${styleText(["green", "bold"], form.text)} (операцій ${form.metrics.operations}, T посл. ${form.metrics.sequentialTime}, T крит. ${form.metrics.criticalTime}; ${derivation(forms, form).join(Glyph.StepSeparator) || Messages.original()})`;

export const renderAssociative = (result: AssociativeResult, shownLimit = defaultShown): string => {
  if (result.forms.length === 0) {
    return [styleText("red", Messages.notParallelizable()), renderResult(result.prepared)].join("\n");
  }
  const { forms, best, compact } = result;
  const shown = forms.slice(0, shownLimit);
  const extra = [best!, compact!].filter((form) => !shown.includes(form));
  return [
    `Вираз: ${result.source}`,
    ...(result.rewrites.length > 0
      ? [
          Messages.rewritesTitle(),
          ...result.rewrites.map(
            (rewrite) => `${Glyph.Indent}${ruleTitles[rewrite.rule]}: ${rewrite.before} -> ${rewrite.after || "-"}`,
          ),
        ]
      : []),
    ...(forms.length === 1
      ? [Messages.noFactors()]
      : [
          Messages.formsTitle(forms.length, result.truncated),
          ...(forms.length > shownLimit ? [Messages.shownFirst(shown.length, forms.length)] : []),
          ...table(forms, [...shown, ...extra], new Set([best!, compact!])),
          describe(Messages.best(), best!, forms),
          describe(Messages.compact(), compact!, forms),
        ]),
  ].join("\n");
};
