import type { Span } from "../syntax/ast.ts";

export enum TermKind {
  Constant = "constant",
  Symbol = "symbol",
  Call = "call",
  Sum = "sum",
  Product = "product",
}

export interface Constant {
  readonly kind: TermKind.Constant;
  readonly value: number;
  readonly span?: Span;
}

export interface SymbolTerm {
  readonly kind: TermKind.Symbol;
  readonly name: string;
  readonly span?: Span;
}

export interface CallTerm {
  readonly kind: TermKind.Call;
  readonly name: string;
  readonly args: readonly Term[];
  readonly span?: Span;
}

export interface Addend {
  readonly negative: boolean;
  readonly term: Term;
}

export interface Factor {
  readonly inverse: boolean;
  readonly term: Term;
}

export interface Sum {
  readonly kind: TermKind.Sum;
  readonly addends: readonly Addend[];
  readonly span?: Span;
  readonly grouped?: boolean;
}

export interface Product {
  readonly kind: TermKind.Product;
  readonly factors: readonly Factor[];
  readonly span?: Span;
  readonly grouped?: boolean;
}

export type Term = Constant | SymbolTerm | CallTerm | Sum | Product;

export const constant = (value: number, span?: Span): Constant => ({ kind: TermKind.Constant, value, span });

export const symbol = (name: string, span?: Span): SymbolTerm => ({ kind: TermKind.Symbol, name, span });

export const call = (name: string, args: readonly Term[], span?: Span): CallTerm => ({
  kind: TermKind.Call,
  name,
  args,
  span,
});

export const sum = (addends: readonly Addend[], span?: Span, grouped = false): Sum => ({
  kind: TermKind.Sum,
  addends,
  span,
  grouped,
});

export const product = (factors: readonly Factor[], span?: Span, grouped = false): Product => ({
  kind: TermKind.Product,
  factors,
  span,
  grouped,
});

export const negated = (term: Term): Sum => sum([{ negative: true, term }], term.span);

export const isConstant = (term: Term, value?: number): term is Constant =>
  term.kind === TermKind.Constant && (value === undefined || term.value === value);

export const isNegation = (term: Term): term is Sum =>
  term.kind === TermKind.Sum && term.addends.length === 1 && term.addends[0]!.negative;
