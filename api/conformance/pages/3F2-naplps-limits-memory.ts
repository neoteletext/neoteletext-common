/*! nt { "api": 3, "renderer": "naplps" } */
// NAPLPS limits card at and one past the memory bounds, filled to the byte: the objects' state and all macros' bytes (script-api.md sections 7.6, 7.10 and 10.6; DEC-8112 item 3)
// Ticks: 30
const n = nt.naplps;
// Every figure is the limits card's (api/limits/nt-naplps.limits.json) and section 10.6's, never read from
// nt.naplps.limits, which lacks several entries (TODO-8070). The budget report (section 3.7) gives the bytes each bound
// counts as the host counts them, so the page fills each to exactly its bound and then one byte past it.
/** maxObjectStateBytes: the objects' memory, the largest NAPLPS_OBJECTS record's (section 7.10; DEC-8027). */
const MAX_OBJECT_STATE_BYTES = 65360;
/** maxAllMacroBytes: all macro definitions together (section 7.6; section 10.6, MAX_ALL_MACRO_BYTES; REQ-7743 item 2). */
const MAX_ALL_MACRO_BYTES = 65536;
/** The card derives it: 21 times Table D1 item 11's 3,072 bytes of macros and DRCS, rounded up to 2 to the 16th. */
const TABLE_D1_MACRO_BYTES = 3072;
const TABLE_D1_MULTIPLE = 21;
const SIXTEEN_BITS = 16;
if (MAX_ALL_MACRO_BYTES !== 2 ** SIXTEEN_BITS || MAX_ALL_MACRO_BYTES < TABLE_D1_MACRO_BYTES * TABLE_D1_MULTIPLE) throw new Error("MAX_ALL_MACRO_BYTES is not the card's figure");
/** An object's label, at most MAX_LABEL_BYTES (section 7.10), pads the last object to the byte. */
const MAX_LABEL_BYTES = 255;
/** One polygon of a vertex fewer than MAX_VERTICES (4,096, section 10.6), so that each fill body is drawn whole. */
const MAX_VERTICES = 4096;
/** Big bodies of 4,000 polygon steps, about 12,000 bytes each; five of them nearly fill MAX_ALL_MACRO_BYTES. */
const BIG_STEPS = 4000;
const BIG_BODIES = 5;
/**
 * Section 7.3: defineMacro appends DEF MACRO and its body to the picture stream, and NAPLPS_MAX_BYTES_PER_CALLBACK
 * (65,536, section 10.6) bounds what one callback appends; so the fill is spread over callbacks a tick apart, four big
 * bodies then one, then the exact body, then the one past it.
 */
const FIRST_FILL_BODIES = 4;
const SECOND_FILL_TICK = 1;
const EXACT_TICK = 2;
const PAST_TICK = 3;
/** More objects than the bound holds of the smallest kind (about 300, DEC-8027), so that the fill always ends. */
const MOST_OBJECTS_TRIED = 400;
/** Objects made before the per-object cost is read: the renderer's lists hold room for eight before they grow (limits.rs). */
const SETTLING_OBJECTS = 8;
const U = 1 / 256;
const failure = (error: unknown): string => `${(error as Error).name}: ${(error as Error).message}`;
const used = (name: string): number => nt.budget().renderer[name]?.used ?? Number.NaN;
const objectBytes = (): number => used("objectStateBytes");
const macroBytes = (): number => used("macroBytes");

n.defineMacro("frame", [{ op: "pointSet", to: [0, 0] }, { op: "point", to: [[0, 0]] }]);

