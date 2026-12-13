// The script API's declared members (REQ-8058 part 2): every name a script can reach, read from the declarations, so
// that the conformance suite's coverage check (conformance.mts) can fail naming any member no page exercises.
//
// A member is named `Owner.name`, and a member of an object type written inline as `Owner.name.inner`:
// - every member of every interface and declared class of the hand-written surface, the method signatures
//   (api/signatures/nt-*.signatures.d.ts) and the sound API's device interfaces (api/declarations/nt-audio.d.ts),
//   overloads once; a declared function or constant is `global.name`;
// - every entry of each renderer's limits card (api/limits/nt-*.limits.json), as `RegisLimits.maxCoordinate`;
// - every property of each schema type the host gives the script (api/schemas/nt-*.schema.json): a type a surface
//   interface extends, or names as a property's type or a method's result, and the object types those name in turn.
//   The schema types a script only passes in (drawings, instructions, triplets, options) are exercised through the
//   calls that take them and are not listed one field at a time.
//
// TypeScript 7's compiler has no programmatic API in the pinned package, so the declarations are read here with a
// small reader of the subset they are written in: interfaces, declared functions, constants and classes, type
// aliases skipped whole, members ending at ";" or at the closing brace.

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

export class DeclarationError extends Error {}

type Token = { readonly text: string; readonly line: number };

/** Splits a declaration file into tokens, dropping comments and keeping strings and template literals whole. */
function tokens(source: string, file: string): Token[] {
  const out: Token[] = [];
  let line = 1;
  let at = 0;
  const fail = (what: string): never => {
    throw new DeclarationError(`${file}:${line}: ${what}`);
  };
  while (at < source.length) {
    const character = source.charAt(at);
    if (character === "\n") {
      line += 1;
      at += 1;
    } else if (/\s/.test(character)) {
      at += 1;
    } else if (source.startsWith("//", at)) {
      const end = source.indexOf("\n", at);
      at = end === -1 ? source.length : end;
    } else if (source.startsWith("/*", at)) {
      const end = source.indexOf("*/", at + 2);
      if (end === -1) fail("an unclosed comment");
      line += source.slice(at, end).split("\n").length - 1;
      at = end + 2;
    } else if (character === '"' || character === "'") {
      let end = at + 1;
      while (end < source.length && source.charAt(end) !== character) end += source.charAt(end) === "\\" ? 2 : 1;
      out.push({ text: source.slice(at, end + 1), line });
      at = end + 1;
    } else if (character === "`") {
      // A template literal type: `${A}${"" | "#"}${B}`; its holes may hold strings and braces.
      let end = at + 1;
      let depth = 0;
      while (end < source.length && !(source.charAt(end) === "`" && depth === 0)) {
        if (source.startsWith("${", end)) {
          depth += 1;
          end += 2;
        } else {
          if (source.charAt(end) === "}" && depth > 0) depth -= 1;
          end += 1;
        }
      }
      out.push({ text: source.slice(at, end + 1), line });
      at = end + 1;
    } else if (/[A-Za-z_$0-9]/.test(character)) {
      const match = /^[A-Za-z_$0-9]+/.exec(source.slice(at, at + 200));
      const text = match?.[0] ?? character;
      out.push({ text, line });
      at += text.length;
    } else if (source.startsWith("=>", at) || source.startsWith("...", at)) {
      const text = source.startsWith("=>", at) ? "=>" : "...";
      out.push({ text, line });
      at += text.length;
    } else {
      out.push({ text: character, line });
      at += 1;
    }
  }
  return out;
}

const OPENING: Readonly<Record<string, string>> = { "(": ")", "[": "]", "{": "}", "<": ">" };
/** The utility types an interface may extend through: its base is their first argument. */
const UTILITIES = new Set(["Omit", "Pick", "Partial", "Readonly"]);

/** One parameter of a method: whether a call may leave it out, and its type as written. */
export interface Parameter {
  readonly optional: boolean;
  readonly rest: boolean;
  readonly type: string;
}

