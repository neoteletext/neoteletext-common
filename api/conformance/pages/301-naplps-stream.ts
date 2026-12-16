/*! nt { "api": 3, "renderer": "naplps" } */
// NAPLPS: the picture stream, paint, repaint, onPainted, the coordinates' range and the raw escape's rules (script-api.md sections 7.1, 7.3, 7.4, 7.5, 7.7 and 7.12)
// Ticks: 180
const n = nt.naplps;
const SO = 0x0e;
const SUB = 0x1a;
const ESC = 0x1b;
/** Section 10.6: MAX_PDI_BYTES 32,768, MAX_VERTICES 4,096, MAX_TEXT_CHARS 1,000. */
const MAX_PDI_BYTES = 32768;
const MAX_VERTICES = 4096;
const MAX_TEXT_CHARS = 1000;
/** The bytes one callback was once held to, NAPLPS_MAX_BYTES_PER_CALLBACK, withdrawn by DEC-8338. */
const WITHDRAWN_CALLBACK_BYTES = 65536;
/** A six-bit value of INCREMENTAL POINT's string operand (section 7.7). */
const SIX_BITS = 63;
/** Ticks to wait for the renderer to report the picture painted. */
const PAINT_WAIT_TICKS = 60;
const U = 1 / 256;

// Section 7.14 solution 15's fragment: DOMAIN, SELECT COLOR, SET & RECTANGLE (filled), WAIT half a second.
const ART = new Uint8Array([SO, 0x21, 0x48, 0x40, 0x40, 0x40, 0x3e, 0x50, 0x33, 0x49, 0x40, 0x40, 0x51, 0x40, 0x40, 0x3d, 0x5c, 0x45, SUB]);
const WAIT_HALF_SECOND = new Uint8Array([SO, 0x3d, 0x5c, 0x45]);

// The listener is in place before the first paint, so that its report cannot be missed.
let painted = 0;
const listener = conformance.returns("naplps.stream.onpainted-listen", "Naplps.onPainted", "onPainted takes a handler and gives a listener", () => n.onPainted(() => { painted += 1; }));
conformance.throws("naplps.stream.onpainted-type", "Naplps.onPainted", "onPainted with no function is a TypeError", "TypeError", () => conformance.call(n, "onPainted", 5));

// Section 7.4: the typed instructions, each form once.
conformance.returns("naplps.stream.paint-forms", "Naplps.paint", "paint takes every typed form of section 7.4 and 7.5", () =>
  n.paint([
    { op: "reset", domain: true, colorMode: "mode-1", screen: "nominal-black", text: true, texture: true },
    { op: "domain", multiValueBytes: 3, singleValueBytes: 1, pel: [0, 0] },
    { op: "text", field: [1 / 40, 5 / 128], rotation: 0, path: "right", spacing: 1, rowSpacing: 1, move: "together" },
    { op: "texture", line: "solid", fill: "solid", highlight: false },
    { op: "selectColor", entry: 7 },
    { op: "pointSet", to: [0.25, 0.25] },
    { op: "point", to: [[0.26, 0.25]] },
    { op: "line", to: [[0.3, 0.3], [0.35, 0.25]] },
    { op: "setLine", pairs: [[[0.1, 0.1], [0.2, 0.1]]] },
    { op: "arc", steps: [[8 * U, 0]] },
    { op: "setArc", start: [0.5, 0.25], steps: [[4 * U, 4 * U], [4 * U, -4 * U]] },
    { op: "rectangle", sizes: [[8 * U, 8 * U]], filled: true },
    { op: "setRectangle", pairs: [[[0, 0], [0.5, 0.25]]] },
    { op: "polygon", steps: [[8 * U, 0], [0, 8 * U]], filled: true },
    { op: "setPolygon", first: [0.6, 0.1], steps: [[8 * U, 0], [0, 8 * U]] },
    { op: "field" },
    { op: "incrementalLine", step: [2 * U, 2 * U], moves: "xydf<^%" },
    { op: "incrementalPolygon", step: [2 * U, 2 * U], moves: "xyd" },
    { op: "setColor", colors: [{ green: 1, red: 0, blue: 0 }] },
    { op: "selectColor", entry: 7, background: 0 },
    { op: "selectColor" },
    { op: "characters", text: "Harbour" },
    { op: "mosaics", codes: [0x20, 0x3f] },
    { op: "gridText", row: 2, column: 4, text: "Grid" },
    { op: "cursor", move: "home" },
    { op: "cursorTo", row: 0, column: 0 },
    { op: "size", size: "normal" },
    { op: "reverseVideo", on: false },
    { op: "underline", on: false },
    { op: "wordWrap", on: false },
    { op: "scroll", on: false },
    { op: "characters", text: "-" },
    { op: "repeat", count: 3 },
    { op: "nonSelectiveReset" },
    { op: "clearScreen" },
  ]));

