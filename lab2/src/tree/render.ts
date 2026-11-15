import { isOperation, OperationKind, type TreeNode } from "./tree.ts";

enum Branch {
  Middle = "├── ",
  Last = "└── ",
  Pipe = "│   ",
  Space = "    ",
}

const bracketed = (node: TreeNode) =>
  isOperation(node) && node.operation !== OperationKind.Call ? `(${toInfix(node)})` : toInfix(node);

export const toInfix = (node: TreeNode): string => {
  switch (node.operation) {
    case undefined:
      return node.label;
    case OperationKind.Call:
      return `${node.label}(${node.children.map(toInfix).join(", ")})`;
    case OperationKind.Negate:
      return `${node.label}${bracketed(node.children[0]!)}`;
    default:
      return `${bracketed(node.children[0]!)}${node.label}${bracketed(node.children[1]!)}`;
  }
};

const callLabel = (node: TreeNode) => (node.operation === OperationKind.Call ? `${node.label}()` : node.label);

export const toAsciiTree = (root: TreeNode): string => {
  const lines: string[] = [callLabel(root)];
  const walk = (node: TreeNode, prefix: string) =>
    node.children.forEach((child, index) => {
      const last = index === node.children.length - 1;
      lines.push(`${prefix}${last ? Branch.Last : Branch.Middle}${callLabel(child)}`);
      walk(child, prefix + (last ? Branch.Space : Branch.Pipe));
    });
  walk(root, "");
  return lines.join("\n");
};
