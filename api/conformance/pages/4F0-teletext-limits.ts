/*! nt { "api": 3, "renderer": "teletext" } */
// Teletext: every TeletextLimits entry a script reaches, used at its bound and one past it (script-api.md sections 5 and 10.6; DEC-8112 item 3)
// Ticks: 90
// Each bound is taken from the limits card api/limits/nt-teletext.limits.json and section 10.6 as a named constant,
// derived where the card derives it, and the derivations are checked against what nt.teletext.limits reports. The work
// is paced across steps (conformance.after) so that no one step holds more than one phase's output. Two entries are
// not here, as no script can reach them: objectBodyTriplets (an object page's definition area, which only the
// channel's object pages fill) and graphicsCheckUnits (how often the host reads its clock inside a call, which no
// script can observe); the card marks them informative with that reason (DEC-8343).
const tt = nt.teletext;
const plane = tt.page;
const en = tt.enhancement;
const bitmap = tt.bitmap;

// ---- The bounds, from the card and section 10.6.
/** `firstRow`: row 0 is the receiver's header (EN 300 706 clause 9.3; section 5, "Units"). */
const FIRST_ROW = 1;
/** `lastRow`: row 24 is the receiver's navigation row (clause 9.3; `PACKET_LAST_TEXT_ROW`). */
const LAST_ROW = 23;
/** `columns`: columns 0 to 39 of a row (clause 12.2). */
const COLUMNS = 40;
/**
 * `doubleHeightLastRow`, `DOUBLE_HEIGHT_LAST_ROW`: double height takes each character's cell and the cell below it
 * (section 5.1 rule 5; Table 26), so it starts at the latest on the row before the last.
 */
const DOUBLE_HEIGHT_LAST_ROW = LAST_ROW - 1;
/** Triplets a packet X/26 carries (clause 12.3.1). */
const TRIPLETS_PER_PACKET = 13;
/** Packets X/26 a page carries: designation codes 0 to 15 (clause 9.4.1). */
const DESIGNATION_CODES = 16;
/** `localEnhancementTriplets`, `LOCAL_TRIPLETS` (section 5.3): 16 packets of 13 triplets, 208. */
const LOCAL_TRIPLETS = DESIGNATION_CODES * TRIPLETS_PER_PACKET;
/** `level15Triplets` (section 5.3): some Level 1.5 decoders read designation codes 0 to 14 only (clause 10.1), 195. */
const LEVEL15_PACKETS = DESIGNATION_CODES - 1;
const LEVEL15_TRIPLETS = LEVEL15_PACKETS * TRIPLETS_PER_PACKET;
/** `objectInvocationsPerType`, `OBJECT_INVOCATIONS_PER_TYPE`: invocations of one type a display page (Annex A.8 item 1). */
const OBJECT_INVOCATIONS_PER_TYPE = 127;
/** `objectNumberBits`: N8 to N0 of an object number (Table 28), so 0 to 511. */
const OBJECT_NUMBER_BITS = 9;
const OBJECT_NUMBERS = 2 ** OBJECT_NUMBER_BITS;
/** `sidePanelColumns`: both side panels together, the left panel's width and 16 minus it (Table 4; clause 12.5.3). */
const SIDE_PANEL_COLUMNS = 16;
/** The Colour Map's four CLUTs of eight entries (Table 30). */
const CLUTS = 4;
const CLUT_ENTRIES = 8;
/** `colourMapEntries`: CLUTs 0 to 3 of eight, 32 (clause 12.4, Table 30). */
const COLOUR_MAP_ENTRIES = CLUTS * CLUT_ENTRIES;
/** `definableColours`, `TELETEXT_DEFINABLE_COLOURS`: CLUTs 2 and 3, the entries define allocates at Level 2.5 (clause 12.4). */
const DEFINABLE_CLUTS = 2;
const TELETEXT_DEFINABLE_COLOURS = DEFINABLE_CLUTS * CLUT_ENTRIES;
/** The first definable entry, CLUT 2 entry 0 (Table 30: CLUT n entry m is 8n + m). */
const FIRST_DEFINABLE = (CLUTS - DEFINABLE_CLUTS) * CLUT_ENTRIES;
/** `maxSprites`, `MAX_SPRITES`: Annex A.8's invocations of one object type a page (section 5.7; DEC-8009 item 3). */
const MAX_SPRITES = OBJECT_INVOCATIONS_PER_TYPE;
/**
 * `maxPooledFrames`, `MAX_POOLED_FRAMES`: the engine's frame pool of a sub-page, the most one SPRITES record carries in
 * a record frame's 8,184 bytes, 6 fixed bytes, 11 a sprite and 2 a frame (section 5.7; ANIM-7; DEC-8017, DEC-8346).
 */
