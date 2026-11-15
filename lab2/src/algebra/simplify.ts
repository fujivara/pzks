import type { Span } from "../syntax/ast.ts";
import { Operator } from "../../../lab1/src/lexer/tokens.ts";
import { canonical, format, formatNumber } from "./format.ts";
import {
  constant,
  isConstant,
  isNegation,
  negated,
  product,
  sum,
  TermKind,
  type Addend,
  type Factor,
  type Product,
  type Sum,
  type Term,
} from "./terms.ts";

export enum RewriteRule {
  OpenBrackets = "openBrackets",
  DoubleNegation = "doubleNegation",
  AddZero = "addZero",
  MultiplyByOne = "multiplyByOne",
  DivideByOne = "divideByOne",
  MultiplyByZero = "multiplyByZero",
  ZeroDividend = "zeroDividend",
  ExtractSign = "extractSign",
  FoldConstants = "foldConstants",
  CombineLikeTerms = "combineLikeTerms",
}

export interface Rewrite {
  readonly rule: RewriteRule;
  readonly before: string;
  readonly after: string;
}

export interface DivisionByZero {
  readonly position: number;
  readonly term: string;
  readonly divisor: string;
}

export interface Simplified {
  readonly term: Term;
  readonly rewrites: readonly Rewrite[];
  readonly errors: readonly DivisionByZero[];
}

const maxPasses = 10;

const sign = (negative: boolean) => (negative ? Operator.Minus : Operator.Plus);

const multiplier = (inverse: boolean) => (inverse ? Operator.Divide : Operator.Multiply);

interface Scaled {
  readonly coefficient: number;
  readonly monomial: Term;
}

const constantValue = (term: Term) => (isConstant(term) ? term.value : Number.NaN);

const splitCoefficient = (term: Term): Scaled => {
  if (term.kind !== TermKind.Product) {
    return { coefficient: 1, monomial: term };
  }
  const numeric = term.factors.filter((factor) => isConstant(factor.term));
  const rest = term.factors.filter((factor) => !isConstant(factor.term));
  if (numeric.length === 0 || rest.length === 0) {
    return { coefficient: 1, monomial: term };
  }
  const coefficient = numeric.reduce(
    (value, factor) => (factor.inverse ? value / constantValue(factor.term) : value * constantValue(factor.term)),
    1,
  );
  const monomial = rest.length === 1 && !rest[0]!.inverse ? rest[0]!.term : product(rest);
  return { coefficient, monomial };
};

const scaled = (coefficient: number, monomial: Term): Term => {
  const magnitude = Math.abs(coefficient);
  if (magnitude === 1) {
    return monomial;
  }
  const factors: Factor[] =
    monomial.kind === TermKind.Product ? [...monomial.factors] : [{ inverse: false, term: monomial }];
  return product([{ inverse: false, term: constant(magnitude) }, ...factors]);
};

const numericFactors = (numerator: number, denominator: number): Factor[] => {
  const ratio = numerator / denominator;
  if (Number.isInteger(ratio) || denominator === 1) {
    return ratio === 1 ? [] : [{ inverse: false, term: constant(ratio) }];
  }
  return [
    ...(numerator === 1 ? [] : [{ inverse: false, term: constant(numerator) }]),
    { inverse: true, term: constant(denominator) },
  ];
};

class Simplifier {
  readonly rewrites: Rewrite[] = [];
  readonly errors: DivisionByZero[] = [];

  constructor(private readonly source: string) {}

  private fragment(term: Term, span: Span | undefined = term.span) {
    return span ? this.source.slice(span.start, span.end) : format(term);
  }

  private log(rule: RewriteRule, before: string, after: string) {
    this.rewrites.push({ rule, before, after });
  }

  simplify(term: Term): Term {
    switch (term.kind) {
      case TermKind.Constant:
      case TermKind.Symbol:
        return term;
      case TermKind.Call:
        return { ...term, args: term.args.map((arg) => this.simplify(arg)) };
      case TermKind.Sum:
        return this.simplifySum(term);
      case TermKind.Product:
        return this.simplifyProduct(term);
    }
  }

