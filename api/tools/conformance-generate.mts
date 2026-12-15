// The conformance suite's generated pages (REQ-8058 part 2): what the declarations say exactly enough to check
// without a person reading the behaviour. conformance.mts `generate` writes them to api/conformance/generated/ and its
// `--check` fails while one differs.
//
// Generated, from the declarations:
// - every limits card's value (api/limits/*.limits.json): `nt.regis.limits.maxCoordinate` is the card's figure;
// - every member whose declared type is a literal: `nt.regis.width` is 960;
// - refusals: every method of an interface a page can reach, called with no arguments when it has a required one, and
//   with a symbol, which no declared type admits, for its first: a TypeError, a clean error to the script, and no
//   stop (script-api.md sections 3.5.2 and 3.8). Their ids begin `gen.refuse.`, which coverage does not count alone;
// - each sound kind, from the instruments' tables (api/generated/nt-audio-kinds.json, section 3.5.6): its
//   description in `nt.sound.kinds`, a device started on it, and every setting described, set at its least and its
//   greatest, read back through `watch` at the next step (tracked values are exact, section 3.5.8), refused one past
//   its range, refused a position it does not have and a value of the wrong type, and a stopped device refused.
// Written by hand, in api/conformance/pages/: everything whose result a reader of the specification must state.

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

// ---- The declarations, as the documentation build reads them (DEC-8112).

/** The documentation build, from the repository's root: scripts/check.sh builds it before the suite's steps. */
const DOCS_BUILD = join("docs-build", "target", "debug", "neoteletext-docs-build");
/** The most output `docs-build members --json` may give: about 0.6 MiB on today's declarations. */
const MAX_DECLARED_BYTES = 64 * 1024 * 1024;

export class DeclarationError extends Error {}

export interface Parameter {
  readonly optional: boolean;
  readonly rest: boolean;
  readonly type: string;
}

export interface Member {
  readonly name: string;
  /** The interface that declares it; null for a member of an object type written in place. */
  readonly in: string | null;
  /** A property's type, as written; a call's result. */
  readonly type: string;
  /** A call's parameters, of the overload that requires the fewest; null for a property. */
  readonly parameters: readonly Parameter[] | null;
  /** The members of an object type written in place as `type`. */
  readonly inner: readonly Member[];
}

export interface Declared {
  /** Every member a script can reach, as `[AREA, ID]`, sorted by area and id. */
  readonly members: readonly (readonly [string, string])[];
  /** Every declared interface and class, each with its own members and its bases'. */
  readonly interfaces: ReadonlyMap<string, readonly Member[]>;
}

/** Runs `docs-build members --json` in the repository's root, above `apiRoot`. */
export function readDeclared(apiRoot: string): Declared {
  const root = resolve(apiRoot, "..");
  const binary = join(root, DOCS_BUILD);
  if (!existsSync(binary)) throw new DeclarationError(`${DOCS_BUILD} is missing: build it with (cd docs-build && cargo build --locked)`);
  const text = execFileSync(binary, ["members", "--json"], { cwd: root, encoding: "utf8", maxBuffer: MAX_DECLARED_BYTES });
  const parsed = JSON.parse(text) as { members: [string, string][]; interfaces: Record<string, Member[]> };
  return { members: parsed.members, interfaces: new Map(Object.entries(parsed.interfaces)) };
}

/** An interface's members with the interface that declares each, its own first. */
function allMembers(declarations: ReadonlyMap<string, readonly Member[]>, owner: string): { owner: string; member: Member }[] {
  return (declarations.get(owner) ?? []).map((member) => ({ owner: member.in ?? owner, member }));
}

/** The members an interface declares itself, without its bases'. */
function ownMembers(declarations: ReadonlyMap<string, readonly Member[]>, owner: string): Member[] {
  return (declarations.get(owner) ?? []).filter((member) => member.in === owner);
}

/** Where a page reaches each interface's object: the receivers of the generated refusals. */
interface Receiver {
  readonly owner: string;
  readonly expression: string;
}

