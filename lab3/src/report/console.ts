import { styleText } from "node:util";
import { renderAnalysis } from "../../../lab1/src/report/console.ts";
import { toAsciiTree } from "../../../lab2/src/tree/render.ts";
import { Column, formTitles, Messages } from "../messages.ts";
import type { CommutativeResult, Form } from "../pipeline.ts";

enum Glyph {
  Indent = "  ",
  Gap = "  ",
}

const indent = (text: string) =>
  text
    .split("\n")
    .map((line) => Glyph.Indent + line)
    .join("\n");

const columns: readonly { readonly title: Column; readonly value: (form: Form, index: number) => string }[] = [
  { title: Column.Number, value: (_, index) => String(index + 1) },
  { title: Column.Kind, value: (form) => formTitles[form.kind] },
  { title: Column.Height, value: (form) => String(form.metrics.height) },
  { title: Column.Operations, value: (form) => String(form.metrics.operations) },
  { title: Column.Sequential, value: (form) => String(form.metrics.sequentialTime) },
  { title: Column.Critical, value: (form) => String(form.metrics.criticalTime) },
  { title: Column.Form, value: (form) => form.text },
];

const table = (forms: readonly Form[], best: Form | undefined) => {
  const cells = forms.map((form, index) => columns.map((column) => column.value(form, index)));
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
    ...cells.map((row, index) => {
      const form = forms[index]!;
      const text = line(row);
      const marked = form === best ? styleText(["green", "bold"], text) : text;
      return form.change
        ? `${marked}\n${Glyph.Indent}${Glyph.Indent}${styleText("gray", Messages.permutation(form.change.before, form.change.after))}`
        : marked;
    }),
  ];
};

export const renderCommutative = (result: CommutativeResult, options: { brief?: boolean } = {}): string => {
  if (!result.analysis.valid) {
    return [styleText("red", Messages.syntaxInvalid()), renderAnalysis(result.analysis)].join("\n");
  }
  const original = result.forms[0]!;
  const best = result.best!;
  if (original.metrics.operations === 0) {
    return [`Вираз: ${result.source}`, Messages.noOperations()].join("\n");
  }
  return [
    `Вираз: ${result.source}`,
    Messages.weightsTitle(),
    ...result.weights.map((weight) => `${Glyph.Indent}${weight.text}: ${weight.weight}`),
    Messages.formsTitle(result.forms.length),
    ...table(result.forms, best),
    `${Messages.best()}: ${styleText(["green", "bold"], best.text)}`,
    ...(options.brief ? [] : trees(original, best)),
  ].join("\n");
};

const trees = (original: Form, best: Form) => [
  Messages.treeOf(formTitles[original.kind]),
  indent(toAsciiTree(original.tree)),
  ...(best === original ? [] : [Messages.treeOf(Messages.best().toLowerCase()), indent(toAsciiTree(best.tree))]),
];
