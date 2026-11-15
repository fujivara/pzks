import { writeFileSync } from "node:fs";
import { toTikz } from "../../lab2/src/tree/tikz.ts";
import { commute } from "../../lab3/src/pipeline.ts";

enum Which {
  Original = "original",
  Best = "best",
}

const [output, which, expression] = process.argv.slice(2);
if (!output || !expression || !Object.values(Which).includes(which as Which)) {
  throw new Error("Usage: forms-tikz <output.tex> <original|best> <expression>");
}

const result = commute(expression);
const form = which === Which.Original ? result.forms[0] : result.best;
if (!form) {
  throw new Error(`No forms for ${expression}`);
}
writeFileSync(output, toTikz(form.tree) + "\n");