interface DeclaredPage {
  readonly file: string;
  readonly title: string;
  readonly manifest: string;
  readonly limits: string | undefined;
  /** Where the card is published, when that is not the first receiver: the audio API's `nt.sound.limits`. */
  readonly limitsOn?: Receiver;
  readonly receivers: readonly Receiver[];
}

/**
 * Members the generated refusals leave alone, each with its reason: a call the host might take would end the page's
 * run, or the member takes any value by its definition.
 */
const NOT_REFUSED: ReadonlyMap<string, string> = new Map([
  ["Nt.navigate", "a call taken would leave the page, ending its run; pages/100 checks its refusals by hand"],
  ["Nt.log", "takes any values (section 3.3)"],
  ["Nt.dispatchEvent", "a symbol as an event is checked by hand with the event rules of section 3.3"],
  ["Nt.scope", "a call taken runs its argument; pages/150 checks its refusals by hand"],
]);

const DECLARED_PAGES: readonly DeclaredPage[] = [
  {
    file: "1E0-declared-common.ts",
    title: "The shared core's declared values and refusals, generated from the declarations",
    manifest: '{ "api": 3, "renderer": "teletext", "network": true }',
    limits: undefined,
    receivers: [
      { owner: "Nt", expression: "nt" },
      { owner: "NtShared", expression: "nt.shared" },
      { owner: "NtText", expression: "nt.text" },
      { owner: "NtUi", expression: "nt.ui" },
      { owner: "Sound", expression: "nt.sound" },
      { owner: "AudioChannel", expression: "nt.sound.channels[1]" },
      { owner: "PatchTools", expression: "nt.sound.patch" },
      { owner: "Clock", expression: "nt.sound.clock({ tempo: 120 })" },
    ],
  },
  {
    file: "2E0-declared-regis.ts",
    title: "ReGIS's declared values and refusals, generated from the declarations",
    manifest: '{ "api": 3, "renderer": "regis" }',
    limits: "nt-regis",
    receivers: [
      { owner: "Regis", expression: "nt.regis" },
      { owner: "RegisOutputMap", expression: "nt.regis.outputMap" },
      { owner: "RegisAnimation", expression: "nt.regis.animation" },
    ],
  },
  {
    file: "3E0-declared-naplps.ts",
    title: "NAPLPS's declared values and refusals, generated from the declarations",
    manifest: '{ "api": 3, "renderer": "naplps" }',
    limits: "nt-naplps",
    receivers: [
      { owner: "Naplps", expression: "nt.naplps" },
      { owner: "NaplpsColorMap", expression: "nt.naplps.colorMap" },
      { owner: "NaplpsAnimation", expression: "nt.naplps.animation" },
    ],
  },
  {
    file: "4E0-declared-teletext.ts",
    title: "Teletext's declared values and refusals, generated from the declarations",
    manifest: '{ "api": 3, "renderer": "teletext" }',
    limits: "nt-teletext",
    receivers: [
      { owner: "Teletext", expression: "nt.teletext" },
      { owner: "TeletextPagePlane", expression: "nt.teletext.page" },
      { owner: "TeletextCellProgram", expression: "nt.teletext.page.program()" },
      { owner: "TeletextEnhancement", expression: "nt.teletext.enhancement" },
      { owner: "TeletextBlock", expression: "nt.teletext.block(2, 2)" },
      { owner: "TeletextColourMap", expression: "nt.teletext.colourMap" },
      { owner: "TeletextBitmap", expression: "nt.teletext.bitmap" },
      { owner: "TeletextAnimation", expression: "nt.teletext.animation" },
    ],
  },
  {
    // The audio API's members are checked on 1E0 with the shared core's; this page holds its card (section 3.5.15).
    file: "5E0-declared-sound-limits.ts",
    title: "The audio API's limits card, generated from the card",
    manifest: '{ "api": 3, "renderer": "teletext" }',
    limits: "nt-audio",
    limitsOn: { owner: "Sound", expression: "nt.sound" },
    receivers: [],
  },
];

/**
 * The sound kinds' pages, one a kind in the order of the tables, from 5C0: the seventeenth kind, graphicequaliser
 * (DEC-8300 item 6), would have run from 580 into the hand-written instrument pages at 590, so the range moved to the
 * free 5C0 to 5FF, room for 64 kinds.
 */
