/*! nt { "api": 3, "renderer": "naplps" } */
// NAPLPS limits card at and one past each fixed bound: the raster, the text grid, the colour map, DOMAIN's lengths, BLINK, INCREMENTAL POINT, vertices, textures, the mask side, labels and frames (script-api.md sections 7 and 10.6; DEC-8112 item 3)
// Ticks: 30
const n = nt.naplps;
// Every figure is the limits card's (api/limits/nt-naplps.limits.json) and section 10.6's, written here rather than
// read from nt.naplps.limits, so that a host that gives a wrong figure is found by the generated page 3E0.
/** rasterWidth and rasterHeight: 960 dots by 540 lines (section 7.1; DEC-7715 item 4, DEC-7716 items 2 and 7). */
const RASTER_WIDTH = 960;
const RASTER_HEIGHT = 540;
/** textColumns and textRows: the 80 by 27 grid, row 0 at the top (section 7.5; DEC-7716 item 4). */
const TEXT_COLUMNS = 80;
const TEXT_ROWS = 27;
/** colorMapEntries: addresses 0 to 15 (section 7.1; X3.110 clause 5.3.2.5.1 with N = 4, DEC-5767). */
const COLOR_MAP_ENTRIES = 16;
/** maxMultiValueBytes and maxSingleValueBytes: DOMAIN's longest operands (X3.110 Tables 5 and 4; section 7.4, DOMAIN). */
const MAX_MULTI_VALUE_BYTES = 8;
const MAX_SINGLE_VALUE_BYTES = 4;
/** The power-up lengths, three-byte multi-values and one-byte single values (section 7.2). */
const DEFAULT_MULTI_VALUE_BYTES = 3;
const DEFAULT_SINGLE_VALUE_BYTES = 1;
/** maxBlinkTenths: one operand byte's six bits (X3.110 clause 5.3.2.7.3; section 7.9, "0 to 63"). */
const BITS_A_DATA_BYTE = 6;
const MAX_BLINK_TENTHS = 63;
if (MAX_BLINK_TENTHS !== 2 ** BITS_A_DATA_BYTE - 1) throw new Error("maxBlinkTenths is not one data byte's six bits");
/**
 * maxPackingCounter: 48 bits a colour specification (X3.110 clause 5.3.3.6.3, "1 to 48"; section 7.7), the bits of a
 * colour value at DOMAIN's longest: two bits a primary for each multi-value byte (section 7.1, Colours), three primaries.
 */
const MAX_PACKING_COUNTER = 48;
const PRIMARIES = 3;
const BITS_A_PRIMARY_A_BYTE = 2;
if (MAX_PACKING_COUNTER !== MAX_MULTI_VALUE_BYTES * PRIMARIES * BITS_A_PRIMARY_A_BYTE) throw new Error("maxPackingCounter is not a colour value at DOMAIN's longest");
/** maxPdiBytes: data bytes one PDI may carry (section 10.6, MAX_PDI_BYTES; section 7.7). */
const MAX_PDI_BYTES = 32768;
/**
 * INCREMENTAL POINT's data bytes are its packing counter, one byte (the host writes it as one six-bit data byte, as
 * clause 5.3.3.6.3's counter of 1 to 48 needs), then the string operand: so the string operand at the bound is one byte
 * short of MAX_PDI_BYTES.
 */