// Section 7.1: a coordinate is from -1 inclusive to 1 exclusive; outside, a RangeError naming clause 5.3.1.1.
conformance.returns("naplps.stream.coordinate-least", "Naplps.paint", "a coordinate of -1, the least, is taken", () => n.paint([{ op: "pointSet", to: [-1, 0] }]));
conformance.throws("naplps.stream.coordinate-one", "Naplps.paint", "a coordinate of 1, which no operand reaches, is a RangeError", "RangeError", () => n.paint([{ op: "pointSet", to: [1, 0] }]));
conformance.throws("naplps.stream.coordinate-past", "Naplps.paint", "a coordinate of 1.5 is a RangeError", "RangeError", () => n.paint([{ op: "pointSet", to: [1.5, 0] }]));
conformance.throws("naplps.stream.instruction-unknown", "Naplps.paint", "an instruction of no op the schema names is a TypeError", "TypeError", () => conformance.call(n, "paint", [{ op: "noSuchInstruction" }]));
conformance.throws("naplps.stream.paint-type", "Naplps.paint", "paint given a string, not a list, is a TypeError", "TypeError", () => conformance.call(n, "paint", "reset"));
// Section 7.4, INCREMENTAL LINE and POLYGON: a letter outside the moves is a TypeError; "f" in a polygon is one.
conformance.throws("naplps.stream.incremental-line-letter", "Naplps.paint", "INCREMENTAL LINE with a move letter it does not have is a TypeError", "TypeError", () => n.paint([{ op: "incrementalLine", step: [U, U], moves: "xz" }]));
conformance.throws("naplps.stream.incremental-polygon-flag", "Naplps.paint", "INCREMENTAL POLYGON with the draw flag's change is a TypeError", "TypeError", () => n.paint([{ op: "incrementalPolygon", step: [U, U], moves: "xfy" }]));
// Section 7.5: a character no provided set holds is a TypeError; at most MAX_TEXT_CHARS.
conformance.throws("naplps.stream.characters-unheld", "Naplps.paint", "a character no provided set holds is a TypeError", "TypeError", () => n.paint([{ op: "characters", text: "\u{1F600}" }]));
conformance.returns("naplps.stream.characters-most", "Naplps.paint", "MAX_TEXT_CHARS characters are taken", () => n.paint([{ op: "characters", text: "a".repeat(MAX_TEXT_CHARS) }]));
conformance.throws("naplps.stream.characters-past", "Naplps.paint", "one character past MAX_TEXT_CHARS is a RangeError", "RangeError", () => n.paint([{ op: "characters", text: "a".repeat(MAX_TEXT_CHARS + 1) }]), "MAX_TEXT_CHARS");