const FIRST_KIND_PAGE = 0x5c0;
/** The last page number the kinds' pages may take: 5FF, the end of the free range. */
const LAST_KIND_PAGE = 0x5ff;
/** Settings set in one step: each set is one to four sound commands (section 3.5.2), well inside SOUND_COMMAND_BUDGET. */
const SETTINGS_PER_STEP = 12;
/** The declared pages' run: their checks all run in the first step, and the harness logs 40 lines a step. */
const DECLARED_TICKS = 120;
/** Ticks a kind's page runs beyond one a step of settings: the refusals, the stop, and the harness's last lines. */
const KIND_SPARE_TICKS = 60;
/** The audio channel the kinds' pages start their devices on. */
const KIND_CHANNEL = 0;

function quote(text: string): string {
  return JSON.stringify(text);
}

function header(manifest: string, title: string, ticks: number, lines: readonly string[]): string[] {
  return [
    `/*! nt ${manifest} */`,
    `// ${title}`,
    `// Ticks: ${ticks}`,
    "// Generated by api/tools/conformance.mts from the declarations; do not edit it: change the generator.",
    ...lines,
  ];
}

/** A literal type's value, or undefined. */
function literal(type: string): string | undefined {
  return /^-?\d+(\.\d+)?$/.test(type) || /^"[^"]*"$/.test(type) ? type : undefined;
}

/** The checks of the members whose declared type is a literal, read through `expression`. */
function literalChecks(owner: string, expression: string, members: readonly Member[], prefix = owner): string[] {
  const out: string[] = [];
  for (const member of members) {
    const name = `${prefix}.${member.name}`;
    const value = member.parameters === null ? literal(member.type) : undefined;
    const path = `${expression}.${member.name}`;
    if (value !== undefined) out.push(`conformance.equal(${quote(`gen.literal.${name}`)}, ${quote(name)}, ${quote(`${path} is ${value}, as declared`)}, ${path}, ${value});`);
    if (member.inner.length > 0) out.push(...literalChecks(owner, path, member.inner, name));
  }
  return out;
}

/** The refusals of one interface's methods, called on what `expression` gives. */
function refusals(declarations: ReadonlyMap<string, readonly Member[]>, owner: string, expression: string, label = owner): string[] {
  const out: string[] = [];
  // A call that ends its receiver goes last, so that a refusal the host does not make ends nothing the others need.
  const ending = new Set(["stop", "remove", "close", "abort"]);
  const members = allMembers(declarations, owner).sort((a, b) => Number(ending.has(a.member.name)) - Number(ending.has(b.member.name)));
  for (const { owner: declaredIn, member } of members) {
    const parameters = member.parameters;
    if (parameters === null || member.name === "constructor") continue;
    const name = `${declaredIn}.${member.name}`;
    if (NOT_REFUSED.has(name)) continue;
    const promised = member.type.startsWith("Promise");
    const id = `gen.refuse.${label}.${member.name}`;
    const call = (values: string): string => `() => conformance.call(${expression}, ${quote(member.name)}${values})`;
    const expect = (suffix: string, values: string, words: string): string =>
      promised
        ? `conformance.rejects(${quote(`${id}.${suffix}`)}, ${quote(name)}, ${quote(`${label}.${member.name} ${words} rejects with a TypeError`)}, "TypeError", ${call(values)} as Promise<unknown>);`
        : `conformance.throws(${quote(`${id}.${suffix}`)}, ${quote(name)}, ${quote(`${label}.${member.name} ${words} is refused with a TypeError`)}, "TypeError", ${call(values)});`;
    const first = parameters[0];
    if (parameters.some((parameter) => !parameter.optional)) out.push(expect("none", "", "called with no arguments"));
    if (first !== undefined && !first.rest && first.type !== "unknown") out.push(expect("symbol", ", Symbol(\"wrong\")", "given a symbol for its first argument"));
  }
  return out;
}