const RECORD_BODY_BYTES = 8184;
const RECORD_FIXED_BYTES = 6;
const SPRITE_FIXED_BYTES = 11;
const FRAME_BYTES = 2;
const MAX_POOLED_FRAMES = Math.floor((RECORD_BODY_BYTES - RECORD_FIXED_BYTES - SPRITE_FIXED_BYTES) / FRAME_BYTES);
/** `maxObjectFrames`, `MAX_OBJECT_FRAMES`: the whole frame pool, which one record's one sprite carries (ANIM-7; DEC-8346 item 3). */
const MAX_OBJECT_FRAMES = MAX_POOLED_FRAMES;
/** `maxControls`, `MAX_CONTROLS`: the engine's `neoteletext_core::controls::MAX_CONTROLS` (section 5.7). */
const MAX_CONTROLS = 202;
/** `maxTextChars`, `MAX_TEXT_CHARS`: one text a script gives (section 10.6). */
const MAX_TEXT_CHARS = 1000;
/** Sixels a cell across and down (clause 15.6.1; section 5.11). */
const SIXELS_ACROSS = 2;
const SIXELS_DOWN = 3;
/** The plane's rows, 1 to 23 (section 5, "Units"). */
const PLANE_ROWS = LAST_ROW - FIRST_ROW + 1;
/** `bitmapWidth`, `BITMAP_WIDTH`: two sixels a cell over 40 columns, 80 (section 5.11; DEC-7245). */
const BITMAP_WIDTH = COLUMNS * SIXELS_ACROSS;
/** `bitmapHeight`, `BITMAP_HEIGHT`: three sixels a cell over rows 1 to 23, 69 (section 5.11; DEC-7245). */
const BITMAP_HEIGHT = PLANE_ROWS * SIXELS_DOWN;
/** `MAX_HOST_BYTES`: one host call's payload (section 10.6). */
const MAX_HOST_BYTES = 262_144;
/** `maxProgramWords`, `MAX_PROGRAM_WORDS`: what one payload carries, four bytes a word (sections 5.9 and 10.6; DEC-8338). */
const MAX_PROGRAM_WORDS = MAX_HOST_BYTES / 4;
/**
 * `maxSurfaces`, `MAX_SURFACES`: what the plane holds (section 5.10; DEC-8338): surfaces never meet and the smallest
 * owns two cells, its cell and the attribute cell before it.
 */
const LEAST_SURFACE_CELLS = 2;
const MAX_SURFACES = (PLANE_ROWS * COLUMNS) / LEAST_SURFACE_CELLS;
/** `maxIdBytes`, `MAX_ID_BYTES`: bytes of an id (section 3.9; section 10.6). */
const MAX_ID_BYTES = 255;

// Every derivation agrees with the card's figure as the host reports it.
const reported = tt.limits;
conformance.equal(
  "teletext.limit.derived",
  "TeletextLimits.doubleHeightLastRow,TeletextLimits.localEnhancementTriplets,TeletextLimits.level15Triplets,TeletextLimits.colourMapEntries,TeletextLimits.definableColours,TeletextLimits.maxSprites,TeletextLimits.maxObjectFrames,TeletextLimits.bitmapWidth,TeletextLimits.bitmapHeight,TeletextLimits.maxProgramWords,TeletextLimits.maxSurfaces",
  "the bounds this page derives agree with the card's figures",
  [DOUBLE_HEIGHT_LAST_ROW, LOCAL_TRIPLETS, LEVEL15_TRIPLETS, COLOUR_MAP_ENTRIES, TELETEXT_DEFINABLE_COLOURS, MAX_SPRITES, MAX_OBJECT_FRAMES, BITMAP_WIDTH, BITMAP_HEIGHT, MAX_PROGRAM_WORDS, MAX_SURFACES],
  [reported.doubleHeightLastRow, reported.localEnhancementTriplets, reported.level15Triplets, reported.colourMapEntries, reported.definableColours, reported.maxSprites, reported.maxObjectFrames, reported.bitmapWidth, reported.bitmapHeight, reported.maxProgramWords, reported.maxSurfaces],
);

/** Space, 2/0 (clause 12.2): what clear leaves. */
const SPACE = 0x20;
/** CLUT 0's red, entry 1 (Table 30). */
const RED = 1;
const code = (text: string): number => text.charCodeAt(0);
const used = (): number => en.cost().used;
const colourTriplets = (count: number): TeletextTriplet[] => Array.from({ length: count }, (_, index): TeletextTriplet => ({ function: "foregroundColour", column: index % COLUMNS, colour: RED }));
const letter: TeletextPassiveObjectTriplet = { function: "g0Character", column: 0, code: 0x41 };
/**
 * The Termination Marker the host writes after the local enhancement data (section 5.2; clause 13.1), which `used`
 * counts (section 5.3): data that was empty gains it with its first triplet.
 */
