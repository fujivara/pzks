import { styleText } from "node:util";
import { renderAnalysis } from "../../../lab1/src/report/console.ts";
import type { AnalysisResult } from "../../../lab1/src/syntax/analyzer.ts";
import type { Rewrite } from "../algebra/simplify.ts";
import { Messages, ruleTitles } from "../messages.ts";
import { Outcome, type Parallelized, type PipelineResult, type ZeroDivisionFailure } from "../pipeline.ts";
import { toAsciiTree, toInfix } from "../tree/render.ts";

enum Label {
  Expression = "Вираз",
  Check = "Перевірка",
  Rewrites = "Оптимізації",
  Simplified = "Після оптимізацій",
  Parallel = "Паралельна форма",
  Tree = "Дерево",
  Levels = "Яруси",
}

enum Glyph {
  Arrow = " -> ",
  Indent = "  ",
  ListSeparator = ", ",
}

const labelWidth = 20;

const label = (title: Label) => `${title}:`.padEnd(labelWidth);

const indent = (text: string) =>
  text
    .split("\n")
    .map((line) => Glyph.Indent + line)
    .join("\n");

const renderRewrite = (rewrite: Rewrite, index: number) =>
  `${Glyph.Indent}${index + 1}. ${ruleTitles[rewrite.rule]}: ${rewrite.before}${Glyph.Arrow}${rewrite.after || Messages.removed()}`;

const renderRewrites = (rewrites: readonly Rewrite[]) =>
  rewrites.length === 0
    ? [label(Label.Rewrites) + Messages.noRewrites()]
    : [label(Label.Rewrites).trimEnd(), ...rewrites.map(renderRewrite)];

const renderZeroDivision = (result: ZeroDivisionFailure) => {
  const pseudoAnalysis: AnalysisResult = {
    ...result.analysis,
    valid: false,
    diagnostics: result.errors.map((error) => ({
      position: error.position,
      length: error.divisor.length,
      message: Messages.divisionByZero(error.term, error.divisor),
    })),
  };
  return [
    label(Label.Check) + Messages.syntaxValid(),
    ...renderRewrites(result.rewrites),
    styleText("red", Messages.divisionByZeroTitle(result.errors.length)),
    renderAnalysis(pseudoAnalysis),
  ];
};

const renderLevels = (result: Parallelized) =>
  result.metrics.levels.map(
    (level, index) =>
      `${Glyph.Indent}${index + 1}: ${level.map((node) => node.label).join(Glyph.ListSeparator)} (${level.length})`,
  );

const renderParallelized = (result: Parallelized) => [
  label(Label.Check) + Messages.syntaxValid(),
  ...renderRewrites(result.rewrites),
  label(Label.Simplified) + result.simplifiedText,
  label(Label.Parallel) + styleText(["green", "bold"], toInfix(result.tree)),
  label(Label.Tree).trimEnd(),
  indent(toAsciiTree(result.tree)),
  ...(result.metrics.operations === 0
    ? [Messages.noOperations()]
    : [
        label(Label.Levels).trimEnd(),
        ...renderLevels(result),
        Messages.summary(result.metrics.height, result.metrics.operations, result.metrics.width),
      ]),
];

export const renderResult = (result: PipelineResult): string => {
  switch (result.outcome) {
    case Outcome.SyntaxErrors:
      return [styleText("red", Messages.syntaxInvalid()), renderAnalysis(result.analysis)].join("\n");
    case Outcome.DivisionByZero:
      return renderZeroDivision(result).join("\n");
    case Outcome.Parallelized:
      return [label(Label.Expression) + result.source, ...renderParallelized(result)].join("\n");
  }
};