/** What a member's type is, as far as the member list and the generated pages need it. */
export interface Member {
  readonly name: string;
  /** A method's parameters, of its first signature (the overload with the fewest required), or undefined for a property. */
  readonly parameters: readonly Parameter[] | undefined;
  /** The type as written, for a property; the result type, for a method. */
  readonly type: string;
  /** The members of an object type written inline as this member's type. */
  readonly inner: readonly Member[];
  /** The type's name when it is one name, alone or with `| null` or `[]`: what may be a schema type the host gives. */
  readonly named: string | undefined;
}

export interface Declared {
  readonly owner: string;
  readonly members: readonly Member[];
  /** The interfaces it extends, by name. */
  readonly bases: readonly string[];
}

class Reader {
  private at = 0;
  private readonly list: readonly Token[];
  private readonly file: string;
  constructor(list: readonly Token[], file: string) {
    this.list = list;
    this.file = file;
  }

  private peek(offset = 0): string {
    return this.list[this.at + offset]?.text ?? "";
  }

  private next(): string {
    const text = this.peek();
    this.at += 1;
    return text;
  }

  private fail(what: string): never {
    throw new DeclarationError(`${this.file}:${this.list[this.at]?.line ?? "end"}: ${what}`);
  }

  private expect(text: string): void {
    if (this.next() !== text) this.fail(`expected "${text}"`);
  }

  get done(): boolean {
    return this.at >= this.list.length;
  }

  /** Reads a method's parameter list, starting at its "(". */
  private parameters(): Parameter[] {
    const start = this.at + 1;
    this.skipGroup();
    const inside = this.list.slice(start, this.at - 1).map((token) => token.text);
    const out: Parameter[] = [];
    let depth = 0;
    let part: string[] = [];
    const close = (): void => {
      if (part.length === 0) return;
      const rest = part[0] === "...";
      const words = rest ? part.slice(1) : part;
      const optional = words[1] === "?";
      const colon = words.indexOf(":");
      out.push({ optional: optional || rest, rest, type: colon === -1 ? "unknown" : words.slice(colon + 1).join(" ") });
      part = [];
    };
    for (const text of inside) {
      if (OPENING[text] !== undefined) depth += 1;
      else if (text === ")" || text === "]" || text === "}" || text === ">") depth -= 1;
      if (text === "," && depth === 0) close();
      else part.push(text);
    }
    close();
    return out;
  }

  /** Skips one bracketed group starting at an opening bracket. */
  private skipGroup(): void {
    const close = OPENING[this.next()];
    if (close === undefined) this.fail("expected an opening bracket");
    let depth = 1;
    const stack = [close];
    while (depth > 0) {
      if (this.done) this.fail("an unclosed bracket");
      const text = this.next();
      const inner = OPENING[text];
      if (inner !== undefined) {
        stack.push(inner);
        depth += 1;
      } else if (text === stack[stack.length - 1]) {
        stack.pop();
        depth -= 1;
      }
    }
  }

  /**
   * Reads a type up to the end of its member: ";" or "," at depth 0, or the closing brace of the enclosing type, which
   * is left unread. Returns the inline object type's members when the type is `{ … }` alone, and the type's one name.
   */
  private type(owner: string): { inner: Member[]; named: string | undefined; text: string } {
    const start = this.at;
    let inner: Member[] = [];
    if (this.peek() === "{") {
      this.next();
      inner = this.body(owner);
      this.expect("}");
    }
    while (!this.done) {
      const text = this.peek();
      if (text === ";" || text === "," || text === "}" || text === ")") break;
      if (OPENING[text] !== undefined) this.skipGroup();
      else this.next();
    }
    const all = this.list.slice(start, this.at).map((token) => token.text);
    const words = all[0] === "readonly" ? all.slice(1) : all;
    const single = /^[A-Za-z_$][A-Za-z_$0-9]*$/;
    let named: string | undefined;
    const first = words[0] ?? "";
    if (single.test(first) && (words.length === 1 || (words.length === 3 && words[1] === "|" && words[2] === "null") || (words.length === 3 && words[1] === "[" && words[2] === "]"))) {
      named = first;
    }
    if (inner.length > 0 && words[words.length - 1] !== "}") inner = [];
    return { inner, named, text: all.join(" ") };
  }

