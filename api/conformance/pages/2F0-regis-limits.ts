/*! nt { "api": 3, "renderer": "regis" } */
// ReGIS: the limits card's bounds a call meets at once, each at its bound and one past it (script-api.md sections 6 and 10.6; DEC-8112 item 3)
// Ticks: 150
// Each entry of api/limits/nt-regis.limits.json is checked twice: `regis.limit.<entry>.at-limit` uses the bound
// exactly, and `regis.limit.<entry>.past-limit` goes one past it. The bounds that need many steps to fill (the drawings'
// contents, the staged bytes, the most drawings) are pages 2F1 and 2F2.
const g = nt.regis;

// ---------------------------------------------------------------- the bounds, from the card and section 10.6

/** Section 6.1 (DEC-7789 items 1 and 3): the screen is 960 by 540 pixels, x 0 to 959 and y 0 to 539. */
const SCREEN_WIDTH = 960;
const SCREEN_HEIGHT = 540;
/** Section 10.6, REGIS_COLOURS: the output map's locations (VT section 2.4, table 2-3). */
const REGIS_COLOURS = 16;
/** Section 10.6, DEFINABLE_LOCATIONS: the locations `define` allocates, 8 to 14 (section 6.3). */
const DEFINABLE_LOCATIONS = 7;
const FIRST_DEFINABLE_LOCATION = 8;
/** Section 10.6, MAX_COORDINATE: the largest absolute coordinate, signed 16 bits (section 6.6). */
const MAX_COORDINATE = 32767;
/** Section 10.6, MAX_DRAWING_DEPTH: a chain of parents at most this deep (section 6.4). */
const MAX_DRAWING_DEPTH = 1000;
/** Section 10.6, LAYERS: layers 0 to 3 (section 6.4). */
const LAYERS = 4;
const LAST_LAYER: RegisLayer = 3;
/** Section 10.6, MAX_FRAME_ENTRIES: the entries of a frame list, every two-byte frame number (section 6.4; DEC-8346). */
const MAX_FRAME_ENTRIES = 65536;
/** Section 10.6, MAX_PAINT_RATE: the fastest paint rate (section 6.4). */
const MAX_PAINT_RATE = 32767;
/** Section 10.6, MAX_WATCHED_PAINTINGS: drawings whose painting is watched at once (section 6.11). */
const MAX_WATCHED_PAINTINGS = 1024;
/** Section 10.6, MACROGRAPHS, MAX_MACROGRAPH_BYTES and MAX_MACROGRAPH_DEPTH (section 6.8; VT chapter 9). */
const MACROGRAPHS = 26;
const MAX_MACROGRAPH_BYTES = 1048576;
const MAX_MACROGRAPH_DEPTH = 16;
/** Section 10.6, MAX_POSITION_STACK and MAX_TEXT_STACK (section 6.5; VT sections 4.2 and 7.10). */
const MAX_POSITION_STACK = 16;
const MAX_TEXT_STACK = 1024;
/** Section 10.6, MAX_FILL_VERTICES: the vertices one fill keeps, NeoTeletext's receiver's (section 6.9). */
const MAX_FILL_VERTICES = 4096;
/** Section 10.6, MAX_STRING_BYTES: one quoted string after encoding (section 6.5; VT section 7.2). */
const MAX_STRING_BYTES = 1024;
/** Section 10.6, MAX_PATTERN_MULTIPLIER (section 6.5; VT section 3.2.3: "the maximum value is 16"). */
const MAX_PATTERN_MULTIPLIER = 16;
/** Section 10.6, MAX_CELL_SIDE: a character cell's side, 256 times a stored cell's ten rows (VT sections 7.5 and 7.6). */
const MAX_HEIGHT_MULTIPLIER = 256;
const STORED_CELL_ROWS = 10;
const MAX_CELL_SIDE = MAX_HEIGHT_MULTIPLIER * STORED_CELL_ROWS;
/** Section 10.6, MAX_POINTS: extents and pixel-vector digits of one raw fragment, the renderer's MAX_FILL_VERTICES (section 6.12 rule 7). */
const MAX_POINTS = MAX_FILL_VERTICES;
/** Section 10.6, MAX_COLOUR_NAME_BYTES: the name outputMap.define keeps, MAX_LABEL_BYTES by name (section 6.3). */
const MAX_COLOUR_NAME_BYTES = 255;
/** Section 10.6, MAX_TEXT_CHARS: typed text in the provided character sets, the engine's run of picture text (section 6.5). */
const MAX_TEXT_CHARS = 1000;
/** Section 10.6, MAX_ID_BYTES: a drawing's or macrograph's id (section 3.9). */
const MAX_ID_BYTES = 255;