const DATA_MARKER = 1;

// ---- Step 0: the plane's rows and columns, double height, a text's length, the Colour Map, object numbers, side panels.
plane.clear();
conformance.returns("teletext.limit.firstRow.at-limit", "TeletextLimits.firstRow,TeletextPagePlane.put,TeletextPagePlane.at", "put on row 1, the first row a script writes, is taken and lands there", () => plane.put(FIRST_ROW, 0, "A"), (written) => written === 1 && plane.at(FIRST_ROW, 0) === code("A"));
conformance.throws("teletext.limit.firstRow.past-limit", "TeletextLimits.firstRow,TeletextPagePlane.put", "put on row 0, the receiver's header, is refused", "RangeError", () => plane.put(FIRST_ROW - 1, 0, "X"));
conformance.returns("teletext.limit.lastRow.at-limit", "TeletextLimits.lastRow,TeletextPagePlane.put,TeletextPagePlane.at", "put on row 23, the last row a script writes, is taken and lands there", () => plane.put(LAST_ROW, 0, "E"), (written) => written === 1 && plane.at(LAST_ROW, 0) === code("E"));
conformance.throws("teletext.limit.lastRow.past-limit", "TeletextLimits.lastRow,TeletextPagePlane.put", "put on row 24, the receiver's navigation row, is refused", "RangeError", () => plane.put(LAST_ROW + 1, 0, "X"));

/** A row of its own for the column bound. */
const COLUMN_ROW = 3;
conformance.returns("teletext.limit.columns.at-limit", "TeletextLimits.columns,TeletextPagePlane.codes,TeletextPagePlane.at", "a code in column 39, the last of 40, is taken and lands there", () => plane.codes(COLUMN_ROW, COLUMNS - 1, Uint8Array.of(code("C"))), () => plane.at(COLUMN_ROW, COLUMNS - 1) === code("C"));
conformance.throws("teletext.limit.columns.past-limit", "TeletextLimits.columns,TeletextPagePlane.codes", "a run of two codes from column 39 would pass column 39: RangeError COLUMNS (section 5.1)", "RangeError", () => plane.codes(COLUMN_ROW, COLUMNS - 1, Uint8Array.of(code("D"), code("F"))), "COLUMNS");
conformance.equal("teletext.limit.columns.past-limit.unchanged", "TeletextLimits.columns,TeletextPagePlane.codes,TeletextPagePlane.at", "the refused run wrote nothing: column 39 still holds its code", plane.at(COLUMN_ROW, COLUMNS - 1), code("C"));

/** A column with free cells before it, away from the row bounds' letters in column 0. */
const DOUBLE_COLUMN = 10;
conformance.returns("teletext.limit.doubleHeightLastRow.at-limit", "TeletextLimits.doubleHeightLastRow,TeletextPagePlane.put,TeletextPagePlane.at", "double height on row 22 is taken: Double Height then the character", () => plane.put(DOUBLE_HEIGHT_LAST_ROW, DOUBLE_COLUMN, "D", { size: "double-height" }), (written) => written === 2 && plane.at(DOUBLE_HEIGHT_LAST_ROW, DOUBLE_COLUMN) === code("D"));
conformance.throws("teletext.limit.doubleHeightLastRow.past-limit", "TeletextLimits.doubleHeightLastRow,TeletextPagePlane.put", "double height on row 23, whose lower half has no row, is refused", "RangeError", () => plane.put(DOUBLE_HEIGHT_LAST_ROW + 1, DOUBLE_COLUMN, "D", { size: "double-height" }), "DOUBLE_HEIGHT_LAST_ROW");
conformance.equal("teletext.limit.doubleHeightLastRow.past-limit.unchanged", "TeletextLimits.doubleHeightLastRow,TeletextPagePlane.put,TeletextPagePlane.at", "the refused put wrote neither its attribute nor its character", [plane.at(DOUBLE_HEIGHT_LAST_ROW + 1, DOUBLE_COLUMN - 1), plane.at(DOUBLE_HEIGHT_LAST_ROW + 1, DOUBLE_COLUMN)], [SPACE, SPACE]);

conformance.returns("teletext.limit.maxTextChars.at-limit", "TeletextLimits.maxTextChars,Teletext.measure", "a text of MAX_TEXT_CHARS characters is measured", () => tt.measure("A".repeat(MAX_TEXT_CHARS)), (cells) => cells === MAX_TEXT_CHARS);
conformance.throws("teletext.limit.maxTextChars.past-limit", "TeletextLimits.maxTextChars,Teletext.measure", "a text of MAX_TEXT_CHARS + 1 characters is refused", "RangeError", () => tt.measure("A".repeat(MAX_TEXT_CHARS + 1)), "MAX_TEXT_CHARS");

