// The script API's conformance suite (REQ-8058 part 2): script pages that exercise every declared member of the API
// and check their own results, generated from the declarations where they allow it and written by hand where the
// behaviour needs it, run in the browser's standalone runner by scripts/run-conformance.sh.
//
//   node api/tools/conformance.mts generate          writes api/conformance/generated/*.ts from the declarations
//   node api/tools/conformance.mts generate --check  fails if a generated page differs from what it would write
//   node api/tools/conformance.mts build DIR         writes the suite as a channel folder: channel.ttx, contents.txt,
//                                                    each page's script, its data and sound files
//   node api/tools/conformance.mts check RUNS [--environment runner|browser] [--only PAGE,...]
//                                                    reads each page's log, RUNS/NNN/log.txt, and its exit status,
//                                                    RUNS/NNN/status; fails on any failed check not expected to fail,
//                                                    on an expected failure that passed, on a page that did not
//                                                    finish, and on any declared member no page exercises; with
//                                                    --only, reads those pages alone and leaves coverage out
//   node api/tools/conformance.mts runs              prints `PAGE TICKS` for each page, for scripts/run-conformance.sh
//   node api/tools/conformance.mts members           prints every declared member, as docs-build members gives it
//
// The declared members and the interfaces the generator reads come from the documentation build's reader,
// `docs-build members --json` (DEC-8112), so that the reference and the suite count the API from one reading.
//
// The suite (api/conformance/):
// - pages/NNN-name.ts, written by hand, and generated/NNN-name.ts, written by `generate`: each a classic script with
//   its manifest at its first byte (script-api.md section 3.1), checked with tsconfig.json. NNN is its page number
//   in the channel. Its first comment line is its title in contents.txt, and a line `// Ticks: N` says how many ticks
//   the runner runs it: enough for every check to end, since a page that has not logged END fails;
// - channel.ts: the channel-level script, which checks what only the channel context can (section 3.6);
// - harness.ts and conformance.d.ts: the checks' harness and the one form of their log lines;
// - runs/NNN/input.txt and runs/NNN/network.txt: a page's input and its network table for the runner, when it has
//   them (script-api.md section 16); a page with no network table is run with its channel's own files; a file
//   runs/NNN/strict-time, which says why, runs the page under the browser's own time limits (--strict-time);
// - files/: data files the pages fetch, copied into the channel folder with the examples' sound files;
// - expected-failures.txt: the checks that fail because of a fault recorded as a to-do, one a line,
//   `ID ENVIRONMENT TODO-n REASON`, ENVIRONMENT `runner`, `browser` or `all`. Such a check must fail; when its fault
//   is fixed it passes and the check fails until its line is removed, as api/examples/runs.txt's marks work;
// - unexercised.txt: the declared members no page can exercise in an environment, one a line,
//   `MEMBER ENVIRONMENT TODO-n REASON` (for example an event the runner never produces). Coverage leaves them out
//   there, and fails when one of them is exercised after all, so that the line is removed.
//
// Coverage: a member counts as exercised when a check that names it ran, passed or failed. A generated refusal (an
// id beginning `gen.refuse.`) calls a member with arguments the declarations refuse and does not count on its own:
// every member needs a check of what it does. An entry of a limits card (the area `limits`) counts only when a check
// uses the bound exactly, its id ending `.at-limit`, and another goes one past it, its id ending `.past-limit`
// (DEC-8112 item 3); the generated check that the host publishes the card's figure (`gen.limits.`) does not count.
// An entry the card marks informative (its field `informative` says why no script reaches the bound) needs neither,
// may not be the subject of such a check, and is not listed in unexercised.txt (DEC-8343 item 2).
//
// After the summary line, `check` prints a table of the run by area, the areas `docs-build members` gives each member
// (DEC-8112 item 2): the members declared, exercised, informative, marked as not exercisable here and missing, and the checks
// that passed, failed and failed as expected, each check counted in the area of the first member it names.

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { DeclarationError, generatedPages, readDeclared } from "./conformance-generate.mts";

const apiRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const suiteRoot = join(apiRoot, "conformance");

class SuiteError extends Error {}

