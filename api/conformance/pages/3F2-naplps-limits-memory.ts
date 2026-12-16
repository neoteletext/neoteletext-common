/*! nt { "api": 3, "renderer": "naplps" } */
// NAPLPS limits card at and one past the memory bounds, filled to the byte: the definitions a repaint sends again, and the step's output that holds a script's objects first (script-api.md sections 7.6, 7.10 and 10.6; DEC-8112 item 3; DEC-8338)
// Ticks: 90
const n = nt.naplps;
// Every figure is the limits card's (api/limits/nt-naplps.limits.json) and section 10.6's, never read from
// nt.naplps.limits, which lacks several entries (TODO-8070). The budget report (section 3.7) gives the bytes each bound
// counts as the host counts them, so the page fills each to exactly its bound and then one byte past it.
/** maxObjectStateBytes: the objects' memory, 16,384 objects of the fewest bytes (section 7.10; DEC-8363); informative. */
const MAX_OBJECT_STATE_BYTES = 3080256;
/**
 * maxRepaintDefinitionBytes: a script's macros, DRCS characters and textures together, which a repaint sends again in
 * one step's output: half of MAX_BATCH_BYTES (section 7.6; section 10.6, MAX_REPAINT_DEFINITION_BYTES; DEC-8338).
 */
const MAX_REPAINT_DEFINITION_BYTES = 131072;
const MAX_BATCH_BYTES = 262144;
if (MAX_REPAINT_DEFINITION_BYTES * 2 !== MAX_BATCH_BYTES) throw new Error("MAX_REPAINT_DEFINITION_BYTES is not the card's figure");
/** One polygon of a vertex fewer than MAX_VERTICES (4,096, section 10.6), so that each fill body is drawn whole. */
const MAX_VERTICES = 4096;
/** Big bodies of 4,000 polygon steps, about 12,000 bytes each; ten of them nearly fill MAX_REPAINT_DEFINITION_BYTES. */
const BIG_STEPS = 4000;
const BIG_BODIES = 10;
/**
 * Section 7.3: defineMacro appends DEF MACRO and its body to the picture stream, within one step's output
 * (MAX_BATCH_BYTES); the fill is spread over callbacks a tick apart, after the regions' step and their removal, five
 * big bodies then five, then the exact body, then the one past it, then a repaint, so that only
 * MAX_REPAINT_DEFINITION_BYTES can refuse each.
 */
const FIRST_FILL_BODIES = 5;
/**
 * The regions' step and their removal send about 250 KB each; the decoder holds a tab's script output to
 * MAX_SCRIPT_OUTPUT_BYTES_PER_SECOND (1 MiB), so the definitions begin a second after.
 */
const FIRST_FILL_TICK = 60;
const SECOND_FILL_TICK = 61;
const EXACT_TICK = 62;
const PAST_TICK = 63;
const REPAINT_TICK = 64;
/** More regions than one step's output carries (about 4,300, section 7.10), so that the fill always ends. */
const MOST_OBJECTS_TRIED = 20000;
const U = 1 / 256;
const failure = (error: unknown): string => `${(error as Error).name}: ${(error as Error).message}`;
const used = (name: string): number => nt.budget().renderer[name]?.used ?? Number.NaN;
const objectBytes = (): number => used("objectStateBytes");
const macroBytes = (): number => used("macroBytes");

// A script's objects (section 7.10): regions made in one callback until one is refused. Whenever more than one object
// changes in a step, every object is sent again whole in its batch, so the step's output, MAX_BATCH_BYTES, refuses one
// first, long before MAX_OBJECT_STATE_BYTES (informative on the card: no script reaches it; DEC-8338, N-1).
const region = (index: number): void => n.region(`state-${index}`, { x: (index % 80) / 80, y: 0.1, width: 0.01, height: 0.01, cover: 0 });
const state: Record<string, unknown> = {};
let made = 0;
let refusal = "";
try {
  for (; made < MOST_OBJECTS_TRIED; made += 1) region(made);
} catch (error) {
  refusal = failure(error);
}
state["made"] = made;
state["refused"] = refusal;
state["used"] = objectBytes();
conformance.ok("naplps.objects.step-output-first", "Naplps.region,Budget.renderer,BudgetEntry.used",
  "regions made in one step are refused first by the step's output, MAX_BATCH_BYTES, with the objects' state below MAX_OBJECT_STATE_BYTES",
  refusal.startsWith("RangeError") && refusal.includes("MAX_BATCH_BYTES") && made > 1000 && objectBytes() < MAX_OBJECT_STATE_BYTES, state);