function declaredPage(declarations: ReadonlyMap<string, readonly Member[]>, apiRoot: string, page: DeclaredPage): string {
  const body: string[] = [];
  if (page.limits !== undefined) {
    const card = JSON.parse(readFileSync(join(apiRoot, "limits", `${page.limits}.limits.json`), "utf8")) as { interface: string; entries: { name: string; value: number }[] };
    const on = page.limitsOn ?? page.receivers[0];
    const root = on?.expression ?? "nt";
    body.push(`// Every bound of the limits card api/limits/${page.limits}.limits.json, as the host gives it (script-api.md section 10.6).`);
    for (const entry of card.entries) {
      const member = `${card.interface}.${entry.name}`;
      body.push(`conformance.equal(${quote(`gen.limits.${member}`)}, ${quote(`${member},${on?.owner ?? "Nt"}.limits`)}, ${quote(`${root}.limits.${entry.name} is the card's ${entry.value}`)}, ${root}.limits.${entry.name}, ${entry.value});`);
    }
  }
  // Each receiver is reached once, so that a receiver a call makes (a clock, a block) is one object.
  page.receivers.forEach((receiver, index) => body.push(`const receiver${index} = ${receiver.expression};`));
  page.receivers.forEach((receiver, index) => {
    body.push(...literalChecks(receiver.owner, `receiver${index}`, ownMembers(declarations, receiver.owner)));
  });
  page.receivers.forEach((receiver, index) => body.push(...refusals(declarations, receiver.owner, `receiver${index}`)));
  body.push("conformance.finish();");
  return `${header(page.manifest, page.title, DECLARED_TICKS, body).join("\n")}\n`;
}

interface KindSetting {
  readonly name: string;
  readonly least: number;
  readonly greatest: number;
  readonly positions: readonly string[];
  readonly start: number | string | boolean;
  readonly settable: boolean;
  readonly inert: string | null;
  readonly group: string;
  readonly priority: number | null;
  readonly unit: string;
  readonly law: string | null;
}

interface KindTable {
  readonly kind: string;
  readonly code: number;
  readonly variant: number;
  readonly document: string;
  readonly settings: readonly KindSetting[];
  readonly presets: readonly string[];
  readonly drums: readonly string[];
}

/** The interface each kind's device has, from DeviceOfKind's entries (`synth7: [synth7, StartOptions<"synth7">]`). */
function deviceInterfaces(declarations: ReadonlyMap<string, readonly Member[]>): Map<string, string> {
  const out = new Map<string, string>();
  for (const member of declarations.get("DeviceOfKind") ?? []) {
    const match = /^\[\s*([A-Za-z0-9]+)/.exec(member.type);
    if (match?.[1] !== undefined) out.set(member.name, match[1]);
  }
  return out;
}

function kindPage(declarations: ReadonlyMap<string, readonly Member[]>, table: KindTable, deviceInterface: string): string {
  const kind = table.kind;
  const body: string[] = [
    `// The kind ${kind} (script-api.md section 3.5.6), its device ${deviceInterface}, and every setting of its table`,
    "// (section 3.5.4), from api/generated/nt-audio-kinds.json.",
    `const KIND = ${quote(kind)};`,
    `const SETTINGS_PER_STEP = ${SETTINGS_PER_STEP};`,
    "const TABLE: { kind: string; code: number; variant: number; document: string; settings: readonly Setting[]; presets: readonly string[]; drums: readonly string[] } =",
    `  ${JSON.stringify(table, null, 2).replace(/\n/g, "\n  ")};`,
    "const described = nt.sound.kinds[KIND];",
    'conformance.equal("gen.kind." + KIND + ".identity", "Sound.kinds,KindDescription.kind,KindDescription.code,KindDescription.variant,KindDescription.document", "the kind\'s name, code, variant and family document are the tables\'", [described.kind, described.code, described.variant, described.document], [TABLE.kind, TABLE.code, TABLE.variant, TABLE.document]);',
    'conformance.equal("gen.kind." + KIND + ".presets", "KindDescription.presets,KindDescription.drums", "the kind\'s preset tones and drums are the tables\'", [described.presets, described.drums], [TABLE.presets, TABLE.drums]);',
    'conformance.equal("gen.kind." + KIND + ".setting-names", "KindDescription.settings", "the kind\'s settings are the tables\', in table order", described.settings.map((setting) => setting.name), TABLE.settings.map((setting) => setting.name));',
    `const channel = nt.sound.channels[${KIND_CHANNEL}];`,
    `const device = conformance.returns("gen.kind." + KIND + ".start", "AudioChannel.start,DeviceOfKind.${kind}", "a device of the kind starts on audio channel ${KIND_CHANNEL}", () => channel.start(KIND));`,
    "if (device === undefined) {",
    "  conformance.finish();",
    "} else {",
    '  conformance.equal("gen.kind." + KIND + ".device", "Device.kind,Device.live", "the device names its kind and is live", [device.kind, device.live], [KIND, true]);',
    '  conformance.ok("gen.kind." + KIND + ".channel", "Device.channel", "the device\'s channel is the audio channel it was started on", device.channel === channel);',
    '  conformance.throws("gen.kind." + KIND + ".unknown-setting", "Device.set", "a setting the kind does not have is a TypeError", "TypeError", () => conformance.call(device, "set", "no_such_setting", 1));',
    '  conformance.throws("gen.kind." + KIND + ".unknown-describe", "Device.describe", "describing a setting the kind does not have is a TypeError", "TypeError", () => conformance.call(device, "describe", "no_such_setting"));',
    '  const settings: readonly Setting[] = TABLE.settings;',
    "  // Each setting: described as the table says; set at its least and its greatest and read back at the next step;",
    "  // refused one past its range, at a position it does not have and with a value of the wrong type.",
    "  const checkSetting = (setting: Setting): (() => void) | undefined => {",
    '    const id = "gen.kind." + KIND + ".setting." + setting.name;',
    "    const shown = conformance.returns(id + \".describe\", \"Device.describe,Setting.name,Setting.least,Setting.greatest,Setting.positions,Setting.start,Setting.settable,Setting.inert,Setting.group,Setting.priority,Setting.unit,Setting.law\", \"describe gives the setting as the table has it\", () => conformance.call(device, \"describe\", setting.name) as Setting, (got) => JSON.stringify({ ...got, toUnit: undefined, fromUnit: undefined }) === JSON.stringify(setting));",
    "    void shown;",
    "    const selector = setting.positions.length > 0;",
    "    const named = selector && setting.positions.every((position) => /^-?[0-9]+$/.test(position));",
    "    if (!setting.settable) {",
    '      conformance.throws(id + ".unsettable", "Device.set", "a setting only the start sets is refused by set", "TypeError", () => conformance.call(device, "set", setting.name, setting.least));',
    "      return undefined;",
    "    }",
    "    const least: unknown = selector ? setting.positions[0] : setting.least;",
    "    const greatest: unknown = selector ? setting.positions[setting.positions.length - 1] : setting.greatest;",
    '    conformance.returns(id + ".least", "Device.set", "set takes the setting\'s least: " + String(least), () => conformance.call(device, "set", setting.name, least));',
    '    conformance.returns(id + ".greatest", "Device.set", "set takes the setting\'s greatest: " + String(greatest), () => conformance.call(device, "set", setting.name, greatest));',
    "    const below = setting.least - 1;",
    '    conformance.throws(id + ".below", "Device.set", "one below the least, " + String(below) + ", is a RangeError", "RangeError", () => conformance.call(device, "set", setting.name, below));',
    "    const above = setting.greatest + 1;",
    "    if (!named || !setting.positions.includes(String(above))) {",
    '      conformance.throws(id + ".above", "Device.set", "one past the greatest, " + String(above) + ", is a RangeError", "RangeError", () => conformance.call(device, "set", setting.name, above));',
    "    }",
    '    if (selector) conformance.throws(id + ".position", "Device.set", "a position the setting does not have is a TypeError", "TypeError", () => conformance.call(device, "set", setting.name, "no such position"));',
    '    conformance.throws(id + ".type", "Device.set", "an object as the value is a TypeError", "TypeError", () => conformance.call(device, "set", setting.name, {}));',
    '    const watched = conformance.returns(id + ".watch", "Device.watch", "the setting can be watched", () => conformance.call(device, "watch", setting.name) as Watched);',
    "    // A selector is read as the place of its position (section 3.5.4); the greatest was set last.",
    "    const expected = selector ? setting.positions.length - 1 : setting.greatest;",
    "    if (watched !== undefined) held.push(watched);",
    "    return () => {",
    '      if (watched !== undefined) conformance.equal(id + ".tracked", "Watched.value", "the watched value is the greatest set, at the next step", watched.value, expected);',
    "    };",
    "  };",
    "  let next = 0;",
    "  const held: Watched[] = [];",
    "  const step = (): void => {",
    "    const reads: (() => void)[] = [];",
    "    for (const setting of settings.slice(next, next + SETTINGS_PER_STEP)) {",
    "      const read = checkSetting(setting);",
    "      if (read !== undefined) reads.push(read);",
    "    }",
    "    next += SETTINGS_PER_STEP;",
    '    conformance.after(1, "gen.kind." + KIND + ".settings-" + String(next), () => {',
    "      // Every value of the step is read before a watch is removed: a remove resends the list (section 3.5.8).",
    "      for (const read of reads) read();",
    "      for (const watched of held.splice(0)) watched.remove();",
    "      if (next < settings.length) step();",
    "      else stop();",
    "    });",
    "  };",
    "  // The refusals, on a device of their own on another channel, so that a refusal the host does not make (a stop",
    "  // that ignores its argument and stops) touches nothing the settings' checks need.",
    "  const refuse = (): void => {",
    `    const target = nt.sound.channels[${KIND_CHANNEL + 1}].start(KIND);`,
    // Several kinds share a device interface (synth6581, synth53): the kind in the label keeps each check's id the page's own.
    ...refusals(declarations, deviceInterface, "target", `${deviceInterface}.${kind}`).map((line) => `    ${line}`),
    "    if (target.live) target.stop();",
    "  };",
    "  const stop = (): void => {",
    "    refuse();",
    '    conformance.returns("gen.kind." + KIND + ".stop", "Device.stop", "the device stops", () => device.stop());',
    '    conformance.equal("gen.kind." + KIND + ".stopped", "Device.live", "a stopped device is no longer live", device.live, false);',
    '    conformance.throws("gen.kind." + KIND + ".stopped-set", "Device.set", "a call on a device no longer live is a TypeError", "TypeError", () => conformance.call(device, "set", settings[0]?.name ?? "volume", settings[0]?.least ?? 0));',
    "    conformance.finish();",
    "  };",
    "  step();",
    "}",
  ];
  const title = `The sound kind ${kind}: its description, its device and every setting, generated from the instruments' tables`;
  // A step for each SETTINGS_PER_STEP settings, then the refusals, the stop and the harness's last lines.
  const ticks = Math.ceil(table.settings.length / SETTINGS_PER_STEP) + KIND_SPARE_TICKS;
  return `${header('{ "api": 3, "renderer": "teletext" }', title, ticks, body).join("\n")}\n`;
}

/** Every generated page, by file name. */
export function generatedPages(apiRoot: string, declared: Declared): Map<string, string> {
  const declarations = declared.interfaces;
  const out = new Map<string, string>();
  for (const page of DECLARED_PAGES) out.set(page.file, declaredPage(declarations, apiRoot, page));
  const tables = JSON.parse(readFileSync(join(apiRoot, "generated", "nt-audio-kinds.json"), "utf8")) as { kinds: Record<string, KindTable> };
  const interfaces = deviceInterfaces(declarations);
  Object.values(tables.kinds).forEach((table, index) => {
    const deviceInterface = interfaces.get(table.kind);
    if (deviceInterface === undefined) throw new Error(`DeviceOfKind has no entry for the kind ${table.kind}`);
    const page = FIRST_KIND_PAGE + index;
    if (page > LAST_KIND_PAGE) throw new Error(`the kind ${table.kind} has no page: the kinds' pages end at ${LAST_KIND_PAGE.toString(16)}`);
    out.set(`${page.toString(16).toUpperCase()}-kind-${table.kind}.ts`, kindPage(declarations, table, deviceInterface));
  });
  return out;
}