// maxObjectStateBytes (section 7.10): objects of one frame and no label until the next would leave less room than one
// labelled object can take, then one object whose label makes the total exactly MAX_OBJECT_STATE_BYTES.
const plain = (index: number): void => n.object(`state-${index}`, { frames: ["frame"], x: (index % 80) / 80, y: 0.1, width: 0.01, height: 0.01 });
const state: Record<string, unknown> = {};
let made = 0;
let filled = false;
try {
  for (; made < SETTLING_OBJECTS; made += 1) plain(made);
  const beforeOne = objectBytes();
  plain(made);
  made += 1;
  const perObject = objectBytes() - beforeOne;
  // The label's cost: an allocation of its own and one byte a byte (the renderer's object_parts_bytes).
  const beforeLabel = objectBytes();
  n.set("state-0", { label: "a" });
  const labelOverhead = objectBytes() - beforeLabel - 1;
  n.set("state-0", { label: "aa" });
  const labelByte = objectBytes() - beforeLabel - labelOverhead - 1;
  state["perObject"] = perObject;
  state["labelOverhead"] = labelOverhead;
  state["labelByte"] = labelByte;
  while (MAX_OBJECT_STATE_BYTES - objectBytes() - perObject > labelOverhead + MAX_LABEL_BYTES && made < MOST_OBJECTS_TRIED) {
    plain(made);
    made += 1;
  }
  const label = (MAX_OBJECT_STATE_BYTES - objectBytes() - perObject - labelOverhead) / labelByte;
  state["label"] = label;
  if (labelByte === 1 && Number.isInteger(label) && label >= 1 && label <= MAX_LABEL_BYTES) {
    n.object("state-last", { frames: ["frame"], x: 0.5, y: 0.3, width: 0.01, height: 0.01, label: "a".repeat(label) });
    filled = true;
  }
} catch (error) {
  state["refused"] = failure(error);
}
state["made"] = made;
state["used"] = objectBytes();
conformance.ok("naplps.limit.maxObjectStateBytes.at-limit", "NaplpsLimits.maxObjectStateBytes,Naplps.object,Naplps.set,Budget.renderer,BudgetEntry.used",
  "objects filling the objects' state to exactly MAX_OBJECT_STATE_BYTES are all taken", filled && objectBytes() === MAX_OBJECT_STATE_BYTES, state);
// One byte more: a second frame is a frame list one byte longer (the renderer's object_parts_bytes).
conformance.throws("naplps.limit.maxObjectStateBytes.past-limit", "NaplpsLimits.maxObjectStateBytes,Naplps.set", "a second frame for the last object, one byte past the bound, is a RangeError naming MAX_OBJECT_STATE_BYTES", "RangeError",
  () => n.set("state-last", { frames: ["frame", "frame"] }), "MAX_OBJECT_STATE_BYTES");
conformance.throws("naplps.limit.maxObjectStateBytes.past-new", "NaplpsLimits.maxObjectStateBytes,Naplps.object", "one more object is a RangeError naming MAX_OBJECT_STATE_BYTES", "RangeError",
  () => plain(made), "MAX_OBJECT_STATE_BYTES");
conformance.equal("naplps.limit.maxObjectStateBytes.refused-kept", "Budget.renderer,BudgetEntry.used", "after the refusals the objects' state is still exactly MAX_OBJECT_STATE_BYTES", objectBytes(), MAX_OBJECT_STATE_BYTES);

// maxAllMacroBytes (section 7.6): big bodies, then one body of exactly the bytes left, then one byte more.
const steps = (count: number): [number, number][] => Array.from({ length: count }, (_, index): [number, number] => [index % 2 === 0 ? U : -U, U]);
const big = (): NaplpsInstruction[] => [{ op: "polygon", steps: steps(BIG_STEPS) }];
/** A body of a polygon of `polygonSteps` steps and, when `letters` is above 0, that many letters. */
const body = (polygonSteps: number, letters: number): NaplpsInstruction[] =>
  letters > 0 ? [{ op: "polygon", steps: steps(polygonSteps) }, { op: "characters", text: "A".repeat(letters) }] : [{ op: "polygon", steps: steps(polygonSteps) }];
