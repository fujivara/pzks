import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { stripVTControlCharacters } from "node:util";
import puppeteer from "puppeteer-core";

interface Shot {
  readonly out: string;
  readonly prompt: string;
  readonly argv: readonly string[];
}

const palette: Record<number, string> = {
  31: "#ff6b6b",
  32: "#69db7c",
  33: "#ffd43b",
  36: "#66d9e8",
  90: "#868e96",
};

const escapeHtml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const ansiToHtml = (text: string) => {
  let color: string | undefined;
  let bold = false;
  return text
    .split(/(\x1b\[[\d;]*m)/)
    .map((part) => {
      const codes = part.match(/^\x1b\[([\d;]*)m$/);
      if (!codes) {
        const style = [color && `color:${color}`, bold && "font-weight:bold"].filter(Boolean).join(";");
        return style ? `<span style="${style}">${escapeHtml(part)}</span>` : escapeHtml(part);
      }
      codes[1]!
        .split(";")
        .map(Number)
        .forEach((code) => {
          if (code === 0) [color, bold] = [undefined, false];
          if (code === 1) bold = true;
          if (code === 22) bold = false;
          if (code === 39) color = undefined;
          if (palette[code]) color = palette[code];
        });
      return "";
    })
    .join("");
};

const wrappable = /^(\$ |Токени|Стани)/;

const columns = (prompt: string, output: string) => {
  const fixed = stripVTControlCharacters(output)
    .split("\n")
    .filter((line) => !wrappable.test(line))
    .map((line) => line.length);
  return Math.max(72, ...fixed) + 1;
};

const page = (prompt: string, output: string) => `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
body { margin: 0; background: #ffffff; }
#term { display: inline-block; background: #1e1f22; color: #dfe1e5; padding: 12px 16px;
  font: 13px/1.45 "DejaVu Sans Mono", monospace; white-space: pre-wrap; word-break: break-all;
  max-width: ${columns(prompt, output)}ch; }
.prompt { color: #69db7c; }
</style></head><body><div id="term"><span class="prompt">$ </span>${escapeHtml(prompt)}
${ansiToHtml(output.trimEnd())}</div></body></html>`;

const [specPath] = process.argv.slice(2);
if (!specPath) {
  throw new Error("Usage: terminal-shot <spec.json>");
}
const baseDir = dirname(resolve(specPath));
const shots: Shot[] = JSON.parse(readFileSync(specPath, "utf8"));
const projectRoot = resolve(baseDir, "..");
mkdirSync(resolve(baseDir, "img"), { recursive: true });

const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true });
const tab = await browser.newPage();
await tab.setViewport({ width: 1600, height: 400, deviceScaleFactor: 2 });

for (const shot of shots) {
  const output = execFileSync(shot.argv[0]!, shot.argv.slice(1), {
    cwd: projectRoot,
    env: { ...process.env, FORCE_COLOR: "1" },
    encoding: "utf8",
  });
  await tab.setContent(page(shot.prompt, output));
  const element = await tab.$("#term");
  await element!.screenshot({ path: resolve(baseDir, shot.out) as `${string}.png` });
  console.log(`saved ${shot.out}`);
}

await browser.close();