// TELETEXT_DEFINABLE_COLOURS (section 5.6): sixteen definitions take entries 16 to 31; the seventeenth is refused.
const defined: number[] = [];
conformance.returns(
  "teletext.limit.definableColours.at-limit",
  "TeletextLimits.definableColours,TeletextColourMap.define",
  "TELETEXT_DEFINABLE_COLOURS definitions are taken, entries 16 to 31 in turn",
  () => {
    for (let index = 0; index < TELETEXT_DEFINABLE_COLOURS; index += 1) defined.push(tt.colourMap.define(`limit-${index}`, "#f80"));
  },
  () => JSON.stringify(defined) === JSON.stringify(Array.from({ length: TELETEXT_DEFINABLE_COLOURS }, (_, index) => FIRST_DEFINABLE + index)),
);
conformance.throws("teletext.limit.definableColours.past-limit", "TeletextLimits.definableColours,TeletextColourMap.define", "a seventeenth definition at Level 2.5 is refused", "RangeError", () => tt.colourMap.define("one-too-many", "#0f0"), "TELETEXT_DEFINABLE_COLOURS");
// The Colour Map's entries 0 to 31 (Table 30): entry 31 is the last.
conformance.returns("teletext.limit.colourMapEntries.at-limit", "TeletextLimits.colourMapEntries,TeletextColourMap.set", "entry 31, the last of 32, is redefined", () => tt.colourMap.set(COLOUR_MAP_ENTRIES - 1, "#00f"));
conformance.throws("teletext.limit.colourMapEntries.past-limit", "TeletextLimits.colourMapEntries,TeletextColourMap.set", "entry 32 is past the Colour Map's 32", "RangeError", () => tt.colourMap.set(COLOUR_MAP_ENTRIES, "#000"), "COLOUR_MAP_ENTRIES");

// Object numbers (Table 28): 0 to 511 in nine bits.
let before = used();
conformance.returns("teletext.limit.objectNumberBits.at-limit", "TeletextLimits.objectNumberBits,TeletextEnhancement.program", "a public object number 511, all nine bits set, is taken: its two triplets and the data's Termination Marker", () => en.program([{ function: "setActivePosition", row: 5, column: 0 }, { function: "passiveObjectInvocation", object: { source: "public", objectNumber: OBJECT_NUMBERS - 1 } }]), (count) => count === 2 && used() - before === count + DATA_MARKER);
before = used();
conformance.throws("teletext.limit.objectNumberBits.past-limit", "TeletextLimits.objectNumberBits,TeletextEnhancement.program", "object number 512 needs a tenth bit and is refused", "RangeError", () => en.program([{ function: "setActivePosition", row: 6, column: 0 }, { function: "passiveObjectInvocation", object: { source: "global", objectNumber: OBJECT_NUMBERS } }]), "OBJECT_NUMBER_BITS");
conformance.equal("teletext.limit.objectNumberBits.past-limit.unchanged", "TeletextLimits.objectNumberBits,TeletextEnhancement.program,TeletextTripletCost.used", "the refused program appended nothing", used(), before);
en.clear();

// Side panels (section 5.5): the left panel's width is 0 to 15 and the right's 16 minus it; with one panel 0 is 16.
conformance.returns(
  "teletext.limit.sidePanelColumns.at-limit",
  "TeletextLimits.sidePanelColumns,TeletextPagePlane.settings",
  "a left panel of 15 columns beside a right panel of 1, the 16 together, is taken; so is one panel of all 16",
  () => {
    plane.settings({ sidePanels: { leftSidePanel: true, rightSidePanel: true, sidePanelStatusFlag: "levels-2.5-and-3.5", numberOfColumnsInSidePanels: SIDE_PANEL_COLUMNS - 1 } });
    plane.settings({ sidePanels: { leftSidePanel: true, rightSidePanel: false, sidePanelStatusFlag: "levels-2.5-and-3.5", numberOfColumnsInSidePanels: 0 } });
  },
);
conformance.throws("teletext.limit.sidePanelColumns.past-limit", "TeletextLimits.sidePanelColumns,TeletextPagePlane.settings", "a left panel of 16 columns would leave the right panel none of the 16: Table 4's four bits refuse it", "RangeError", () => plane.settings({ sidePanels: { leftSidePanel: true, rightSidePanel: true, sidePanelStatusFlag: "levels-2.5-and-3.5", numberOfColumnsInSidePanels: SIDE_PANEL_COLUMNS } }));
plane.settings({ sidePanels: { leftSidePanel: false, rightSidePanel: false, sidePanelStatusFlag: "level-3.5-only", numberOfColumnsInSidePanels: 0 } });

