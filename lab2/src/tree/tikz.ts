import { isOperation, OperationKind, type TreeNode } from "./tree.ts";

interface Placed {
  readonly id: string;
  readonly node: TreeNode;
  readonly x: number;
  readonly y: number;
  readonly children: readonly Placed[];
}

const horizontalStep = 1.1;
const verticalStep = 1.25;

const escapeLabel = (label: string) => label.replace(/_/g, "\\_");

const opLabel = (node: TreeNode) =>
  node.operation === OperationKind.Call ? `\\scriptsize ${escapeLabel(node.label)}` : `\\textbf{${node.label}}`;

const place = (root: TreeNode): Placed => {
  let nextLeaf = 0;
  let nextId = 0;
  const visit = (node: TreeNode): Placed => {
    const id = `n${nextId++}`;
    if (!isOperation(node) || node.children.length === 0) {
      const x = nextLeaf++ * horizontalStep;
      return { id, node, x, y: -node.height * verticalStep, children: [] };
    }
    const children = node.children.map(visit);
    const x = children.reduce((total, child) => total + child.x, 0) / children.length;
    return { id, node, x, y: -node.height * verticalStep, children };
  };
  return visit(root);
};

const flatten = (placed: Placed): Placed[] => [placed, ...placed.children.flatMap(flatten)];

export const toTikz = (root: TreeNode): string => {
  const all = flatten(place(root));
  const nodes = all.map((item) =>
    isOperation(item.node)
      ? `  \\node[op] (${item.id}) at (${item.x.toFixed(2)}, ${item.y.toFixed(2)}) {${opLabel(item.node)}};`
      : `  \\node[operand] (${item.id}) at (${item.x.toFixed(2)}, ${item.y.toFixed(2)}) {$${escapeLabel(item.node.label)}$};`,
  );
  const edges = all.flatMap((item) => item.children.map((child) => `  \\draw[->] (${child.id}) -- (${item.id});`));
  const levels = Array.from({ length: root.height }, (_, index) => {
    const y = -(index + 1) * verticalStep;
    return `  \\node[level] at (-1.2, ${y.toFixed(2)}) {${index + 1}};`;
  });
  return [
    "\\begin{tikzpicture}[",
    "    op/.style={circle, draw, thick, minimum size=7mm, inner sep=0pt, fill=white},",
    "    operand/.style={inner sep=1pt},",
    "    level/.style={font=\\footnotesize\\itshape, text=black!55},",
    "    >={Stealth[length=1.8mm]},",
    "  ]",
    ...nodes,
    ...edges,
    ...levels,
    "\\end{tikzpicture}",
  ].join("\n");
};