conformance.equal("regis.limit.cell-side-derived", "RegisLimits.maxCellSide", "MAX_CELL_SIDE is the height multiplier's 256 times a stored cell's ten rows (the card)", MAX_CELL_SIDE, 2560);

/** Each card entry's member name. */
const limit = (entry: string): string => `RegisLimits.${entry}`;
const DRAWING = "Regis.drawing";
const BOUNDS = "Regis.bounds";
let made = 0;
/** Makes a drawing with these contents and attributes, given as data so that the host's own checks are what is tested. */
const draw = (contents: unknown, attributes: object = {}): unknown => conformance.call(g, "drawing", `limit-${made++}`, { ...attributes, contents });

// ---------------------------------------------------------------- the screen: width and height (section 6.1)

/** One pixel, V[], at the drawing's own origin (VT section 5.2): bounds then say exactly where it fell. */
const dot: RegisContents = [{ position: [[0, 0]] }, { vector: [[null, null]] }];
g.drawing("edge-right", { x: SCREEN_WIDTH - 1, y: 0, contents: dot });
g.drawing("past-right", { x: SCREEN_WIDTH, y: 0, contents: dot });
g.drawing("edge-bottom", { x: 0, y: SCREEN_HEIGHT - 1, contents: dot });
g.drawing("past-bottom", { x: 0, y: SCREEN_HEIGHT, contents: dot });

// ---------------------------------------------------------------- the output map (section 6.3)

const MAP_SET = "RegisOutputMap.set";
const MAP_GET = "RegisOutputMap.get";
const LAST_COLOUR = { h: 240, l: 60, s: 70 };
conformance.returns(`regis.limit.outputMapLocations.at-limit`, `${limit("outputMapLocations")},${MAP_SET},${MAP_GET}`, "set of the last location, REGIS_COLOURS - 1, is taken and get gives it back", () => {
  g.outputMap.set(REGIS_COLOURS - 1, LAST_COLOUR);
  return g.outputMap.get(REGIS_COLOURS - 1);
}, (colour) => colour.h === LAST_COLOUR.h && colour.l === LAST_COLOUR.l && colour.s === LAST_COLOUR.s);
conformance.throws(`regis.limit.outputMapLocations.past-limit`, `${limit("outputMapLocations")},${MAP_SET}`, "set of location REGIS_COLOURS is a RangeError naming REGIS_COLOURS", "RangeError", () => g.outputMap.set(REGIS_COLOURS, "R"), "REGIS_COLOURS");

