import { styleText } from "node:util";
import { TokenKind, tokenLabels, type Diagnostic, type Token } from "../lexer/tokens.ts";
import { Messages } from "../messages.ts";
import type { AnalysisResult } from "../syntax/analyzer.ts";

export enum OutputLabel {
  Expression = "Вираз",
  Position = "Позиція",
  Tokens = "Токени",
  States = "Стани",
  Blank = "",
}

enum Marker {
  Pointer = "^",
  Empty = " ",
  StateArrow = " -> ",
}

const labelWidth = 10;
const rulerStep = 10;

const label = (title: OutputLabel) => title.padEnd(labelWidth);

const ruler = (length: number): string[] => {
  const positions = Array.from({ length: Math.max(length, 1) }, (_, index) => index);
  const tens = positions
    .map((index) => (index % rulerStep === 0 ? String(Math.floor(index / rulerStep) % rulerStep) : Marker.Empty))
    .join("");
  const units = positions.map((index) => String(index % rulerStep)).join("");
  const unitsLine = label(OutputLabel.Position) + units;
  return length > rulerStep ? [label(OutputLabel.Blank) + tens, unitsLine] : [unitsLine];
};

const coveredPositions = (diagnostics: readonly Diagnostic[]) =>
  new Set(
    diagnostics.flatMap((diagnostic) =>
      Array.from({ length: diagnostic.length }, (_, offset) => diagnostic.position + offset),
    ),
  );

const highlighted = (source: string, diagnostics: readonly Diagnostic[]) => {
  const covered = coveredPositions(diagnostics);
  return [...source].map((char, index) => (covered.has(index) ? styleText(["red", "bold"], char) : char)).join("");
};

const pointers = (source: string, diagnostics: readonly Diagnostic[]) => {
  const marked = new Set(diagnostics.map((diagnostic) => diagnostic.position));
  return Array.from({ length: source.length + 1 }, (_, index) => (marked.has(index) ? Marker.Pointer : Marker.Empty))
    .join("")
    .trimEnd();
};

export const formatToken = (token: Token) =>
  token.kind === TokenKind.End ? "" : `${tokenLabels[token.kind]}(${token.text})`;

export const renderTokens = (tokens: readonly Token[]) => tokens.map(formatToken).filter(Boolean).join(" ");

export const renderAnalysis = (result: AnalysisResult, options: { trace?: boolean } = {}): string => {
  const head = [
    label(OutputLabel.Expression) + highlighted(result.source, result.diagnostics),
    ...ruler(result.source.length),
  ];

  if (result.valid) {
    return [
      ...head,
      styleText("green", Messages.validExpression()),
      label(OutputLabel.Tokens) + renderTokens(result.tokens),
      ...(options.trace ? [label(OutputLabel.States) + result.trace.join(Marker.StateArrow)] : []),
    ].join("\n");
  }

  return [
    ...head,
    label(OutputLabel.Blank) + styleText("red", pointers(result.source, result.diagnostics)),
    styleText("red", Messages.errorsFound(result.diagnostics.length)),
    ...result.diagnostics.map(
      (diagnostic, index) => `  ${index + 1}. ${OutputLabel.Position} ${diagnostic.position}: ${diagnostic.message}`,
    ),
  ].join("\n");
};