/** What the decoder requires at a script's first byte (the browser's decoder, `scripts/manifest.rs` OPENING). */
const MANIFEST_OPENING = "/*! nt";
const MANIFEST_CLOSING = "*/";
/** A page's number, three hexadecimal digits in capitals (script-api.md section 12.1). */
const PAGE = /^[1-8][0-9A-F]{2}$/;
/** The channel's title in channel.ttx and its first page. */
const CHANNEL_NAME = "Script API conformance";
/** A generated refusal does not count towards coverage on its own (the header). */
const REFUSAL_PREFIX = "gen.refuse.";
/** The area of the limits cards' entries, as `docs-build members` names it, and its two kinds of check (the header). */
const LIMITS_AREA = "limits";
const GENERATED_LIMIT_PREFIX = "gen.limits.";
const AT_LIMIT_SUFFIX = ".at-limit";
const PAST_LIMIT_SUFFIX = ".past-limit";
/** The limits cards, whose entries marked informative no script reaches (DEC-8343 item 2). */
const LIMITS_FOLDER = join(apiRoot, "limits");
const LIMITS_CARD = /\.limits\.json$/;
/** The table's row of checks that name no member. */
const NO_AREA = "-";
const ENVIRONMENTS = ["runner", "browser"] as const;
type Environment = (typeof ENVIRONMENTS)[number];

interface Run {
  readonly page: string;
  readonly ticks: number;
  readonly file: string;
  readonly title: string;
}

/** A page's run length: its line `// Ticks: N`. */
const TICKS = /^\/\/ Ticks: ([1-9][0-9]*)$/m;

/** The pages in pages/ and generated/, each NNN-name.ts, in page order. */
function runs(): Run[] {
  const sources = new Map<string, string>();
  for (const folder of ["pages", "generated"]) {
    const path = join(suiteRoot, folder);
    if (!existsSync(path)) continue;
    for (const name of readdirSync(path).filter((file) => file.endsWith(".ts")).sort()) {
      const page = name.slice(0, 3);
      if (!PAGE.test(page) || name.charAt(3) !== "-") throw new SuiteError(`${folder}/${name}: a page's file is named NNN-name.ts`);
      if (sources.has(page)) throw new SuiteError(`page ${page} has two files: ${sources.get(page) ?? ""} and ${folder}/${name}`);
      sources.set(page, join(folder, name));
    }
  }
  const out: Run[] = [];
  for (const [page, file] of [...sources].sort(([a], [b]) => a.localeCompare(b))) {
    const source = readFileSync(join(suiteRoot, file), "utf8");
    const title = /^\/\/ (.+)$/m.exec(source)?.[1];
    const ticks = TICKS.exec(source)?.[1];
    if (title === undefined || title.startsWith("Ticks: ")) throw new SuiteError(`${file}: its first comment line is its title`);
    if (ticks === undefined) throw new SuiteError(`${file}: has no line "// Ticks: N"`);
    out.push({ page, ticks: Number(ticks), file, title });
  }
  if (out.length === 0) throw new SuiteError("the suite has no pages");
  return out;
}

/** One script as the channel serves it: the manifest, then the harness in a block of its own, then the page. */
function script(source: string, name: string, harness: string): string {
  if (!source.startsWith(MANIFEST_OPENING)) throw new SuiteError(`${name}: does not begin with its manifest, ${MANIFEST_OPENING} ... */`);
  const end = source.indexOf(MANIFEST_CLOSING) + MANIFEST_CLOSING.length;
  const stripped = stripTypeScriptTypes(source, { mode: "strip" });
  return `${stripped.slice(0, end)}\n{\n${harness}\n}\n${stripped.slice(end)}`;
}

function build(out: string): void {
  const list = runs();
  const harness = stripTypeScriptTypes(readFileSync(join(suiteRoot, "harness.ts"), "utf8"), { mode: "strip" });
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const pages: Record<string, string> = {};
  for (const run of list) {
    const name = `p${run.page}.js`;
    writeFileSync(join(out, name), script(readFileSync(join(suiteRoot, run.file), "utf8"), run.file, harness));
    pages[run.page] = name;
  }
  writeFileSync(join(out, "channel.js"), script(readFileSync(join(suiteRoot, "channel.ts"), "utf8"), "channel.ts", harness));
  const first = list[0]?.page ?? "";
  const descriptor = { name: CHANNEL_NAME, initial_page: first, scripts: { channel: "channel.js", pages } };
  writeFileSync(join(out, "channel.ttx"), `${JSON.stringify(descriptor, null, 2)}\n`);
  const contents = ["# The pages of the script API's conformance suite (REQ-8058 part 2).", "# One entry a line, one tab between fields."];
  for (const run of list) contents.push(`p\t${run.page}\t${run.title.replace(/\t/g, " ")}`);
  writeFileSync(join(out, "contents.txt"), `${contents.join("\n")}\n`);
  // The sound files the examples load are the suite's too; the suite's own data files go beside them.
  for (const folder of [join(apiRoot, "examples", "files"), join(suiteRoot, "files")]) {
    if (!existsSync(folder)) continue;
    for (const name of readdirSync(folder)) copyFileSync(join(folder, name), join(out, name));
  }
  process.stdout.write(`${list.length} pages written to ${out}\n`);
}

