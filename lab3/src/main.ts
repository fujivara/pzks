import { styleText } from "node:util";
import { commute } from "./pipeline.ts";
import { renderCommutative } from "./report/console.ts";
import { lab3Samples } from "./samples.ts";

enum CliFlag {
  Brief = "--brief",
}

const flagPrefix = "--";
const args = process.argv.slice(2);
const brief = args.includes(CliFlag.Brief);
const expressions = args.filter((arg) => !arg.startsWith(flagPrefix));

const show = (expression: string) => console.log(renderCommutative(commute(expression), { brief }) + "\n");

if (expressions.length > 0) {
  expressions.forEach(show);
} else {
  lab3Samples.forEach((sample) => {
    console.log(styleText(["cyan", "bold"], `=== ${sample.code} ===`));
    show(sample.expression);
  });
}
