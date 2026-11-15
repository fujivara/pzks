import { isOperation, OperationKind, type TreeNode } from "../../lab2/src/tree/tree.ts";

enum Precedence {
  Additive = 1,
  Multiplicative = 2,
  Atom = 3,
}

const precedenceOf = (node: TreeNode): Precedence => {
  switch (node.operation) {
    case OperationKind.Add:
    case OperationKind.Subtract:
      return Precedence.Additive;
    case OperationKind.Multiply:
    case OperationKind.Divide:
      return Precedence.Multiplicative;
    default:
      return Precedence.Atom;
  }
};

const wrap = (text: string) => `(${text})`;

const operand = (node: TreeNode, parent: Precedence, rightSide: boolean) => {
  const text = toMinimalInfix(node);
  if (node.operation === OperationKind.Negate) {
    return wrap(text);
  }
  const own = precedenceOf(node);
  return own < parent || (rightSide && own === parent) ? wrap(text) : text;
};

export const toMinimalInfix = (node: TreeNode): string => {
  if (!isOperation(node)) {
    return node.label;
  }
  switch (node.operation) {
    case OperationKind.Call:
      return `${node.label}(${node.children.map(toMinimalInfix).join(", ")})`;
    case OperationKind.Negate: {
      const child = node.children[0]!;
      const bare = !isOperation(child) || child.operation === OperationKind.Call;
      return `${node.label}${bare ? toMinimalInfix(child) : wrap(toMinimalInfix(child))}`;
    }
    default: {
      const precedence = precedenceOf(node);
      const [left, right] = node.children;
      return `${operand(left!, precedence, false)}${node.label}${operand(right!, precedence, true)}`;
    }
  }
};