const MAP_DEFINE = "RegisOutputMap.define";
const LONGEST_COLOUR_NAME = "n".repeat(MAX_COLOUR_NAME_BYTES);
{
  const given: number[] = [];
  let failed = "";
  try {
    // The first name is the longest a location keeps.
    for (let index = 0; index < DEFINABLE_LOCATIONS; index++) given.push(g.outputMap.define(index === 0 ? LONGEST_COLOUR_NAME : `limit-colour-${index}`, { h: index * 40, l: 50, s: 80 }));
  } catch (error) {
    failed = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  }
  const expected = Array.from({ length: DEFINABLE_LOCATIONS }, (_, index) => FIRST_DEFINABLE_LOCATION + index);
  conformance.equal(`regis.limit.definableLocations.at-limit`, `${limit("definableLocations")},${MAP_DEFINE}`, "DEFINABLE_LOCATIONS colours are defined, in locations 8 to 14", [failed, [...given].sort((a, b) => a - b)], ["", expected]);
  conformance.throws(`regis.limit.definableLocations.past-limit`, `${limit("definableLocations")},${MAP_DEFINE}`, "one more is a RangeError naming DEFINABLE_LOCATIONS", "RangeError", () => g.outputMap.define("limit-colour-past", "R"), "DEFINABLE_LOCATIONS");
  conformance.equal("regis.limit.definableLocations.past-unchanged", `${limit("definableLocations")},${MAP_GET}`, "the refused define left location 15 as set (section 6.3: 15 keeps its own)", g.outputMap.get(REGIS_COLOURS - 1), LAST_COLOUR);
}
conformance.returns(`regis.limit.maxColourNameBytes.at-limit`, `${limit("maxColourNameBytes")},${MAP_DEFINE}`, "a name of MAX_COLOUR_NAME_BYTES bytes is kept: defined again, it names its location", () => g.outputMap.define(LONGEST_COLOUR_NAME, "R"));
conformance.throws(`regis.limit.maxColourNameBytes.past-limit`, `${limit("maxColourNameBytes")},${MAP_DEFINE}`, "a name one byte longer is a RangeError naming MAX_COLOUR_NAME_BYTES", "RangeError", () => g.outputMap.define(`${LONGEST_COLOUR_NAME}n`, "R"), "MAX_COLOUR_NAME_BYTES");

// ---------------------------------------------------------------- coordinates, ids and attributes (sections 3.9, 6.4 and 6.6)

conformance.returns(`regis.limit.maxCoordinate.at-limit`, `${limit("maxCoordinate")},${DRAWING}`, "an absolute coordinate of MAX_COORDINATE", () => draw([{ position: [[MAX_COORDINATE, MAX_COORDINATE]] }]));
conformance.throws(`regis.limit.maxCoordinate.past-limit`, `${limit("maxCoordinate")},${DRAWING}`, "MAX_COORDINATE + 1 is a RangeError naming MAX_COORDINATE", "RangeError", () => draw([{ position: [[0, MAX_COORDINATE + 1]] }]), "MAX_COORDINATE");

conformance.returns(`regis.limit.maxIdBytes.at-limit`, `${limit("maxIdBytes")},${DRAWING}`, "an id of MAX_ID_BYTES bytes", () => g.drawing("j".repeat(MAX_ID_BYTES)));
conformance.throws(`regis.limit.maxIdBytes.past-limit`, `${limit("maxIdBytes")},${DRAWING}`, "an id one byte longer is a RangeError naming MAX_ID_BYTES", "RangeError", () => g.drawing("j".repeat(MAX_ID_BYTES + 1)), "MAX_ID_BYTES");

conformance.equal("regis.limit.layers-last", limit("layers"), "the last layer is LAYERS - 1 (section 6.4: 0 to 3)", LAST_LAYER, LAYERS - 1);
conformance.returns(`regis.limit.layers.at-limit`, `${limit("layers")},${DRAWING}`, "a drawing in the last layer, LAYERS - 1", () => g.drawing("top-layer", { layer: LAST_LAYER }));
conformance.throws(`regis.limit.layers.past-limit`, `${limit("layers")},${DRAWING}`, "layer LAYERS is a RangeError naming LAYERS", "RangeError", () => conformance.call(g, "drawing", "past-layer", { layer: LAYERS }), "LAYERS");
conformance.throws("regis.limit.layers.past-unchanged", `${limit("layers")},Regis.set`, "the refused drawing was not made: its id names nothing (section 3.8)", "TypeError", () => g.set("past-layer", { x: 1 }));

