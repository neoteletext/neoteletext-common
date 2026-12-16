/*! nt { "api": 3, "renderer": "regis" } */
// ReGIS: macrographs, their letters, bytes, nesting and clearing (script-api.md sections 6.8 and 6.12 rule 4)
// Ticks: 60
const g = nt.regis;
/** Section 10.6 (VT chapter 9): 26 letters, their bodies' bytes together, the depth calls nest. */
const MACROGRAPHS = 26;
const MAX_MACROGRAPH_BYTES = 1048576;
const MAX_MACROGRAPH_DEPTH = 16;
const MACROGRAPH = "Regis.macrograph";
const CLEAR = "Regis.clearMacrograph";
const DRAWING = "Regis.drawing";

/** Passes when `run` throws a TypeError or a RangeError: the specification says the call is refused, not which. */
function refused(id: string, members: string, description: string, run: () => unknown): void {
  let seen: unknown = "returned";
  try {
    run();
  } catch (error) {
    seen = error instanceof Error ? error.name : String(error);
  }
  conformance.ok(id, members, description, seen === "TypeError" || seen === "RangeError", seen);
}
let drawings = 0;
const draw = (contents: unknown): unknown => conformance.call(g, "drawing", `calls-${drawings++}`, { contents });

// ---------------------------------------------------------------- defining and calling (section 6.8)

const petal = conformance.returns("regis.macrograph.define", MACROGRAPH, "a macrograph with ReGIS text as its body", () => g.macrograph("petal", regis`C[+60]`));
if (petal !== undefined) {
  conformance.ok("regis.macrograph.letter", "RegisMacrograph.letter", "its letter is one of A to Z (VT 9.2)", /^[A-Z]$/.test(petal.letter), petal.letter);
  conformance.equal("regis.macrograph.call-text", "RegisMacrograph.letter,RegisText.regisText", "it is the call @x as ReGIS text (VT 9.3)", petal.regisText, `@${petal.letter}`);
  conformance.returns("regis.macrograph.in-template", `${DRAWING},global.regis`, "the call in a template", () => draw(regis`P[480,270]${petal}`));
  conformance.returns("regis.macrograph.in-array", DRAWING, "the call placed in a command array", () => draw([{ position: [[100, 100]] }, petal]));
  conformance.returns("regis.macrograph.by-id", DRAWING, "a typed call by id", () => draw([{ position: [[100, 100]] }, { call: "petal" }]));
  conformance.returns("regis.macrograph.raw-call", DRAWING, "a raw call of the context's own letter (section 6.12 rule 4)", () => draw([{ raw: `P[50,50]@${petal.letter}` }]));
  conformance.returns("regis.macrograph.in-fill", DRAWING, "a call inside a fill (section 6.9)", () => draw([{ position: [[200, 200]] }, { fill: [{ call: "petal" }] }]));
  conformance.returns("regis.macrograph.on-base", "Regis.screen", "a call on the base", () => g.screen([{ position: [[300, 300]] }, petal]));
  const again = conformance.returns("regis.macrograph.redefine", MACROGRAPH, "defining an id again redefines its letter", () => g.macrograph("petal", regis`C[+30]`));
  conformance.equal("regis.macrograph.redefine-letter", "RegisMacrograph.letter", "the redefinition keeps the letter", again?.letter, petal.letter);
}
conformance.returns("regis.macrograph.typed-body", MACROGRAPH, "a body of typed commands", () => g.macrograph("square", [{ vector: [["+10", "+0"], ["+0", "+10"], ["-10", "+0"], ["+0", "-10"]] }]));
const part = conformance.returns("regis.macrograph.part-of-command", MACROGRAPH, "a body that is part of a command is not checked when defined (VT 9.1)", () => g.macrograph("part", regis`[+5,+5]`));
if (part !== undefined) {
  conformance.returns("regis.macrograph.part-called", DRAWING, "where it is called it is checked with the text around it: V then the extent", () => draw(regis`P[10,10]V${part}`));
}
conformance.throws("regis.macrograph.define-in-body", MACROGRAPH, "a body may not define a macrograph (VT 9.1)", "TypeError", () => g.macrograph("nested", regis`@:BV[]@;`));
conformance.throws("regis.macrograph.clear-in-body", MACROGRAPH, "a body may not clear the macrographs (VT 9.1)", "TypeError", () => g.macrograph("clearing", regis`@.`));
conformance.throws("regis.macrograph.raw-in-body", MACROGRAPH, "raw is not written in a macrograph's body (section 6.12 rule 1)", "TypeError", () => g.macrograph("raw", [{ raw: "V[]" }]));
conformance.throws("regis.macrograph.load-in-body", MACROGRAPH, "L in a body is refused (DEC-7800)", "TypeError", () => g.macrograph("load", regis`L(A1)`));
conformance.throws("regis.macrograph.call-unknown", DRAWING, "a call of an id that names no macrograph is a TypeError (section 3.8)", "TypeError", () => draw([{ call: "no-such-macrograph" }]));
conformance.throws("regis.macrograph.id-type", MACROGRAPH, "an id that is not a string is a TypeError", "TypeError", () => conformance.call(g, "macrograph", 3, regis`V[]`));

// ---------------------------------------------------------------- never calling itself, and nesting (section 6.8)