// Section 7.12's rules, each refusing the whole fragment.
conformance.returns("naplps.stream.raw-art", "Naplps.paint", "solution 15's fragment is taken", () => n.paint([{ op: "raw", bytes: ART }]));
conformance.throws("naplps.stream.raw-rule1", "Naplps.paint", "rule 1: a byte of 8/0 or above is a TypeError", "TypeError", () => n.paint([{ op: "raw", bytes: new Uint8Array([0x80]) }]));
conformance.throws("naplps.stream.raw-rule2", "Naplps.paint", "rule 2: DEF MACRO, ESC 4/0, is a TypeError", "TypeError", () => n.paint([{ op: "raw", bytes: new Uint8Array([ESC, 0x40, 0x41]) }]));
conformance.throws("naplps.stream.raw-rule3", "Naplps.paint", "rule 3: CS, 0/12, is a TypeError", "TypeError", () => n.paint([{ op: "raw", bytes: new Uint8Array([0x0c]) }]));
conformance.returns("naplps.stream.raw-rule5-blink", "Naplps.paint", "rule 5: the BLINK PDI, 3/15, in the picture stream is taken", () => n.paint([{ op: "raw", bytes: new Uint8Array([SO, 0x3f, 0x41]) }]));
conformance.throws("naplps.stream.raw-rule5-blink-macro", "Naplps.defineMacro", "rule 5: the BLINK PDI in a macro body is a TypeError", "TypeError", () => n.defineMacro("raw-blink", [{ op: "raw", bytes: new Uint8Array([SO, 0x3f, 0x41]) }]));
conformance.throws("naplps.stream.raw-rule4", "Naplps.paint", "rule 4: RESET, 2/0, is a TypeError", "TypeError", () => n.paint([{ op: "raw", bytes: new Uint8Array([SO, 0x20, 0x7f, 0x7f]) }]));
conformance.returns("naplps.stream.raw-rule5-stream", "Naplps.paint", "rule 5: WAIT in the picture stream is taken", () => n.paint([{ op: "raw", bytes: WAIT_HALF_SECOND }]));
conformance.throws("naplps.stream.raw-rule5-macro", "Naplps.defineMacro", "rule 5: WAIT in a macro body is a TypeError", "TypeError", () => n.defineMacro("raw-wait", [{ op: "raw", bytes: WAIT_HALF_SECOND }]));
conformance.throws("naplps.stream.raw-type", "Naplps.paint", "raw bytes given as a string are a TypeError", "TypeError", () => conformance.call(n, "paint", [{ op: "raw", bytes: "abc" }]));

// Section 7.7: INCREMENTAL POINT's data, 0 to 63 each, at most MAX_PDI_BYTES once packed.
conformance.returns("naplps.stream.pdi-small", "Naplps.paint", "INCREMENTAL POINT with a thousand six-bit values is taken", () => n.paint([{ op: "incrementalPoint", packingCounter: 4, data: new Array<number>(1000).fill(SIX_BITS) }]));
conformance.throws("naplps.stream.pdi-value", "Naplps.paint", "a data value of 64, past six bits, is a RangeError", "RangeError", () => n.paint([{ op: "incrementalPoint", packingCounter: 4, data: [SIX_BITS + 1] }]));
conformance.throws("naplps.stream.pdi-past", "Naplps.paint", "INCREMENTAL POINT of MAX_PDI_BYTES + 1 data bytes is a RangeError naming MAX_PDI_BYTES", "RangeError", () => n.paint([{ op: "incrementalPoint", packingCounter: 4, data: new Array<number>(MAX_PDI_BYTES + 1).fill(0) }]), "MAX_PDI_BYTES");
conformance.throws("naplps.stream.packing-zero", "Naplps.paint", "a packing counter of 0, below 1, is a RangeError", "RangeError", () => n.paint([{ op: "incrementalPoint", packingCounter: 0, data: [1] }]));
conformance.throws("naplps.stream.packing-past", "Naplps.paint", "a packing counter of 49, past 48, is a RangeError", "RangeError", () => n.paint([{ op: "incrementalPoint", packingCounter: 49, data: [1] }]));
// MAX_VERTICES, the renderer's bound on a polygon's vertices (section 10.6).
const steps = (count: number): [number, number][] => Array.from({ length: count }, (_, index) => [index % 2 === 0 ? U : -U, U]);
conformance.returns("naplps.stream.vertices-half", "Naplps.paint", "a polygon of half MAX_VERTICES steps is taken", () => n.paint([{ op: "polygon", steps: steps(MAX_VERTICES / 2) }]));
conformance.throws("naplps.stream.vertices-past", "Naplps.paint", "a polygon of MAX_VERTICES + 1 steps is a RangeError naming MAX_VERTICES", "RangeError", () => n.paint([{ op: "polygon", steps: steps(MAX_VERTICES + 1) }]), "MAX_VERTICES");

