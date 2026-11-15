import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "../..");
const outputDir = resolve(root, "lab6/report/chapters");
const bodyStart = /\\maketitlepage\{\d+\}\{[^}]*\}\n/;
const bodyEnd = "\\newpage\n\\heading{Лістинг програми}";

const pathCommands = ["\\terminal", "\\treefigure", "\\ganttfigure", "\\input"];

const prefixPaths = (body: string, prefix: string) =>
  pathCommands.reduce(
    (text, command) =>
      text.replace(
        new RegExp(`${command.replace(/\\/g, "\\\\")}(\\[[^\\]]*\\])?\\{(?!\\.\\.)([^}]+)\\}`, "g"),
        (_, option: string | undefined, path: string) => `${command}${option ?? ""}{${prefix}${path}}`,
      ),
    body,
  );

mkdirSync(outputDir, { recursive: true });
[1, 2, 3, 4, 5].forEach((lab) => {
  const source = readFileSync(resolve(root, `lab${lab}/report/main.tex`), "utf8");
  const start = source.search(bodyStart);
  const end = source.indexOf(bodyEnd);
  if (start < 0 || end < 0) {
    throw new Error(`Cannot find body of lab ${lab}`);
  }
  const body = source.slice(start, end).replace(bodyStart, "");
  const chapter = prefixPaths(body, `../../lab${lab}/report/`);
  writeFileSync(resolve(outputDir, `lab${lab}.tex`), chapter);
  console.log(`chapter ${lab}: ${chapter.length} chars`);
});