g.macrograph("loop", regis`V[]`);
{
  let defineRefused = false;
  try {
    g.macrograph("loop", [{ call: "loop" }]);
  } catch {
    defineRefused = true;
  }
  if (defineRefused) conformance.ok("regis.macrograph.self", MACROGRAPH, "a macrograph that calls itself is refused (VT 9.1): at its definition", true);
  else refused("regis.macrograph.self", `${MACROGRAPH},${DRAWING}`, "a macrograph that calls itself is refused (VT 9.1): where it is called", () => draw([{ call: "loop" }]));
}
g.clearMacrograph();
g.macrograph("depth-0", regis`V[]`);
for (let level = 1; level < MAX_MACROGRAPH_DEPTH; level++) g.macrograph(`depth-${level}`, [{ call: `depth-${level - 1}` }]);
conformance.returns("regis.macrograph.depth-max", DRAWING, "calls nested MAX_MACROGRAPH_DEPTH deep", () => draw([{ call: `depth-${MAX_MACROGRAPH_DEPTH - 1}` }]));
{
  let defineError = "";
  try {
    g.macrograph(`depth-${MAX_MACROGRAPH_DEPTH}`, [{ call: `depth-${MAX_MACROGRAPH_DEPTH - 1}` }]);
  } catch (error) {
    defineError = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  }
  if (defineError !== "") {
    conformance.ok("regis.macrograph.depth-past", MACROGRAPH, "one level past MAX_MACROGRAPH_DEPTH is a RangeError naming it: at its definition", defineError.startsWith("RangeError: MAX_MACROGRAPH_DEPTH"), defineError);
  } else {
    conformance.throws("regis.macrograph.depth-past", `${MACROGRAPH},${DRAWING}`, "one level past MAX_MACROGRAPH_DEPTH is a RangeError naming it: where it is called", "RangeError", () => draw([{ call: `depth-${MAX_MACROGRAPH_DEPTH}` }]), "MAX_MACROGRAPH_DEPTH");
  }
}

// ---------------------------------------------------------------- clearing (section 6.8)

g.macrograph("short-lived", regis`V[]`);
conformance.returns("regis.clear.one", CLEAR, "clearMacrograph(id) clears one", () => g.clearMacrograph("short-lived"));
conformance.throws("regis.clear.one-gone", `${CLEAR},${DRAWING}`, "a cleared macrograph's id names nothing", "TypeError", () => draw([{ call: "short-lived" }]));
conformance.throws("regis.clear.unknown", CLEAR, "clearMacrograph of an id that names nothing is a TypeError (section 3.8)", "TypeError", () => g.clearMacrograph("no-such-macrograph"));
conformance.throws("regis.clear.type", CLEAR, "clearMacrograph of a number is a TypeError", "TypeError", () => conformance.call(g, "clearMacrograph", 4));
conformance.returns("regis.clear.all", CLEAR, "clearMacrograph() clears every macrograph of the context", () => g.clearMacrograph());
conformance.throws("regis.clear.all-gone", `${CLEAR},${DRAWING}`, "after clearMacrograph() none is left", "TypeError", () => draw([{ call: "depth-0" }]));

// ---------------------------------------------------------------- the 26 letters (section 6.8)

{
  const letters = new Set<string>();
  for (let index = 0; index < MACROGRAPHS; index++) letters.add(g.macrograph(`letter-${index}`, regis`V[]`).letter);
  conformance.equal("regis.macrograph.letters", MACROGRAPH, "26 macrographs take the 26 letters A to Z", [...letters].sort().join(""), "ABCDEFGHIJKLMNOPQRSTUVWXYZ");
  conformance.throws("regis.macrograph.letters-past", MACROGRAPH, "a 27th is a RangeError naming MACROGRAPHS", "RangeError", () => g.macrograph("letter-past", regis`V[]`), "MACROGRAPHS");
  g.clearMacrograph();
}

// ---------------------------------------------------------------- their bytes together (section 6.8; section 3.7, macrographBytes)

{
  const entry = (): BudgetEntry | undefined => nt.budget().renderer["macrographBytes"];
  const before = entry()?.used ?? 0;
  const PROBE = "V[]";
  g.macrograph("bytes", { regisText: PROBE });
  const counted = (entry()?.used ?? 0) - before;
  conformance.equal("regis.macrograph.bytes-counted", `${MACROGRAPH},Budget.renderer,BudgetEntry.used`, "the budget counts a body's bytes", counted, PROBE.length);
  const limit = entry()?.limit ?? MAX_MACROGRAPH_BYTES;
  conformance.equal("regis.macrograph.bytes-limit", "Budget.renderer,BudgetEntry.limit", "macrographBytes' limit is MAX_MACROGRAPH_BYTES, the channel context holding none (section 3.7)", limit, MAX_MACROGRAPH_BYTES);
  // The probe's body grown past the 16,384 bytes the macrographs held before the renderer's DEC-8354, and past what one
  // call carries; page 2F0 fills MAX_MACROGRAPH_BYTES (1 MiB) over several steps. Spaces are ReGIS's own separators
  // (VT 1.3.1).
  const GROWN = 100_000;
  const MAX_HOST_BYTES = 262_144;
  const body = (bytes: number): RegisText => ({ regisText: PROBE + " ".repeat(bytes - PROBE.length) });
  conformance.returns("regis.macrograph.bytes-max", MACROGRAPH, "a body of 100,000 bytes is taken", () => g.macrograph("bytes", body(GROWN)));
  conformance.throws("regis.macrograph.bytes-past", MACROGRAPH, "a body longer than one call carries is a RangeError naming MAX_HOST_BYTES", "RangeError", () => g.macrograph("bytes", body(MAX_HOST_BYTES + 1)), "MAX_HOST_BYTES");
  g.clearMacrograph();
  conformance.equal("regis.macrograph.bytes-freed", `${CLEAR},Budget.renderer,BudgetEntry.used`, "clearing frees the bytes", entry()?.used, before);
}
conformance.finish();
