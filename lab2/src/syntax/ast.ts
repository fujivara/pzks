import type { Operator } from "../../../lab1/src/lexer/tokens.ts";

export enum NodeKind {
  Number = "number",
  Variable = "variable",
  Call = "call",
  Unary = "unary",
  Binary = "binary",
}

export interface Span {
  readonly start: number;
  readonly end: number;
}

interface NodeBase {
  readonly span: Span;
  readonly grouped: boolean;
}

export interface NumberNode extends NodeBase {
  readonly kind: NodeKind.Number;
  readonly value: number;
  readonly text: string;
}

export interface VariableNode extends NodeBase {
  readonly kind: NodeKind.Variable;
  readonly name: string;
}

export interface CallNode extends NodeBase {
  readonly kind: NodeKind.Call;
  readonly name: string;
  readonly args: readonly Ast[];
}

export interface UnaryNode extends NodeBase {
  readonly kind: NodeKind.Unary;
  readonly operator: Operator;
  readonly operand: Ast;
}

export interface BinaryNode extends NodeBase {
  readonly kind: NodeKind.Binary;
  readonly operator: Operator;
  readonly left: Ast;
  readonly right: Ast;
}

export type Ast = NumberNode | VariableNode | CallNode | UnaryNode | BinaryNode;
