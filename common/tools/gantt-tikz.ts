import { writeFileSync } from "node:fs";
import { toTikzGantt } from "../../lab5/src/gantt/tikz.ts";
import { model } from "../../lab5/src/pipeline.ts";

const [output, expression] = process.argv.slice(2);
if (!output || !expression) {
  throw new Error("Usage: gantt-tikz <output.tex> <expression>");
}
const { schedule } = model(expression);
if (!schedule) {
  throw new Error(`Cannot model ${expression}`);
}
writeFileSync(output, toTikzGantt(schedule) + "\n");