  private flattenAddends(term: Sum): Addend[] {
    return term.addends.flatMap(({ negative, term: original }) => {
      const simplified = this.simplify(original);
      if (simplified.kind !== TermKind.Sum) {
        return [{ negative, term: simplified }];
      }
      const spliced = simplified.addends.map((addend) => ({
        negative: addend.negative !== negative,
        term: addend.term,
      }));
      if (negative && isNegation(simplified)) {
        this.log(RewriteRule.DoubleNegation, `${Operator.Minus}${this.fragment(original)}`, format(spliced[0]!.term));
      } else if (original.kind === TermKind.Sum && original.grouped && simplified.addends.length > 1) {
        this.log(RewriteRule.OpenBrackets, `${sign(negative)}${this.fragment(original)}`, format(sum(spliced)));
      }
      return spliced;
    });
  }

  private dropZeros(addends: Addend[]): Addend[] {
    addends
      .filter(({ term }) => isConstant(term, 0) && term.span)
      .forEach(({ negative, term }) => this.log(RewriteRule.AddZero, `${sign(negative)}${this.fragment(term)}`, ""));
    return addends.filter(({ term }) => !isConstant(term, 0));
  }

  private foldConstants(addends: Addend[]): Addend[] {
    const constants = addends.filter(({ term }) => isConstant(term));
    if (constants.length < 2) {
      return addends;
    }
    const value = constants.reduce((total, { negative, term }) => total + (negative ? -1 : 1) * constantValue(term), 0);
    this.log(RewriteRule.FoldConstants, format(sum(constants)), formatNumber(value));
    const firstIndex = addends.findIndex(({ term }) => isConstant(term));
    const folded: Addend[] = value === 0 ? [] : [{ negative: value < 0, term: constant(Math.abs(value)) }];
    return addends.flatMap((addend, index) => {
      if (index === firstIndex) return folded;
      return isConstant(addend.term) ? [] : [addend];
    });
  }

  private combineLikeTerms(addends: Addend[]): Addend[] {
    const keyed = addends.map((addend) => {
      const { coefficient, monomial } = splitCoefficient(addend.term);
      return { addend, coefficient: addend.negative ? -coefficient : coefficient, monomial, key: canonical(monomial) };
    });
    const groups = Map.groupBy(keyed, (entry) => entry.key);
    const emitted = new Set<string>();
    return keyed.flatMap((entry) => {
      const group = groups.get(entry.key)!;
      if (group.length < 2 || isConstant(entry.monomial)) {
        return [entry.addend];
      }
      if (emitted.has(entry.key)) {
        return [];
      }
      emitted.add(entry.key);
      const total = group.reduce((value, item) => value + item.coefficient, 0);
      const combined: Addend[] = total === 0 ? [] : [{ negative: total < 0, term: scaled(total, entry.monomial) }];
      this.log(
        RewriteRule.CombineLikeTerms,
        format(sum(group.map((item) => item.addend))),
        format(combined.length === 0 ? constant(0) : sum(combined)),
      );
      return combined;
    });
  }

  private simplifySum(term: Sum): Term {
    const addends = this.combineLikeTerms(this.foldConstants(this.dropZeros(this.flattenAddends(term))));
    if (addends.length === 0) {
      return constant(0);
    }
    if (addends.length === 1 && !addends[0]!.negative) {
      return addends[0]!.term;
    }
    return sum(addends, term.span);
  }