// Section 7.3 and DEC-8338: a callback has no bound of its own on its NAPLPS; one step's output (MAX_BATCH_BYTES) and
// the decoder's drawing meter hold what it costs. Three paints of a third of the withdrawn 65,536 bytes and a fourth,
// past it, in one callback of their own, are all taken.
const THIRD = Math.floor(WITHDRAWN_CALLBACK_BYTES / 3) + 1;
conformance.after(2, "naplps.stream.callback-bytes-run", () => {
  conformance.returns("naplps.stream.callback-first", "Naplps.paint", "a third of the withdrawn callback bytes is taken", () => n.paint([{ op: "incrementalPoint", packingCounter: 4, data: new Array<number>(Math.min(THIRD, MAX_PDI_BYTES - 16)).fill(0) }]));
  conformance.returns("naplps.stream.callback-second", "Naplps.paint", "two thirds of the withdrawn callback bytes are taken", () => n.paint([{ op: "incrementalPoint", packingCounter: 4, data: new Array<number>(Math.min(THIRD, MAX_PDI_BYTES - 16)).fill(0) }]));
  conformance.returns("naplps.stream.callback-past", "Naplps.paint", "past the withdrawn 65,536 bytes in one callback is taken (DEC-8338)", () => {
    n.paint([{ op: "incrementalPoint", packingCounter: 4, data: new Array<number>(Math.min(THIRD, MAX_PDI_BYTES - 16)).fill(0) }]);
    n.paint([{ op: "incrementalPoint", packingCounter: 4, data: new Array<number>(Math.min(THIRD, MAX_PDI_BYTES - 16)).fill(0) }]);
  });
});

// Section 7.3: repaint is deferred and merged to the repaint meter; it never throws for rate.
conformance.after(4, "naplps.stream.repaint-run", () => {
  conformance.returns("naplps.stream.repaint-rate", "Naplps.repaint", "ten repaints in one step are all taken", () => {
    for (let index = 0; index < 10; index += 1) n.repaint([{ op: "selectColor", entry: 7 }, { op: "setRectangle", pairs: [[[0.1, 0.1], [0.1, 0.1]]], filled: true }]);
  });
  conformance.throws("naplps.stream.repaint-type", "Naplps.repaint", "repaint given a number is a TypeError", "TypeError", () => conformance.call(n, "repaint", 3));
});

// Section 7.3: onPainted fires when everything appended has been painted and every WAIT has passed; its listener's
// remove ends it.
conformance.until(PAINT_WAIT_TICKS, "naplps.stream.painted-wait", () => painted > 0, (held) => {
  conformance.ok("naplps.stream.painted", "Naplps.onPainted", "onPainted's handler runs once what was appended has been painted", held, painted);
  listener?.remove();
  const before = painted;
  n.paint([{ op: "selectColor", entry: 7 }, { op: "setRectangle", pairs: [[[0.2, 0.2], [0.05, 0.05]]], filled: true }]);
  conformance.after(PAINT_WAIT_TICKS, "naplps.stream.painted-removed-wait", () => {
    conformance.equal("naplps.stream.painted-removed", "NtListener.remove", "after the listener's remove its handler runs no more", painted, before);
  });
});
conformance.finish();
