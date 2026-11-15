import { formatNumber } from "../../lab2/src/algebra/format.ts";
import { TermKind, type Term } from "../../lab2/src/algebra/terms.ts";
import { unitLabel } from "../../lab2/src/tree/build.ts";
import { leaf, operation, OperationKind, type TreeNode } from "../../lab2/src/tree/tree.ts";

interface ChainLink {
  readonly flipped: boolean;
  readonly node: TreeNode;
}

const chain = (
  links: readonly ChainLink[],
  direct: OperationKind,
  flipped: OperationKind,
  start: (node: TreeNode) => TreeNode,
) =>
  links
    .slice(1)
    .reduce(
      (accumulated, link) => operation(link.flipped ? flipped : direct, [accumulated, link.node]),
      links[0]!.flipped ? start(links[0]!.node) : links[0]!.node,
    );

export const chainTree = (term: Term): TreeNode => {
  switch (term.kind) {
    case TermKind.Constant:
      return leaf(formatNumber(term.value));
    case TermKind.Symbol:
      return leaf(term.name);
    case TermKind.Call:
      return operation(OperationKind.Call, term.args.map(chainTree), term.name);
    case TermKind.Sum:
      return chain(
        term.addends.map(({ negative, term: addend }) => ({ flipped: negative, node: chainTree(addend) })),
        OperationKind.Add,
        OperationKind.Subtract,
        (node) => operation(OperationKind.Negate, [node]),
      );
    case TermKind.Product:
      return chain(
        term.factors.map(({ inverse, term: factor }) => ({ flipped: inverse, node: chainTree(factor) })),
        OperationKind.Multiply,
        OperationKind.Divide,
        (node) => operation(OperationKind.Divide, [leaf(unitLabel), node]),
      );
  }
};