// ---- Step 2: cell programs (section 5.9).
/** Bytes a program word carries (section 5.9, "Encoding": four to a word). */
const BYTES_PER_WORD = 4;
/** A CODES sub-operation's words: its number, row, column, rows, columns, the byte count, then the bytes. */
const CODES_HEAD_WORDS = 1 + 4 + 1;
const codesWords = (cells: number): number => CODES_HEAD_WORDS + Math.ceil(cells / BYTES_PER_WORD);
const PLANE_CELLS = PLANE_ROWS * COLUMNS;
const WHOLE_PLANE_WORDS = codesWords(PLANE_CELLS);
/** A rectangle of the plane whose CODES takes exactly `words` words, if one exists. */
const rectangleOf = (words: number): { rows: number; columns: number } | undefined => {
  for (let rows = 1; rows <= PLANE_ROWS; rows += 1) {
    for (let columns = 1; columns <= COLUMNS; columns += 1) if (codesWords(rows * columns) === words) return { rows, columns };
  }
  return undefined;
};
/**
 * A program of exactly `words` words: whole-plane CODES while they leave room for a last CODES, then that last CODES
 * sized to make up the rest. Throws as the builder does when a sub-operation would pass the bound.
 */
const programOfWords = (words: number, fill: number): TeletextCellProgram => {
  const smallest = codesWords(1);
  const wholes = Math.floor((words - smallest) / WHOLE_PLANE_WORDS);
  const rest = rectangleOf(words - wholes * WHOLE_PLANE_WORDS);
  if (rest === undefined) throw new Error(`no rectangle makes up ${words - wholes * WHOLE_PLANE_WORDS} words`);
  const program = plane.program();
  const whole = new Uint8Array(PLANE_CELLS).fill(fill);
  for (let index = 0; index < wholes; index += 1) program.codes(FIRST_ROW, 0, PLANE_ROWS, COLUMNS, whole);
  return program.codes(FIRST_ROW, 0, rest.rows, rest.columns, new Uint8Array(rest.rows * rest.columns).fill(fill));
};
/** A FILL's words: its number, a rectangle and a code (section 5.9). */
const FILL_WORDS = 6;
conformance.after(2, "teletext.limit.programs", () => {
  conformance.returns("teletext.limit.maxProgramWords.at-limit", "TeletextLimits.maxProgramWords,TeletextCellProgram.codes,TeletextCellProgram.commit", "a cell program of exactly MAX_PROGRAM_WORDS words is taken and applied", () => programOfWords(MAX_PROGRAM_WORDS, code("w")).commit(), () => plane.at(FIRST_ROW, 0) === code("w") && plane.at(LAST_ROW, COLUMNS - 1) === code("w"));
  conformance.throws("teletext.limit.maxProgramWords.past-limit", "TeletextLimits.maxProgramWords,TeletextCellProgram.codes,TeletextCellProgram.commit", "a cell program of MAX_PROGRAM_WORDS + 1 words is refused", "RangeError", () => programOfWords(MAX_PROGRAM_WORDS + 1 - FILL_WORDS, code("x")).fill(FIRST_ROW, 0, 1, 1, code("x")).commit(), "MAX_PROGRAM_WORDS");
  conformance.equal("teletext.limit.maxProgramWords.past-limit.unchanged", "TeletextLimits.maxProgramWords,TeletextCellProgram.commit,TeletextPagePlane.at", "the refused program wrote nothing", [plane.at(FIRST_ROW, 0), plane.at(LAST_ROW, COLUMNS - 1)], [code("w"), code("w")]);
});

// ---- Step 4: mosaic surfaces (section 5.10).
const FIRST_SURFACE_ROW = 12;
/**
 * The column the refused surface asks for, its attribute cell the one before: with the plane full, that cell is a
 * blank surface's own, a space.
 */
const PAST_SURFACE_COLUMN = 10;
conformance.after(4, "teletext.limit.surfaces", () => {
  plane.clear();
  const made: TeletextMosaicSurface[] = [];
  conformance.returns(
    "teletext.limit.maxSurfaces.at-limit",
    "TeletextLimits.maxSurfaces,Teletext.mosaic",
    "MAX_SURFACES surfaces fill the plane: one cell each, the attribute cell before it its Mosaic colour",
    () => {
      for (let row = FIRST_ROW; row <= LAST_ROW; row += 1) {
        for (let column = 1; column < COLUMNS; column += LEAST_SURFACE_CELLS) made.push(tt.mosaic(row, column, 1, 1, { foreground: "red" }));
      }
    },
    () => made.length === MAX_SURFACES,
  );
  conformance.throws("teletext.limit.maxSurfaces.past-limit", "TeletextLimits.maxSurfaces,Teletext.mosaic", "one surface more is refused", "RangeError", () => tt.mosaic(FIRST_SURFACE_ROW, PAST_SURFACE_COLUMN, 1, 1, { foreground: "red" }), "MAX_SURFACES");
  conformance.equal("teletext.limit.maxSurfaces.past-limit.unchanged", "TeletextLimits.maxSurfaces,Teletext.mosaic,TeletextPagePlane.at", "the refused surface wrote no Mosaic colour in its attribute cell", plane.at(FIRST_SURFACE_ROW, PAST_SURFACE_COLUMN - 1), SPACE);
  for (const surface of made) surface.remove();
});

