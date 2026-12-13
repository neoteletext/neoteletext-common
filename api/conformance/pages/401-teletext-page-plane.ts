/*! nt { "api": 3, "renderer": "teletext" } */
// Teletext: the Level 1 page plane, put's column rules, codes, blit, at, clear, scroll and settings (script-api.md section 5.1)
// Ticks: 60
const plane = nt.teletext.page;
const limits = nt.teletext.limits;
/** Space, 2/0 (clause 12.2): what clear and scroll leave. */
const SPACE = 0x20;
/** Table 26's spacing attributes, by their codes. */
const ALPHA_RED = 0x01;
const ALPHA_GREEN = 0x02;
const ALPHA_YELLOW = 0x03;
const ALPHA_BLUE = 0x04;
const ALPHA_WHITE = 0x07;
const FLASH = 0x08;
const STEADY = 0x09;
const END_BOX = 0x0a;
const START_BOX = 0x0b;
const NORMAL_SIZE = 0x0c;
const DOUBLE_HEIGHT = 0x0d;
const DOUBLE_WIDTH = 0x0e;
const MOSAIC_CYAN = 0x16;
const CONCEAL = 0x18;
const SEPARATED = 0x1a;
const BLACK_BACKGROUND = 0x1c;
const NEW_BACKGROUND = 0x1d;
const HOLD_MOSAICS = 0x1e;
/** The rows of the plane, 1 to 23, and its columns, 0 to 39 (section 5, "Units"). */
const PLANE_CELLS = (limits.lastRow - limits.firstRow + 1) * limits.columns;
/** A character no teletext set holds (section 5.8). */
const UNSHOWN = "一";

const cells = (row: number, column: number, count: number): number[] => Array.from({ length: count }, (_, index) => plane.at(row, column + index));
const code = (text: string): number => text.charCodeAt(0);