const fill: Record<string, unknown> = {};
const defineBig = (first: number, last: number): void => {
  for (let index = first; index < last; index += 1) {
    try {
      n.defineMacro(`big-${index}`, big());
    } catch (error) {
      fill[`big-${index}`] = failure(error);
    }
  }
};
defineBig(0, FIRST_FILL_BODIES);
conformance.after(SECOND_FILL_TICK, "naplps.limit.maxAllMacroBytes.fill", () => defineBig(FIRST_FILL_BODIES, BIG_BODIES));
let exact: { polygonSteps: number; letters: number } | undefined;
conformance.after(EXACT_TICK, "naplps.limit.maxAllMacroBytes.exact", () => {
  // What each body costs, read from the budget as the host counts it: the others' bytes stay as they are.
  const others = macroBytes();
  const cost = (polygonSteps: number, letters: number): number => {
    n.defineMacro("exact", body(polygonSteps, letters));
    return macroBytes() - others;
  };
  const oneOne = cost(1, 1);
  const perStep = cost(2, 1) - oneOne;
  const perLetter = cost(1, 2) - oneOne;
  const linear = cost(1, 3) - cost(1, 2) === perLetter;
  const left = MAX_ALL_MACRO_BYTES - others;
  Object.assign(fill, { others, oneOne, perStep, perLetter, linear, left });
  for (let letters = 1; letters <= perStep && exact === undefined; letters += 1) {
    const rest = left - oneOne - perLetter * (letters - 1);
    if (perLetter === 1 && rest >= 0 && rest % perStep === 0 && 1 + rest / perStep < MAX_VERTICES) exact = { polygonSteps: 1 + rest / perStep, letters };
  }
  fill["exact"] = exact;
  let taken = false;
  try {
    if (exact !== undefined && linear) {
      n.defineMacro("exact", body(exact.polygonSteps, exact.letters));
      taken = true;
    }
  } catch (error) {
    fill["exact-refused"] = failure(error);
  }
  fill["used"] = macroBytes();
  conformance.ok("naplps.limit.maxAllMacroBytes.at-limit", "NaplpsLimits.maxAllMacroBytes,Naplps.defineMacro,Budget.renderer,BudgetEntry.used",
    "macros filling exactly MAX_ALL_MACRO_BYTES together are all taken", taken && Object.keys(fill).every((key) => !key.startsWith("big-")) && macroBytes() === MAX_ALL_MACRO_BYTES, fill);
});
conformance.after(PAST_TICK, "naplps.limit.maxAllMacroBytes.past", () => {
  const last = exact ?? { polygonSteps: 1, letters: 1 };
  conformance.throws("naplps.limit.maxAllMacroBytes.past-limit", "NaplpsLimits.maxAllMacroBytes,Naplps.defineMacro", "the last body one letter, one byte, longer is a RangeError naming MAX_ALL_MACRO_BYTES", "RangeError",
    () => n.defineMacro("exact", body(last.polygonSteps, last.letters + 1)), "MAX_ALL_MACRO_BYTES");
  conformance.throws("naplps.limit.maxAllMacroBytes.past-new", "NaplpsLimits.maxAllMacroBytes,Naplps.defineMacro", "a new macro of one instruction is a RangeError naming MAX_ALL_MACRO_BYTES", "RangeError",
    () => n.defineMacro("one-more", [{ op: "selectColor", entry: 1 }]), "MAX_ALL_MACRO_BYTES");
  conformance.returns("naplps.limit.maxAllMacroBytes.refused-kept", "Naplps.paint,Budget.renderer,BudgetEntry.used", "after the refusals the macros still hold exactly MAX_ALL_MACRO_BYTES and the last body is still called",
    () => { n.paint([{ op: "pointSet", to: [0.5, 0.1] }, { op: "macro", id: "exact" }]); return macroBytes(); }, (bytes) => bytes === MAX_ALL_MACRO_BYTES);
});
conformance.finish();
