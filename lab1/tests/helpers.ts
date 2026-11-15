import { analyze } from "../src/syntax/analyzer.ts";

export const errorsOf = (expression: string) =>
  analyze(expression).diagnostics.map((diagnostic) => `${diagnostic.position}: ${diagnostic.message}`);

export const positionsOf = (expression: string) =>
  analyze(expression).diagnostics.map((diagnostic) => diagnostic.position);

export const createRandom = (seed: number) => {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
};

export const pick = <T>(random: () => number, items: readonly T[]): T => items[Math.floor(random() * items.length)]!;
