import { format, formatNumber } from "../../lab2/src/algebra/format.ts";
import { TermKind, type Addend, type Factor, type Term } from "../../lab2/src/algebra/terms.ts";
import { combineAddends, combineFactors, mergeBalanced, unitLabel, type Item } from "../../lab2/src/tree/build.ts";
import { leaf, operation, OperationKind, type TreeNode } from "../../lab2/src/tree/tree.ts";
import { chainTree } from "./chain.ts";
import { criticalTime, sequentialTime } from "./costs.ts";

export const weightOf = (term: Term) => sequentialTime(chainTree(term));

interface Operand {
  readonly flipped: boolean;
  readonly term: Term;
}

const ordered = <T extends Operand>(operands: readonly T[]): T[] => {
  const sorted = operands
    .map((operand, index) => ({ operand, index, weight: weightOf(operand.term) }))
    .sort((left, right) => left.weight - right.weight || left.index - right.index)
    .map(({ operand }) => operand);
  const leadIndex = sorted.findIndex((operand) => !operand.flipped);
  if (leadIndex <= 0) {
    return sorted;
  }
  const lead = sorted[leadIndex]!;
  return [lead, ...sorted.filter((_, index) => index !== leadIndex)];
};

const sameOrder = (left: readonly Operand[], right: readonly Operand[]) =>
  left.every((operand, index) => operand.term === right[index]!.term && operand.flipped === right[index]!.flipped);

const addendsAsOperands = (addends: readonly Addend[]): Operand[] =>
  addends.map(({ negative, term }) => ({ flipped: negative, term }));

const factorsAsOperands = (factors: readonly Factor[]): Operand[] =>
  factors.map(({ inverse, term }) => ({ flipped: inverse, term }));

const withOperands = (term: Term, operands: readonly Operand[]): Term => {
  switch (term.kind) {
    case TermKind.Sum:
      return { ...term, addends: operands.map(({ flipped, term: inner }) => ({ negative: flipped, term: inner })) };
    case TermKind.Product:
      return { ...term, factors: operands.map(({ flipped, term: inner }) => ({ inverse: flipped, term: inner })) };
    case TermKind.Call:
      return { ...term, args: operands.map(({ term: inner }) => inner) };
    default:
      return term;
  }
};

const operandsOf = (term: Term): Operand[] => {
  switch (term.kind) {
    case TermKind.Sum:
      return addendsAsOperands(term.addends);
    case TermKind.Product:
      return factorsAsOperands(term.factors);
    case TermKind.Call:
      return term.args.map((arg) => ({ flipped: false, term: arg }));
    default:
      return [];
  }
};

export interface Permutation {
  readonly term: Term;
  readonly before: string;
  readonly after: string;
}

const permuteOnce = (term: Term): Permutation | null => {
  const operands = operandsOf(term);
  for (const [index, operand] of operands.entries()) {
    const inner = permuteOnce(operand.term);
    if (inner) {
      const replaced = operands.map((item, position) => (position === index ? { ...item, term: inner.term } : item));
      return { ...inner, term: withOperands(term, replaced) };
    }
  }
  if (term.kind !== TermKind.Sum && term.kind !== TermKind.Product) {
    return null;
  }
  const sorted = ordered(operands);
  if (sameOrder(operands, sorted)) {
    return null;
  }
  const permuted = withOperands(term, sorted);
  return { term: permuted, before: format(term), after: format(permuted) };
};

export const permutations = (term: Term): Permutation[] => {
  const steps: Permutation[] = [];
  let current = term;
  for (let step = permuteOnce(current); step; step = permuteOnce(current)) {
    current = step.term;
    steps.push(step);
  }
  return steps;
};

type Combine = (left: Item, right: Item) => Item;

const pairsOf = (count: number) =>
  Array.from({ length: count }, (_, left) =>
    Array.from({ length: count - left - 1 }, (_, offset) => [left, left + offset + 1] as const),
  ).flat();

const mergeEarliest = (initial: readonly Item[], combine: Combine): Item => {
  const items = [...initial];
  while (items.length > 1) {
    const candidates = pairsOf(items.length).map(([left, right]) => ({
      left,
      right,
      merged: combine(items[left]!, items[right]!),
    }));
    const chosen = candidates.reduce((best, candidate) =>
      criticalTime(candidate.merged.node) < criticalTime(best.merged.node) ? candidate : best,
    );
    items.splice(chosen.right, 1);
    items.splice(chosen.left, 1, chosen.merged);
  }
  return items[0]!;
};

const mergeSeparately = (items: readonly Item[], combine: Combine): Item => {
  const direct = items.filter((item) => !item.flipped);
  const flipped = items.filter((item) => item.flipped);
  const merged = [direct, flipped]
    .filter((group) => group.length > 0)
    .map((group) => mergeBalanced(group, combine, criticalTime));
  return merged.length === 1 ? merged[0]! : combine(merged[0]!, merged[1]!);
};

const strategies: readonly ((items: readonly Item[], combine: Combine) => Item)[] = [
  (items, combine) => mergeBalanced(items, combine, criticalTime),
  mergeEarliest,
  mergeSeparately,
];

const fastest = (items: readonly Item[], combine: Combine): Item =>
  strategies
    .map((strategy) => strategy(items, combine))
    .reduce((best, candidate) => {
      const difference = criticalTime(candidate.node) - criticalTime(best.node);
      return difference < 0 || (difference === 0 && sequentialTime(candidate.node) < sequentialTime(best.node))
        ? candidate
        : best;
    });

export const groupedTree = (term: Term): TreeNode => {
  switch (term.kind) {
    case TermKind.Constant:
      return leaf(formatNumber(term.value));
    case TermKind.Symbol:
      return leaf(term.name);
    case TermKind.Call:
      return operation(OperationKind.Call, term.args.map(groupedTree), term.name);
    case TermKind.Sum: {
      const result = fastest(
        ordered(addendsAsOperands(term.addends)).map(({ flipped, term: addend }) => ({
          node: groupedTree(addend),
          flipped,
        })),
        combineAddends,
      );
      return result.flipped ? operation(OperationKind.Negate, [result.node]) : result.node;
    }
    case TermKind.Product: {
      const result = fastest(
        ordered(factorsAsOperands(term.factors)).map(({ flipped, term: factor }) => ({
          node: groupedTree(factor),
          flipped,
        })),
        combineFactors,
      );
      return result.flipped ? operation(OperationKind.Divide, [leaf(unitLabel), result.node]) : result.node;
    }
  }
};
