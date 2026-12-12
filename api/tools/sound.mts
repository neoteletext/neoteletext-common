// Generates the sound API's settings types and the data of `nt.sound.kinds` from the instruments' tables (rdm
// TODO-7908; docs/script-api.md sections 3.5.4, 3.5.6 and 3.5.14 item 5; gap M3 of section 3.5.13). generate.mts runs
// it beside the picture APIs' declarations, so that `node api/tools/generate.mts --check` covers both.
//
// It reads api/schemas/nt-audio.tables.json: every kind's settings, preset tones and drums as `nt.sound.kinds` carries
// them, written from the engine's tables (neoteletext-renderer-teletext, at the commit its `engine` names) by
// neoteletext-browser's script library, the same code that writes the script host's prelude. It writes:
// - api/generated/nt-audio-settings.d.ts: `SoundKind`, `SettingUnit`, and each kind's settings (`SoundSettings`),
//   preset tones (`SoundPresets`) and drums (`SoundDrums`) by name, which the hand-written device interfaces of
//   api/declarations/nt-audio.d.ts use;
// - api/generated/nt-audio-kinds.json: `nt.sound.kinds` as a script reads it, each kind's members that the tables
//   give and each setting without its functions, which the browser's test `sound_tables` compares with its prelude's.
// A script's settings are the whole table (the engine's `watch::settings`), not appendix A's fields alone.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { LINE_WIDTH, jsdoc, wrap } from "./text.mts";

/** A fault in the tables: generate.mts reports its message and fails. */
export class TablesError extends Error {}

/** The tables, as checked in beside the schemas, and the two files made from them, each under api/. */
const TABLES = "schemas/nt-audio.tables.json";
const SETTINGS_FILE = "generated/nt-audio-settings.d.ts";
const KINDS_FILE = "generated/nt-audio-kinds.json";

/**
 * The unit of a switch with no named positions, as the devices' `midi::field::Unit::Switch` names it: off at its least
 * value and on at its greatest, so the host also takes a boolean for it (section 3.5.4; the prelude's `settingValue`).
 */
const SWITCH_UNIT = "switch";
/** A position named false or true is also set by the boolean (section 3.5.4), and its start reads as one. */
const BOOLEAN_POSITIONS: ReadonlyMap<string, boolean> = new Map([
  ["false", false],
  ["true", true],
]);
/** A position named by a whole number written in decimal, which `set` also takes as that number: the vocoder's band counts. */
const NUMBER_NAME = /^(?:0|[1-9][0-9]*)$/u;
/** A name written as a TypeScript property without quotes. */
const IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

// ---------------------------------------------------------------- reading the tables

interface Law {
  /** The law as `describe` shows it. */
  readonly text: string;
}

interface Setting {
  readonly name: string;
  readonly least: number;
  readonly greatest: number;
  readonly positions: readonly string[];
  /** The value in the setting's own scale; for a setting with positions, the place of its position. */
  readonly start: number;
  readonly settable: boolean;
  readonly inert: string | null;
  readonly group: string;
  readonly priority: number | null;
  readonly unit: string;
  readonly law: Law | null;
}

interface Kind {
  readonly kind: string;
  readonly code: number;
  readonly variant: number;
  readonly document: string;
  readonly settings: readonly Setting[];
  readonly presets: readonly string[];
  readonly drums: readonly string[];
}

interface Tables {
  readonly engine: string;
  readonly kinds: readonly Kind[];
}

type Read<T> = (value: unknown, path: string) => T;

/** An object with exactly the members named: the tables' objects are closed, as the schemas' are. */
function closed(value: unknown, path: string, names: readonly string[]): Readonly<Record<string, unknown>> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new TablesError(`${path}: not an object`);
  const object = value as Readonly<Record<string, unknown>>;
  for (const member of Object.keys(object)) {
    if (!names.includes(member)) throw new TablesError(`${path}: the member "${member}" is not one of ${names.join(", ")}`);
  }
  for (const member of names) {
    if (!(member in object)) throw new TablesError(`${path}: no member "${member}"`);
  }
  return object;
}

/** An object whose every member is read by `read`: a preset's tone, or the selectors' bands. */
function eachMember<T>(value: unknown, path: string, read: Read<T>): void {
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new TablesError(`${path}: not an object`);
  for (const [member, item] of Object.entries(value)) read(item, `${path}.${member}`);
}

