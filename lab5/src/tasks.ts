import { isOperation, OperationKind, type TreeNode } from "../../lab2/src/tree/tree.ts";
import { toMinimalInfix } from "../../lab3/src/infix.ts";
import type { SystemConfig } from "./system.ts";

export interface Task {
  readonly id: number;
  readonly label: string;
  readonly type: string;
  readonly kind: OperationKind;
  readonly duration: number;
  readonly dependencies: readonly number[];
  readonly expression: string;
  readonly priority: number;
}

const typeOf = (node: TreeNode) => (node.operation === OperationKind.Call ? `${node.label}()` : node.label);

export const buildTasks = (root: TreeNode, config: SystemConfig): Task[] => {
  const drafts: Omit<Task, "priority" | "label">[] = [];
  const visit = (node: TreeNode): number | null => {
    if (!isOperation(node)) {
      return null;
    }
    const dependencies = node.children.map(visit).filter((id): id is number => id !== null);
    const id = drafts.length;
    drafts.push({
      id,
      type: typeOf(node),
      kind: node.operation!,
      duration: config.durations[node.operation!],
      dependencies,
      expression: toMinimalInfix(node),
    });
    return id;
  };
  visit(root);

  const parents = new Map<number, number>();
  drafts.forEach((draft) => draft.dependencies.forEach((child) => parents.set(child, draft.id)));
  const priorities = new Map<number, number>();
  const priorityOf = (id: number): number => {
    const cached = priorities.get(id);
    if (cached !== undefined) return cached;
    const parent = parents.get(id);
    const value = drafts[id]!.duration + (parent === undefined ? 0 : priorityOf(parent));
    priorities.set(id, value);
    return value;
  };

  return drafts.map((draft) => ({ ...draft, label: `${draft.type}${draft.id + 1}`, priority: priorityOf(draft.id) }));
};