const PACKING_COUNTER_BYTES = 1;
/** maxVertices: of one polygon (section 10.6, MAX_VERTICES); a polygon's vertices are its start and one a step (section 7.4, POLYGON). */
const MAX_VERTICES = 4096;
const START_VERTICES = 1;
/** textures: programmable masks A to D (section 7.6, defineTexture; X3.110 clause 6.2.4; TEXTURE_MASKS). */
const TEXTURE_MASKS = 4;
const MASK_LETTERS = ["A", "B", "C", "D"] as const;
if (MASK_LETTERS.length !== TEXTURE_MASKS) throw new Error("the mask letters are not TEXTURE_MASKS");
/** maskSide: pixels on the longer side of a mask's bitmap (section 7.6; section 10.6, MASK_SIDE). */
const MASK_SIDE = 128;
/** maxLabelBytes: an object's label, UTF-8 (section 7.10; section 10.6, MAX_LABEL_BYTES). */
const MAX_LABEL_BYTES = 255;
/** A character of three UTF-8 bytes, so that the label is held to bytes, not characters. */
const THREE_BYTE_CHARACTER = "€";
const THREE_BYTES = 3;
if (MAX_LABEL_BYTES % THREE_BYTES !== 0) throw new Error("MAX_LABEL_BYTES is not a whole number of three-byte characters");
/**
 * maxFrames: 255, the frames one macro object has at most, the NAPLPS_OBJECTS record's one-byte count (card entry
 * maxFrames; ANIM-11; TODO-8174). Section 7.10 gives an object "1 to MAX_OBJECT_FRAMES macro ids" and section 7.11
 * "its 1 to 255 macros"; ANIMATE's frame numbers 0 to 255 name them (ANIM-14), so frame 255 names none.
 */
const MAX_FRAMES = 255;
/** maxColorNameBytes: a colour's name, UTF-8, as long as a label (section 7.8; section 10.6, MAX_COLOUR_NAME_BYTES; DEC-8338). */
const MAX_COLOR_NAME_BYTES = 255;

const U = 1 / 256;
const RED: NaplpsColor = { green: 0, red: 1, blue: 0 };
const failure = (error: unknown): string => `${(error as Error).name}: ${(error as Error).message}`;
/** What a call did: "taken", or the error it threw. */
const outcome = (run: () => unknown): string => {
  try {
    run();
    return "taken";
  } catch (error) {
    return failure(error);
  }
};
n.defineMacro("frame", [{ op: "selectColor", entry: 7 }, { op: "setRectangle", pairs: [[[0, 0], [4 * U, 4 * U]]], filled: true }]);

// rasterWidth and rasterHeight (section 7.10): an object's rectangle is 1 to 960 dots across and 1 to 540 down.
const WHOLE = { x: 0, y: 0, width: RASTER_WIDTH / RASTER_WIDTH, height: RASTER_HEIGHT / RASTER_WIDTH };
conformance.returns("naplps.limit.rasterWidth.at-limit", "NaplpsLimits.rasterWidth,Naplps.object,Naplps.bounds", "an object 960 dots across, the raster's width, is taken and bounds gives width 1",
  () => { n.object("raster-whole", { frames: ["frame"], ...WHOLE }); return n.bounds("raster-whole"); }, (bounds) => bounds !== null && bounds.width === 1);
conformance.returns("naplps.limit.rasterHeight.at-limit", "NaplpsLimits.rasterHeight,Naplps.object,Naplps.bounds", "the same object 540 lines down, the raster's height, has height 540/960",
  () => n.bounds("raster-whole"), (bounds) => bounds !== null && bounds.height === RASTER_HEIGHT / RASTER_WIDTH);
n.remove("raster-whole");
conformance.throws("naplps.limit.rasterWidth.past-limit", "NaplpsLimits.rasterWidth,Naplps.object", "an object 961 dots across is a RangeError naming RASTER_WIDTH", "RangeError",
  () => n.object("raster-wide", { frames: ["frame"], ...WHOLE, width: (RASTER_WIDTH + 1) / RASTER_WIDTH }), "RASTER_WIDTH");
conformance.throws("naplps.limit.rasterHeight.past-limit", "NaplpsLimits.rasterHeight,Naplps.object", "an object 541 lines down is a RangeError naming RASTER_HEIGHT", "RangeError",
  () => n.object("raster-tall", { frames: ["frame"], ...WHOLE, height: (RASTER_HEIGHT + 1) / RASTER_WIDTH }), "RASTER_HEIGHT");
conformance.ok("naplps.limit.raster.refused-kept", "Naplps.bounds", "the refused objects were not made: bounds of each is a TypeError",
  outcome(() => n.bounds("raster-wide")).startsWith("TypeError") && outcome(() => n.bounds("raster-tall")).startsWith("TypeError"), [outcome(() => n.bounds("raster-wide")), outcome(() => n.bounds("raster-tall"))]);