conformance.returns(`regis.limit.maxPaintRate.at-limit`, `${limit("maxPaintRate")},${DRAWING}`, "paintRate MAX_PAINT_RATE", () => g.drawing("fastest", { paintRate: MAX_PAINT_RATE, contents: dot }));
conformance.throws(`regis.limit.maxPaintRate.past-limit`, `${limit("maxPaintRate")},${DRAWING}`, "MAX_PAINT_RATE + 1 is a RangeError naming MAX_PAINT_RATE", "RangeError", () => g.drawing("too-fast", { paintRate: MAX_PAINT_RATE + 1 }), "MAX_PAINT_RATE");

g.drawing("frame", { shown: false, contents: dot });
const frameList = (entries: number): string[] => Array.from({ length: entries }, () => "frame");
// maxFrames, MAX_FRAME_ENTRIES (65,536 since DEC-8346) is informative on the card: one call carries at most
// MAX_HOST_BYTES (262,144) and each entry of a frame list takes at least four of them, so no list reaches it; a long
// list is taken and one past what a call carries is refused by MAX_HOST_BYTES.
const LONG_FRAME_LIST = 4096;
conformance.returns("regis.frames.long-list", `${DRAWING},Regis.animation,NtAnimateOperations.frame`, "a frame list of 4,096 entries, past the 256 of the one-byte frame numbers, and its last frame shown", () => {
  g.drawing("flip-book", { frames: frameList(LONG_FRAME_LIST) });
  g.animation.frame("flip-book", LONG_FRAME_LIST - 1);
});
conformance.throws("regis.frames.host-bytes-first", DRAWING, "a frame list of MAX_FRAME_ENTRIES + 1 entries is more than one call carries, a RangeError naming MAX_HOST_BYTES", "RangeError",
  () => g.drawing("too-many-frames", { frames: frameList(MAX_FRAME_ENTRIES + 1) }), "MAX_HOST_BYTES");

// ---------------------------------------------------------------- contents (sections 6.5 and 6.12)

const extents = (count: number): string => `P${"[+1]".repeat(count)}`;
conformance.returns(`regis.limit.maxPoints.at-limit`, `${limit("maxPoints")},${DRAWING}`, "a raw fragment of MAX_POINTS extents (section 6.12 rule 7)", () => draw([{ raw: extents(MAX_POINTS) }]));
conformance.throws(`regis.limit.maxPoints.past-limit`, `${limit("maxPoints")},${DRAWING}`, "one extent more is a RangeError naming MAX_POINTS", "RangeError", () => draw([{ raw: extents(MAX_POINTS + 1) }]), "MAX_POINTS");

// ReGIS text from the template: the string is quoted by the template and read by the renderer's reader (section 6.5).
const quoted = (bytes: number): RegisText => regis`P[10,10]T${"s".repeat(bytes)}`;
conformance.returns(`regis.limit.maxStringBytes.at-limit`, `${limit("maxStringBytes")},${DRAWING},global.regis`, "a quoted string of MAX_STRING_BYTES in ReGIS text", () => draw(quoted(MAX_STRING_BYTES)));
conformance.throws(`regis.limit.maxStringBytes.past-limit`, `${limit("maxStringBytes")},${DRAWING},global.regis`, "one byte more is a RangeError naming MAX_STRING_BYTES", "RangeError", () => draw(quoted(MAX_STRING_BYTES + 1)), "MAX_STRING_BYTES");

// Typed text in the provided character sets (a language named) is picture text, held to MAX_TEXT_CHARS (section 6.5).
const pictureText = (characters: number): unknown[] => [{ text: "a".repeat(characters), options: { language: "en" } }];
conformance.returns(`regis.limit.maxTextChars.at-limit`, `${limit("maxTextChars")},${DRAWING}`, "typed text of MAX_TEXT_CHARS characters in the provided sets", () => draw(pictureText(MAX_TEXT_CHARS)));
conformance.throws(`regis.limit.maxTextChars.past-limit`, `${limit("maxTextChars")},${DRAWING}`, "one character more is a RangeError naming MAX_TEXT_CHARS", "RangeError", () => draw(pictureText(MAX_TEXT_CHARS + 1)), "MAX_TEXT_CHARS");