conformance.after(1, "naplps.objects.removed", () => {
  conformance.returns("naplps.objects.remove-all", "Naplps.remove", "the regions made are removed", () => Array.from({ length: made }, (_, index) => n.remove(`state-${index}`)).reduce((sum, count) => sum + count, 0), (count) => count === made);
});

// maxRepaintDefinitionBytes (section 7.6): big bodies, then one body of exactly the bytes left, then one byte more, then
// a repaint, which sends every definition again in its step's output.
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
conformance.after(FIRST_FILL_TICK, "naplps.limit.maxRepaintDefinitionBytes.first-fill", () => defineBig(0, FIRST_FILL_BODIES));
conformance.after(SECOND_FILL_TICK, "naplps.limit.maxRepaintDefinitionBytes.fill", () => defineBig(FIRST_FILL_BODIES, BIG_BODIES));
let exact: { polygonSteps: number; letters: number } | undefined;
conformance.after(EXACT_TICK, "naplps.limit.maxRepaintDefinitionBytes.exact", () => {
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
  const left = MAX_REPAINT_DEFINITION_BYTES - others;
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
  conformance.ok("naplps.limit.maxRepaintDefinitionBytes.at-limit", "NaplpsLimits.maxRepaintDefinitionBytes,Naplps.defineMacro,Budget.renderer,BudgetEntry.used",
    "macros filling exactly MAX_REPAINT_DEFINITION_BYTES together are all taken", taken && Object.keys(fill).every((key) => !key.startsWith("big-")) && macroBytes() === MAX_REPAINT_DEFINITION_BYTES, fill);
});
conformance.after(PAST_TICK, "naplps.limit.maxRepaintDefinitionBytes.past", () => {
  const last = exact ?? { polygonSteps: 1, letters: 1 };
  conformance.throws("naplps.limit.maxRepaintDefinitionBytes.past-limit", "NaplpsLimits.maxRepaintDefinitionBytes,Naplps.defineMacro", "the last body one letter, one byte, longer is a RangeError naming MAX_REPAINT_DEFINITION_BYTES", "RangeError",
    () => n.defineMacro("exact", body(last.polygonSteps, last.letters + 1)), "MAX_REPAINT_DEFINITION_BYTES");
  conformance.throws("naplps.limit.maxRepaintDefinitionBytes.past-new", "NaplpsLimits.maxRepaintDefinitionBytes,Naplps.defineMacro", "a new macro of one instruction is a RangeError naming MAX_REPAINT_DEFINITION_BYTES", "RangeError",
    () => n.defineMacro("one-more", [{ op: "selectColor", entry: 1 }]), "MAX_REPAINT_DEFINITION_BYTES");
  conformance.throws("naplps.limit.maxRepaintDefinitionBytes.past-character", "NaplpsLimits.maxRepaintDefinitionBytes,Naplps.defineCharacter", "a DRCS character, a definition a repaint sends again too, is a RangeError naming MAX_REPAINT_DEFINITION_BYTES", "RangeError",
    () => n.defineCharacter("one-more", [{ op: "polygon", steps: steps(2) }]), "MAX_REPAINT_DEFINITION_BYTES");
  conformance.returns("naplps.limit.maxRepaintDefinitionBytes.refused-kept", "Naplps.paint,Budget.renderer,BudgetEntry.used", "after the refusals the definitions still hold exactly MAX_REPAINT_DEFINITION_BYTES and the last body is still called",
    () => { n.paint([{ op: "pointSet", to: [0.5, 0.1] }, { op: "macro", id: "exact" }]); return macroBytes(); }, (bytes) => bytes === MAX_REPAINT_DEFINITION_BYTES);
});
conformance.after(REPAINT_TICK, "naplps.limit.maxRepaintDefinitionBytes.repaint", () => {
  conformance.returns("naplps.limit.maxRepaintDefinitionBytes.repaint-fits", "Naplps.repaint", "a repaint, which sends every definition again in its step's output, is taken with the definitions at their bound", () => {
    n.repaint([{ op: "pointSet", to: [0.5, 0.1] }, { op: "macro", id: "exact" }]);
    return macroBytes();
  }, (bytes) => bytes === MAX_REPAINT_DEFINITION_BYTES);
});
conformance.finish();