// textColumns and textRows (section 7.5, gridText; DEC-7716 item 4): the last column and row are taken, one past is a
// RangeError naming DEC-7716 item 4.
conformance.returns("naplps.limit.textColumns.at-limit", "NaplpsLimits.textColumns,Naplps.paint,Naplps.cell", "gridText at column 79, the last of 80, is taken, and cell(0, 79) ends at the raster's right edge",
  () => { n.paint([{ op: "gridText", row: 0, column: TEXT_COLUMNS - 1, text: "Z" }]); return n.cell(0, TEXT_COLUMNS - 1); }, (cell) => cell.x + cell.width === 1);
conformance.throws("naplps.limit.textColumns.past-limit", "NaplpsLimits.textColumns,Naplps.paint", "gridText at column 80 is a RangeError naming DEC-7716 item 4", "RangeError",
  () => n.paint([{ op: "gridText", row: 0, column: TEXT_COLUMNS, text: "Z" }]), "DEC-7716 item 4");
conformance.returns("naplps.limit.textRows.at-limit", "NaplpsLimits.textRows,Naplps.paint,Naplps.cell", "gridText at row 26, the last of 27, is taken, and cell(26, 0) stands on y 0",
  () => { n.paint([{ op: "gridText", row: TEXT_ROWS - 1, column: 0, text: "Z" }]); return n.cell(TEXT_ROWS - 1, 0); }, (cell) => cell.y === 0);
conformance.throws("naplps.limit.textRows.past-limit", "NaplpsLimits.textRows,Naplps.paint", "gridText at row 27 is a RangeError naming DEC-7716 item 4", "RangeError",
  () => n.paint([{ op: "gridText", row: TEXT_ROWS, column: 0, text: "Z" }]), "DEC-7716 item 4");

// colorMapEntries (sections 7.1 and 7.8): entry 15 is the last; 16 is a RangeError naming DEC-5767.
conformance.returns("naplps.limit.colorMapEntries.at-limit", "NaplpsLimits.colorMapEntries,NaplpsColorMap.set,Naplps.paint", "entry 15, the last of 16, is set and selected",
  () => { n.colorMap.set(COLOR_MAP_ENTRIES - 1, RED); n.paint([{ op: "selectColor", entry: COLOR_MAP_ENTRIES - 1 }, { op: "setRectangle", pairs: [[[0.1, 0.1], [4 * U, 4 * U]]], filled: true }]); });
conformance.throws("naplps.limit.colorMapEntries.past-limit", "NaplpsLimits.colorMapEntries,NaplpsColorMap.set", "entry 16 is a RangeError naming DEC-5767", "RangeError",
  () => n.colorMap.set(COLOR_MAP_ENTRIES, RED), "DEC-5767");
conformance.throws("naplps.limit.colorMapEntries.past-select", "NaplpsLimits.colorMapEntries,Naplps.paint", "SELECT COLOR of entry 16 is a RangeError naming DEC-5767", "RangeError",
  () => n.paint([{ op: "selectColor", entry: COLOR_MAP_ENTRIES }]), "DEC-5767");

// maxMultiValueBytes and maxSingleValueBytes (sections 7.2 and 7.4, DOMAIN; Tables 5 and 4): the longest lengths are
// taken and drawn at; one longer is a RangeError naming the standard, and the refused DOMAIN leaves the lengths as they
// were, so a macro encoded at the power-up lengths is still called (a call where others are in force is a TypeError).
conformance.returns("naplps.limit.maxMultiValueBytes.at-limit", "NaplpsLimits.maxMultiValueBytes,Naplps.paint", "DOMAIN of eight-byte multi-values is taken and a line drawn at them",
  () => n.paint([{ op: "domain", multiValueBytes: MAX_MULTI_VALUE_BYTES }, { op: "pointSet", to: [0.3, 0.3] }, { op: "line", to: [[0.3 + U / 8, 0.31]] }, { op: "domain", multiValueBytes: DEFAULT_MULTI_VALUE_BYTES }]));