// ---- Step 6: the local enhancement data (sections 5.2 to 5.4), with no Local Object defined until the invocations.
conformance.after(6, "teletext.limit.enhancement", () => {
  en.clear();
  // level15Triplets is a guide the report gives, not a bound the host enforces (section 5.3): at 195 the data fills
  // the 15 packets every Level 1.5 decoder reads; one more is taken and fills a 16th. A first triplet brings the data's
  // Termination Marker, so that the fills below are counted from `used` as it stands.
  en.program(colourTriplets(1));
  conformance.returns("teletext.limit.level15Triplets.at-limit", "TeletextLimits.level15Triplets,TeletextEnhancement.program,TeletextTripletCost.used,TeletextTripletCost.packets", "data of 195 triplets fills 15 packets X/26, designation codes 0 to 14", () => en.program(colourTriplets(LEVEL15_TRIPLETS - used())), () => used() === LEVEL15_TRIPLETS && en.cost().packets === LEVEL15_PACKETS);
  conformance.returns("teletext.limit.level15Triplets.past-limit", "TeletextLimits.level15Triplets,TeletextEnhancement.program,TeletextTripletCost.used,TeletextTripletCost.packets", "one triplet more is taken, not refused, and the report shows a 16th packet", () => en.program(colourTriplets(1)), (count) => count === 1 && used() === LEVEL15_TRIPLETS + 1 && en.cost().packets === LEVEL15_PACKETS + 1);
  // LOCAL_TRIPLETS (section 5.3): the page reaches 208 exactly, its data filling every triplet, where no Local Object
  // follows, without the Termination Marker (EN 300 706 Annex A.3; DEC-8349); one more is refused and changes nothing.
  conformance.returns("teletext.limit.localEnhancementTriplets.at-limit", "TeletextLimits.localEnhancementTriplets,TeletextEnhancement.program,TeletextTripletCost.used", "a program whose data fills the page's LOCAL_TRIPLETS is taken", () => en.program(colourTriplets(LOCAL_TRIPLETS - used() + 1)), () => used() === LOCAL_TRIPLETS && en.cost().limit === LOCAL_TRIPLETS);
  conformance.throws("teletext.limit.localEnhancementTriplets.past-limit", "TeletextLimits.localEnhancementTriplets,TeletextEnhancement.program", "one triplet more is refused", "RangeError", () => en.program(colourTriplets(1)), "LOCAL_TRIPLETS");
  conformance.equal("teletext.limit.localEnhancementTriplets.past-limit.unchanged", "TeletextLimits.localEnhancementTriplets,TeletextEnhancement.program,TeletextTripletCost.used", "the refused program appended nothing", used(), LOCAL_TRIPLETS);
  en.clear();

  // OBJECT_INVOCATIONS_PER_TYPE (section 5.4; Annex A.8 item 1): at most 127 invocations of each type reach one display
  // page. Section 5.2 refuses none past it and section 5.7 says the engine enforces it, drawing the first 127; the
  // host takes the 128th, which the standalone runner cannot show is not drawn.
  tt.defineObject("invoked", { type: "passive", triplets: [letter] });
  const invocation: TeletextTriplet = { function: "passiveObjectInvocation", object: { source: "local", id: "invoked" } };
  const invocations = (): number | undefined => en.cost().byFunction["passiveObjectInvocation"];
  conformance.returns("teletext.limit.objectInvocationsPerType.at-limit", "TeletextLimits.objectInvocationsPerType,TeletextEnhancement.program,TeletextTripletCost.byFunction", "127 Passive Object invocations in the local enhancement data are taken", () => en.program([{ function: "setActivePosition", row: 2, column: 0 }, ...Array.from({ length: OBJECT_INVOCATIONS_PER_TYPE }, () => invocation)]), (count) => count === OBJECT_INVOCATIONS_PER_TYPE + 1 && invocations() === OBJECT_INVOCATIONS_PER_TYPE);
  conformance.returns("teletext.limit.objectInvocationsPerType.past-limit", "TeletextLimits.objectInvocationsPerType,TeletextEnhancement.program,TeletextTripletCost.byFunction", "a 128th is taken by the host, which leaves the bound to the engine (sections 5.2 and 5.7)", () => en.program([invocation]), (count) => count === 1 && invocations() === OBJECT_INVOCATIONS_PER_TYPE + 1);
  en.clear();
  tt.removeObject("invoked");
});

