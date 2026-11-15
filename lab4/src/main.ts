import { styleText } from "node:util";
import { associate } from "./pipeline.ts";
import { defaultShown, renderAssociative } from "./report/console.ts";
import { lab4Samples } from "./samples.ts";

enum CliFlag {
  Show = "--show=",
}

const flagPrefix = "--";
const args = process.argv.slice(2);
const showFlag = args.find((arg) => arg.startsWith(CliFlag.Show));
const shown = showFlag ? Number(showFlag.slice(CliFlag.Show.length)) : defaultShown;
const expressions = args.filter((arg) => !arg.startsWith(flagPrefix));

const show = (expression: string) => console.log(renderAssociative(associate(expression), shown) + "\n");

if (expressions.length > 0) {
  expressions.forEach(show);
} else {
  lab4Samples.forEach((sample) => {
    console.log(styleText(["cyan", "bold"], `=== ${sample.code} ===`));
    show(sample.expression);
  });
}
