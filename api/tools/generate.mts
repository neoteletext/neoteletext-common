// Generates the script API's TypeScript declarations from its JSON Schemas (TODO-7733 step 2), and through sound.mts
// the sound API's settings types and the data of `nt.sound.kinds` from the instruments' tables (TODO-7908).
//
//   node api/tools/generate.mts            writes api/generated/*.d.ts and api/generated/nt-audio-kinds.json
//   node api/tools/generate.mts --check    fails if a generated file differs from what it would write (the gate)
//   node api/tools/generate.mts --limits   re-reads each limits card's Rust constants and rewrites their values
//   node api/tools/generate.mts --only nt-regis
//                                          reads and writes only the common file and the one named, so that work on
//                                          one renderer is not held up by another's; a $ref into a schema not read
//                                          names its type unchecked. `--only nt-audio` reads and writes the common
//                                          file and the sound files alone. The gate never uses it.
//
// Each renderer's declaration file is made of three parts, in this order:
// 1. the types of its schema's `$defs` (api/schemas/nt-<name>.schema.json), the one home of every data shape a
//    script passes or receives, each property's description naming the clause, chapter or table it implements;
// 2. its limits card (api/limits/nt-<name>.limits.json), every bound with its value and source;
// 3. its method signatures (api/signatures/nt-<name>.signatures.d.ts), the calls, which JSON Schema cannot express.
//
// The schemas use a subset of JSON Schema draft 2020-12, refused whole if they use anything else, so that every
// keyword the generator meets has one meaning in TypeScript. Two annotations of our own are allowed:
// - "x-typescript": the TypeScript type of a node whose JSON Schema form a type cannot say exactly (a string
//   pattern such as "#rgb", or BLINK's groups where only the last may leave out its delay); the schema keeps its
//   own validating form beside it;
// - "x-base": an object type that is extended (through allOf) by closed types, and so is not closed itself.
// The declarations are global script declarations, as the script host gives `nt` to classic scripts
// (script-api.md section 3.1), so every type name is unique across the four schemas.

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";
import { LINE_WIDTH, jsdoc, wrap } from "./text.mts";
import { TablesError, soundFiles } from "./sound.mts";

const apiRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** The four declaration files, in the order a script's global scope reads them; common first. */
const NAMES = ["nt-common", "nt-regis", "nt-naplps", "nt-teletext"] as const;
/** What `--only` names for the sound files (sound.mts), which no schema makes. */
const SOUND_ONLY = "nt-audio";
type Name = (typeof NAMES)[number];

/** The keywords a schema node may use: draft 2020-12's that have one TypeScript meaning, and our two annotations. */
const KEYWORDS = new Set([
  "$schema", "$id", "$ref", "$defs", "$comment", "title", "description", "type", "enum", "const", "oneOf", "anyOf",
  "allOf", "properties", "required", "additionalProperties", "unevaluatedProperties", "items", "prefixItems",
  "minItems", "maxItems", "minimum", "maximum", "exclusiveMinimum", "exclusiveMaximum", "multipleOf", "minLength",
  "maxLength", "pattern", "default", "examples", "x-typescript", "x-base",
]);

/**
 * What every description must cite (REQ-7791: every call states the clause it implements): a standard's clause,
 * chapter, section, table, figure or appendix, or the NeoTeletext record that defines a thing that is
 * NeoTeletext's own.
 */
const CITATION = /\b(clause|clauses|chapter|chapters|section|sections|Table|Tables|table|tables|Figure|figure|Appendix|DEC-\d+|REQ-\d+|ANIM-\d+|TODO-\d+|RULE-\d+)\b/;

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type Node = { [key: string]: Json };

class SchemaError extends Error {}