conformance.throws("naplps.limit.maxMultiValueBytes.past-limit", "NaplpsLimits.maxMultiValueBytes,Naplps.paint", "DOMAIN of nine-byte multi-values is a RangeError naming ANSI X3.110", "RangeError",
  () => n.paint([{ op: "domain", multiValueBytes: (MAX_MULTI_VALUE_BYTES + 1) as 8 }]), "ANSI X3.110");
conformance.returns("naplps.limit.maxMultiValueBytes.refused-kept", "Naplps.paint", "after the refused DOMAIN the power-up lengths are still in force: a macro encoded at them is called",
  () => n.paint([{ op: "macro", id: "frame" }]));
conformance.returns("naplps.limit.maxSingleValueBytes.at-limit", "NaplpsLimits.maxSingleValueBytes,Naplps.paint", "DOMAIN of four-byte single values is taken and SELECT COLOR written at it",
  () => n.paint([{ op: "domain", singleValueBytes: MAX_SINGLE_VALUE_BYTES }, { op: "selectColor", entry: COLOR_MAP_ENTRIES - 1 }, { op: "domain", singleValueBytes: DEFAULT_SINGLE_VALUE_BYTES }]));
conformance.throws("naplps.limit.maxSingleValueBytes.past-limit", "NaplpsLimits.maxSingleValueBytes,Naplps.paint", "DOMAIN of five-byte single values is a RangeError naming ANSI X3.110", "RangeError",
  () => n.paint([{ op: "domain", singleValueBytes: (MAX_SINGLE_VALUE_BYTES + 1) as 4 }]), "ANSI X3.110");
conformance.throws("naplps.limit.maxMultiValueBytes.past-macro", "NaplpsLimits.maxMultiValueBytes,Naplps.defineMacro", "a macro's domain option of nine multi-value bytes is a RangeError naming ANSI X3.110", "RangeError",
  () => n.defineMacro("nine-bytes", [{ op: "selectColor", entry: 1 }], { domain: { multiValueBytes: (MAX_MULTI_VALUE_BYTES + 1) as 8, singleValueBytes: DEFAULT_SINGLE_VALUE_BYTES } }), "ANSI X3.110");

// maxBlinkTenths (section 7.9): on, off and delay of 63 tenths are taken; 64 is a RangeError naming the standard.
conformance.returns("naplps.limit.maxBlinkTenths.at-limit", "NaplpsLimits.maxBlinkTenths,Naplps.paint", "BLINK of on, off and delay 63 tenths each is taken",
  () => n.paint([{ op: "selectColor", entry: 3 }, { op: "blink", groups: [{ to: 4, on: MAX_BLINK_TENTHS, off: MAX_BLINK_TENTHS, delay: MAX_BLINK_TENTHS }] }]));
conformance.throws("naplps.limit.maxBlinkTenths.past-limit", "NaplpsLimits.maxBlinkTenths,Naplps.paint", "BLINK of on 64 tenths is a RangeError naming ANSI X3.110", "RangeError",
  () => n.paint([{ op: "blink", groups: [{ to: 4, on: MAX_BLINK_TENTHS + 1, off: MAX_BLINK_TENTHS }] }]), "ANSI X3.110");
conformance.throws("naplps.limit.maxBlinkTenths.past-delay", "NaplpsLimits.maxBlinkTenths,Naplps.paint", "a BLINK start delay of 64 tenths is a RangeError naming ANSI X3.110", "RangeError",
  () => n.paint([{ op: "blink", groups: [{ to: 4, on: MAX_BLINK_TENTHS, off: MAX_BLINK_TENTHS, delay: MAX_BLINK_TENTHS + 1 }] }]), "ANSI X3.110");
n.paint([{ op: "selectColor", entry: 3 }, { op: "blink" }]);

