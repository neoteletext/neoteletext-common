/*! nt { "api": 3, "renderer": "teletext" } */
// Teletext: the sixel bitmap, its rows, drawing, blit, text and present (script-api.md section 5.11; DEC-7245)
// Ticks: 60
const tt = nt.teletext;
const bitmap = tt.bitmap;
const plane = tt.page;
const limits = tt.limits;
/** Sixels a cell down (clause 15.6.1): bitmap y 0 is the top of row 1. */
const DOWN = 3;
/** The ends of the whole-number range: any coordinate is clipped (section 5.11; DEC-8338 withdrew `MAX_BITMAP_COORDINATE`). */
const LEAST_INT32 = -(2 ** 31);
const MOST_INT32 = 2 ** 31 - 1;
/** A rectangle's left edge far outside, from which the widest width still reaches across the bitmap. */
const FAR_LEFT = -1_000_000_000;
/** The bitmap's first owned row in this page, and the top sixel of it. */
const FIRST_OWNED = 20;
const TOP = (FIRST_OWNED - limits.firstRow) * DOWN;
/** A colour no sixel takes: entries 8 to 15 are neither 0 to 7 nor a defined 16 to 31 (section 5.11, "Colours"). */
const NOT_A_SIXEL_COLOUR = 8;
const refused = (run: () => void): boolean => {
  try {
    run();
  } catch (error) {
    return error instanceof RangeError || error instanceof TypeError;
  }
  return false;
};

// rows (section 5.11): while the bitmap owns a row, put, codes, blit and cell programs there are a TypeError.
conformance.returns("teletext.bitmap.rows", "TeletextBitmap.rows", "the bitmap takes rows 20 to 23", () => bitmap.rows(FIRST_OWNED, limits.lastRow));
conformance.throws("teletext.bitmap.owns.put", "TeletextBitmap.rows,TeletextPagePlane.put", "put on an owned row is a TypeError", "TypeError", () => plane.put(21, 0, "X"));
conformance.throws("teletext.bitmap.owns.codes", "TeletextBitmap.rows,TeletextPagePlane.codes", "codes on an owned row are a TypeError", "TypeError", () => plane.codes(22, 0, Uint8Array.of(0x41)));
conformance.throws("teletext.bitmap.owns.program", "TeletextBitmap.rows,TeletextCellProgram.fill", "a cell program on an owned row is a TypeError", "TypeError", () => plane.program().fill(FIRST_OWNED, 0, 1, 1, 0x41).commit());
conformance.returns("teletext.bitmap.owns.free-row", "TeletextBitmap.rows,TeletextPagePlane.put", "put on the row above the bitmap's is taken", () => plane.put(FIRST_OWNED - 1, 0, "X"));
conformance.throws("teletext.bitmap.rows.row-0", "TeletextBitmap.rows", "rows from row 0 are refused", "RangeError", () => bitmap.rows(0, 5));
conformance.throws("teletext.bitmap.rows.row-24", "TeletextBitmap.rows", "rows to row 24 are refused", "RangeError", () => bitmap.rows(FIRST_OWNED, limits.lastRow + 1));

// Drawing in the back buffer, which get reads (section 5.11).
bitmap.set(0, TOP, 3);
conformance.equal("teletext.bitmap.set", "TeletextBitmap.set,TeletextBitmap.get", "get reads what set wrote", bitmap.get(0, TOP), 3);
bitmap.clear(2);
conformance.equal("teletext.bitmap.clear.colour", "TeletextBitmap.clear,TeletextBitmap.get", "clear(colour) fills the buffer", [bitmap.get(0, TOP), bitmap.get(limits.bitmapWidth - 1, limits.bitmapHeight - 1)], [2, 2]);
bitmap.clear();
conformance.equal("teletext.bitmap.clear", "TeletextBitmap.clear,TeletextBitmap.get", "clear() fills with colour 0", bitmap.get(5, TOP + 1), 0);
bitmap.line(0, TOP, 3, TOP, 1);
conformance.equal("teletext.bitmap.line", "TeletextBitmap.line,TeletextBitmap.get", "a line includes both ends and nothing past them", [0, 1, 2, 3, 4].map((x) => bitmap.get(x, TOP)), [1, 1, 1, 1, 0]);
bitmap.rect(10, TOP, 2, 2, 4);
conformance.equal("teletext.bitmap.rect.fill", "TeletextBitmap.rect,TeletextBitmap.get", "a rectangle is filled by default", bitmap.get(11, TOP + 1), 4);
bitmap.rect(10, TOP, 3, 3, 5, { fill: false });
conformance.equal("teletext.bitmap.rect.outline", "TeletextBitmap.rect,TeletextBitmap.get", "fill false draws the outline alone", [bitmap.get(11, TOP + 1), bitmap.get(12, TOP + 2), bitmap.get(10, TOP)], [4, 5, 5]);
// Coordinates outside are clipped, whatever they are.
conformance.returns("teletext.bitmap.clip", "TeletextBitmap.set,TeletextBitmap.line", "drawing outside the bitmap is clipped, not refused", () => {
  bitmap.set(MOST_INT32, 0, 1);
  bitmap.set(LEAST_INT32, 0, 1);
  bitmap.line(-10, TOP + 5, limits.bitmapWidth + 10, TOP + 5, 6);
});
conformance.equal("teletext.bitmap.clip.line", "TeletextBitmap.line,TeletextBitmap.get", "the clipped line still draws across the bitmap", [bitmap.get(0, TOP + 5), bitmap.get(limits.bitmapWidth - 1, TOP + 5)], [6, 6]);
conformance.equal("teletext.bitmap.coordinate.any", "TeletextBitmap.line,TeletextBitmap.get", "a line between the ends of the whole-number range draws its part in the bitmap", (() => {
  bitmap.line(LEAST_INT32, TOP + 6, MOST_INT32, TOP + 6, 3);
  return [bitmap.get(0, TOP + 6), bitmap.get(limits.bitmapWidth - 1, TOP + 6)];
})(), [3, 3]);
conformance.equal("teletext.bitmap.coordinate.any-rect", "TeletextBitmap.rect,TeletextBitmap.get", "a rectangle from far outside is clipped, and one of negative width covers nothing", (() => {
  bitmap.rect(FAR_LEFT, TOP + 7, MOST_INT32, 1, 2);
  bitmap.rect(30, TOP + 8, -5, 1, 2);
  return [bitmap.get(0, TOP + 7), bitmap.get(limits.bitmapWidth - 1, TOP + 7), bitmap.get(29, TOP + 8), bitmap.get(30, TOP + 8)];
})(), [2, 2, 0, 0]);
// Colours (section 5.11): 0 to 7, or a defined entry 16 to 31.
const defined = tt.colourMap.define("sixel", "#f0f");
conformance.returns("teletext.bitmap.colour.defined", "TeletextBitmap.set", "a defined entry is a sixel's colour", () => bitmap.set(20, TOP, defined));
conformance.equal("teletext.bitmap.colour.defined.get", "TeletextBitmap.get", "get reads the defined entry back", bitmap.get(20, TOP), defined);
conformance.throws("teletext.bitmap.colour.8", "TeletextBitmap.set", "entry 8 is not a sixel's colour", "RangeError", () => bitmap.set(0, TOP, NOT_A_SIXEL_COLOUR));
conformance.throws("teletext.bitmap.colour.32", "TeletextBitmap.set", "entry 32 is not a colour", "RangeError", () => bitmap.set(0, TOP, limits.colourMapEntries));
conformance.throws("teletext.bitmap.wrong-type", "TeletextBitmap.set", "a string for x is a TypeError", "TypeError", () => conformance.call(bitmap, "set", "0", TOP, 1));

