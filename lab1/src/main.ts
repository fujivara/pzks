import { styleText } from "node:util";
import { renderAnalysis } from "./report/console.ts";
import { lab1Samples } from "./samples.ts";
import { analyze } from "./syntax/analyzer.ts";

enum CliFlag {
  Trace = "--trace",
}

const flagPrefix = "--";

const args = process.argv.slice(2);
const trace = args.includes(CliFlag.Trace);
const expressions = args.filter((arg) => !arg.startsWith(flagPrefix));

const show = (expression: string) => console.log(renderAnalysis(analyze(expression), { trace }) + "\n");

if (expressions.length > 0) {
  expressions.forEach(show);
} else {
  lab1Samples.forEach((group) => {
    console.log(styleText(["cyan", "bold"], `=== ${group.title} ===\n`));
    group.expressions.forEach(show);
  });
}
