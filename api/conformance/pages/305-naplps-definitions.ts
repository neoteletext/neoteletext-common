/*! nt { "api": 3, "renderer": "naplps" } */
// NAPLPS: the definitions' bytes together, and DEF TEXTURE (script-api.md sections 7.6 and 10.6, MAX_REPAINT_DEFINITION_BYTES and MASK_SIDE)
// Ticks: 60
const n = nt.naplps;
/**
 * Section 10.6: MAX_REPAINT_DEFINITION_BYTES 131,072, a script's macros, DRCS characters and textures together, which a
 * repaint sends again (DEC-8338); MASK_SIDE 128 pixels; one dot is 1/960 of the unit screen (section 7.1).
 */
const MAX_REPAINT_DEFINITION_BYTES = 131072;
const MASK_SIDE = 128;
const DOTS_ACROSS = 960;
/** A polygon step is one multi-value operand, three bytes at the default lengths (section 7.1, Table 5). */
const BYTES_A_STEP = 3;
const STEPS = 4000;
const U = 1 / 256;
const big = (): NaplpsInstruction[] => [{ op: "polygon", steps: Array.from({ length: STEPS }, (_, index): [number, number] => [index % 2 === 0 ? U : -U, U]) }];
/** How many such bodies fit: each is STEPS × BYTES_A_STEP bytes and a few of framing. */
const FITTING = Math.floor(MAX_REPAINT_DEFINITION_BYTES / (STEPS * BYTES_A_STEP + BYTES_A_STEP * 2));
/**
 * Section 7.3: defineMacro appends DEF MACRO and its body to the picture stream, within one step's output
 * (MAX_BATCH_BYTES); a callback has no bound of its own on its bytes (DEC-8338). The body past the fitting ones and the
 * one taken again after the freeing are each given in a callback of its own, a tick apart, so that the step's output,
 * which the fitting bodies used, cannot refuse them: only MAX_REPAINT_DEFINITION_BYTES can.
 */
const PAST_TICK = 1;
const FREED_TICK = 2;
const failure = (error: unknown): string => `${(error as Error).name}: ${(error as Error).message}`;

// Section 7.6: all definitions together at most MAX_REPAINT_DEFINITION_BYTES.
let refused: { index: number; error: string } | undefined;
for (let index = 0; index < FITTING; index += 1) {
  try {
    n.defineMacro(`big-${index}`, big());
  } catch (error) {
    refused = { index, error: failure(error) };
    break;
  }
}
conformance.ok("naplps.definitions.macro-bytes-fit", "Naplps.defineMacro", `${FITTING} bodies of about 12,000 bytes, within MAX_REPAINT_DEFINITION_BYTES together, are taken`, refused === undefined, refused);
conformance.after(PAST_TICK, "naplps.definitions.macro-bytes-later", () => {
  conformance.throws("naplps.definitions.macro-bytes-past", "Naplps.defineMacro", "the body that takes the definitions past MAX_REPAINT_DEFINITION_BYTES is a RangeError naming it", "RangeError", () => n.defineMacro(`big-${FITTING}`, big()), "MAX_REPAINT_DEFINITION_BYTES");
});
conformance.after(FREED_TICK, "naplps.definitions.macro-bytes-freeing", () => {
  conformance.returns("naplps.definitions.macro-bytes-freed", "Naplps.defineMacro", "after the null definition frees one body's bytes, a body is taken again", () => {
    n.defineMacro("big-0", []);
    n.defineMacro(`big-${FITTING}`, big());
  });
});

// Section 7.6: DEF TEXTURE, masks A to D, drawn into a bitmap of the mask size.
const FIELD: NaplpsSize = [1 / 40, 5 / 128];
const PATTERN: NaplpsInstruction[] = [{ op: "pointSet", to: [0, 0] }, { op: "line", to: [[1 / 80, 1 / 80]], relative: true }];
conformance.returns("naplps.definitions.texture-a", "Naplps.defineTexture", "mask A is defined at the default mask size", () => n.defineTexture("A", FIELD, PATTERN));
conformance.returns("naplps.definitions.texture-d", "Naplps.defineTexture", "mask D is defined", () => n.defineTexture("D", FIELD, PATTERN));
conformance.returns("naplps.definitions.texture-use", "Naplps.paint", "a filled rectangle in mask A is drawn", () => n.paint([{ op: "texture", fill: "mask-A" }, { op: "setRectangle", pairs: [[[0.1, 0.1], [0.1, 0.1]]], filled: true }, { op: "texture", fill: "solid" }]));
conformance.returns("naplps.definitions.texture-empty", "Naplps.defineTexture", "an empty definition, which leaves the mask cleared, is taken", () => n.defineTexture("B", FIELD, []));
conformance.throws("naplps.definitions.texture-pattern", "Naplps.defineTexture", "a mask E, which Table 13 does not have, is a TypeError", "TypeError", () => conformance.call(n, "defineTexture", "E", FIELD, PATTERN));
// Section 10.6 and the declaration of NaplpsLimits.maskSide: MASK_SIDE is the pixels on the longer side of the bitmap a
// mask is drawn into, the receiver's resolution, which clause 5.6 leaves to the implementation; it bounds no mask size,
// which TEXTURE (clause 5.3.2.4.5) gives in the unit screen. A mask larger than MASK_SIDE dots is drawn into a bitmap of
// MASK_SIDE pixels as any other is.
const MOST_SIDE = MASK_SIDE / DOTS_ACROSS;
conformance.returns("naplps.definitions.texture-side", "Naplps.defineTexture", "a mask 128/960 square, one bitmap pixel a dot, is taken", () => n.defineTexture("C", [MOST_SIDE, MOST_SIDE], PATTERN));
/** A quarter of the unit screen: 240 dots, past MASK_SIDE's 128. */
const LARGE_SIDE = 0.25;
conformance.returns("naplps.definitions.texture-large", "Naplps.defineTexture", "a mask of a quarter of the unit screen, 240 dots, is taken: MASK_SIDE is the bitmap's resolution, not a bound on the mask", () => n.defineTexture("C", [LARGE_SIDE, LARGE_SIDE], PATTERN));
conformance.finish();