// blit (section 5.11): one byte a sixel; the transparent byte, 255 by default, leaves the sixel; the array is copied.
bitmap.set(31, TOP, 2);
const sixels = Uint8Array.of(6, 255);
bitmap.blit(30, TOP, 2, 1, sixels);
conformance.equal("teletext.bitmap.blit", "TeletextBitmap.blit,TeletextBitmap.get", "255 leaves its sixel as it was", [bitmap.get(30, TOP), bitmap.get(31, TOP)], [6, 2]);
sixels[0] = 7;
conformance.equal("teletext.bitmap.blit.copied", "TeletextBitmap.blit,TeletextBitmap.get", "changing the array after blit changes nothing", bitmap.get(30, TOP), 6);
bitmap.blit(30, TOP, 2, 1, Uint8Array.of(6, 1), { transparent: 6 });
conformance.equal("teletext.bitmap.blit.transparent", "TeletextBitmap.blit,TeletextBitmap.get", "a transparent byte of 6 leaves the 6 and writes the 1", [bitmap.get(30, TOP), bitmap.get(31, TOP)], [6, 1]);
conformance.ok("teletext.bitmap.blit.length", "TeletextBitmap.blit", "a blit of fewer bytes than width x height is refused (the error's class is not stated)", refused(() => bitmap.blit(30, TOP, 2, 2, Uint8Array.of(1, 1))));

// text (section 5.11): foreground and background alone; any other member is a TypeError.
// Colours by entry here, and by name in a check of their own: section 5's units let a colour be CLUT 0's name.
/** CLUT 0's yellow and blue, entries 3 and 4 (Table 30; section 5, "Units"). */
const YELLOW = 3;
const BLUE = 4;
conformance.returns("teletext.bitmap.text", "TeletextBitmap.text", "text on an owned row is taken", () => bitmap.text(21, 2, "HI", { foreground: YELLOW, background: BLUE }));
conformance.returns("teletext.bitmap.text.colour-name", "TeletextBitmap.text", "its colours may be CLUT 0's names (TeletextColour; section 5, \"Units\")", () => bitmap.text(22, 2, "HI", { foreground: "yellow", background: "blue" }));
conformance.throws("teletext.bitmap.text.ink", "TeletextBitmap.text", "ink, version 2's name, is a TypeError", "TypeError", () => conformance.call(bitmap, "text", 21, 10, "HI", { ink: "yellow" }));

// present (section 5.11): only what changed; cells and lossy.
const first = conformance.returns("teletext.bitmap.present", "TeletextBitmap.present,TeletextPresented.cells,TeletextPresented.lossy", "present reports whole numbers of cells and lossy cells", () => bitmap.present(), (shown) => Number.isInteger(shown.cells) && Number.isInteger(shown.lossy) && shown.cells > 0);
void first;
conformance.equal("teletext.bitmap.present.same", "TeletextBitmap.present,TeletextPresented.cells", "a present with nothing drawn since changes no cell", bitmap.present().cells, 0);
// Rule 1: a cell shows two colours; a sixel of a third is drawn in another, and lossy counts the cell.
bitmap.clear();
bitmap.set(0, TOP, 1);
bitmap.set(1, TOP, 2);
bitmap.set(0, TOP + 1, 3);
conformance.ok("teletext.bitmap.present.lossy", "TeletextBitmap.present,TeletextPresented.lossy", "a cell of four colours is lossy", bitmap.present().lossy >= 1);
bitmap.clear();
conformance.equal("teletext.bitmap.present.exact", "TeletextBitmap.present,TeletextPresented.lossy", "a buffer of one colour is drawn exactly", bitmap.present().lossy, 0);
conformance.finish();
