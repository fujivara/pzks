import { Operator } from "../../lab1/src/lexer/tokens.ts";
import { NodeKind, type Ast } from "./syntax/ast.ts";
import { OperationKind, type TreeNode } from "./tree/tree.ts";

export type Environment = ReadonlyMap<string, number>;

const hashOf = (name: string) => [...name].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) % 997, 7);

export const callFunction = (name: string, args: readonly number[]) =>
  Math.sin(hashOf(name) + args.reduce((total, arg, index) => total + arg * (index + 1.5), 0)) + 2;

export class ZeroDivisorError extends Error {}

const divide = (left: number, right: number) => {
  if (right === 0) {
    throw new ZeroDivisorError();
  }
  return left / right;
};

const applyBinary: Record<Operator, (left: number, right: number) => number> = {
  [Operator.Plus]: (left, right) => left + right,
  [Operator.Minus]: (left, right) => left - right,
  [Operator.Multiply]: (left, right) => left * right,
  [Operator.Divide]: divide,
};

export const dividesByZero = (evaluate: () => number) => {
  try {
    evaluate();
    return false;
  } catch (error) {
    if (error instanceof ZeroDivisorError) {
      return true;
    }
    throw error;
  }
};

const variable = (environment: Environment, name: string) => {
  const value = environment.get(name);
  if (value === undefined) {
    throw new Error(`Unbound variable ${name}`);
  }
  return value;
};

export const evaluateAst = (node: Ast, environment: Environment): number => {
  switch (node.kind) {
    case NodeKind.Number:
      return node.value;
    case NodeKind.Variable:
      return variable(environment, node.name);
    case NodeKind.Call:
      return callFunction(
        node.name,
        node.args.map((arg) => evaluateAst(arg, environment)),
      );
    case NodeKind.Unary:
      return node.operator === Operator.Minus
        ? -evaluateAst(node.operand, environment)
        : evaluateAst(node.operand, environment);
    case NodeKind.Binary:
      return applyBinary[node.operator](evaluateAst(node.left, environment), evaluateAst(node.right, environment));
  }
};

const applyOperation: Record<Exclude<OperationKind, OperationKind.Call | OperationKind.Negate>, Operator> = {
  [OperationKind.Add]: Operator.Plus,
  [OperationKind.Subtract]: Operator.Minus,
  [OperationKind.Multiply]: Operator.Multiply,
  [OperationKind.Divide]: Operator.Divide,
};

export const evaluateTree = (node: TreeNode, environment: Environment): number => {
  const values = () => node.children.map((child) => evaluateTree(child, environment));
  switch (node.operation) {
    case undefined: {
      const numeric = Number(node.label);
      return Number.isNaN(numeric) ? variable(environment, node.label) : numeric;
    }
    case OperationKind.Call:
      return callFunction(node.label, values());
    case OperationKind.Negate:
      return -values()[0]!;
    default: {
      const [left, right] = values();
      return applyBinary[applyOperation[node.operation]](left!, right!);
    }
  }
};