// ---- put (section 5.1): attributes before the column, in the fixed order, each its own cell.
conformance.returns("teletext.put.plain", "TeletextPagePlane.put", "put with no style writes the text alone and returns its cells", () => plane.put(1, 0, "HELLO"), (written) => written === 5);
conformance.equal("teletext.put.plain.cells", "TeletextPagePlane.put,TeletextPagePlane.at", "the text's codes are in the plane from the column", cells(1, 0, 6), [...[..."HELLO"].map(code), SPACE]);
conformance.returns("teletext.put.foreground", "TeletextPagePlane.put", "a foreground takes one cell before the column (rule 1, order 7)", () => plane.put(2, 1, "X", { foreground: "red" }), (written) => written === 2);
conformance.equal("teletext.put.foreground.cells", "TeletextPagePlane.put,TeletextPagePlane.at", "Alpha Red (0/1) then the text", cells(2, 0, 2), [ALPHA_RED, code("X")]);
conformance.returns("teletext.put.again", "TeletextPagePlane.put", "the same text put again finds its own attribute in the cell (rule 3)", () => plane.put(2, 1, "X", { foreground: "red" }), (written) => written === 2);
// Rule 3: fewer cells before the column than attributes, or a cell holding something else, is TELETEXT_ATTRIBUTE_CELL.
conformance.throws("teletext.put.no-room", "TeletextPagePlane.put", "an attribute with no cell before column 0 is refused", "RangeError", () => plane.put(3, 0, "X", { foreground: "red" }), "TELETEXT_ATTRIBUTE_CELL");
conformance.equal("teletext.put.no-room.unchanged", "TeletextPagePlane.put,TeletextPagePlane.at", "a refused put writes nothing", plane.at(3, 0), SPACE);
plane.put(4, 5, "AAAA");
conformance.throws("teletext.put.occupied", "TeletextPagePlane.put", "an attribute cell holding a character is refused", "RangeError", () => plane.put(4, 6, "B", { foreground: "red" }), "TELETEXT_ATTRIBUTE_CELL");
conformance.equal("teletext.put.occupied.unchanged", "TeletextPagePlane.put,TeletextPagePlane.at", "the refused put left the row as it was", cells(4, 5, 4), [..."AAAA"].map(code));
conformance.returns("teletext.put.background", "TeletextPagePlane.put", "a background colour takes two cells and the foreground a third", () => plane.put(5, 3, "Y", { background: "blue", foreground: "yellow" }), (written) => written === 4);
conformance.equal("teletext.put.background.cells", "TeletextPagePlane.put,TeletextPagePlane.at", "Alpha Blue, New Background, Alpha Yellow, then the text (rule 1, orders 1 and 7)", cells(5, 0, 4), [ALPHA_BLUE, NEW_BACKGROUND, ALPHA_YELLOW, code("Y")]);
plane.put(6, 3, "W", { background: "blue" });
conformance.equal("teletext.put.background.foreground-again", "TeletextPagePlane.put,TeletextPagePlane.at", "with no foreground, the one in force where the attributes begin (white) is written again", cells(6, 0, 4), [ALPHA_BLUE, NEW_BACKGROUND, ALPHA_WHITE, code("W")]);
plane.put(6, 10, "Z", { background: "black" });
conformance.equal("teletext.put.black-background", "TeletextPagePlane.put,TeletextPagePlane.at", "a black background is Black Background (1/12) alone", cells(6, 9, 2), [BLACK_BACKGROUND, code("Z")]);
conformance.returns("teletext.put.order", "TeletextPagePlane.put", "box, size, flash, foreground and conceal take six cells", () => plane.put(7, 10, "Q", { box: true, size: "double-height", flash: true, foreground: "green", conceal: true }), (written) => written === 7);
conformance.equal("teletext.put.order.cells", "TeletextPagePlane.put,TeletextPagePlane.at", "Start Box twice, Double Height, Flash, Alpha Green, Conceal last, then the text", cells(7, 4, 7), [START_BOX, START_BOX, DOUBLE_HEIGHT, FLASH, ALPHA_GREEN, CONCEAL, code("Q")]);
plane.put(10, 5, "M", { size: "normal", flash: false, mosaic: "separated", holdMosaics: true, foreground: "cyan" });
conformance.equal("teletext.put.mosaic.cells", "TeletextPagePlane.put,TeletextPagePlane.at", "Normal Size, Steady, Separated Mosaics, Hold Mosaics, Mosaic Cyan, then the code", cells(10, 0, 6), [NORMAL_SIZE, STEADY, SEPARATED, HOLD_MOSAICS, MOSAIC_CYAN, code("M")]);
plane.put(11, 2, "B", { box: false });
conformance.equal("teletext.put.end-box", "TeletextPagePlane.put,TeletextPagePlane.at", "box false is End Box twice (rule 6)", cells(11, 0, 3), [END_BOX, END_BOX, code("B")]);
// Rule 5: double width writes each character followed by a space.
conformance.returns("teletext.put.double-width", "TeletextPagePlane.put", "double width takes twice the text's length and its attribute", () => plane.put(9, 1, "AB", { size: "double-width" }), (written) => written === 5);
conformance.equal("teletext.put.double-width.cells", "TeletextPagePlane.put,TeletextPagePlane.at", "Double Width, then each character followed by a space", cells(9, 0, 5), [DOUBLE_WIDTH, code("A"), SPACE, code("B"), SPACE]);
// Rule 5: double height starts on rows 1 to DOUBLE_HEIGHT_LAST_ROW.
conformance.returns("teletext.put.double-height.last", "TeletextPagePlane.put", "double height on DOUBLE_HEIGHT_LAST_ROW is taken", () => plane.put(limits.doubleHeightLastRow, 1, "D", { size: "double-height" }));
conformance.throws("teletext.put.double-height.past", "TeletextPagePlane.put", "double height on the row after DOUBLE_HEIGHT_LAST_ROW is refused", "RangeError", () => plane.put(limits.doubleHeightLastRow + 1, 1, "D", { size: "double-height" }), "DOUBLE_HEIGHT_LAST_ROW");
// Section 5, "Units": rows 1 to 23 and columns 0 to 39; rows 0 and 24 are the receiver's.
conformance.returns("teletext.put.last-row", "TeletextPagePlane.put", "row 23 is the plane's last", () => plane.put(limits.lastRow, 0, "E"), (written) => written === 1);
conformance.returns("teletext.put.last-column", "TeletextPagePlane.put", "column 39 is the plane's last", () => plane.put(12, limits.columns - 1, "F"), (written) => written === 1);
conformance.throws("teletext.put.row-0", "TeletextPagePlane.put", "row 0 is the receiver's header", "RangeError", () => plane.put(0, 0, "X"));
conformance.throws("teletext.put.row-24", "TeletextPagePlane.put", "row 24 is the receiver's navigation row", "RangeError", () => plane.put(limits.lastRow + 1, 0, "X"));
conformance.throws("teletext.put.column-40", "TeletextPagePlane.put", "column 40 is past the row", "RangeError", () => plane.put(12, limits.columns, "X"));
conformance.throws("teletext.put.column-negative", "TeletextPagePlane.put", "column -1 is before the row", "RangeError", () => plane.put(12, -1, "X"));
conformance.throws("teletext.put.text-bound", "TeletextPagePlane.put", "a text of MAX_TEXT_CHARS + 1 characters is refused", "RangeError", () => plane.put(13, 0, "A".repeat(limits.maxTextChars + 1)), "MAX_TEXT_CHARS");
conformance.throws("teletext.put.unshown", "TeletextPagePlane.put", "a character the sets cannot show is a TypeError (section 5.8)", "TypeError", () => plane.put(13, 0, `A${UNSHOWN}`));
conformance.equal("teletext.put.unshown.unchanged", "TeletextPagePlane.put,TeletextPagePlane.at", "the refused text wrote nothing", plane.at(13, 0), SPACE);
conformance.throws("teletext.put.wrong-type", "TeletextPagePlane.put", "a number for the text is a TypeError", "TypeError", () => conformance.call(plane, "put", 13, 0, 42));
// Section 5, "Units": a spacing attribute names only CLUT 0's eight colours.
conformance.throws("teletext.put.foreground-8", "TeletextPagePlane.put", "foreground 8 is past CLUT 0's eight", "RangeError", () => conformance.call(plane, "put", 13, 1, "X", { foreground: 8 }));
conformance.throws("teletext.put.foreground-name", "TeletextPagePlane.put", "a colour name not of the eight is a TypeError", "TypeError", () => conformance.call(plane, "put", 13, 1, "X", { foreground: "orange" }));

