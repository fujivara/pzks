import { Operator } from "../../../lab1/src/lexer/tokens.ts";
import { TermKind, type Factor, type Term } from "./terms.ts";

const significantDigits = 12;

export const formatNumber = (value: number) => String(Number(value.toPrecision(significantDigits)));

const needsBracketsInProduct = (term: Term) => term.kind === TermKind.Sum;

const needsBracketsAsDivisor = (term: Term) => term.kind === TermKind.Sum || term.kind === TermKind.Product;

const formatFactor = (factor: Factor, first: boolean) => {
  const inner = format(factor.term);
  const bracketed = (factor.inverse ? needsBracketsAsDivisor : needsBracketsInProduct)(factor.term)
    ? `(${inner})`
    : inner;
  if (first) {
    return factor.inverse ? `1${Operator.Divide}${bracketed}` : bracketed;
  }
  return `${factor.inverse ? Operator.Divide : Operator.Multiply}${bracketed}`;
};

export const format = (term: Term): string => {
  switch (term.kind) {
    case TermKind.Constant:
      return formatNumber(term.value);
    case TermKind.Symbol:
      return term.name;
    case TermKind.Call:
      return `${term.name}(${term.args.map(format).join(", ")})`;
    case TermKind.Product:
      return term.factors.map((factor, index) => formatFactor(factor, index === 0)).join("");
    case TermKind.Sum:
      return term.addends
        .map(({ negative, term: addend }, index) => {
          const text = addend.kind === TermKind.Sum ? `(${format(addend)})` : format(addend);
          if (index === 0) {
            return negative ? `${Operator.Minus}${text}` : text;
          }
          return `${negative ? Operator.Minus : Operator.Plus}${text}`;
        })
        .join("");
  }
};

const canonicalFactor = (factor: Factor) =>
  `${factor.inverse ? Operator.Divide : Operator.Multiply}${canonical(factor.term)}`;

export const canonical = (term: Term): string => {
  switch (term.kind) {
    case TermKind.Constant:
    case TermKind.Symbol:
      return format(term);
    case TermKind.Call:
      return `${term.name}(${term.args.map(canonical).join(",")})`;
    case TermKind.Product:
      return `[${term.factors.map(canonicalFactor).sort().join("")}]`;
    case TermKind.Sum:
      return `{${term.addends
        .map(({ negative, term: addend }) => `${negative ? Operator.Minus : Operator.Plus}${canonical(addend)}`)
        .sort()
        .join("")}}`;
  }
};