function isNode(value: Json | undefined): value is Node {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readJson(path: string): Json {
  return JSON.parse(readFileSync(path, "utf8")) as Json;
}

// ---------------------------------------------------------------- loading and checking the schemas

interface Loaded {
  readonly name: Name;
  readonly schema: Node;
  readonly defs: Node;
}

const loaded = new Map<Name, Loaded>();
/** Set by --only: refs into schemas not read are written by name, unchecked. */
let partial = false;
/** Every $defs name, to the schema that defines it: names are global, so each is defined once. */
const owner = new Map<string, Name>();

function load(name: Name): Loaded {
  const path = join(apiRoot, "schemas", `${name}.schema.json`);
  const schema = readJson(path);
  if (!isNode(schema)) throw new SchemaError(`${path}: not a JSON object`);
  if (schema["$schema"] !== "https://json-schema.org/draft/2020-12/schema") throw new SchemaError(`${path}: $schema must be draft 2020-12`);
  if (typeof schema["description"] !== "string") throw new SchemaError(`${path}: the schema has no description`);
  const defs = schema["$defs"];
  if (!isNode(defs)) throw new SchemaError(`${path}: no $defs`);
  for (const key of Object.keys(defs)) {
    const previous = owner.get(key);
    if (previous !== undefined) throw new SchemaError(`${key} is defined in both ${previous} and ${name}: the declarations are global`);
    owner.set(key, name);
  }
  return { name, schema, defs };
}

/** Resolves a $ref to its schema and type name. Only "#/$defs/X" and "nt-y.schema.json#/$defs/X" are allowed. */
function resolveRef(ref: string, from: Name): { node: Node; typeName: string } {
  const match = /^(?:(nt-[a-z]+)\.schema\.json)?#\/\$defs\/([A-Za-z0-9]+)$/.exec(ref);
  if (match === null) throw new SchemaError(`${from}: $ref ${ref} is not of the form [nt-x.schema.json]#/$defs/Name`);
  const file = (match[1] ?? from) as Name;
  const typeName = match[2] ?? "";
  const target = loaded.get(file);
  if (target === undefined && partial && (NAMES as readonly string[]).includes(file)) return { node: {}, typeName };
  if (target === undefined) throw new SchemaError(`${from}: $ref ${ref} names an unknown schema`);
  const node = target.defs[typeName];
  if (!isNode(node)) throw new SchemaError(`${from}: $ref ${ref} names nothing`);
  return { node, typeName };
}

/** Checks one node and every node under it: the keyword subset, closed objects, and descriptions that cite. */
function check(node: Node, path: string, from: Name, needsDescription: boolean): void {
  for (const key of Object.keys(node)) {
    if (!KEYWORDS.has(key)) throw new SchemaError(`${path}: the keyword "${key}" is not in the subset the generator reads`);
  }
  if (needsDescription) {
    const description = node["description"];
    if (typeof description !== "string" || description.trim() === "") throw new SchemaError(`${path}: no description`);
    if (!CITATION.test(description)) throw new SchemaError(`${path}: the description cites no clause, chapter, table or record`);
  }
  if (typeof node["$ref"] === "string") resolveRef(node["$ref"], from);
  const properties = node["properties"];
  if (isNode(properties)) {
    const closed = node["additionalProperties"] === false || node["unevaluatedProperties"] === false;
    if (!closed && node["x-base"] !== true) throw new SchemaError(`${path}: an object must be closed (additionalProperties or unevaluatedProperties false) or marked x-base`);
    const required = node["required"];
    if (required !== undefined) {
      if (!Array.isArray(required)) throw new SchemaError(`${path}: required is not an array`);
      for (const item of required) {
        if (typeof item !== "string" || !(item in properties)) throw new SchemaError(`${path}: required names ${String(item)}, which is not a property`);
      }
    }
    for (const [key, child] of Object.entries(properties)) {
      if (!isNode(child)) throw new SchemaError(`${path}.${key}: not a schema`);
      check(child, `${path}.${key}`, from, true);
    }
  }
  for (const key of ["oneOf", "anyOf", "allOf", "prefixItems"] as const) {
    const list = node[key];
    if (list === undefined) continue;
    if (!Array.isArray(list)) throw new SchemaError(`${path}: ${key} is not an array`);
    list.forEach((child, index) => {
      if (!isNode(child)) throw new SchemaError(`${path}.${key}[${index}]: not a schema`);
      check(child, `${path}.${key}[${index}]`, from, false);
    });
  }
  for (const key of ["items", "additionalProperties"] as const) {
    const child = node[key];
    if (isNode(child)) check(child, `${path}.${key}`, from, false);
  }
}

// ---------------------------------------------------------------- writing TypeScript

function literal(value: Json): string {
  return JSON.stringify(value);
}

/** The const or enum values a property takes, for telling union variants apart. */
function constants(node: Node, from: Name): Json[] | undefined {
  if (typeof node["$ref"] === "string") return constants(resolveRef(node["$ref"], from).node, from);
  if (node["const"] !== undefined) return [node["const"]];
  if (Array.isArray(node["enum"])) return node["enum"];
  return undefined;
}

/** An object variant's properties, through a $ref. */
function variantProperties(node: Node, from: Name): Node | undefined {
  if (typeof node["$ref"] === "string") return variantProperties(resolveRef(node["$ref"], from).node, from);
  const properties = node["properties"];
  return isNode(properties) ? properties : undefined;
}

/** Two object variants are told apart by a property whose constants share no value. */
function discriminated(a: Node, b: Node, from: Name): boolean {
  const left = variantProperties(a, from);
  const right = variantProperties(b, from);
  if (left === undefined || right === undefined) return true;
  for (const key of Object.keys(left)) {
    const leftChild = left[key];
    const rightChild = right[key];
    if (!isNode(leftChild) || !isNode(rightChild)) continue;
    const leftValues = constants(leftChild, from);
    const rightValues = constants(rightChild, from);
    if (leftValues === undefined || rightValues === undefined) continue;
    const seen = new Set(leftValues.map(literal));
    if (!rightValues.some((value) => seen.has(literal(value)))) return true;
  }
  return false;
}

/** An enum's values as a union, on one line when it fits and one value a line when it does not. */
function literals(values: readonly Json[], indent: string): string {
  const flat = values.map(literal).join(" | ");
  if (flat.length + indent.length <= LINE_WIDTH - 40) return flat;
  return `\n${values.map((value) => `${indent}  | ${literal(value)}`).join("\n")}`;
}

/** A type as the element of an array: wrapped when it is a union, an intersection or itself readonly. */
function parenthesise(type: string): string {
  const plain = /^[A-Za-z0-9_."'#$`{}\[\]<>,: ?]+$/.test(type) && !type.includes(" | ") && !type.includes(" & ");
  return plain && !type.startsWith("readonly ") ? type : `(${type})`;
}

/**
 * The TypeScript type of a node. `never` lists properties to add as `?: never`: in a oneOf, a variant that no
 * constant tells apart from another gets the other's properties as never, so that one JSON Schema oneOf (exactly
 * one variant matches) is one TypeScript union whose excess properties are refused.
 */
function typeOf(node: Node, from: Name, indent: string, never: readonly string[] = []): string {
  const override = node["x-typescript"];
  if (typeof override === "string") return override;
  if (typeof node["$ref"] === "string") return resolveRef(node["$ref"], from).typeName;
  if (node["const"] !== undefined) return literal(node["const"]);
  if (Array.isArray(node["enum"])) return literals(node["enum"], indent);
  const union = node["oneOf"] ?? node["anyOf"];
  if (Array.isArray(union)) return unionOf(union.filter(isNode), from, indent);
  const all = node["allOf"];
  if (Array.isArray(all)) {
    const parts = all.filter(isNode).map((part) => parenthesise(typeOf(part, from, indent)));
    if (isNode(node["properties"])) parts.push(objectOf(node, from, indent, never));
    return parts.join(" & ");
  }
  const type = node["type"];
  if (Array.isArray(type)) return type.map((one) => typeOf({ ...node, type: one }, from, indent)).join(" | ");
  switch (type) {
    case "string":
      return "string";
    case "number":
    case "integer":
      return "number";
    case "boolean":
      return "boolean";
    case "null":
      return "null";
    case "array":
      return arrayOf(node, from, indent);
    case "object":
      return objectOf(node, from, indent, never);
    default:
      throw new SchemaError(`${from}: a node has no type the generator can write: ${JSON.stringify(node).slice(0, 120)}`);
  }
}

function unionOf(variants: Node[], from: Name, indent: string): string {
  const parts = variants.map((variant, index) => {
    const others = variants.filter((other, otherIndex) => otherIndex !== index && !discriminated(variant, other, from));
    const own = new Set(Object.keys(variantProperties(variant, from) ?? {}));
    const never = typeof variant["$ref"] === "string" ? [] : [...new Set(others.flatMap((other) => Object.keys(variantProperties(other, from) ?? {})))].filter((key) => !own.has(key));
    return { doc: variant["description"], type: typeOf(variant, from, `${indent}  `, never) };
  });
  if (parts.every((part) => part.doc === undefined) && parts.every((part) => !part.type.includes("\n"))) {
    const flat = parts.map((part) => part.type).join(" | ");
    if (flat.length + indent.length <= LINE_WIDTH - 20) return flat;
  }
  const lines: string[] = [];
  for (const part of parts) {
    lines.push(...jsdoc(part.doc, `${indent}  `));
    lines.push(`${indent}  | ${part.type}`);
  }
  return `\n${lines.join("\n")}`;
}

function arrayOf(node: Node, from: Name, indent: string): string {
  const prefixItems = node["prefixItems"];
  if (Array.isArray(prefixItems)) {
    const items = prefixItems.filter(isNode);
    const labelled = items.every((item) => typeof item["title"] === "string");
    if (!labelled && items.some((item) => typeof item["title"] === "string")) throw new SchemaError(`${from}: a tuple labels some items and not others`);
    const elements = items.map((item) => (labelled ? `${String(item["title"])}: ${typeOf(item, from, indent)}` : typeOf(item, from, indent)));
    const rest = node["items"];
    if (isNode(rest)) elements.push(`...${parenthesise(typeOf(rest, from, indent))}[]`);
    else if (rest !== false) throw new SchemaError(`${from}: a tuple must say items: false, or give the type of the rest`);
    return `readonly [${elements.join(", ")}]`;
  }
  const items = node["items"];
  if (!isNode(items)) throw new SchemaError(`${from}: an array without items`);
  return `readonly ${parenthesise(typeOf(items, from, indent))}[]`;
}

function objectOf(node: Node, from: Name, indent: string, never: readonly string[]): string {
  const properties = node["properties"];
  if (!isNode(properties)) {
    const values = node["additionalProperties"];
    if (isNode(values)) return `Readonly<Record<string, ${typeOf(values, from, indent)}>>`;
    if (values === false) return "Record<string, never>";
    throw new SchemaError(`${from}: an object with neither properties nor a type for its values`);
  }
  const required = new Set(Array.isArray(node["required"]) ? node["required"] : []);
  const members = Object.entries(properties).map(([key, child]) => {
    const childNode = child as Node;
    return { key, doc: childNode["description"], type: typeOf(childNode, from, `${indent}  `), optional: !required.has(key) };
  });
  for (const key of never) members.push({ key, doc: undefined, type: "never", optional: true });
  const inline = members.map((member) => `readonly ${member.key}${member.optional ? "?" : ""}: ${member.type}`);
  const flat = `{ ${inline.join("; ")} }`;
  if (members.every((member) => member.doc === undefined) && flat.length + indent.length <= LINE_WIDTH - 10 && !flat.includes("\n")) return flat;
  const lines = ["{"];
  for (const member of members) {
    lines.push(...jsdoc(member.doc, `${indent}  `));
    lines.push(`${indent}  readonly ${member.key}${member.optional ? "?" : ""}: ${member.type};`);
  }
  lines.push(`${indent}}`);
  return lines.join("\n");
}

/** One $defs entry: an interface for an object (extending its allOf bases), otherwise a type alias. */
function declaration(typeName: string, node: Node, from: Name): string {
  const lines = jsdoc(node["description"], "");
  const all = node["allOf"];
  const bases = Array.isArray(all) ? all.filter(isNode) : [];
  const isInterface = isNode(node["properties"]) && node["oneOf"] === undefined && node["anyOf"] === undefined && node["x-typescript"] === undefined && bases.every((base) => typeof base["$ref"] === "string");
  if (isInterface) {
    const extendsClause = bases.length === 0 ? "" : ` extends ${bases.map((base) => resolveRef(String(base["$ref"]), from).typeName).join(", ")}`;
    lines.push(`interface ${typeName}${extendsClause} ${objectOf({ ...node, allOf: null }, from, "", [])}`);
  } else {
    const type = typeOf(node, from, "");
    lines.push(`type ${typeName} =${type.startsWith("\n") ? "" : " "}${type};`);
  }
  return lines.join("\n");
}

// ---------------------------------------------------------------- limits cards

interface LimitEntry {
  name: string;
  value: number;
  description: string;
  source: { kind: "standard" | "record" | "receiver" | "host" | "decision"; reference: string };
  /**
   * Present when no script can reach the bound (a channel's own stream or the host meets it instead): why. The
   * conformance suite then needs no check at and past it (DEC-8112 item 3, as DEC-8343 amends it).
   */
  informative?: string;
  rust?: { repository: string; file: string; constant: string };
}

interface LimitsCard {
  interface: string;
  description: string;
  rustCommits?: Record<string, string>;
  entries: LimitEntry[];
}

function readCard(name: Name | typeof SOUND_ONLY): LimitsCard | undefined {
  const path = join(apiRoot, "limits", `${name}.limits.json`);
  if (!existsSync(path)) return undefined;
  const card = readJson(path) as unknown as LimitsCard;
  for (const entry of card.entries) {
    if (!Number.isFinite(entry.value)) throw new SchemaError(`${path}: ${entry.name} has no value`);
    if (!CITATION.test(entry.description) && entry.rust === undefined && !/::/.test(entry.source.reference)) {
      throw new SchemaError(`${path}: ${entry.name} cites neither a clause, a record nor a Rust constant`);
    }
    if (entry.informative !== undefined && (typeof entry.informative !== "string" || !CITATION.test(entry.informative))) {
      throw new SchemaError(`${path}: ${entry.name} is informative without a reason that cites its record`);
    }
  }
  return card;
}

function cardDeclaration(card: LimitsCard): string {
  const lines = jsdoc(card.description, "");
  lines.push(`interface ${card.interface} {`);
  for (const entry of card.entries) {
    const informative = entry.informative === undefined ? "" : ` Informative, no script reaches it: ${entry.informative}`;
    lines.push(...jsdoc(`${entry.description}${informative} Source: ${entry.source.kind}, ${entry.source.reference}.`, "  "));
    lines.push(`  readonly ${entry.name}: ${entry.value};`);
  }
  lines.push("}");
  return lines.join("\n");
}

/**
 * The audio API's card has no schema to be generated beside, so its declaration is a file of its own, which the sound
 * reference page documents with the card (script-api.md section 3.5.15; DEC-8301 item 6).
 */
const SOUND_LIMITS_FILE = "generated/nt-audio-limits.d.ts";

function soundLimitsFile(card: LimitsCard): string {
  const header = [
    `// Generated by api/tools/generate.mts from api/limits/${SOUND_ONLY}.limits.json. Do not edit this file: change`,
    "// the card and run `node api/tools/generate.mts`; the gate fails while it differs from what the card generates.",
  ].join("\n");
  return `${header}\n\n${cardDeclaration(card)}\n`;
}

/** A tiny evaluator for the Rust constant expressions limits files use: integers, MAX, casts, + - * / and parentheses. */
function evaluateRust(expression: string, known: ReadonlyMap<string, number>): number | undefined {
  const maxima: Record<string, number> = { u8: 0xff, u16: 0xffff, u32: 0xffff_ffff, i32: 0x7fff_ffff };
  let text = expression.replace(/\bas\s+(usize|u8|u16|u32|u64|i32|i64)\b/g, "").replace(/(\d)_(?=\d)/g, "$1");
  text = text.replace(/\b(u8|u16|u32|i32)::MAX\b/g, (_, type: string) => String(maxima[type]));
  text = text.replace(/\b[A-Z][A-Z0-9_]*\b/g, (constant: string) => (known.has(constant) ? String(known.get(constant)) : constant));
  if (!/^[\d\s+\-*/()]+$/.test(text)) return undefined;
  const tokens = text.match(/\d+|[+\-*/()]/g) ?? [];
  let position = 0;
  const parsePrimary = (): number => {
    const token = tokens[position++];
    if (token === "(") {
      const value = parseSum();
      position++;
      return value;
    }
    return Number(token);
  };
  const parseProduct = (): number => {
    let value = parsePrimary();
    while (tokens[position] === "*" || tokens[position] === "/") {
      const operator = tokens[position++];
      const right = parsePrimary();
      value = operator === "*" ? value * right : Math.floor(value / right);
    }
    return value;
  };
  const parseSum = (): number => {
    let value = parseProduct();
    while (tokens[position] === "+" || tokens[position] === "-") {
      const operator = tokens[position++];
      const right = parseProduct();
      value = operator === "+" ? value + right : value - right;
    }
    return value;
  };
  const value = parseSum();
  return position === tokens.length && Number.isSafeInteger(value) ? value : undefined;
}

function rustConstants(path: string): Map<string, number> {
  const known = new Map<string, number>();
  const source = readFileSync(path, "utf8");
  const definitions = [...source.matchAll(/pub const ([A-Z][A-Z0-9_]*):\s*[a-z0-9]+\s*=\s*([^;]+);/g)];
  // A constant may be defined before one it uses, so evaluate until a pass learns nothing new; at most one pass
  // a definition, since each pass that continues learns at least one.
  for (let pass = 0; pass < definitions.length; pass += 1) {
    const before = known.size;
    for (const match of definitions) {
      const name = match[1] ?? "";
      if (known.has(name)) continue;
      const value = evaluateRust(match[2] ?? "", known);
      if (value !== undefined) known.set(name, value);
    }
    if (known.size === before) break;
  }
  return known;
}

function refreshLimits(): void {
  const devel = process.env["NEOTELETEXT_DEVEL"] ?? join(homedir(), "devel");
  // The audio API's card is read like the picture APIs' (script-api.md section 3.5.15).
  for (const name of [...NAMES, SOUND_ONLY] as const) {
    const path = join(apiRoot, "limits", `${name}.limits.json`);
    const card = readCard(name);
    if (card === undefined) continue;
    const commits: Record<string, string> = {};
    for (const entry of card.entries) {
      if (entry.rust === undefined) continue;
      const repository = join(devel, entry.rust.repository);
      const constants = rustConstants(join(repository, entry.rust.file));
      const value = constants.get(entry.rust.constant);
      if (value === undefined) throw new SchemaError(`${path}: ${entry.rust.constant} is not a constant the evaluator can read in ${entry.rust.repository}/${entry.rust.file}`);
      entry.value = value;
      commits[entry.rust.repository] = execFileSync("git", ["-C", repository, "rev-parse", "--short=12", "HEAD"], { encoding: "utf8" }).trim();
    }
    card.rustCommits = commits;
    writeFileSync(path, `${JSON.stringify(card, null, 2)}\n`);
  }
}

// ---------------------------------------------------------------- the files

function generate(name: Name): string {
  const { schema, defs } = loaded.get(name) as Loaded;
  const parts: string[] = [];
  parts.push(
    [
      `// Generated by api/tools/generate.mts from api/schemas/${name}.schema.json, api/limits/${name}.limits.json`,
      `// and api/signatures/${name}.signatures.d.ts. Do not edit this file: change those and run`,
      "// `node api/tools/generate.mts`; the gate fails while it differs from what they generate.",
      "//",
      ...wrap(String(schema["description"]), "// "),
    ].join("\n"),
  );
  for (const [typeName, node] of Object.entries(defs)) parts.push(declaration(typeName, node as Node, name));
  const card = readCard(name);
  if (card !== undefined) parts.push(cardDeclaration(card));
  const signatures = join(apiRoot, "signatures", `${name}.signatures.d.ts`);
  if (existsSync(signatures)) parts.push(readFileSync(signatures, "utf8").trimEnd());
  return `${parts.join("\n\n")}\n`;
}

function main(): void {
  const mode = process.argv[2];
  const only = mode === "--only" ? process.argv[3] : undefined;
  partial = only !== undefined;
  for (const name of NAMES) {
    if (only !== undefined && name !== "nt-common" && name !== only) continue;
    if (existsSync(join(apiRoot, "schemas", `${name}.schema.json`))) loaded.set(name, load(name));
  }
  for (const { name, defs } of loaded.values()) {
    for (const [typeName, node] of Object.entries(defs)) {
      if (!isNode(node)) throw new SchemaError(`${name}: ${typeName} is not a schema`);
      check(node, `${name}#/$defs/${typeName}`, name, true);
    }
  }
  if (mode === "--limits") {
    refreshLimits();
  }
  const files = new Map<string, string>();
  for (const name of loaded.keys()) files.set(join(apiRoot, "generated", `${name}.d.ts`), generate(name));
  if (only === undefined || only === SOUND_ONLY) {
    for (const [path, text] of soundFiles(apiRoot)) files.set(path, text);
    const soundCard = readCard(SOUND_ONLY);
    if (soundCard !== undefined) files.set(join(apiRoot, SOUND_LIMITS_FILE), soundLimitsFile(soundCard));
  }
  const differing: string[] = [];
  for (const [path, text] of files) {
    if (mode === "--check") {
      if (!existsSync(path) || readFileSync(path, "utf8") !== text) differing.push(path);
    } else {
      writeFileSync(path, text);
    }
  }
  if (differing.length > 0) {
    process.stderr.write(`these differ from what the schemas, limits cards, signatures and sound tables generate; run node api/tools/generate.mts:\n${differing.join("\n")}\n`);
    process.exit(1);
  }
}

try {
  main();
} catch (error) {
  if (error instanceof SchemaError || error instanceof TablesError) {
    process.stderr.write(`${error.message}\n`);
    process.exit(1);
  }
  throw error;
}