// ---- codes and at (section 5.1).
plane.codes(14, 0, Uint8Array.of(0x41, 0x42));
conformance.equal("teletext.codes", "TeletextPagePlane.codes,TeletextPagePlane.at", "codes writes along the row", cells(14, 0, 2), [0x41, 0x42]);
conformance.returns("teletext.codes.last-column", "TeletextPagePlane.codes", "a run ending in column 39 is taken", () => plane.codes(14, limits.columns - 2, Uint8Array.of(0x43, 0x7f)));
conformance.equal("teletext.codes.last-column.cells", "TeletextPagePlane.codes,TeletextPagePlane.at", "0x7F, the last seven-bit code, is written", cells(14, limits.columns - 2, 2), [0x43, 0x7f]);
conformance.throws("teletext.codes.past-column", "TeletextPagePlane.codes", "a run past column 39 is refused", "RangeError", () => plane.codes(14, limits.columns - 1, Uint8Array.of(0x41, 0x42)), "COLUMNS");
conformance.throws("teletext.codes.eight-bit", "TeletextPagePlane.codes", "a code above 0x7F is refused", "RangeError", () => plane.codes(14, 5, Uint8Array.of(0x80)), "MAX_ROW_CODE");
conformance.throws("teletext.codes.wrong-type", "TeletextPagePlane.codes", "an Array for the codes is a TypeError", "TypeError", () => conformance.call(plane, "codes", 14, 5, [0x41]));
conformance.throws("teletext.codes.row-24", "TeletextPagePlane.codes", "row 24 is refused", "RangeError", () => plane.codes(limits.lastRow + 1, 0, Uint8Array.of(0x41)));
conformance.throws("teletext.at.row-0", "TeletextPagePlane.at", "at row 0 is refused", "RangeError", () => plane.at(0, 0));
conformance.throws("teletext.at.column-40", "TeletextPagePlane.at", "at column 40 is refused", "RangeError", () => plane.at(1, limits.columns));

// ---- scroll (section 5.1): rows move inside the band; vacated rows are spaces.
plane.clear(15, 17);
plane.put(15, 0, "A");
plane.put(16, 0, "B");
plane.put(17, 0, "C");
plane.scroll(15, 17, -1);
conformance.equal("teletext.scroll.up", "TeletextPagePlane.scroll,TeletextPagePlane.at", "a scroll of -1 moves the band up and leaves its last row spaces", [plane.at(15, 0), plane.at(16, 0), plane.at(17, 0)], [code("B"), code("C"), SPACE]);
plane.scroll(15, 17, 1);
conformance.equal("teletext.scroll.down", "TeletextPagePlane.scroll,TeletextPagePlane.at", "a scroll of 1 moves the band down and leaves its first row spaces", [plane.at(15, 0), plane.at(16, 0), plane.at(17, 0)], [SPACE, code("B"), code("C")]);
conformance.throws("teletext.scroll.row-0", "TeletextPagePlane.scroll", "a band from row 0 is refused", "RangeError", () => plane.scroll(0, 3, 1));
conformance.throws("teletext.scroll.row-24", "TeletextPagePlane.scroll", "a band to row 24 is refused", "RangeError", () => plane.scroll(20, limits.lastRow + 1, 1));

