/*! nt { "api": 3, "renderer": "naplps" } */
// NAPLPS: macros, their DOMAIN lengths and their nesting (script-api.md sections 7.2, 7.5 and 7.6)
// Ticks: 60
const n = nt.naplps;
/** Section 10.6: a macro call nests at most MAX_MACRO_DEPTH (96, every code of the macro set) deep. */
const MAX_MACRO_DEPTH = 96;
const U = 1 / 256;
const BODY: NaplpsInstruction[] = [{ op: "selectColor", entry: 7 }, { op: "setRectangle", pairs: [[[0, 0], [4 * U, 4 * U]]], filled: true }];
const FOUR_BYTES: NaplpsDomainLengths = { multiValueBytes: 4, singleValueBytes: 1 };

// Section 7.6: DEF MACRO; an unchanged body may be defined again; DEFP MACRO executes as it stores; an empty body is the
// null definition, which deletes the macro and keeps its code.
conformance.returns("naplps.macro.define", "Naplps.defineMacro", "defineMacro takes a body of typed instructions", () => n.defineMacro("box", BODY));
conformance.returns("naplps.macro.define-again", "Naplps.defineMacro", "the same body defined again is taken", () => n.defineMacro("box", BODY));
conformance.returns("naplps.macro.call", "Naplps.paint", "a macro call of a defined macro is taken", () => n.paint([{ op: "pointSet", to: [0.5, 0.25] }, { op: "macro", id: "box" }]));
conformance.returns("naplps.macro.execute", "Naplps.defineMacro", "DEFP MACRO, execute, is taken in the page context", () => n.defineMacro("now", BODY, { execute: true }));
conformance.returns("naplps.macro.empty", "Naplps.defineMacro", "an empty body, the null definition, is taken", () => n.defineMacro("now", []));
conformance.returns("naplps.macro.call-deleted", "Naplps.paint", "a call of a macro deleted by the null definition is taken: it keeps its code and draws nothing", () => n.paint([{ op: "macro", id: "now" }]));
conformance.throws("naplps.macro.call-undefined", "Naplps.paint", "a call of a macro never defined is a TypeError", "TypeError", () => n.paint([{ op: "macro", id: "never-defined" }]));
conformance.throws("naplps.macro.body-type", "Naplps.defineMacro", "a body that is not a list is a TypeError", "TypeError", () => conformance.call(n, "defineMacro", "bad", "body"));

// Section 7.2: a body is encoded at the lengths in force on entry; a call where other lengths are in force is a
// TypeError, and a DEFP MACRO whose entry lengths are not the stream's is one.
conformance.throws("naplps.macro.call-other-lengths", "Naplps.paint", "a call where four-byte multi-values are in force, of a body encoded at three, is a TypeError", "TypeError", () => n.paint([{ op: "domain", multiValueBytes: 4 }, { op: "macro", id: "box" }]));
conformance.returns("naplps.macro.domain-option", "Naplps.defineMacro", "a body encoded at four-byte multi-values is taken", () => n.defineMacro("wide", BODY, { domain: FOUR_BYTES }));
conformance.throws("naplps.macro.domain-call-default", "Naplps.paint", "that macro called at the default lengths is a TypeError", "TypeError", () => n.paint([{ op: "macro", id: "wide" }]));
conformance.returns("naplps.macro.domain-call-match", "Naplps.paint", "that macro called where four-byte multi-values are in force is taken", () => n.paint([{ op: "domain", multiValueBytes: 4 }, { op: "macro", id: "wide" }, { op: "domain", multiValueBytes: 3 }]));
conformance.throws("naplps.macro.execute-other-lengths", "Naplps.defineMacro", "DEFP MACRO encoded at lengths other than the stream's is a TypeError", "TypeError", () => n.defineMacro("now-wide", BODY, { execute: true, domain: FOUR_BYTES }));
conformance.throws("naplps.macro.domain-range", "Naplps.defineMacro", "a domain option of nine multi-value bytes, past Table 5's 8, is refused", "RangeError", () => n.defineMacro("nine", BODY, { domain: { multiValueBytes: 9 as 8, singleValueBytes: 1 } }));
// Section 7.2: an object runs its macros in the power-up state, so a macro of other lengths cannot be its frame.
conformance.throws("naplps.macro.object-frame-lengths", "Naplps.object", "an object whose frame is a macro encoded at other lengths is a TypeError", "TypeError", () => n.object("wide-object", { frames: ["wide"], x: 0.1, y: 0.1, width: 0.05, height: 0.05, layer: 1 }));

// Section 7.6: a call nests at most MAX_MACRO_DEPTH deep, which is every code of the macro set, 96 (the renderer's
// DEC-8359; it was 16), so the codes run out first. Macro d0 draws; each dK calls d(K-1), so a call of dK from the
// stream nests K + 1 deep: every call is taken until the 96 codes hold macros, and the next definition is a RangeError
// naming DEFINABLE_CODES, never MAX_MACRO_DEPTH.
const refusedAt: { depth: number; name: string; message: string }[] = [];
for (let depth = 0; depth <= MAX_MACRO_DEPTH; depth += 1) {
  const body: NaplpsInstruction[] = depth === 0 ? BODY : [{ op: "macro", id: `d${depth - 1}` }];
  try {
    n.defineMacro(`d${depth}`, body);
    n.paint([{ op: "macro", id: `d${depth}` }]);
  } catch (error) {
    refusedAt.push({ depth: depth + 1, name: (error as Error).name, message: (error as Error).message });
    break;
  }
}
const deepest = refusedAt[0];
conformance.ok("naplps.macro.depth-most", "Naplps.defineMacro,Naplps.paint", "calls nesting deeper and deeper are all taken until the macro set's codes are full",
  deepest !== undefined && deepest.depth > MAX_MACRO_DEPTH - 8, refusedAt);
conformance.ok("naplps.macro.depth-past", "Naplps.defineMacro", "the codes run out before MAX_MACRO_DEPTH: the next macro is a RangeError naming DEFINABLE_CODES",
  deepest !== undefined && deepest.name === "RangeError" && deepest.message.startsWith("DEFINABLE_CODES"), refusedAt);
conformance.finish();