const positionStack = (depth: number): unknown[] => [{ position: [...Array.from({ length: depth }, () => ({ begin: "bounded" })), ...Array.from({ length: depth }, () => ({ end: true }))] }];
conformance.returns(`regis.limit.maxPositionStack.at-limit`, `${limit("maxPositionStack")},${DRAWING}`, "the position stack MAX_POSITION_STACK deep", () => draw(positionStack(MAX_POSITION_STACK)));
conformance.throws(`regis.limit.maxPositionStack.past-limit`, `${limit("maxPositionStack")},${DRAWING}`, "one deeper is a RangeError naming MAX_POSITION_STACK", "RangeError", () => draw(positionStack(MAX_POSITION_STACK + 1)), "MAX_POSITION_STACK");

const textStack = (depth: number): unknown[] => [...Array.from({ length: depth }, () => ({ textControls: "save" })), ...Array.from({ length: depth }, () => ({ textControls: "restore" }))];
conformance.returns(`regis.limit.maxTextStack.at-limit`, `${limit("maxTextStack")},${DRAWING}`, "the text controls saved MAX_TEXT_STACK deep", () => draw(textStack(MAX_TEXT_STACK)));
conformance.throws(`regis.limit.maxTextStack.past-limit`, `${limit("maxTextStack")},${DRAWING}`, "one deeper is a RangeError naming MAX_TEXT_STACK", "RangeError", () => draw(textStack(MAX_TEXT_STACK + 1)), "MAX_TEXT_STACK");

conformance.returns(`regis.limit.maxPatternMultiplier.at-limit`, `${limit("maxPatternMultiplier")},${DRAWING}`, "pattern multiplication MAX_PATTERN_MULTIPLIER", () => draw([{ write: { patternMultiplication: MAX_PATTERN_MULTIPLIER } }]));
conformance.throws(`regis.limit.maxPatternMultiplier.past-limit`, `${limit("maxPatternMultiplier")},${DRAWING}`, "one more is a RangeError naming MAX_PATTERN_MULTIPLIER", "RangeError", () => draw([{ write: { patternMultiplication: MAX_PATTERN_MULTIPLIER + 1 } }]), "MAX_PATTERN_MULTIPLIER");

conformance.returns(`regis.limit.maxCellSide.at-limit`, `${limit("maxCellSide")},${DRAWING}`, "a display cell MAX_CELL_SIDE on each side", () => draw([{ textOptions: { displayCell: [MAX_CELL_SIDE, MAX_CELL_SIDE] } }]));
conformance.throws(`regis.limit.maxCellSide.past-limit`, `${limit("maxCellSide")},${DRAWING}`, "one pixel more is a RangeError naming MAX_CELL_SIDE", "RangeError", () => draw([{ textOptions: { displayCell: [MAX_CELL_SIDE, MAX_CELL_SIDE + 1] } }]), "MAX_CELL_SIDE");

// ---------------------------------------------------------------- macrographs (section 6.8)