function generate(check: boolean): void {
  const folder = join(suiteRoot, "generated");
  const pages = generatedPages(apiRoot, readDeclared(apiRoot));
  const differing: string[] = [];
  const wanted = new Set(pages.keys());
  if (!check) mkdirSync(folder, { recursive: true });
  for (const [name, text] of pages) {
    const path = join(folder, name);
    if (check) {
      if (!existsSync(path) || readFileSync(path, "utf8") !== text) differing.push(path);
    } else {
      writeFileSync(path, text);
    }
  }
  if (existsSync(folder)) {
    for (const name of readdirSync(folder)) {
      if (wanted.has(name)) continue;
      if (check) differing.push(`${join(folder, name)} (no longer generated)`);
      else rmSync(join(folder, name));
    }
  }
  if (differing.length > 0) {
    throw new SuiteError(`these differ from what the declarations generate; run node api/tools/conformance.mts generate:\n${differing.join("\n")}`);
  }
}

interface Expected {
  readonly environment: Environment | "all";
  readonly todo: string;
  readonly reason: string;
}

/** A marks file: `NAME ENVIRONMENT TODO-n REASON` lines, by NAME (expected-failures.txt, unexercised.txt). */
function marks(file: string): Map<string, Expected> {
  const out = new Map<string, Expected>();
  for (const [index, text] of readFileSync(join(suiteRoot, file), "utf8").split("\n").entries()) {
    const line = text.trim();
    if (line === "" || line.startsWith("#")) continue;
    const match = /^(\S+)\s+(runner|browser|all)\s+(TODO-\d+)\s+(\S.*)$/.exec(line);
    if (match === null) throw new SuiteError(`${file} line ${index + 1}: not "NAME ENVIRONMENT TODO-n REASON": ${line}`);
    const id = match[1] ?? "";
    if (out.has(id)) throw new SuiteError(`${file} line ${index + 1}: ${id} is listed twice`);
    out.set(id, { environment: match[2] as Environment | "all", todo: match[3] ?? "", reason: match[4] ?? "" });
  }
  return out;
}

/** The limits cards' entries marked informative, as `docs-build members` names them: `RegisLimits.maxStagedBytes`. */
function informativeEntries(): Set<string> {
  const out = new Set<string>();
  for (const file of readdirSync(LIMITS_FOLDER).filter((name) => LIMITS_CARD.test(name))) {
    const card = JSON.parse(readFileSync(join(LIMITS_FOLDER, file), "utf8")) as { interface: string; entries: { name: string; informative?: string }[] };
    for (const entry of card.entries) if (entry.informative !== undefined) out.add(`${card.interface}.${entry.name}`);
  }
  return out;
}

/** A log line of a check: `TICK CONTEXT LEVEL CONFORMANCE …` (the runner's `Log::line`). */
const LINE = /^\d{6} (page|channel) log CONFORMANCE (PASS|FAIL|END) (.*)$/;
const CHECK = /^(\S+) (\S+) (.*)$/;