const text: Read<string> = (value, path) => {
  if (typeof value !== "string") throw new TablesError(`${path}: not a string`);
  return value;
};

const name: Read<string> = (value, path) => {
  const read = text(value, path);
  if (read === "") throw new TablesError(`${path}: an empty name`);
  return read;
};

const whole: Read<number> = (value, path) => {
  if (typeof value !== "number" || !Number.isSafeInteger(value)) throw new TablesError(`${path}: not a whole number`);
  return value;
};

const flag: Read<boolean> = (value, path) => {
  if (typeof value !== "boolean") throw new TablesError(`${path}: not true or false`);
  return value;
};

function list<T>(read: Read<T>): Read<T[]> {
  return (value, path) => {
    if (!Array.isArray(value)) throw new TablesError(`${path}: not an array`);
    return value.map((item: unknown, index) => read(item, `${path}[${index}]`));
  };
}

function nullable<T>(read: Read<T>): Read<T | null> {
  return (value, path) => (value === null ? null : read(value, path));
}

/** Names given once each. */
function distinct(names: readonly string[], path: string): void {
  const seen = new Set<string>();
  for (const one of names) {
    if (seen.has(one)) throw new TablesError(`${path}: "${one}" is named twice`);
    seen.add(one);
  }
}

const law: Read<Law> = (value, path) => {
  const node = closed(value, path, ["text", "offset", "numerator", "denominator", "fraction", "onFrom", "low", "high"]);
  for (const member of ["offset", "numerator", "denominator", "fraction"]) whole(node[member], `${path}.${member}`);
  for (const member of ["onFrom", "low", "high"]) nullable(whole)(node[member], `${path}.${member}`);
  return { text: text(node["text"], `${path}.text`) };
};

const setting: Read<Setting> = (value, path) => {
  const node = closed(value, path, ["name", "least", "greatest", "positions", "start", "settable", "inert", "group", "priority", "unit", "law"]);
  const read: Setting = {
    name: name(node["name"], `${path}.name`),
    least: whole(node["least"], `${path}.least`),
    greatest: whole(node["greatest"], `${path}.greatest`),
    positions: list(name)(node["positions"], `${path}.positions`),
    start: whole(node["start"], `${path}.start`),
    settable: flag(node["settable"], `${path}.settable`),
    inert: nullable(text)(node["inert"], `${path}.inert`),
    group: name(node["group"], `${path}.group`),
    priority: nullable(whole)(node["priority"], `${path}.priority`),
    unit: name(node["unit"], `${path}.unit`),
    law: nullable(law)(node["law"], `${path}.law`),
  };
  if (read.least > read.greatest) throw new TablesError(`${path}: least ${read.least} is above greatest ${read.greatest}`);
  if (read.start < read.least || read.start > read.greatest) throw new TablesError(`${path}: start ${read.start} is outside its range`);
  // A setting with positions reads as the place of its position, from 0 (the devices' `PatchField::choice`).
  if (read.positions.length > 0 && (read.least !== 0 || read.greatest !== read.positions.length - 1)) {
    throw new TablesError(`${path}: ${read.positions.length} positions, but a range of ${read.least} to ${read.greatest}`);
  }
  distinct(read.positions, `${path}.positions`);
  return read;
};

const preset: Read<string> = (value, path) => {
  const node = closed(value, path, ["name", "tone"]);
  eachMember(node["tone"], `${path}.tone`, whole);
  return name(node["name"], `${path}.name`);
};

const drum: Read<string> = (value, path) => {
  const node = closed(value, path, ["name", "key"]);
  whole(node["key"], `${path}.key`);
  return name(node["name"], `${path}.name`);
};

const kind: Read<Kind> = (value, path) => {
  const node = closed(value, path, ["kind", "code", "variant", "document", "settings", "presets", "drums"]);
  const read: Kind = {
    kind: name(node["kind"], `${path}.kind`),
    code: whole(node["code"], `${path}.code`),
    variant: whole(node["variant"], `${path}.variant`),
    document: name(node["document"], `${path}.document`),
    settings: list(setting)(node["settings"], `${path}.settings`),
    presets: list(preset)(node["presets"], `${path}.presets`),
    drums: list(drum)(node["drums"], `${path}.drums`),
  };
  distinct(
    read.settings.map((one) => one.name),
    `${path}.settings`,
  );
  distinct(read.presets, `${path}.presets`);
  distinct(read.drums, `${path}.drums`);
  return read;
};

