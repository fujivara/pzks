import { formatNumber } from "../algebra/format.ts";
import { TermKind, type Term } from "../algebra/terms.ts";
import { leaf, operation, OperationKind, type TreeNode } from "./tree.ts";

export interface Item {
  readonly node: TreeNode;
  readonly flipped: boolean;
}

type Combine = (left: Item, right: Item) => Item;

export type Cost = (node: TreeNode) => number;

const byHeight: Cost = (node) => node.height;

export const unitLabel = "1";

const lowestIndex = (items: readonly Item[], cost: Cost, skip = -1) =>
  items.reduce(
    (best, item, index) => (index !== skip && (best < 0 || cost(item.node) < cost(items[best]!.node)) ? index : best),
    -1,
  );

export const mergeBalanced = (initial: readonly Item[], combine: Combine, cost: Cost = byHeight): Item => {
  const items = [...initial];
  while (items.length > 1) {
    const first = lowestIndex(items, cost);
    const second = lowestIndex(items, cost, first);
    const [leftIndex, rightIndex] = first < second ? [first, second] : [second, first];
    const merged = combine(items[leftIndex]!, items[rightIndex]!);
    items.splice(rightIndex, 1);
    items.splice(leftIndex, 1, merged);
  }
  return items[0]!;
};

export const combineAddends: Combine = (left, right) => {
  if (left.flipped === right.flipped) {
    return { node: operation(OperationKind.Add, [left.node, right.node]), flipped: left.flipped };
  }
  const [minuend, subtrahend] = left.flipped ? [right, left] : [left, right];
  return { node: operation(OperationKind.Subtract, [minuend.node, subtrahend.node]), flipped: false };
};

export const combineFactors: Combine = (left, right) => {
  if (left.flipped === right.flipped) {
    return { node: operation(OperationKind.Multiply, [left.node, right.node]), flipped: left.flipped };
  }
  const [dividend, divisor] = left.flipped ? [right, left] : [left, right];
  return { node: operation(OperationKind.Divide, [dividend.node, divisor.node]), flipped: false };
};

export const buildTree = (term: Term): TreeNode => {
  switch (term.kind) {
    case TermKind.Constant:
      return leaf(formatNumber(term.value));
    case TermKind.Symbol:
      return leaf(term.name);
    case TermKind.Call:
      return operation(OperationKind.Call, term.args.map(buildTree), term.name);
    case TermKind.Sum: {
      const [single] = term.addends;
      if (term.addends.length === 1 && single!.term.kind === TermKind.Constant) {
        return leaf(formatNumber(single!.negative ? -single!.term.value : single!.term.value));
      }
      const result = mergeBalanced(
        term.addends.map(({ negative, term: addend }) => ({ node: buildTree(addend), flipped: negative })),
        combineAddends,
      );
      return result.flipped ? operation(OperationKind.Negate, [result.node]) : result.node;
    }
    case TermKind.Product: {
      const result = mergeBalanced(
        term.factors.map(({ inverse, term: factor }) => ({ node: buildTree(factor), flipped: inverse })),
        combineFactors,
      );
      return result.flipped ? operation(OperationKind.Divide, [leaf(unitLabel), result.node]) : result.node;
    }
  }
};
