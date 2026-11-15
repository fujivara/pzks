import { writeFileSync } from "node:fs";
import { InputClass, State, transitions, type TableInput } from "../../lab1/src/syntax/automaton.ts";

const short: Record<State, string> = {
  [State.Start]: "S",
  [State.AfterUnary]: "U",
  [State.AfterOperator]: "OP",
  [State.AfterOpen]: "OB",
  [State.AfterFunctionName]: "FN",
  [State.AfterFunctionOpen]: "FOB",
  [State.AfterComma]: "SEP",
  [State.AfterOperand]: "V",
};

const columns: readonly [TableInput, string][] = [
  [InputClass.Operand, "a, 1"],
  [InputClass.Function, "f"],
  [InputClass.Sign, "$\\pm$"],
  [InputClass.Product, "*, /"],
  [InputClass.LeftParen, "("],
  [InputClass.RightParen, ")"],
  [InputClass.Comma, ","],
  [InputClass.End, "$\\dashv$"],
];

const cell = (state: State, input: TableInput) => {
  const transition = transitions[state][input];
  if (!transition) return "--";
  const target = input === InputClass.End && !transition.error ? "E" : short[transition.to];
  return transition.error ? `\\textcolor{red!70!black}{\\textbf{!}${target}}` : target;
};

const rows = Object.values(State).map(
  (state) => `${short[state]} & ${columns.map(([input]) => cell(state, input)).join(" & ")} \\\\ \\hline`,
);

const table = [
  `\\begin{tabular}{|c|${"c|".repeat(columns.length)}}`,
  "\\hline",
  `Стан & ${columns.map(([, title]) => title).join(" & ")} \\\\ \\hline`,
  ...rows,
  "\\end{tabular}",
].join("\n");

writeFileSync(process.argv[2]!, table + "\n");