// ---- Step 8: sprites (section 5.7).
const sprite = (row: number, className: string, frames: number): TeletextSprite => ({ frames: Array.from({ length: frames }, () => "ship"), row, column: 5, rows: 1, columns: 1, detectable: false, class: className });
conformance.after(8, "teletext.limit.sprites", () => {
  tt.defineObject("ship", { type: "passive", triplets: [letter] });
  conformance.returns("teletext.limit.maxObjectFrames.at-limit", "TeletextLimits.maxObjectFrames,Teletext.sprite,NtAnimateOperations.frame", "a sprite of MAX_OBJECT_FRAMES frames is taken, and its last frame shown", () => {
    tt.sprite("framed", sprite(5, "framed", MAX_OBJECT_FRAMES));
    tt.animation.frame("framed", MAX_OBJECT_FRAMES - 1);
  });
  conformance.throws("teletext.limit.maxObjectFrames.past-limit", "TeletextLimits.maxObjectFrames,Teletext.sprite", "MAX_OBJECT_FRAMES + 1 frames are refused", "RangeError", () => tt.sprite("framed", sprite(5, "refused", MAX_OBJECT_FRAMES + 1)), "MAX_OBJECT_FRAMES");
  conformance.equal("teletext.limit.maxObjectFrames.past-limit.unchanged", "TeletextLimits.maxObjectFrames,Teletext.sprite,Teletext.remove", "the refused sprite did not replace the one of that id: it keeps its class", tt.remove(".framed"), 1);

  const ids = Array.from({ length: MAX_SPRITES }, (_, index) => `full-${index}`);
  conformance.returns("teletext.limit.maxSprites.at-limit", "TeletextLimits.maxSprites,Teletext.sprite", "MAX_SPRITES sprites are taken", () => {
    for (const id of ids) tt.sprite(id, sprite(5, "full", 1));
  });
  conformance.throws("teletext.limit.maxSprites.past-limit", "TeletextLimits.maxSprites,Teletext.sprite", "one sprite more is refused", "RangeError", () => tt.sprite("one-more", sprite(6, "full", 1)), "MAX_SPRITES");
  conformance.equal("teletext.limit.maxSprites.past-limit.unchanged", "TeletextLimits.maxSprites,Teletext.sprite,Teletext.remove", "the refused sprite took no place: removing the class removes MAX_SPRITES", tt.remove(".full"), MAX_SPRITES);
});

// ---- Step 9: the frame pool and ids (section 5.7, 3.9). Sprites of MAX_OBJECT_FRAMES frames fill the pool, and a last
// sprite the frames left; a frame more is refused at the call.
// One sprite may hold the whole pool (DEC-8346 item 3), so the pool is filled by one sprite of all but one frame and a
// last sprite of one.
const FULL_SPRITES = 1;
const LEFT_FRAMES = MAX_POOLED_FRAMES - FULL_SPRITES * (MAX_OBJECT_FRAMES - 1);
conformance.after(9, "teletext.limit.pool", () => {
  conformance.returns("teletext.limit.maxPooledFrames.at-limit", "TeletextLimits.maxPooledFrames,Teletext.sprite", "sprites holding MAX_POOLED_FRAMES frames together are taken", () => {
    for (let index = 0; index < FULL_SPRITES; index += 1) tt.sprite(`pool-${index}`, sprite(5, "pool", MAX_OBJECT_FRAMES - 1));
    tt.sprite("pool-last", sprite(5, "pool", LEFT_FRAMES));
  });
  conformance.throws("teletext.limit.maxPooledFrames.past-limit", "TeletextLimits.maxPooledFrames,Teletext.sprite", "one sprite of one frame more is refused", "RangeError", () => tt.sprite("pool-more", sprite(6, "pool", 1)), "MAX_POOLED_FRAMES");
  conformance.throws("teletext.limit.maxPooledFrames.past-limit.set", "TeletextLimits.maxPooledFrames,Teletext.set", "a set that gives a sprite one frame more is refused", "RangeError", () => tt.set("pool-last", { frames: Array.from({ length: LEFT_FRAMES + 1 }, () => "ship") }), "MAX_POOLED_FRAMES");
  conformance.equal("teletext.limit.maxPooledFrames.past-limit.unchanged", "TeletextLimits.maxPooledFrames,Teletext.sprite,Teletext.remove", "the refused sprite took no place", tt.remove(".pool"), FULL_SPRITES + 1);
  const longest = "i".repeat(MAX_ID_BYTES);
  conformance.returns("teletext.limit.maxIdBytes.at-limit", "TeletextLimits.maxIdBytes,Teletext.sprite", "an id of MAX_ID_BYTES bytes is taken", () => tt.sprite(longest, sprite(5, "named", 1)));
  conformance.throws("teletext.limit.maxIdBytes.past-limit", "TeletextLimits.maxIdBytes,Teletext.sprite", "an id of MAX_ID_BYTES + 1 bytes is refused", "RangeError", () => tt.sprite(`${longest}i`, sprite(5, "named", 1)), "MAX_ID_BYTES");
  conformance.equal("teletext.limit.maxIdBytes.past-limit.unchanged", "TeletextLimits.maxIdBytes,Teletext.sprite,Teletext.remove", "the refused id made no sprite", tt.remove(".named"), 1);
});

