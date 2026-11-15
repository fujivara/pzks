import { Operator } from "../../../lab1/src/lexer/tokens.ts";
import { NodeKind, type Ast } from "../syntax/ast.ts";
import { call, constant, negated, product, sum, symbol, type Addend, type Factor, type Term } from "./terms.ts";

const isAdditive = (operator: Operator) => operator === Operator.Plus || operator === Operator.Minus;

const addendsOf = (node: Ast, negative: boolean): Addend[] => {
  if (!node.grouped && node.kind === NodeKind.Binary && isAdditive(node.operator)) {
    return [
      ...addendsOf(node.left, negative),
      ...addendsOf(node.right, negative !== (node.operator === Operator.Minus)),
    ];
  }
  if (!node.grouped && node.kind === NodeKind.Unary) {
    return addendsOf(node.operand, negative !== (node.operator === Operator.Minus));
  }
  return [{ negative, term: normalize(node) }];
};

const factorsOf = (node: Ast, inverse: boolean): Factor[] => {
  if (!node.grouped && node.kind === NodeKind.Binary && !isAdditive(node.operator)) {
    return [
      ...factorsOf(node.left, inverse),
      ...factorsOf(node.right, inverse !== (node.operator === Operator.Divide)),
    ];
  }
  return [{ inverse, term: normalize(node) }];
};

export const normalize = (node: Ast): Term => {
  switch (node.kind) {
    case NodeKind.Number:
      return constant(node.value, node.span);
    case NodeKind.Variable:
      return symbol(node.name, node.span);
    case NodeKind.Call:
      return call(node.name, node.args.map(normalize), node.span);
    case NodeKind.Unary:
      return node.operator === Operator.Minus
        ? { ...negated(normalize(node.operand)), span: node.span, grouped: node.grouped }
        : normalize(node.operand);
    case NodeKind.Binary:
      return isAdditive(node.operator)
        ? sum(addendsOf({ ...node, grouped: false }, false), node.span, node.grouped)
        : product(factorsOf({ ...node, grouped: false }, false), node.span, node.grouped);
  }
};