function check(runsFolder: string, environment: Environment, only: ReadonlySet<string> | undefined): void {
  const list = runs().filter((run) => only === undefined || only.has(run.page));
  if (only !== undefined && list.length !== only.size) throw new SuiteError(`--only names a page the suite does not have: ${[...only].join(",")}`);
  const expected = marks("expected-failures.txt");
  const unexercisable = marks("unexercised.txt");
  const informative = informativeEntries();
  const applies = (mark: Expected | undefined): boolean => mark !== undefined && (mark.environment === "all" || mark.environment === environment);
  const areaOf = new Map(readDeclared(apiRoot).members.map(([area, id]) => [id, area]));
  const declared = new Set(areaOf.keys());
  const problems: string[] = [];
  const exercised = new Set<string>();
  const atLimit = new Set<string>();
  const pastLimit = new Set<string>();
  const checksByArea = new Map<string, { passed: number; failed: number; expected: number }>();
  const seenIds = new Map<string, string>();
  let passes = 0;
  let failures = 0;
  let expectedSeen = 0;
  for (const run of list) {
    const where = `page ${run.page} (${run.file})`;
    const log = join(runsFolder, run.page, "log.txt");
    const statusPath = join(runsFolder, run.page, "status");
    const status = existsSync(statusPath) ? readFileSync(statusPath, "utf8").trim() : "missing";
    if (status !== "0") problems.push(`${where}: the runner's exit status is ${status}, not 0 (2 stopped, 3 refused, 4 bad arguments)`);
    if (!existsSync(log)) {
      problems.push(`${where}: no log at ${log}`);
      continue;
    }
    const contexts = new Map<string, { checks: number; end: string | undefined }>();
    for (const text of readFileSync(log, "utf8").split("\n")) {
      if (/ (page|channel) error uncaught/.test(text)) problems.push(`${where}: an uncaught error: ${text}`);
      const match = LINE.exec(text);
      if (match === null) continue;
      const context = match[1] ?? "";
      const kind = match[2] ?? "";
      const rest = match[3] ?? "";
      const state = contexts.get(context) ?? { checks: 0, end: undefined };
      contexts.set(context, state);
      if (kind === "END") {
        if (state.end !== undefined) problems.push(`${where}: the ${context} context logged END twice`);
        state.end = rest;
        continue;
      }
      const parts = CHECK.exec(rest);
      if (parts === null) {
        problems.push(`${where}: a check line not in conformance.d.ts's form: ${text}`);
        continue;
      }
      state.checks += 1;
      const id = parts[1] ?? "";
      const members = parts[2] === "-" ? [] : (parts[2] ?? "").split(",");
      const other = seenIds.get(id);
      if (other !== undefined && other !== run.page) problems.push(`${where}: check ${id} is also page ${other}'s: ids are unique across the suite`);
      seenIds.set(id, run.page);
      for (const member of members) {
        if (!declared.has(member)) problems.push(`${where}: check ${id} names ${member}, which no declaration declares`);
        else if (areaOf.get(member) === LIMITS_AREA) {
          if (id.startsWith(GENERATED_LIMIT_PREFIX)) continue;
          if (informative.has(member) && (id.endsWith(AT_LIMIT_SUFFIX) || id.endsWith(PAST_LIMIT_SUFFIX))) {
            problems.push(`${where}: check ${id} tests ${member} at or past its bound, but its card marks it informative: no script reaches it`);
          }
          if (id.endsWith(AT_LIMIT_SUFFIX)) atLimit.add(member);
          if (id.endsWith(PAST_LIMIT_SUFFIX)) pastLimit.add(member);
        } else if (!id.startsWith(REFUSAL_PREFIX)) exercised.add(member);
      }
      const mark = expected.get(id);
      const marked = mark !== undefined && (mark.environment === "all" || mark.environment === environment);
      const area = areaOf.get(members[0] ?? "") ?? NO_AREA;
      const row = checksByArea.get(area) ?? { passed: 0, failed: 0, expected: 0 };
      checksByArea.set(area, row);
      if (kind === "PASS") row.passed += 1;
      else if (marked) row.expected += 1;
      else row.failed += 1;
      if (kind === "PASS") {
        passes += 1;
        if (marked) problems.push(`${where}: check ${id} passes, but expected-failures.txt expects it to fail until ${mark.todo}; remove the line`);
      } else {
        failures += 1;
        if (marked) expectedSeen += 1;
        else problems.push(`${where}: FAILED ${rest}`);
      }
    }
    if (!contexts.has("page")) problems.push(`${where}: the page logged no check: its script did not run, or stopped first`);
    for (const [context, state] of contexts) {
      if (state.end === undefined) problems.push(`${where}: the ${context} context logged ${state.checks} checks and no END: it did not finish within ${run.ticks} ticks`);
    }
  }
  for (const [id, mark] of expected) {
    if (only === undefined && (mark.environment === "all" || mark.environment === environment) && !seenIds.has(id)) {
      problems.push(`expected-failures.txt names ${id}, which no page checked`);
    }
  }
  for (const member of atLimit) if (pastLimit.has(member)) exercised.add(member);
  const missing = only === undefined ? [...declared].filter((member) => !exercised.has(member) && !informative.has(member)).sort() : [];
  for (const member of missing) {
    if (applies(unexercisable.get(member))) continue;
    if (areaOf.get(member) !== LIMITS_AREA) problems.push(`coverage: no page exercises ${member}`);
    else {
      const lacking = [atLimit.has(member) ? "" : `at the bound (an id ending ${AT_LIMIT_SUFFIX})`, pastLimit.has(member) ? "" : `one past it (an id ending ${PAST_LIMIT_SUFFIX})`];
      problems.push(`coverage: no page tests the limit ${member} ${lacking.filter((part) => part !== "").join(" or ")}`);
    }
  }
  for (const [member, mark] of unexercisable) {
    if (!declared.has(member)) problems.push(`unexercised.txt names ${member}, which no declaration declares`);
    else if (informative.has(member)) problems.push(`unexercised.txt names ${member}, which its card marks informative with its reason; remove the line`);
    else if (only === undefined && applies(mark) && exercised.has(member)) problems.push(`unexercised.txt says no page can exercise ${member} until ${mark.todo}, but one does; remove the line`);
  }
  process.stdout.write(
    `${list.length} pages, ${passes} checks passed, ${failures} failed of which ${expectedSeen} are expected failures; ` +
      (only === undefined
        ? `${declared.size - missing.length - informative.size} of ${declared.size} declared members exercised, ${informative.size} limits informative\n`
        : `${exercised.size} declared members exercised by these pages\n`),
  );
  process.stdout.write(areaTable(areaOf, only === undefined ? exercised : undefined, informative, (member) => applies(unexercisable.get(member)), checksByArea));
  if (problems.length > 0) throw new SuiteError(problems.join("\n"));
}

