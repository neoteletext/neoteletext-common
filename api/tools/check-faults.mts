// Checks that the generated declarations refuse every seeded fault, one error each (TODO-7733, "How it is checked").
//
//   node api/tools/check-faults.mts <tsc>
//
// api/seeded-faults/faults.ts holds one fault a line, each line ending in a comment that starts with its number
// ("// 13 a binary pattern is 2 to 8 bits"), numbered from 1 with none missed. The type checker must report exactly
// one error on each of those lines and none anywhere else, in faults.ts or in the declarations. A fault that type
// checks means a rule of a standard the declarations no longer state; two errors on one line mean the fault is not
// the one its comment names.

import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const apiRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const tsc = process.argv[2];
if (tsc === undefined) {
  process.stderr.write("usage: node api/tools/check-faults.mts <path of tsc>\n");
  process.exit(2);
}

const faultsPath = join(apiRoot, "seeded-faults", "faults.ts");
const faultLines = new Map<number, number>();
readFileSync(faultsPath, "utf8")
  .split("\n")
  .forEach((text, index) => {
    const match = /\/\/ (\d+) \S/.exec(text);
    if (match !== null && !text.trimStart().startsWith("//")) faultLines.set(index + 1, Number(match[1]));
  });
const numbers = [...faultLines.values()];
const failures: string[] = [];
numbers.forEach((number, index) => {
  if (number !== index + 1) failures.push(`fault number ${number} is out of order: expected ${index + 1}`);
});

const run = spawnSync(tsc, ["-p", join(apiRoot, "seeded-faults", "tsconfig.json")], { encoding: "utf8" });
const errorsByLine = new Map<number, string[]>();
for (const line of `${run.stdout}${run.stderr}`.split("\n")) {
  const match = /^(.*)\((\d+),\d+\): error (TS\d+: .*)$/.exec(line);
  if (match === null) continue;
  const file = match[1] ?? "";
  if (!file.endsWith("seeded-faults/faults.ts")) {
    failures.push(`an error outside faults.ts, in the declarations themselves: ${line}`);
    continue;
  }
  const at = Number(match[2]);
  errorsByLine.set(at, [...(errorsByLine.get(at) ?? []), match[3] ?? ""]);
}
for (const [line, number] of faultLines) {
  const errors = errorsByLine.get(line) ?? [];
  if (errors.length === 0) failures.push(`fault ${number} (faults.ts line ${line}) type-checks: the declarations no longer refuse it`);
  if (errors.length > 1) failures.push(`fault ${number} (faults.ts line ${line}) gives ${errors.length} errors, not one:\n  ${errors.join("\n  ")}`);
}
for (const [line, errors] of errorsByLine) {
  if (!faultLines.has(line)) failures.push(`faults.ts line ${line} is no fault but has an error: ${errors.join("; ")}`);
}

if (failures.length > 0) {
  process.stderr.write(`${failures.join("\n")}\n`);
  process.exit(1);
}
process.stdout.write(`${faultLines.size} seeded faults, each refused with exactly one error\n`);