// maxPackingCounter (section 7.7): 48 bits a colour specification, eight six-bit values for one, is taken; 49 is a
// RangeError naming the standard.
const ONE_SPECIFICATION = new Array<number>(MAX_PACKING_COUNTER / BITS_A_DATA_BYTE).fill(MAX_BLINK_TENTHS);
conformance.returns("naplps.limit.maxPackingCounter.at-limit", "NaplpsLimits.maxPackingCounter,Naplps.paint", "INCREMENTAL POINT with a packing counter of 48 and one specification's data is taken",
  () => n.paint([{ op: "pointSet", to: [0, 0] }, { op: "incrementalPoint", packingCounter: MAX_PACKING_COUNTER, data: ONE_SPECIFICATION }]));
conformance.throws("naplps.limit.maxPackingCounter.past-limit", "NaplpsLimits.maxPackingCounter,Naplps.paint", "a packing counter of 49 is a RangeError naming ANSI X3.110", "RangeError",
  () => n.paint([{ op: "incrementalPoint", packingCounter: MAX_PACKING_COUNTER + 1, data: ONE_SPECIFICATION }]), "ANSI X3.110");

// textures (section 7.6, defineTexture): the four masks A to D are defined and the last drawn with; a fifth pattern,
// which Table 13 does not have, is a TypeError (section 3.8: a value outside the named ones).
conformance.returns("naplps.limit.textures.at-limit", "NaplpsLimits.textures,Naplps.defineTexture,Naplps.paint", "masks A to D, all four, are defined and a rectangle filled with mask D",
  () => {
    for (const letter of MASK_LETTERS) n.defineTexture(letter, [1 / 40, 5 / 128], [{ op: "pointSet", to: [0, 0] }, { op: "line", to: [[U, U]], relative: true }]);
    n.paint([{ op: "texture", fill: "mask-D" }, { op: "setRectangle", pairs: [[[0.5, 0.1], [0.05, 0.05]]], filled: true }, { op: "texture", fill: "solid" }]);
  });
conformance.throws("naplps.limit.textures.past-limit", "NaplpsLimits.textures,Naplps.defineTexture", "a fifth mask, E, is a TypeError", "TypeError",
  () => conformance.call(n, "defineTexture", "E", [1 / 40, 5 / 128], [{ op: "pointSet", to: [0, 0] }]));
conformance.throws("naplps.limit.textures.past-fill", "NaplpsLimits.textures,Naplps.paint", "a fill of a fifth mask, mask-E, is a TypeError", "TypeError",
  () => conformance.call(n, "paint", [{ op: "texture", fill: "mask-E" }]));

// maskSide (section 7.6 and the card): MASK_SIDE is the pixels of the bitmap a mask is drawn into, the receiver's
// resolution, which clause 5.6 leaves to the implementation; it bounds no mask size, which TEXTURE gives in the unit
// screen (clause 5.3.2.4.5). So a mask MASK_SIDE dots square is taken, and one a dot larger is taken too and drawn
// into a bitmap of MASK_SIDE pixels, not refused. (MASK_SIDE / 960 is truncated to the operand's step below it, section 7.1.)
const SIDE_AT = MASK_SIDE / RASTER_WIDTH;
const SIDE_PAST = (MASK_SIDE + 1) / RASTER_WIDTH;
const PATTERN: NaplpsInstruction[] = [{ op: "pointSet", to: [0, 0] }, { op: "line", to: [[U, U]], relative: true }];
conformance.returns("naplps.limit.maskSide.at-limit", "NaplpsLimits.maskSide,Naplps.defineTexture,Naplps.paint", "a mask 128 dots square is defined and filled with",
  () => { n.defineTexture("C", [SIDE_AT, SIDE_AT], PATTERN); n.paint([{ op: "texture", fill: "mask-C" }, { op: "setRectangle", pairs: [[[0.6, 0.1], [0.05, 0.05]]], filled: true }]); });
conformance.returns("naplps.limit.maskSide.past-limit", "NaplpsLimits.maskSide,Naplps.defineTexture,Naplps.paint", "a mask 129 dots square is taken, drawn into a bitmap of MASK_SIDE pixels, and filled with",
  () => { n.defineTexture("C", [SIDE_PAST, SIDE_PAST], PATTERN); n.paint([{ op: "setRectangle", pairs: [[[0.7, 0.1], [0.05, 0.05]]], filled: true }, { op: "texture", fill: "solid" }]); });