function readTables(path: string): Tables {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    throw new TablesError(`${path}: ${error instanceof Error ? error.message : String(error)}`);
  }
  const node = closed(parsed, path, ["$comment", "engine", "kinds", "bands"]);
  text(node["$comment"], `${path}.$comment`);
  eachMember(node["bands"], `${path}.bands`, list(whole));
  const tables: Tables = { engine: name(node["engine"], `${path}.engine`), kinds: list(kind)(node["kinds"], `${path}.kinds`) };
  distinct(
    tables.kinds.map((one) => one.kind),
    `${path}.kinds`,
  );
  return tables;
}

// ---------------------------------------------------------------- the declarations

function key(member: string): string {
  return IDENTIFIER.test(member) ? member : JSON.stringify(member);
}

/** `lead` and a union of `types`, then a semicolon: on one line when it fits, otherwise one type a line under it. */
function union(lead: string, types: readonly string[], indent: string): string {
  const flat = `${lead} ${types.join(" | ")};`;
  if (flat.length <= LINE_WIDTH) return flat;
  return `${lead}\n${types.map((type) => `${indent}  | ${type}`).join("\n")};`;
}

/**
 * What `set` takes for a setting (section 3.5.4, as the prelude's `settingValue` takes it): a position by name, a
 * position named false or true also as the boolean, and a position named by a number also as that number; a number in
 * its own scale, and a switch or a number of 0 to 1 also as a boolean.
 */
function valueTypes(one: Setting): string[] {
  if (one.positions.length > 0) {
    return one.positions.flatMap((position) =>
      BOOLEAN_POSITIONS.has(position) || NUMBER_NAME.test(position) ? [JSON.stringify(position), position] : [JSON.stringify(position)],
    );
  }
  return one.unit === SWITCH_UNIT || (one.least === 0 && one.greatest === 1) ? ["number", "boolean"] : ["number"];
}

/** A setting's start as `describe` gives it: its position's name, false or true, or its number. */
function startOf(one: Setting): number | string | boolean {
  if (one.positions.length === 0) return one.start;
  const position = one.positions[one.start];
  if (position === undefined) throw new TablesError(`${one.name}: start ${one.start} names no position`);
  return BOOLEAN_POSITIONS.get(position) ?? position;
}

/** A setting's description in its declaration: its range or positions, unit, panel group, start and the rest. */
function settingDoc(one: Setting): string {
  const range = one.positions.length > 0 ? one.positions.join(", ") : `${one.least} to ${one.greatest}`;
  const parts = [`${range} (${one.unit}); ${one.group}. Starts at ${String(startOf(one))}.`];
  if (!one.settable) parts.push("Set only at the start.");
  if (one.inert !== null) parts.push(`Inert: ${one.inert}.`);
  if (one.priority !== null) parts.push(`Priority ${one.priority}.`);
  if (one.law !== null) parts.push(`Law: ${one.law.text}.`);
  return parts.join(" ");
}

/** An interface of one member a kind, each member's type given by `member`. */
function byKind(typeName: string, description: string, tables: Tables, member: (kind: Kind) => string[]): string {
  const lines = [...jsdoc(description, ""), `interface ${typeName} {`];
  for (const one of tables.kinds) lines.push(...member(one));
  lines.push("}");
  return lines.join("\n");
}

function names(lead: string, values: readonly string[]): string[] {
  return [values.length === 0 ? `${lead} never;` : union(lead, values.map((value) => JSON.stringify(value)), "  ")];
}

