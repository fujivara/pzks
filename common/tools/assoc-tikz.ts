import { writeFileSync } from "node:fs";
import { toTikz } from "../../lab2/src/tree/tikz.ts";
import { associate } from "../../lab4/src/pipeline.ts";

enum Which {
  Original = "original",
  Best = "best",
  Compact = "compact",
}

const [output, which, expression] = process.argv.slice(2);
if (!output || !expression || !Object.values(Which).includes(which as Which)) {
  throw new Error("Usage: assoc-tikz <output.tex> <original|best|compact> <expression>");
}

const result = associate(expression);
const forms = { [Which.Original]: result.forms[0], [Which.Best]: result.best, [Which.Compact]: result.compact };
const form = forms[which as Which];
if (!form) {
  throw new Error(`No forms for ${expression}`);
}
writeFileSync(output, toTikz(form.tree) + "\n");