// ---- Step 10: controls (section 5.7): MAX_CONTROLS (202) is every control the 208 local triplets can declare beside
// the Set Active Position triplet each row of controls takes, forty controls of one column a row (the engine's
// DEC-8349): so the Local Object of the earlier steps is removed first, and the controls fill rows 2 to 7 from the left.
const CONTROLS_A_ROW = 40;
const CONTROL_COLUMNS = 1;
const FIRST_CONTROL_ROW = 2;
conformance.after(10, "teletext.limit.controls", () => {
  tt.removeObject("ship");
  conformance.returns("teletext.limit.maxControls.at-limit", "TeletextLimits.maxControls,Teletext.control", "MAX_CONTROLS controls are taken", () => {
    for (let index = 0; index < MAX_CONTROLS; index += 1) tt.control(`control-${index}`, FIRST_CONTROL_ROW + Math.floor(index / CONTROLS_A_ROW), index % CONTROLS_A_ROW, CONTROL_COLUMNS, { class: "limit" });
  });
  conformance.throws("teletext.limit.maxControls.past-limit", "TeletextLimits.maxControls,Teletext.control", "one control more is refused", "RangeError",
    () => tt.control("one-more", FIRST_CONTROL_ROW + Math.floor(MAX_CONTROLS / CONTROLS_A_ROW), MAX_CONTROLS % CONTROLS_A_ROW, CONTROL_COLUMNS, { class: "limit" }), "MAX_CONTROLS");
  conformance.equal("teletext.limit.maxControls.past-limit.unchanged", "TeletextLimits.maxControls,Teletext.control,Teletext.remove", "the refused control took no place: removing the class removes MAX_CONTROLS", tt.remove(".limit"), MAX_CONTROLS);
});

// ---- Step 12: the sixel bitmap (section 5.11). Coordinates outside are clipped, so a sixel past the last column or
// row is drawn nowhere and present changes no cell.
/** The bitmap's first owned row here, and its top sixel. */
const BITMAP_FIRST_ROW = 20;
const TOP = (BITMAP_FIRST_ROW - FIRST_ROW) * SIXELS_DOWN;
conformance.after(12, "teletext.limit.bitmap", () => {
  bitmap.rows(BITMAP_FIRST_ROW, LAST_ROW);
  bitmap.clear();
  bitmap.present();
  conformance.returns("teletext.limit.bitmapWidth.at-limit", "TeletextLimits.bitmapWidth,TeletextBitmap.set,TeletextBitmap.get,TeletextBitmap.present", "a sixel at x 79, the last of 80, is drawn and shown", () => {
    bitmap.set(BITMAP_WIDTH - 1, TOP, RED);
    return bitmap.present();
  }, (shown) => bitmap.get(BITMAP_WIDTH - 1, TOP) === RED && shown.cells > 0);
  conformance.returns("teletext.limit.bitmapWidth.past-limit", "TeletextLimits.bitmapWidth,TeletextBitmap.set,TeletextBitmap.present", "a sixel at x 80 is clipped, not refused: present changes no cell", () => {
    bitmap.set(BITMAP_WIDTH, TOP + 1, RED);
    return bitmap.present();
  }, (shown) => shown.cells === 0);
  conformance.returns("teletext.limit.bitmapHeight.at-limit", "TeletextLimits.bitmapHeight,TeletextBitmap.set,TeletextBitmap.get,TeletextBitmap.present", "a sixel at y 68, the last of 69, is drawn and shown", () => {
    bitmap.set(0, BITMAP_HEIGHT - 1, RED);
    return bitmap.present();
  }, (shown) => bitmap.get(0, BITMAP_HEIGHT - 1) === RED && shown.cells > 0);
  conformance.returns("teletext.limit.bitmapHeight.past-limit", "TeletextLimits.bitmapHeight,TeletextBitmap.set,TeletextBitmap.present", "a sixel at y 69 is clipped, not refused: present changes no cell", () => {
    bitmap.set(1, BITMAP_HEIGHT, RED);
    return bitmap.present();
  }, (shown) => shown.cells === 0);
});
conformance.finish();
