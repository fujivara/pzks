import { OperationKind, operationsOf, type TreeNode } from "../../lab2/src/tree/tree.ts";

export const durations: Readonly<Record<OperationKind, number>> = {
  [OperationKind.Add]: 1,
  [OperationKind.Subtract]: 1,
  [OperationKind.Multiply]: 2,
  [OperationKind.Divide]: 4,
  [OperationKind.Negate]: 1,
  [OperationKind.Call]: 4,
};

const memo = new WeakMap<TreeNode, number>();

export const criticalTime = (node: TreeNode): number => {
  if (node.operation === undefined) {
    return 0;
  }
  const cached = memo.get(node);
  if (cached !== undefined) {
    return cached;
  }
  const time = durations[node.operation] + Math.max(0, ...node.children.map(criticalTime));
  memo.set(node, time);
  return time;
};

export const sequentialTime = (node: TreeNode) =>
  operationsOf(node).reduce((total, operation) => total + durations[operation.operation!], 0);

export interface FormMetrics {
  readonly height: number;
  readonly operations: number;
  readonly sequentialTime: number;
  readonly criticalTime: number;
}

export const formMetrics = (tree: TreeNode): FormMetrics => ({
  height: tree.height,
  operations: operationsOf(tree).length,
  sequentialTime: sequentialTime(tree),
  criticalTime: criticalTime(tree),
});