// ---- blit (section 5.1): exactly 23 x 40 codes, row by row; the array is copied.
const image = Uint8Array.from({ length: PLANE_CELLS }, (_, index) => SPACE + (index % 0x5f));
plane.blit(image);
conformance.equal("teletext.blit", "TeletextPagePlane.blit,TeletextPagePlane.at", "blit writes rows 1 to 23 row by row", [plane.at(1, 0), plane.at(2, 0), plane.at(limits.lastRow, limits.columns - 1)], [image[0], image[limits.columns], image[PLANE_CELLS - 1]]);
image[0] = 0x41;
conformance.equal("teletext.blit.copied", "TeletextPagePlane.blit,TeletextPagePlane.at", "changing the array after blit changes nothing", plane.at(1, 0), SPACE);
const refused = (run: () => void): boolean => {
  try {
    run();
  } catch (error) {
    return error instanceof RangeError || error instanceof TypeError;
  }
  return false;
};
conformance.ok("teletext.blit.short", "TeletextPagePlane.blit", "a blit one code short of 23 x 40 is refused (the error's class is not stated)", refused(() => plane.blit(new Uint8Array(PLANE_CELLS - 1))));
conformance.ok("teletext.blit.long", "TeletextPagePlane.blit", "a blit one code past 23 x 40 is refused", refused(() => plane.blit(new Uint8Array(PLANE_CELLS + 1))));
conformance.equal("teletext.blit.refused.unchanged", "TeletextPagePlane.blit,TeletextPagePlane.at", "a refused blit wrote nothing", plane.at(1, 1), image[1]);

// ---- clear (section 5.1): spaces, rows 1 to 23 when left out.
plane.clear(5, 5);
conformance.equal("teletext.clear.band", "TeletextPagePlane.clear,TeletextPagePlane.at", "clear(5, 5) clears row 5 alone", [plane.at(4, 0), plane.at(5, 0), plane.at(5, limits.columns - 1), plane.at(6, 0)], [image[3 * limits.columns], SPACE, SPACE, image[5 * limits.columns]]);
plane.clear();
conformance.equal("teletext.clear.all", "TeletextPagePlane.clear,TeletextPagePlane.at", "clear() clears rows 1 to 23", [plane.at(1, 0), plane.at(12, 20), plane.at(limits.lastRow, limits.columns - 1)], [SPACE, SPACE, SPACE]);
conformance.throws("teletext.clear.row-0", "TeletextPagePlane.clear", "clear from row 0 is refused", "RangeError", () => plane.clear(0));
conformance.throws("teletext.clear.row-24", "TeletextPagePlane.clear", "clear to row 24 is refused", "RangeError", () => plane.clear(1, limits.lastRow + 1));

// ---- settings (section 5.1, the X/28/0 Format 1 table; sections 5.5 and 5.6).
conformance.returns(
  "teletext.settings",
  "TeletextPagePlane.settings",
  "every field of X/28/0 Format 1 is taken",
  () =>
    plane.settings({
      defaultScreenColour: "blue",
      defaultRowColour: 16,
      blackBackgroundColourSubstitution: true,
      colourTableRemapping: { foregroundClut: 2, backgroundClut: 3 },
      sidePanels: { leftSidePanel: true, rightSidePanel: false, sidePanelStatusFlag: "levels-2.5-and-3.5", numberOfColumnsInSidePanels: 15 },
    }),
);
conformance.returns("teletext.settings.empty", "TeletextPagePlane.settings", "a field left out keeps its value: no field at all is taken", () => plane.settings({}));
conformance.throws("teletext.settings.remapping", "TeletextPagePlane.settings", "a re-mapping pair not of Table 4's eight is a value the standard does not allow", "TypeError", () => conformance.call(plane, "settings", { colourTableRemapping: { foregroundClut: 1, backgroundClut: 0 } }));
conformance.throws("teletext.settings.side-panel-columns", "TeletextPagePlane.settings", "a left panel of 16 columns is past 0 to 15", "RangeError", () => plane.settings({ sidePanels: { leftSidePanel: true, rightSidePanel: true, sidePanelStatusFlag: "level-3.5-only", numberOfColumnsInSidePanels: 16 } }));
conformance.throws("teletext.settings.colour-32", "TeletextPagePlane.settings", "colour 32 is past the Colour Map's 0 to 31", "RangeError", () => plane.settings({ defaultRowColour: 32 }));
conformance.throws("teletext.settings.unknown", "TeletextPagePlane.settings", "a field X/28/0 does not have is an unknown name", "TypeError", () => conformance.call(plane, "settings", { pageColour: 1 }));
conformance.finish();
