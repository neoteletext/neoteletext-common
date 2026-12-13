/*! nt { "api": 3, "renderer": "naplps" } */
// NAPLPS: the display area, the text grid's cells and measure (script-api.md sections 7.1, 7.5 and 7.10)
// Ticks: 60
const n = nt.naplps;
/** The raster's dots across and down (section 7.1, DEC-7715 item 4). */
const DOTS_ACROSS = 960;
const DOTS_DOWN = 540;
/** The text grid: 80 columns by 27 rows, each cell 12 by 20 dots (section 7.5, DEC-7716 item 4). */
const GRID_COLUMNS = 80;
const GRID_ROWS = 27;
const CELL_DOTS = 12;
const CELL_LINES = 20;
/** TEXT's default character field, [1/40, 5/128] of the unit screen (section 7.4, TEXT). */
const FIELD_WIDTH = 1 / 40;
const FIELD_HEIGHT = 5 / 128;
/** How near two computed fractions must be to count as one. */
const EPSILON = 1e-9;
const near = (a: number, b: number): boolean => Math.abs(a - b) < EPSILON;

// Section 7.1: "nt.naplps.displayArea is { width: 1, height: 0.5625 }", 540 / 960.
conformance.equal("naplps.display.area", "Naplps.displayArea,Naplps.displayArea.width,Naplps.displayArea.height", "the display area is the unit screen's width and 540/960 of it up", n.displayArea, { width: 1, height: 0.5625 });
conformance.equal("naplps.display.area-raster", "Naplps.displayArea.height", "the display area's height is the raster's lines over its dots across", n.displayArea.height, DOTS_DOWN / DOTS_ACROSS);

// Section 7.5: cell(row, column) is the cell's lower-left corner and size, 12/960 by 20/960, row 0 at the top.
const cellAt = (row: number, column: number): NaplpsBounds => ({
  x: (column * CELL_DOTS) / DOTS_ACROSS,
  y: (DOTS_DOWN - (row + 1) * CELL_LINES) / DOTS_ACROSS,
  width: CELL_DOTS / DOTS_ACROSS,
  height: CELL_LINES / DOTS_ACROSS,
});
conformance.equal("naplps.cell.first", "Naplps.cell,NaplpsBounds.x,NaplpsBounds.y,NaplpsBounds.width,NaplpsBounds.height", "cell(0, 0) is the top-left cell, its lower-left corner and size", n.cell(0, 0), cellAt(0, 0));
conformance.equal("naplps.cell.last", "Naplps.cell,NaplpsBounds.x,NaplpsBounds.y", "cell(26, 79) is the bottom-right cell, its lower edge at y 0", n.cell(GRID_ROWS - 1, GRID_COLUMNS - 1), cellAt(GRID_ROWS - 1, GRID_COLUMNS - 1));
conformance.ok("naplps.cell.bottom-edge", "Naplps.cell,NaplpsBounds.y", "the bottom row's cells stand on y 0", n.cell(GRID_ROWS - 1, 0).y === 0, n.cell(GRID_ROWS - 1, 0));
conformance.throws("naplps.cell.row-past", "Naplps.cell", "row 27, one past the grid's 27 rows, is a RangeError", "RangeError", () => n.cell(GRID_ROWS, 0));
conformance.throws("naplps.cell.row-negative", "Naplps.cell", "row -1 is a RangeError", "RangeError", () => n.cell(-1, 0));
conformance.throws("naplps.cell.column-past", "Naplps.cell", "column 80, one past the grid's 80 columns, is a RangeError", "RangeError", () => n.cell(0, GRID_COLUMNS));
// Section 3.8: a wrong type is a TypeError.
conformance.throws("naplps.cell.row-string", "Naplps.cell", "a row given as a string is a TypeError", "TypeError", () => conformance.call(n, "cell", "1", 0));

// Section 7.5: measure gives the width and height a string takes with these TEXT attributes, from the field size; at
// intercharacter spacing 1 each character advances one field width.
const measured = n.measure("ABC");
conformance.ok("naplps.measure.default", "Naplps.measure", "three characters at the default field are three field widths by one field height", near(measured.width, 3 * FIELD_WIDTH) && near(measured.height, FIELD_HEIGHT), measured);
const wide = n.measure("ABC", { field: [0.05, 0.1] });
conformance.ok("naplps.measure.field", "Naplps.measure", "a field of [0.05, 0.1] makes three characters 0.15 by 0.1", near(wide.width, 0.15) && near(wide.height, 0.1), wide);
// The result's two members, each read alone: "ABC" at the default field is 3/40 of the unit screen across and 5/128 up.
conformance.ok("naplps.measure.width", "Naplps.measure,Naplps.measure.width", "measure(\"ABC\").width is three default field widths, 3/40", near(measured.width, 3 * FIELD_WIDTH), measured.width);
conformance.ok("naplps.measure.height", "Naplps.measure,Naplps.measure.height", "measure(\"ABC\").height is one default field height, 5/128", near(measured.height, FIELD_HEIGHT), measured.height);
conformance.ok("naplps.measure.empty", "Naplps.measure", "the empty string takes no width", n.measure("").width === 0, n.measure(""));
conformance.throws("naplps.measure.type", "Naplps.measure", "a number as the text is a TypeError", "TypeError", () => conformance.call(n, "measure", 7));
conformance.finish();
