import { canonical, format } from "../../lab2/src/algebra/format.ts";
import { constant, product, sum, TermKind, type Addend, type Factor, type Term } from "../../lab2/src/algebra/terms.ts";
import { Operator } from "../../lab1/src/lexer/tokens.ts";

export interface Factoring {
  readonly factor: string;
  readonly before: string;
  readonly after: string;
}

export interface Derived {
  readonly term: Term;
  readonly step: Factoring;
}

const factorsOf = (term: Term): readonly Factor[] =>
  term.kind === TermKind.Product ? term.factors : [{ inverse: false, term }];

interface Keyed {
  readonly key: string;
  readonly flipped: boolean;
}

const flippedSum = (term: Term): Term =>
  term.kind === TermKind.Sum
    ? sum(term.addends.map(({ negative, term: addend }) => ({ negative: !negative, term: addend })))
    : term;

const keyed = (factor: Factor): Keyed => {
  const prefix = factor.inverse ? Operator.Divide : Operator.Multiply;
  const direct = canonical(factor.term);
  if (factor.term.kind !== TermKind.Sum) {
    return { key: `${prefix}${direct}`, flipped: false };
  }
  const opposite = canonical(flippedSum(factor.term));
  return direct <= opposite
    ? { key: `${prefix}${direct}`, flipped: false }
    : { key: `${prefix}${opposite}`, flipped: true };
};

const keyOf = (factor: Factor) => keyed(factor).key;

const removeOne = (factors: readonly Factor[], key: string) => {
  const index = factors.findIndex((factor) => keyOf(factor) === key);
  return {
    rest: factors.filter((_, position) => position !== index),
    flipped: keyed(factors[index]!).flipped,
  };
};

const positiveFirst = (addends: readonly Addend[]): Addend[] => {
  const lead = addends.findIndex((addend) => !addend.negative);
  return lead <= 0 ? [...addends] : [addends[lead]!, ...addends.filter((_, index) => index !== lead)];
};

const termOfFactors = (factors: readonly Factor[]): Term => {
  if (factors.length === 0) {
    return constant(1);
  }
  if (factors.length === 1 && !factors[0]!.inverse) {
    return factors[0]!.term;
  }
  return factors[0]!.inverse ? product([{ inverse: false, term: constant(1) }, ...factors]) : product(factors);
};

const factorLabel = (factor: Factor) => {
  const text = format(factor.term);
  const wrapped = factor.term.kind === TermKind.Sum ? `(${text})` : text;
  return factor.inverse ? `${Operator.Divide}${wrapped}` : wrapped;
};

const candidateFactors = (addends: readonly Addend[]): Factor[] => {
  const seen = new Map<string, { factor: Factor; count: number }>();
  addends.forEach(({ term }) => {
    const keys = new Set<string>();
    factorsOf(term).forEach((factor) => {
      const key = keyOf(factor);
      if (keys.has(key)) return;
      keys.add(key);
      const entry = seen.get(key);
      seen.set(key, { factor: entry?.factor ?? factor, count: (entry?.count ?? 0) + 1 });
    });
  });
  return [...seen.values()].filter(({ count }) => count >= 2).map(({ factor }) => factor);
};

const factorOut = (term: Term & { kind: TermKind.Sum }, factor: Factor): Term => {
  const key = keyOf(factor);
  const contains = (addend: Addend) => factorsOf(addend.term).some((candidate) => keyOf(candidate) === key);
  const reference = keyed(factor).flipped;
  const innerAddends = term.addends.filter(contains).map(({ negative, term: addend }) => {
    const { rest, flipped } = removeOne(factorsOf(addend), key);
    return { negative: negative !== (flipped !== reference), term: termOfFactors(rest) };
  });
  const allNegative = innerAddends.every((addend) => addend.negative);
  const inner = sum(
    positiveFirst(allNegative ? innerAddends.map((addend) => ({ ...addend, negative: false })) : innerAddends),
  );
  const factored: Term = factor.inverse
    ? product([{ inverse: false, term: inner }, factor])
    : product([
        { inverse: false, term: factor.term },
        { inverse: false, term: inner },
      ]);
  const firstIndex = term.addends.findIndex(contains);
  const addends = term.addends.flatMap((addend, index) => {
    if (index === firstIndex) return [{ negative: allNegative, term: factored }];
    return contains(addend) ? [] : [addend];
  });
  return addends.length === 1 && !allNegative ? factored : sum(positiveFirst(addends));
};

const localFactorings = (term: Term): Derived[] => {
  if (term.kind !== TermKind.Sum) {
    return [];
  }
  return candidateFactors(term.addends).map((factor) => {
    const result = factorOut(term, factor);
    return { term: result, step: { factor: factorLabel(factor), before: format(term), after: format(result) } };
  });
};

const replaceChild = <T>(items: readonly T[], index: number, value: T) =>
  items.map((item, position) => (position === index ? value : item));

export const factorings = (term: Term): Derived[] => {
  const here = localFactorings(term);
  switch (term.kind) {
    case TermKind.Sum:
      return [
        ...here,
        ...term.addends.flatMap((addend, index) =>
          factorings(addend.term).map((derived) => ({
            ...derived,
            term: { ...term, addends: replaceChild(term.addends, index, { ...addend, term: derived.term }) },
          })),
        ),
      ];
    case TermKind.Product:
      return term.factors.flatMap((factor, index) =>
        factorings(factor.term).map((derived) => ({
          ...derived,
          term: { ...term, factors: replaceChild(term.factors, index, { ...factor, term: derived.term }) },
        })),
      );
    case TermKind.Call:
      return term.args.flatMap((arg, index) =>
        factorings(arg).map((derived) => ({
          ...derived,
          term: { ...term, args: replaceChild(term.args, index, derived.term) },
        })),
      );
    default:
      return here;
  }
};
