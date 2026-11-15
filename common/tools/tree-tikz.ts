import { writeFileSync } from "node:fs";
import { Outcome, parallelize } from "../../lab2/src/pipeline.ts";
import { toTikz } from "../../lab2/src/tree/tikz.ts";

const [output, expression] = process.argv.slice(2);
if (!output || !expression) {
  throw new Error("Usage: tree-tikz <output.tex> <expression>");
}

const result = parallelize(expression);
if (result.outcome !== Outcome.Parallelized) {
  throw new Error(`No tree for ${expression}: ${result.outcome}`);
}
writeFileSync(output, toTikz(result.tree) + "\n");