  private simplifyProduct(term: Product): Term {
    let negative = false;
    const factors: (Factor & { readonly origin: Term })[] = term.factors.flatMap(({ inverse, term: original }) => {
      let simplified = this.simplify(original);
      if (isNegation(simplified)) {
        negative = !negative;
        simplified = simplified.addends[0]!.term;
        if (original.kind === TermKind.Sum && original.grouped) {
          this.log(RewriteRule.ExtractSign, this.fragment(original), format(negated(simplified)));
        }
      }
      if (simplified.kind === TermKind.Product) {
        if (original.kind === TermKind.Product && original.grouped && simplified.factors.length > 1) {
          const spliced = simplified.factors.map((factor) => ({
            inverse: factor.inverse !== inverse,
            term: factor.term,
          }));
          this.log(
            RewriteRule.OpenBrackets,
            `${multiplier(inverse)}${this.fragment(original)}`,
            format(product(spliced)),
          );
        }
        return simplified.factors.map((factor) => ({
          inverse: factor.inverse !== inverse,
          term: factor.term,
          origin: original,
        }));
      }
      return [{ inverse, term: simplified, origin: original }];
    });

    const zeroDivisors = factors.filter((factor) => factor.inverse && isConstant(factor.term, 0));
    zeroDivisors.forEach((factor) =>
      this.errors.push({
        position: factor.origin.span?.start ?? term.span?.start ?? 0,
        term: this.fragment(term),
        divisor: this.fragment(factor.origin),
      }),
    );
    const usable = factors.filter((factor) => !zeroDivisors.includes(factor));

    if (usable.some((factor) => !factor.inverse && isConstant(factor.term, 0))) {
      const onlyDividend = usable.filter((factor) => !factor.inverse).length === 1;
      this.log(
        onlyDividend ? RewriteRule.ZeroDividend : RewriteRule.MultiplyByZero,
        this.fragment(term),
        format(constant(0)),
      );
      return constant(0);
    }

    const hasMultiplier = usable.some((factor) => !factor.inverse && !isConstant(factor.term));
    usable
      .filter(
        (factor) =>
          isConstant(factor.term, 1) && factor.origin.kind === TermKind.Constant && (factor.inverse || hasMultiplier),
      )
      .forEach((factor) =>
        this.log(
          factor.inverse ? RewriteRule.DivideByOne : RewriteRule.MultiplyByOne,
          `${multiplier(factor.inverse)}${this.fragment(factor.origin)}`,
          "",
        ),
      );

    const numeric = usable.filter((factor) => isConstant(factor.term) && !isConstant(factor.term, 1));
    const value = (factor: Factor) => constantValue(factor.term);
    const numerator = numeric.filter((factor) => !factor.inverse).reduce((total, factor) => total * value(factor), 1);
    const denominator = numeric.filter((factor) => factor.inverse).reduce((total, factor) => total * value(factor), 1);
    const rest: Factor[] = usable
      .filter((factor) => !isConstant(factor.term))
      .map(({ inverse, term: factorTerm }) => ({ inverse, term: factorTerm }));

    if (rest.length === 0) {
      const result = numerator / denominator;
      if (numeric.length > 1 || usable.length > 1) {
        this.log(RewriteRule.FoldConstants, format(product(numeric)), formatNumber(result));
      }
      return this.signed(constant(result), negative);
    }

    const coefficient = numericFactors(numerator, denominator);
    if (numeric.length > 1 && coefficient.length < numeric.length) {
      this.log(RewriteRule.FoldConstants, format(product(numeric)), format(product(coefficient)));
    }
    const leading = coefficient.filter((factor) => !factor.inverse);
    const trailing = coefficient.filter((factor) => factor.inverse);
    const all = [...leading, ...rest, ...trailing];
    const result = all.length === 1 && !all[0]!.inverse ? all[0]!.term : product(all, term.span);
    return this.signed(result, negative);
  }

  private signed(term: Term, negative: boolean): Term {
    return negative && !isConstant(term, 0) ? negated(term) : term;
  }
}

export const simplify = (term: Term, source: string): Simplified => {
  const simplifier = new Simplifier(source);
  let current = simplifier.simplify(term);
  for (let pass = 1; pass < maxPasses; pass += 1) {
    const next = simplifier.simplify(current);
    if (canonical(next) === canonical(current)) {
      break;
    }
    current = next;
  }
  return { term: current, rewrites: simplifier.rewrites, errors: simplifier.errors };
};