  /** Reads the members of an object type, up to its closing brace, which is left unread. */
  body(owner: string): Member[] {
    const members: Member[] = [];
    while (this.peek() !== "}") {
      if (this.done) this.fail(`${owner}: an unclosed body`);
      if (this.peek() === ";" || this.peek() === ",") {
        this.next();
        continue;
      }
      if (this.peek() === "readonly" && this.peek(1) !== ":" && this.peek(1) !== "(" && this.peek(1) !== "?") this.next();
      if (this.peek() === "[" || this.peek() === "(" || this.peek() === "<") {
        // An index, mapped or call signature: no name a script reaches by itself.
        this.skipGroup();
        if (this.peek() === "?") this.next();
        if (this.peek() === ":") {
          this.next();
          this.type(owner);
        }
        continue;
      }
      let name = this.next();
      if (/^["']/.test(name)) name = name.slice(1, -1);
      if (this.peek() === "?") this.next();
      if (this.peek() === "<") this.skipGroup();
      let read: { inner: Member[]; named: string | undefined; text: string };
      let parameters: Parameter[] | undefined;
      if (this.peek() === "(") {
        parameters = this.parameters();
        // A constructor has no result type.
        if (this.peek() === ":") {
          this.next();
          read = this.type(`${owner}.${name}`);
          read.inner = [];
        } else {
          read = { inner: [], named: undefined, text: "" };
        }
      } else {
        this.expect(":");
        read = this.type(`${owner}.${name}`);
      }
      const before = members.findIndex((member) => member.name === name);
      const member: Member = { name, parameters, type: read.text, inner: read.inner, named: read.named };
      const required = (list: readonly Parameter[] | undefined): number => (list ?? []).filter((parameter) => !parameter.optional).length;
      // An overload keeps the signature with the fewest required parameters: what every call must give.
      if (before === -1) members.push(member);
      else if (required(parameters) < required(members[before]?.parameters)) members[before] = member;
    }
    return members;
  }

  /** Reads `extends A<…>, B` up to the body's brace. */
  private bases(): string[] {
    const names: string[] = [];
    if (this.peek() !== "extends") return names;
    this.next();
    for (;;) {
      const name = this.next();
      if (UTILITIES.has(name) && this.peek() === "<") {
        // Omit<Device<…>, "raw"> extends what its first argument names.
        const opening = this.at;
        this.next();
        names.push(this.next());
        this.at = opening;
      } else {
        names.push(name);
      }
      if (this.peek() === "<") this.skipGroup();
      if (this.peek() !== ",") break;
      this.next();
    }
    return names;
  }

  /** Reads every top-level declaration of the file. */
  declarations(): Declared[] {
    const out: Declared[] = [];
    while (!this.done) {
      const word = this.next();
      if (word === "interface" || word === "class") {
        const owner = this.next();
        if (this.peek() === "<") this.skipGroup();
        const bases = this.bases();
        this.expect("{");
        const members = this.body(owner);
        this.expect("}");
        out.push({ owner, members, bases });
      } else if (word === "declare") {
        const kind = this.next();
        if (kind === "class") {
          this.at -= 1;
          continue;
        }
        const name = this.next();
        if (kind !== "function" && kind !== "const") this.fail(`declare ${kind} is not read`);
        if (this.peek() === "<") this.skipGroup();
        let parameters: Parameter[] | undefined;
        if (this.peek() === "(") parameters = this.parameters();
        this.expect(":");
        const read = this.type(`global.${name}`);
        this.expect(";");
        out.push({ owner: "global", members: [{ name, parameters, type: read.text, inner: [], named: read.named }], bases: [] });
      } else if (word === "type") {
        while (!this.done && this.peek() !== ";") {
          if (OPENING[this.peek()] !== undefined) this.skipGroup();
          else this.next();
        }
        this.expect(";");
      } else {
        this.fail(`"${word}" at the top level is not read`);
      }
    }
    return out;
  }
}

/** Reads one declaration file's top-level declarations. */
export function readDeclarations(path: string): Declared[] {
  const source = readFileSync(path, "utf8");
  return new Reader(tokens(source, path), path).declarations();
}

function flatten(prefix: string, members: readonly Member[], into: Set<string>): void {
  for (const member of members) {
    const name = `${prefix}.${member.name}`;
    into.add(name);
    flatten(name, member.inner, into);
  }
}

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type SchemaNode = { [key: string]: Json };

function isNode(value: Json | undefined): value is SchemaNode {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The surface's files: the signatures and the sound declarations. */
export function surfaceFiles(apiRoot: string): string[] {
  const signatures = readdirSync(join(apiRoot, "signatures"))
    .filter((name) => name.endsWith(".signatures.d.ts"))
    .sort()
    .map((name) => join(apiRoot, "signatures", name));
  return [...signatures, join(apiRoot, "declarations", "nt-audio.d.ts")];
}

/** Every declared member of the script API, sorted. */
export function declaredMembers(apiRoot: string): string[] {
  const members = new Set<string>();
  const surface: Declared[] = surfaceFiles(apiRoot).flatMap(readDeclarations);
  for (const declared of surface) flatten(declared.owner, declared.members, members);

  // The schema types the host gives the script, and the object types they name in turn.
  const schemaTypes = new Map<string, SchemaNode>();
  for (const name of readdirSync(join(apiRoot, "schemas")).filter((file) => file.endsWith(".schema.json"))) {
    const schema = JSON.parse(readFileSync(join(apiRoot, "schemas", name), "utf8")) as Json;
    const defs = isNode(schema) ? schema["$defs"] : undefined;
    if (!isNode(defs)) continue;
    for (const [typeName, node] of Object.entries(defs)) if (isNode(node)) schemaTypes.set(typeName, node);
  }
  const pending: string[] = [];
  const visit = (members: readonly Member[]): void => {
    for (const member of members) {
      if (member.named !== undefined) pending.push(member.named);
      visit(member.inner);
    }
  };
  for (const declared of surface) {
    pending.push(...declared.bases);
    visit(declared.members);
  }
  const seen = new Set<string>();
  while (pending.length > 0) {
    const typeName = pending.pop() ?? "";
    if (seen.has(typeName)) continue;
    seen.add(typeName);
    const node = schemaTypes.get(typeName);
    const properties = node?.["properties"];
    if (!isNode(properties)) continue;
    for (const [property, child] of Object.entries(properties)) {
      members.add(`${typeName}.${property}`);
      const reference = isNode(child) ? child["$ref"] : undefined;
      if (typeof reference === "string") pending.push(reference.replace(/^.*\/\$defs\//, ""));
    }
  }

  // The limits cards.
  for (const name of readdirSync(join(apiRoot, "limits")).filter((file) => file.endsWith(".limits.json")).sort()) {
    const card = JSON.parse(readFileSync(join(apiRoot, "limits", name), "utf8")) as { interface: string; entries: { name: string }[] };
    for (const entry of card.entries) members.add(`${card.interface}.${entry.name}`);
  }
  return [...members].sort();
}

/** The surface's interfaces by name, an interface declared in two files (Nt) merged. */
export function surfaceDeclarations(apiRoot: string): Map<string, Declared> {
  const out = new Map<string, Declared>();
  for (const declared of surfaceFiles(apiRoot).flatMap(readDeclarations)) {
    const before = out.get(declared.owner);
    out.set(
      declared.owner,
      before === undefined ? declared : { owner: declared.owner, members: [...before.members, ...declared.members], bases: [...before.bases, ...declared.bases] },
    );
  }
  return out;
}

/** Every member of an interface and of the interfaces it extends, its own first; a name once, the nearest kept. */
export function allMembers(declarations: ReadonlyMap<string, Declared>, owner: string): { owner: string; member: Member }[] {
  const out: { owner: string; member: Member }[] = [];
  const names = new Set<string>();
  const visit = (name: string, seen: Set<string>): void => {
    const declared = declarations.get(name);
    if (declared === undefined || seen.has(name)) return;
    seen.add(name);
    for (const member of declared.members) {
      if (names.has(member.name)) continue;
      names.add(member.name);
      out.push({ owner: name, member });
    }
    for (const base of declared.bases) visit(base, seen);
  };
  visit(owner, new Set());
  return out;
}
