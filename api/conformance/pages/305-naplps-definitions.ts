/*! nt { "api": 3, "renderer": "naplps" } */
// NAPLPS: the macros' bytes together, and DEF TEXTURE (script-api.md sections 7.6 and 10.6, MAX_ALL_MACRO_BYTES and MASK_SIDE)
// Ticks: 60
const n = nt.naplps;
/** Section 10.6: MAX_ALL_MACRO_BYTES 65,536; MASK_SIDE 128 pixels; one dot is 1/960 of the unit screen (section 7.1). */
const MAX_ALL_MACRO_BYTES = 65536;
const MASK_SIDE = 128;
const DOTS_ACROSS = 960;
/** A polygon step is one multi-value operand, three bytes at the default lengths (section 7.1, Table 5). */
const BYTES_A_STEP = 3;
const STEPS = 4000;
const U = 1 / 256;
const big = (): NaplpsInstruction[] => [{ op: "polygon", steps: Array.from({ length: STEPS }, (_, index): [number, number] => [index % 2 === 0 ? U : -U, U]) }];
/** How many such bodies fit: each is STEPS × BYTES_A_STEP bytes and a few of framing. */
const FITTING = Math.floor(MAX_ALL_MACRO_BYTES / (STEPS * BYTES_A_STEP + BYTES_A_STEP * 2));

// Section 7.6: all macros together at most MAX_ALL_MACRO_BYTES.
let refused: { index: number; error: string } | undefined;
for (let index = 0; index <= FITTING; index += 1) {
  try {
    n.defineMacro(`big-${index}`, big());
  } catch (error) {
    refused = { index, error: `${(error as Error).name}: ${(error as Error).message}` };
    break;
  }
}
conformance.ok("naplps.definitions.macro-bytes-fit", "Naplps.defineMacro", `${FITTING} bodies of about 12,000 bytes, within MAX_ALL_MACRO_BYTES together, are taken`, refused === undefined || refused.index >= FITTING, refused);
conformance.ok("naplps.definitions.macro-bytes-past", "Naplps.defineMacro", "the body that takes the macros past MAX_ALL_MACRO_BYTES is a RangeError naming it", refused !== undefined && refused.index === FITTING && refused.error.startsWith("RangeError: MAX_ALL_MACRO_BYTES"), refused);
conformance.returns("naplps.definitions.macro-bytes-freed", "Naplps.defineMacro", "after the null definition frees one body's bytes, a body is taken again", () => {
  n.defineMacro("big-0", []);
  n.defineMacro(`big-${FITTING}`, big());
});

// Section 7.6: DEF TEXTURE, masks A to D, drawn into a bitmap of the mask size.
const FIELD: NaplpsSize = [1 / 40, 5 / 128];
const PATTERN: NaplpsInstruction[] = [{ op: "pointSet", to: [0, 0] }, { op: "line", to: [[1 / 80, 1 / 80]], relative: true }];
conformance.returns("naplps.definitions.texture-a", "Naplps.defineTexture", "mask A is defined at the default mask size", () => n.defineTexture("A", FIELD, PATTERN));
conformance.returns("naplps.definitions.texture-d", "Naplps.defineTexture", "mask D is defined", () => n.defineTexture("D", FIELD, PATTERN));
conformance.returns("naplps.definitions.texture-use", "Naplps.paint", "a filled rectangle in mask A is drawn", () => n.paint([{ op: "texture", fill: "mask-A" }, { op: "setRectangle", pairs: [[[0.1, 0.1], [0.1, 0.1]]], filled: true }, { op: "texture", fill: "solid" }]));
conformance.returns("naplps.definitions.texture-empty", "Naplps.defineTexture", "an empty definition, which leaves the mask cleared, is taken", () => n.defineTexture("B", FIELD, []));
conformance.throws("naplps.definitions.texture-pattern", "Naplps.defineTexture", "a mask E, which Table 13 does not have, is a TypeError", "TypeError", () => conformance.call(n, "defineTexture", "E", FIELD, PATTERN));
const MOST_SIDE = MASK_SIDE / DOTS_ACROSS;
conformance.returns("naplps.definitions.texture-side", "Naplps.defineTexture", "a mask MASK_SIDE dots square is taken", () => n.defineTexture("C", [MOST_SIDE, MOST_SIDE], PATTERN));
conformance.throws("naplps.definitions.texture-side-past", "Naplps.defineTexture", "a mask of a quarter of the unit screen, 240 dots, is a RangeError naming MASK_SIDE", "RangeError", () => n.defineTexture("C", [0.25, 0.25], PATTERN), "MASK_SIDE");
conformance.finish();