const MACROGRAPH = "Regis.macrograph";
{
  const letters = new Set<string>();
  let failed = "";
  try {
    for (let index = 0; index < MACROGRAPHS; index++) letters.add(g.macrograph(`letter-${index}`, regis`V[]`).letter);
  } catch (error) {
    failed = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  }
  conformance.equal(`regis.limit.macrographs.at-limit`, `${limit("macrographs")},${MACROGRAPH},RegisMacrograph.letter`, "MACROGRAPHS macrographs take the letters A to Z", [failed, [...letters].sort().join("")], ["", "ABCDEFGHIJKLMNOPQRSTUVWXYZ"]);
  conformance.throws(`regis.limit.macrographs.past-limit`, `${limit("macrographs")},${MACROGRAPH}`, "one more is a RangeError naming MACROGRAPHS", "RangeError", () => g.macrograph("letter-past", regis`V[]`), "MACROGRAPHS");
  g.clearMacrograph();
}
{
  // The macrographs filled to MAX_MACROGRAPH_BYTES together (1 MiB since the renderer's DEC-8354): one call carries at
  // most MAX_HOST_BYTES and one step's output MAX_BATCH_BYTES (262,144 each), and the decoder holds a tab's script
  // output to MAX_SCRIPT_OUTPUT_BYTES_PER_SECOND (1 MiB), so the bodies are defined a third of a second apart, five of
  // BIG_BODY_BYTES and one of the bytes left, after the page's other macrographs are cleared, over about two seconds;
  // then the last body one byte longer is refused. Spaces are ReGIS's own separators (VT 1.3.1).
  const BODY = "V[]";
  const body = (bytes: number): RegisText => ({ regisText: BODY + " ".repeat(bytes - BODY.length) });
  const BIG_BODY_BYTES = 200_000;
  const BIG_BODIES = 5;
  const FILL_FROM_TICK = 10;
  const FILL_TICKS_APART = 20;
  const LAST_BYTES = MAX_MACROGRAPH_BYTES - BIG_BODIES * BIG_BODY_BYTES;
  const filled: string[] = [];
  for (let index = 0; index < BIG_BODIES; index++) {
    conformance.after(FILL_FROM_TICK + index * FILL_TICKS_APART, `regis.limit.maxMacrographBytes.fill-${index}`, () => {
      try {
        if (index === 0) g.clearMacrograph();
        g.macrograph(`bytes-${index}`, body(BIG_BODY_BYTES));
      } catch (error) {
        filled.push(error instanceof Error ? `${error.name}: ${error.message}` : String(error));
      }
    });
  }
  conformance.after(FILL_FROM_TICK + BIG_BODIES * FILL_TICKS_APART, "regis.limit.maxMacrographBytes.exact", () => {
    conformance.returns(`regis.limit.maxMacrographBytes.at-limit`, `${limit("maxMacrographBytes")},${MACROGRAPH},Budget.renderer,BudgetEntry.used`, "bodies of MAX_MACROGRAPH_BYTES together are taken, and the budget counts all of them", () => {
      g.macrograph("bytes-last", body(LAST_BYTES));
      return [filled, nt.budget().renderer["macrographBytes"]?.used];
    }, (result) => (result as [string[], number])[0].length === 0 && (result as [string[], number])[1] === MAX_MACROGRAPH_BYTES);
  });
  conformance.after(FILL_FROM_TICK + (BIG_BODIES + 1) * FILL_TICKS_APART, "regis.limit.maxMacrographBytes.past", () => {
    conformance.throws(`regis.limit.maxMacrographBytes.past-limit`, `${limit("maxMacrographBytes")},${MACROGRAPH}`, "the last body one byte longer is a RangeError naming MAX_MACROGRAPH_BYTES", "RangeError", () => g.macrograph("bytes-last", body(LAST_BYTES + 1)), "MAX_MACROGRAPH_BYTES");
    g.clearMacrograph();
  });
}
{
  // depth-0 draws; depth-k calls depth-(k-1); a drawing calling depth-(n-1) nests n calls (VT 9.1).
  g.macrograph("depth-0", regis`V[]`);
  for (let level = 1; level < MAX_MACROGRAPH_DEPTH; level++) g.macrograph(`depth-${level}`, [{ call: `depth-${level - 1}` }]);
  conformance.returns(`regis.limit.maxMacrographNesting.at-limit`, `${limit("maxMacrographNesting")},${MACROGRAPH},${DRAWING}`, "calls nested MAX_MACROGRAPH_DEPTH deep", () => draw([{ call: `depth-${MAX_MACROGRAPH_DEPTH - 1}` }]));
  let defineError = "";
  try {
    g.macrograph(`depth-${MAX_MACROGRAPH_DEPTH}`, [{ call: `depth-${MAX_MACROGRAPH_DEPTH - 1}` }]);
  } catch (error) {
    defineError = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  }
  const PAST = "one level deeper is a RangeError naming MAX_MACROGRAPH_DEPTH";
  if (defineError !== "") {
    conformance.ok(`regis.limit.maxMacrographNesting.past-limit`, `${limit("maxMacrographNesting")},${MACROGRAPH}`, `${PAST}: at its definition`, defineError.startsWith("RangeError: MAX_MACROGRAPH_DEPTH"), defineError);
  } else {
    conformance.throws(`regis.limit.maxMacrographNesting.past-limit`, `${limit("maxMacrographNesting")},${MACROGRAPH},${DRAWING}`, `${PAST}: where it is called`, "RangeError", () => draw([{ call: `depth-${MAX_MACROGRAPH_DEPTH}` }]), "MAX_MACROGRAPH_DEPTH");
  }
}