/** The run by area (the header): one row an area, in the order `docs-build members` gives them, and a total. */
function areaTable(
  areaOf: ReadonlyMap<string, string>,
  exercised: ReadonlySet<string> | undefined,
  informative: ReadonlySet<string>,
  unexercisable: (member: string) => boolean,
  checks: ReadonlyMap<string, { passed: number; failed: number; expected: number }>,
): string {
  const areas = [...new Set([...areaOf.values(), ...checks.keys()])];
  const header = ["area", "members", "exercised", "informative", "not here", "missing", "passed", "failed", "expected"];
  const rows: (string | number)[][] = [];
  const total = [0, 0, 0, 0, 0, 0, 0, 0];
  for (const area of areas) {
    const members = [...areaOf].filter(([, of]) => of === area).map(([member]) => member);
    const done = exercised === undefined ? 0 : members.filter((member) => exercised.has(member)).length;
    const told = members.filter((member) => informative.has(member)).length;
    const marked = members.filter((member) => !(exercised?.has(member) ?? false) && !informative.has(member) && unexercisable(member)).length;
    const lacking = exercised === undefined ? 0 : members.length - done - told - marked;
    const row = checks.get(area) ?? { passed: 0, failed: 0, expected: 0 };
    const figures = [members.length, done, told, marked, lacking, row.passed, row.failed, row.expected];
    figures.forEach((figure, index) => (total[index] = (total[index] ?? 0) + figure));
    rows.push([area, ...(exercised === undefined ? ["", "", "", "", ""] : figures.slice(0, 5)), ...figures.slice(5)]);
  }
  rows.push(["total", ...(exercised === undefined ? ["", "", "", "", ""] : total.slice(0, 5)), ...total.slice(5)]);
  const widths = header.map((title, column) => Math.max(title.length, ...rows.map((row) => String(row[column] ?? "").length)));
  const line = (cells: readonly (string | number)[]): string =>
    cells.map((cell, column) => (column === 0 ? String(cell).padEnd(widths[column] ?? 0) : String(cell).padStart(widths[column] ?? 0))).join("  ");
  return `${[line(header), ...rows.map(line)].join("\n")}\n`;
}

function main(): void {
  const [command, argument, ...options] = process.argv.slice(2);
  const option = (name: string): string | undefined => {
    const at = options.indexOf(name);
    return at === -1 ? undefined : options[at + 1];
  };
  switch (command) {
    case "generate":
      generate(argument === "--check");
      return;
    case "build":
      if (argument === undefined) throw new SuiteError("usage: conformance.mts build DIR");
      build(resolve(argument));
      return;
    case "check": {
      if (argument === undefined) throw new SuiteError("usage: conformance.mts check RUNS [--environment runner|browser] [--only PAGE,...]");
      const environment = option("--environment") ?? "runner";
      if (!(ENVIRONMENTS as readonly string[]).includes(environment)) throw new SuiteError(`the environment is runner or browser, not ${environment}`);
      const only = option("--only");
      check(argument, environment as Environment, only === undefined ? undefined : new Set(only.split(",")));
      return;
    }
    case "runs":
      for (const run of runs()) process.stdout.write(`${run.page} ${run.ticks}\n`);
      return;
    case "members":
      for (const [area, id] of readDeclared(apiRoot).members) process.stdout.write(`${area}\t${id}\n`);
      return;
    default:
      throw new SuiteError("usage: conformance.mts generate [--check] | build DIR | check RUNS [--environment runner|browser] [--only PAGE,...] | runs | members");
  }
}

try {
  main();
} catch (error) {
  if (error instanceof SuiteError || error instanceof DeclarationError) {
    process.stderr.write(`${error.message}\n`);
    process.exit(1);
  }
  throw error;
}