function settingsDeclarations(tables: Tables): string {
  const parts: string[] = [];
  parts.push(
    [
      "// Generated by api/tools/sound.mts from api/schemas/nt-audio.tables.json, the instruments' tables as the engine",
      `// neoteletext-renderer-teletext gives them at ${tables.engine}. Do not edit this file: write the tables again`,
      "// and run `node api/tools/generate.mts`; the gate fails while it differs from what they generate.",
      "//",
      ...wrap(
        "The sound API's names from the instruments' tables (docs/script-api.md sections 3.5.4 and 3.5.6; gap M3 of section " +
          "3.5.13; rdm TODO-7908): every kind, every unit a setting is measured in, and each kind's settings in table order, " +
          "its preset tones and its drums. The hand-written device interfaces of api/declarations/nt-audio.d.ts use them.",
        "// ",
      ),
    ].join("\n"),
  );
  parts.push(
    [
      ...jsdoc("Every kind a page can start, by the program protocol's names (server.md SRV-3; DEC-6461), in section 3.5.6's order.", ""),
      union(
        "type SoundKind =",
        tables.kinds.map((one) => JSON.stringify(one.kind)),
        "",
      ),
    ].join("\n"),
  );
  const units = [...new Set(tables.kinds.flatMap((one) => one.settings.map((each) => each.unit)))];
  parts.push(
    [
      ...jsdoc("What one step of a setting measures, as the devices' `midi::field::Unit` names it (section 3.5.4): each unit a setting of some kind is measured in.", ""),
      union(
        "type SettingUnit =",
        units.map((unit) => JSON.stringify(unit)),
        "",
      ),
    ].join("\n"),
  );
  parts.push(
    byKind(
      "SoundSettings",
      "Each kind's settings by name, in table order (the engine's `watch::settings`), each in the device's own scale " +
        "(section 3.5.4): a number, or a switch's or selector's position by name; a position named false or true, a " +
        "switch and a number of 0 to 1 also take a boolean.",
      tables,
      (one) => {
        if (one.settings.length === 0) return [`  readonly ${key(one.kind)}: Record<string, never>;`];
        const lines = [`  readonly ${key(one.kind)}: {`];
        for (const each of one.settings) {
          lines.push(...jsdoc(settingDoc(each), "    "));
          lines.push(union(`    readonly ${key(each.name)}:`, valueTypes(each), "    "));
        }
        lines.push("  };");
        return lines;
      },
    ),
  );
  parts.push(
    byKind("SoundPresets", "Each kind's preset tones by name, in their order (the CS-80's, S80-42); never for a kind that has none.", tables, (one) =>
      names(`  readonly ${key(one.kind)}:`, one.presets),
    ),
  );
  parts.push(
    byKind("SoundDrums", "Each kind's drums by name (the TR-808's, S808-3); never for a kind that has none.", tables, (one) =>
      names(`  readonly ${key(one.kind)}:`, one.drums),
    ),
  );
  return `${parts.join("\n\n")}\n`;
}

// ---------------------------------------------------------------- the data of nt.sound.kinds

function kindsData(tables: Tables): string {
  const comment =
    "Generated by api/tools/sound.mts from api/schemas/nt-audio.tables.json: nt.sound.kinds as a script reads it " +
    "(docs/script-api.md section 3.5.6), each kind's members that the instruments' tables give (its parts and pressure " +
    "are written by hand) and each setting without toUnit and fromUnit. Do not edit this file: run " +
    "`node api/tools/generate.mts`; the gate fails while it differs from what the tables generate.";
  const lines = ["{", `  "$comment": ${JSON.stringify(comment)},`, `  "engine": ${JSON.stringify(tables.engine)},`, '  "kinds": {'];
  tables.kinds.forEach((one, index) => {
    lines.push(`    ${JSON.stringify(one.kind)}: {`);
    lines.push(`      "kind": ${JSON.stringify(one.kind)}, "code": ${one.code}, "variant": ${one.variant}, "document": ${JSON.stringify(one.document)},`);
    lines.push('      "settings": [');
    one.settings.forEach((each, place) => {
      const described = {
        name: each.name,
        least: each.least,
        greatest: each.greatest,
        positions: each.positions,
        start: startOf(each),
        settable: each.settable,
        inert: each.inert,
        group: each.group,
        priority: each.priority,
        unit: each.unit,
        law: each.law === null ? null : each.law.text,
      };
      lines.push(`        ${JSON.stringify(described)}${place < one.settings.length - 1 ? "," : ""}`);
    });
    lines.push("      ],");
    lines.push(`      "presets": ${JSON.stringify(one.presets)},`);
    lines.push(`      "drums": ${JSON.stringify(one.drums)}`);
    lines.push(`    }${index < tables.kinds.length - 1 ? "," : ""}`);
  });
  lines.push("  }", "}");
  return `${lines.join("\n")}\n`;
}

/** The files the tables generate, by path, each with the text it must hold. */
export function soundFiles(apiRoot: string): Map<string, string> {
  const tables = readTables(join(apiRoot, TABLES));
  return new Map([
    [join(apiRoot, SETTINGS_FILE), settingsDeclarations(tables)],
    [join(apiRoot, KINDS_FILE), kindsData(tables)],
  ]);
}