// ---------------------------------------------------------------- the next steps: fill, depth, painted, the screen's edges

// A fill whose last vertex alone reaches far below the rest: while it is kept, the filled area reaches it; past
// MAX_FILL_VERTICES the renderer keeps no more corners ("corners beyond the limit are ignored", the regis crate's
// machine/fill.rs), so the area stops where the kept corners do. A V step's far end is a vertex inside F (VT 11.1).
const FILL_LEFT = 100;
const FILL_TOP = 100;
const FILL_SIDE = 100;
/** The far vertex: three sides below the top, so a kept far vertex makes the area at least twice as tall. */
const FILL_FAR_Y = FILL_TOP + 3 * FILL_SIDE;
/** The vertices before the far one that are not the back-and-forth: the start's dot and two corners. */
const FILL_CORNERS = 3;
const fillOf = (vertices: number): RegisContents => {
  const zigzag = vertices - FILL_CORNERS - 1;
  const steps: RegisExtent[] = [[null, null], [FILL_LEFT + FILL_SIDE, FILL_TOP], [FILL_LEFT + FILL_SIDE, FILL_TOP + FILL_SIDE]];
  for (let index = 0; index < zigzag; index++) steps.push(index % 2 === 0 ? ["-1", "+0"] : ["+1", "+0"]);
  steps.push([FILL_LEFT, FILL_FAR_Y]);
  return [{ position: [[FILL_LEFT, FILL_TOP]] }, { fill: [{ vector: steps }] }];
};
conformance.after(1, "regis.limit.fill-step", () => {
  conformance.returns("regis.limit.maxFillVertices.made", `${limit("maxFillVertices")},${DRAWING}`, "fills of MAX_FILL_VERTICES and of one vertex more are taken (section 6.9)", () => {
    g.drawing("fill-at", { contents: fillOf(MAX_FILL_VERTICES) });
    g.drawing("fill-past", { contents: fillOf(MAX_FILL_VERTICES + 1) });
  });
});

conformance.after(2, "regis.limit.depth-step", () => {
  conformance.returns(`regis.limit.maxDepth.at-limit`, `${limit("maxDepth")},${DRAWING}`, "a chain of MAX_DRAWING_DEPTH drawings, each the parent of the next", () => {
    g.drawing("chain-0");
    for (let level = 1; level < MAX_DRAWING_DEPTH; level++) g.drawing(`chain-${level}`, { parent: `chain-${level - 1}` });
  });
  conformance.throws(`regis.limit.maxDepth.past-limit`, `${limit("maxDepth")},${DRAWING}`, "one more below it is a RangeError naming MAX_DRAWING_DEPTH", "RangeError", () => g.drawing(`chain-${MAX_DRAWING_DEPTH}`, { parent: `chain-${MAX_DRAWING_DEPTH - 1}` }), "MAX_DRAWING_DEPTH");
  conformance.throws("regis.limit.maxDepth.past-unchanged", `${limit("maxDepth")},Regis.set`, "the refused drawing was not made (section 3.8)", "TypeError", () => g.set(`chain-${MAX_DRAWING_DEPTH}`, { x: 1 }));
  conformance.after(1, "regis.limit.depth-removed", () => {
    g.remove("chain-0");
  });
});