// maxLabelBytes (section 7.10): a label of 255 bytes of UTF-8 is taken; 256 is a RangeError naming MAX_LABEL_BYTES,
// and the refused object is not made.
const PLACE = { x: 0.25, y: 0.125, width: 0.0625, height: 0.03125 };
const LONGEST_LABEL = THREE_BYTE_CHARACTER.repeat(MAX_LABEL_BYTES / THREE_BYTES);
conformance.returns("naplps.limit.maxLabelBytes.at-limit", "NaplpsLimits.maxLabelBytes,Naplps.object", "a label of 85 three-byte characters, 255 bytes, is taken",
  () => n.object("label-most", { frames: ["frame"], ...PLACE, label: LONGEST_LABEL }));
conformance.throws("naplps.limit.maxLabelBytes.past-limit", "NaplpsLimits.maxLabelBytes,Naplps.object", "a label of 256 bytes is a RangeError naming MAX_LABEL_BYTES", "RangeError",
  () => n.object("label-past", { frames: ["frame"], ...PLACE, label: `${LONGEST_LABEL}a` }), "MAX_LABEL_BYTES");
conformance.throws("naplps.limit.maxLabelBytes.refused-kept", "Naplps.bounds", "the refused object was not made: bounds of its id is a TypeError", "TypeError", () => n.bounds("label-past"));
conformance.throws("naplps.limit.maxLabelBytes.past-set", "NaplpsLimits.maxLabelBytes,Naplps.set", "set of a 256-byte label is a RangeError naming MAX_LABEL_BYTES", "RangeError",
  () => n.set("label-most", { label: `${LONGEST_LABEL}a` }), "MAX_LABEL_BYTES");
n.remove("label-most");

// maxFrames (card: 255; sections 7.10 and 7.11): an object of maxFrames frames, then one more.
const frames = (count: number): string[] => new Array<string>(count).fill("frame");
conformance.returns("naplps.limit.maxFrames.at-limit", "NaplpsLimits.maxFrames,Naplps.object", "an object of maxFrames (255) frames, the record's one-byte count, is taken",
  () => n.object("frames-card", { frames: frames(MAX_FRAMES), ...PLACE }));
conformance.throws("naplps.limit.maxFrames.past-limit", "NaplpsLimits.maxFrames,Naplps.object", "an object of 256 frames is a RangeError naming MAX_OBJECT_FRAMES", "RangeError",
  () => n.object("frames-past", { frames: frames(MAX_FRAMES + 1), ...PLACE }), "MAX_OBJECT_FRAMES");
// What section 7.11 gives a script: an object of 255 frames shows any of frames 0 to 254.
conformance.returns("naplps.limit.maxFrames.record-most", "NaplpsLimits.maxFrames,Naplps.object,NtAnimateOperations.frame", "an object of maxFrames frames is taken and shows its last, frame 254",
  () => { n.object("frames-record", { frames: frames(MAX_FRAMES), ...PLACE }); n.animation.frame("frames-record", MAX_FRAMES - 1); });
conformance.throws("naplps.limit.maxFrames.frame-past", "NaplpsLimits.maxFrames,NtAnimateOperations.frame", "frame 255 of that object, which has no such frame, is a RangeError naming MAX_OBJECT_FRAMES", "RangeError",
  () => n.animation.frame("frames-record", MAX_FRAMES), "MAX_OBJECT_FRAMES");
n.remove("frames-record");
n.remove("frames-card");

// maxColorNameBytes (section 7.8; DEC-8338): a colour named with MAX_COLOR_NAME_BYTES bytes, in three-byte characters
// so that the name is held to bytes, is defined; one byte more is a RangeError naming MAX_COLOUR_NAME_BYTES.
const LONGEST_COLOR_NAME = THREE_BYTE_CHARACTER.repeat(MAX_COLOR_NAME_BYTES / THREE_BYTES);
if (MAX_COLOR_NAME_BYTES % THREE_BYTES !== 0) throw new Error("MAX_COLOR_NAME_BYTES is not a whole number of three-byte characters");
conformance.returns("naplps.limit.maxColorNameBytes.at-limit", "NaplpsLimits.maxColorNameBytes,NaplpsColorMap.define", "a colour named with 255 bytes is defined",
  () => n.colorMap.define(LONGEST_COLOR_NAME, RED));
