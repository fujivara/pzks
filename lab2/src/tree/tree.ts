import { Operator } from "../../../lab1/src/lexer/tokens.ts";

export enum OperationKind {
  Add = "add",
  Subtract = "subtract",
  Multiply = "multiply",
  Divide = "divide",
  Negate = "negate",
  Call = "call",
}

export const operationSymbols: Record<Exclude<OperationKind, OperationKind.Call>, string> = {
  [OperationKind.Add]: Operator.Plus,
  [OperationKind.Subtract]: Operator.Minus,
  [OperationKind.Multiply]: Operator.Multiply,
  [OperationKind.Divide]: Operator.Divide,
  [OperationKind.Negate]: Operator.Minus,
};

export interface TreeNode {
  readonly label: string;
  readonly operation?: OperationKind;
  readonly children: readonly TreeNode[];
  readonly height: number;
}

export const leaf = (label: string): TreeNode => ({ label, children: [], height: 0 });

export const operation = (kind: OperationKind, children: readonly TreeNode[], name?: string): TreeNode => ({
  label: kind === OperationKind.Call ? name! : operationSymbols[kind],
  operation: kind,
  children,
  height: 1 + Math.max(0, ...children.map((child) => child.height)),
});

export const isOperation = (node: TreeNode) => node.operation !== undefined;

export const operationsOf = (node: TreeNode): TreeNode[] =>
  isOperation(node) ? [...node.children.flatMap(operationsOf), node] : node.children.flatMap(operationsOf);

export const leavesOf = (node: TreeNode): TreeNode[] => (isOperation(node) ? node.children.flatMap(leavesOf) : [node]);

export interface TreeMetrics {
  readonly height: number;
  readonly operations: number;
  readonly width: number;
  readonly levels: readonly (readonly TreeNode[])[];
}

export const metricsOf = (root: TreeNode): TreeMetrics => {
  const operations = operationsOf(root);
  const levels = Array.from({ length: root.height }, (_, index) =>
    operations.filter((node) => node.height === index + 1),
  );
  return {
    height: root.height,
    operations: operations.length,
    width: Math.max(0, ...levels.map((level) => level.length)),
    levels,
  };
};
