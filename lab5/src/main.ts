import { styleText } from "node:util";
import { model } from "./pipeline.ts";
import { renderModel } from "./report/console.ts";
import { lab5Samples } from "./samples.ts";
import { Topology, variant13 } from "./system.ts";

enum CliFlag {
  Brief = "--brief",
  Processors = "--processors=",
  Topology = "--topology=",
}

const flagPrefix = "--";
const args = process.argv.slice(2);
const valueOf = (flag: CliFlag) => args.find((arg) => arg.startsWith(flag))?.slice(flag.length);
const brief = args.includes(CliFlag.Brief);
const processors = Number(valueOf(CliFlag.Processors) ?? variant13.processors);
const topology = (valueOf(CliFlag.Topology) as Topology | undefined) ?? variant13.topology;
if (!Number.isInteger(processors) || processors < 1 || !Object.values(Topology).includes(topology)) {
  throw new Error(
    `Usage: main.ts [--processors=N] [--topology=${Object.values(Topology).join("|")}] [--brief] expr...`,
  );
}
const config = { ...variant13, processors, topology };
const expressions = args.filter((arg) => !arg.startsWith(flagPrefix));

const show = (expression: string) => console.log(renderModel(model(expression, config), { brief }) + "\n");

if (expressions.length > 0) {
  expressions.forEach(show);
} else {
  lab5Samples.forEach((sample) => {
    console.log(styleText(["cyan", "bold"], `=== ${sample.code} ===`));
    show(sample.expression);
  });
}