conformance.after(4, "regis.limit.painted-step", () => {
  for (let index = 0; index <= MAX_WATCHED_PAINTINGS; index++) g.drawing(`watched-${index}`, { x: 10 * index, y: 500, contents: dot });
  conformance.returns(`regis.limit.maxWatchedPaintings.at-limit`, `${limit("maxWatchedPaintings")},Regis.on`, "painted watched on MAX_WATCHED_PAINTINGS drawings at once (section 6.11)", () => {
    for (let index = 0; index < MAX_WATCHED_PAINTINGS; index++) g.on("painted", `watched-${index}`, () => undefined);
  });
  conformance.throws(`regis.limit.maxWatchedPaintings.past-limit`, `${limit("maxWatchedPaintings")},Regis.on`, "one more is a RangeError naming MAX_WATCHED_PAINTINGS", "RangeError", () => g.on("painted", `watched-${MAX_WATCHED_PAINTINGS}`, () => undefined), "MAX_WATCHED_PAINTINGS");
  conformance.equal("regis.limit.maxWatchedPaintings.past-unchanged", `${limit("maxWatchedPaintings")},Budget.renderer,BudgetEntry.used`, "the budget still counts MAX_WATCHED_PAINTINGS watched (section 3.7)", nt.budget().renderer["watched"]?.used, MAX_WATCHED_PAINTINGS);
});

// The screen's edges and the fills, once their steps have committed.
conformance.after(6, "regis.limit.bounds-step", () => {
  const SCREEN = `${BOUNDS},RegisBox.x,RegisBox.y,RegisBox.width,RegisBox.height`;
  conformance.equal(`regis.limit.width.at-limit`, `${limit("width")},Regis.width,${SCREEN}`, "a pixel at x = width - 1 is on the screen, one pixel wide (section 6.1)", [g.width, g.bounds("edge-right")], [SCREEN_WIDTH, { x: SCREEN_WIDTH - 1, y: 0, width: 1, height: 1 }]);
  conformance.equal(`regis.limit.width.past-limit`, `${limit("width")},${BOUNDS}`, "a pixel at x = width is cut by the screen's edge: no rectangle on the screen (sections 6.1 and 6.13)", g.bounds("past-right"), null);
  conformance.equal(`regis.limit.height.at-limit`, `${limit("height")},Regis.height,${SCREEN}`, "a pixel at y = height - 1 is on the screen, one pixel high (section 6.1)", [g.height, g.bounds("edge-bottom")], [SCREEN_HEIGHT, { x: 0, y: SCREEN_HEIGHT - 1, width: 1, height: 1 }]);
  conformance.equal(`regis.limit.height.past-limit`, `${limit("height")},${BOUNDS}`, "a pixel at y = height is cut by the screen's edge: no rectangle on the screen (sections 6.1 and 6.13)", g.bounds("past-bottom"), null);

  const at = g.bounds("fill-at");
  const past = g.bounds("fill-past");
  conformance.ok(`regis.limit.maxFillVertices.at-limit`, `${limit("maxFillVertices")},${DRAWING},${SCREEN}`, "a fill of MAX_FILL_VERTICES keeps its last vertex: the area reaches down to it (section 6.9)", at !== null && at.y === FILL_TOP && at.y + at.height >= FILL_FAR_Y, at);
  conformance.ok(`regis.limit.maxFillVertices.past-limit`, `${limit("maxFillVertices")},${DRAWING},${SCREEN}`, "a fill of one vertex more keeps MAX_FILL_VERTICES: its last vertex is ignored, so the area ends at the kept corners (section 6.9; the renderer's machine/fill.rs)", past !== null && past.y === FILL_TOP && past.y + past.height <= FILL_TOP + FILL_SIDE + 1, past);
});
conformance.finish();