conformance.throws("naplps.limit.maxColorNameBytes.past-limit", "NaplpsLimits.maxColorNameBytes,NaplpsColorMap.define", "a colour named with 256 bytes is a RangeError naming MAX_COLOUR_NAME_BYTES", "RangeError",
  () => n.colorMap.define(`${LONGEST_COLOR_NAME}a`, RED), "MAX_COLOUR_NAME_BYTES");

// maxVertices (section 10.6, MAX_VERTICES; section 7.4): a polygon of 4,096 vertices (its start and 4,095 steps) is
// taken; 4,097 is a RangeError naming MAX_VERTICES. A callback of its own, apart from the INCREMENTAL POINT below,
// so that each refusal can only be its own bound's. The steps go round a square of one step, so the
// figure stays on the screen.
const SQUARE: [number, number][] = [[U, 0], [0, U], [-U, 0], [0, -U]];
const steps = (count: number): [number, number][] => Array.from({ length: count }, (_, index) => SQUARE[index % SQUARE.length] ?? [U, 0]);
const VERTICES_TICK = 2;
conformance.after(VERTICES_TICK, "naplps.limit.maxVertices.run", () => {
  conformance.returns("naplps.limit.maxVertices.at-limit", "NaplpsLimits.maxVertices,Naplps.paint", "a polygon of MAX_VERTICES vertices, its start and 4,095 steps, is taken",
    () => n.paint([{ op: "pointSet", to: [0.4, 0.4] }, { op: "polygon", steps: steps(MAX_VERTICES - START_VERTICES) }]));
  conformance.throws("naplps.limit.maxVertices.past-limit", "NaplpsLimits.maxVertices,Naplps.paint", "a polygon of MAX_VERTICES + 1 vertices is a RangeError naming MAX_VERTICES", "RangeError",
    () => n.paint([{ op: "polygon", steps: steps(MAX_VERTICES) }]), "MAX_VERTICES");
  conformance.throws("naplps.limit.maxVertices.past-arc", "NaplpsLimits.maxVertices,Naplps.paint", "an arc spline of MAX_VERTICES + 1 points is a RangeError naming MAX_VERTICES", "RangeError",
    () => n.paint([{ op: "arc", steps: steps(MAX_VERTICES) }]), "MAX_VERTICES");
});

// maxPdiBytes (section 7.7): INCREMENTAL POINT whose data, the packing counter and the string operand, are
// MAX_PDI_BYTES bytes is taken; one byte more is a RangeError naming MAX_PDI_BYTES. The packing counter of 48 keeps the
// pels drawn few: six bits a value, 48 bits a pel.
const PDI_TICK = 4;
conformance.after(PDI_TICK, "naplps.limit.maxPdiBytes.run", () => {
  const atLimit = new Array<number>(MAX_PDI_BYTES - PACKING_COUNTER_BYTES).fill(0);
  conformance.returns("naplps.limit.maxPdiBytes.at-limit", "NaplpsLimits.maxPdiBytes,Naplps.paint", "INCREMENTAL POINT of MAX_PDI_BYTES data bytes, its counter and 32,767 string bytes, is taken",
    () => n.paint([{ op: "pointSet", to: [0, 0] }, { op: "incrementalPoint", packingCounter: MAX_PACKING_COUNTER, data: atLimit }]));
  conformance.throws("naplps.limit.maxPdiBytes.past-limit", "NaplpsLimits.maxPdiBytes,Naplps.paint", "INCREMENTAL POINT of MAX_PDI_BYTES + 1 data bytes is a RangeError naming MAX_PDI_BYTES", "RangeError",
    () => n.paint([{ op: "incrementalPoint", packingCounter: MAX_PACKING_COUNTER, data: [...atLimit, 0] }]), "MAX_PDI_BYTES");
});
conformance.finish();
