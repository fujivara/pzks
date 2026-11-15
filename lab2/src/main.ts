import { styleText } from "node:util";
import { parallelize } from "./pipeline.ts";
import { renderResult } from "./report/console.ts";
import { lab2Samples } from "./samples.ts";

const expressions = process.argv.slice(2);

const show = (expression: string) => console.log(renderResult(parallelize(expression)) + "\n");

if (expressions.length > 0) {
  expressions.forEach(show);
} else {
  lab2Samples.forEach((group) => {
    console.log(styleText(["cyan", "bold"], `=== ${group.title} ===\n`));
    group.samples.forEach((sample) => {
      console.log(styleText("cyan", `${sample.code}: ${sample.note}`));
      show(sample.expression);
    });
  });
}
