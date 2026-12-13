/*! nt { "api": 3, "renderer": "teletext" } */
// Teletext: cell programs, FILL, COPY, CODES, RUNS and BOX, their differencing and their bounds (script-api.md section 5.9)
// Ticks: 60
const plane = nt.teletext.page;
const limits = nt.teletext.limits;
const SPACE = 0x20;
const ALPHA_RED = 0x01;
const MOSAIC_RED = 0x11;
const MOSAIC_GREEN = 0x12;
const SEPARATED = 0x1a;
/**
 * A G1 block mosaic's code from its six sixels, bit 0 top left to bit 5 bottom right (clause 15.6.1; Table 47): sixels
 * 0 to 4 are the code's bits b1 to b5, sixel 5 is b7, and b6 is set.
 */
const mosaic = (sixels: number): number => 0x20 | (sixels & 0x1f) | ((sixels & 0x20) << 1);
const TOP = 0b000011;
const BOTTOM = 0b110000;
const LEFT = 0b010101;
const RIGHT = 0b101010;
const code = (text: string): number => text.charCodeAt(0);
const cells = (row: number, column: number, count: number): number[] => Array.from({ length: count }, (_, index) => plane.at(row, column + index));

plane.clear();
// FILL; commit returns the cells that differ from before the program.
conformance.returns("teletext.program.fill", "TeletextPagePlane.program,TeletextCellProgram.fill,TeletextCellProgram.commit", "a FILL of 2 rows by 3 columns changes 6 cells", () => plane.program().fill(2, 1, 2, 3, code("A")).commit(), (changed) => changed === 6);
conformance.equal("teletext.program.fill.cells", "TeletextCellProgram.fill,TeletextPagePlane.at", "every cell of the rectangle takes the code", [plane.at(2, 1), plane.at(3, 3), plane.at(3, 4)], [code("A"), code("A"), SPACE]);
conformance.returns("teletext.program.fill.same", "TeletextCellProgram.fill,TeletextCellProgram.commit", "the same FILL again changes nothing", () => plane.program().fill(2, 1, 2, 3, code("A")).commit(), (changed) => changed === 0);
conformance.returns("teletext.program.written-back", "TeletextCellProgram.fill,TeletextCellProgram.commit", "a cell written and written back counts nothing", () => plane.program().fill(2, 1, 1, 1, code("Z")).fill(2, 1, 1, 1, code("A")).commit(), (changed) => changed === 0);

// CODES then an overlapping COPY, which reads the whole source before writing.
plane.clear(2, 4);
conformance.returns("teletext.program.codes", "TeletextCellProgram.codes,TeletextCellProgram.commit", "CODES writes a rectangle row by row", () => plane.program().codes(2, 1, 2, 3, Uint8Array.of(0x41, 0x42, 0x43, 0x44, 0x45, 0x46)).commit(), (changed) => changed === 6);
conformance.equal("teletext.program.codes.cells", "TeletextCellProgram.codes,TeletextPagePlane.at", "the codes lie row by row", [...cells(2, 1, 3), ...cells(3, 1, 3)], [0x41, 0x42, 0x43, 0x44, 0x45, 0x46]);
conformance.returns("teletext.program.copy", "TeletextCellProgram.copy,TeletextCellProgram.commit", "an overlapping COPY one down and one right changes 6 cells", () => plane.program().copy(2, 1, 2, 3, 3, 2).commit(), (changed) => changed === 6);
conformance.equal("teletext.program.copy.cells", "TeletextCellProgram.copy,TeletextPagePlane.at", "COPY moves as memmove does", [...cells(2, 1, 3), ...cells(3, 1, 4), ...cells(4, 2, 3)], [0x41, 0x42, 0x43, 0x44, 0x41, 0x42, 0x43, 0x44, 0x45, 0x46]);
conformance.throws("teletext.program.codes.length", "TeletextCellProgram.codes,TeletextCellProgram.commit", "codes of another length than rows x columns are a TypeError", "TypeError", () => plane.program().codes(5, 0, 2, 2, Uint8Array.of(1, 2, 3)).commit());
conformance.throws("teletext.program.copy.outside", "TeletextCellProgram.copy,TeletextCellProgram.commit", "a COPY whose destination passes row 23 is refused", "RangeError", () => plane.program().copy(20, 0, 3, 1, 22, 0).commit());

// RUNS: several puts on one row, with put's column rules.
conformance.returns("teletext.program.runs", "TeletextCellProgram.runs,TeletextCellProgram.commit", "two runs change their 4 cells", () => plane.program().runs(6, [{ column: 2, text: "AB" }, { column: 10, text: "C", style: { foreground: "red" } }]).commit(), (changed) => changed === 4);
conformance.equal("teletext.program.runs.cells", "TeletextCellProgram.runs,TeletextPagePlane.at", "each run as put places it", [...cells(6, 2, 2), ...cells(6, 9, 2)], [code("A"), code("B"), ALPHA_RED, code("C")]);
conformance.returns("teletext.program.runs.none", "TeletextCellProgram.runs,TeletextCellProgram.commit", "RUNS with no runs is taken and changes nothing", () => plane.program().runs(6, []).commit(), (changed) => changed === 0);
// Section 5.9, the encoding: the number of runs is 0 to 40.
conformance.throws("teletext.program.runs.41", "TeletextCellProgram.runs,TeletextCellProgram.commit", "41 runs are past the 0 to 40 a RUNS holds", "RangeError", () => plane.program().runs(7, Array.from({ length: limits.columns + 1 }, (_, index) => ({ column: index % limits.columns, text: "x" }))).commit());
// A run's attribute cell is checked on the plane as the program leaves it; the refusal restores the plane.
conformance.throws("teletext.program.runs.attribute-cell", "TeletextCellProgram.fill,TeletextCellProgram.runs,TeletextCellProgram.commit", "a run whose attribute cell a FILL before it filled is refused", "RangeError", () => plane.program().fill(8, 0, 1, 1, code("A")).runs(8, [{ column: 1, text: "X", style: { foreground: "red" } }]).commit(), "TELETEXT_ATTRIBUTE_CELL");
conformance.equal("teletext.program.runs.attribute-cell.restored", "TeletextCellProgram.commit,TeletextPagePlane.at", "the refused program changed nothing", cells(8, 0, 2), [SPACE, SPACE]);

// BOX: the Mosaic colour before each row, then the frame only (clause 15.6.1's bit order).
conformance.returns("teletext.program.box", "TeletextCellProgram.box,TeletextCellProgram.commit", "a 3 by 4 box changes its 3 attribute cells and 10 frame cells", () => plane.program().box(10, 2, 3, 4, "red").commit(), (changed) => changed === 13);
conformance.equal("teletext.program.box.attributes", "TeletextCellProgram.box,TeletextPagePlane.at", "Mosaic Red in the cell before each row", [plane.at(10, 1), plane.at(11, 1), plane.at(12, 1)], [MOSAIC_RED, MOSAIC_RED, MOSAIC_RED]);
conformance.equal(
  "teletext.program.box.frame",
  "TeletextCellProgram.box,TeletextPagePlane.at",
  "corners are the union of their edges; the inside is left as it was",
  [plane.at(10, 2), plane.at(10, 3), plane.at(10, 5), plane.at(11, 2), plane.at(11, 3), plane.at(11, 5), plane.at(12, 2), plane.at(12, 3), plane.at(12, 5)],
  [mosaic(TOP | LEFT), mosaic(TOP), mosaic(TOP | RIGHT), mosaic(LEFT), SPACE, mosaic(RIGHT), mosaic(BOTTOM | LEFT), mosaic(BOTTOM), mosaic(BOTTOM | RIGHT)],
);
conformance.returns("teletext.program.box.one-cell", "TeletextCellProgram.box,TeletextCellProgram.commit", "a separated one-cell box writes Separated Mosaics, the colour and the full mosaic", () => plane.program().box(16, 3, 1, 1, "green", true).commit(), (changed) => changed === 3);
conformance.equal("teletext.program.box.one-cell.cells", "TeletextCellProgram.box,TeletextPagePlane.at", "1/10, 1/2, then all six sixels", cells(16, 1, 3), [SEPARATED, MOSAIC_GREEN, mosaic(TOP | BOTTOM | LEFT | RIGHT)]);
conformance.throws("teletext.program.box.black", "TeletextCellProgram.box,TeletextCellProgram.commit", "a box's foreground is 1 to 7: black is refused", "RangeError", () => plane.program().box(18, 3, 1, 1, 0).commit());
conformance.throws("teletext.program.box.no-room", "TeletextCellProgram.box,TeletextCellProgram.commit", "a box at column 0 leaves no cell for its colour", "RangeError", () => plane.program().box(18, 0, 1, 1, "red").commit(), "TELETEXT_ATTRIBUTE_CELL");

// Bounds: rectangles within rows 1 to 23 and columns 0 to 39; codes 0x00 to 0x7F; a refused program changes nothing.
conformance.throws("teletext.program.row-0", "TeletextCellProgram.fill,TeletextCellProgram.commit", "a FILL on row 0 is refused", "RangeError", () => plane.program().fill(0, 0, 1, 1, code("A")).commit());
conformance.throws("teletext.program.past-row-23", "TeletextCellProgram.fill,TeletextCellProgram.commit", "a FILL from row 23 two rows deep is refused", "RangeError", () => plane.program().fill(limits.lastRow, 0, 2, 1, code("A")).commit());
conformance.throws("teletext.program.past-column-39", "TeletextCellProgram.fill,TeletextCellProgram.commit", "a FILL from column 39 two columns wide is refused", "RangeError", () => plane.program().fill(1, limits.columns - 1, 1, 2, code("A")).commit());
conformance.throws("teletext.program.code-0x80", "TeletextCellProgram.fill,TeletextCellProgram.commit", "a FILL code of 0x80 is refused", "RangeError", () => plane.program().fill(1, 0, 1, 1, 0x80).commit());
conformance.throws("teletext.program.wrong-type", "TeletextCellProgram.fill,TeletextCellProgram.commit", "a string for a row is a TypeError", "TypeError", () => (conformance.call(plane.program(), "fill", "1", 0, 1, 1, code("A")) as TeletextCellProgram).commit());
conformance.throws("teletext.program.whole", "TeletextCellProgram.fill,TeletextCellProgram.commit", "a program with one bad sub-operation is refused whole", "RangeError", () => plane.program().fill(20, 0, 1, limits.columns, code("X")).fill(0, 0, 1, 1, code("X")).commit());
conformance.equal("teletext.program.whole.unchanged", "TeletextCellProgram.commit,TeletextPagePlane.at", "the good sub-operation before it wrote nothing", plane.at(20, 0), SPACE);

// MAX_PROGRAM_OPERATIONS: 256 sub-operations are taken, 257 refused.
const fills = (count: number): TeletextCellProgram => {
  const program = plane.program();
  for (let index = 0; index < count; index += 1) program.fill(21, index % limits.columns, 1, 1, code("a") + (index % 26));
  return program;
};
conformance.returns("teletext.program.operations.bound", "TeletextCellProgram.fill,TeletextCellProgram.commit", "MAX_PROGRAM_OPERATIONS sub-operations are taken", () => fills(limits.maxProgramOperations).commit());
conformance.throws("teletext.program.operations.past", "TeletextCellProgram.fill,TeletextCellProgram.commit", "MAX_PROGRAM_OPERATIONS + 1 sub-operations are refused", "RangeError", () => fills(limits.maxProgramOperations + 1).commit(), "MAX_PROGRAM_OPERATIONS");
// MAX_PROGRAM_WORDS: a CODES of the whole plane is 1 + 4 + 1 + 920 / 4 = 236 words (the encoding of section 5.9).
const PLANE_CELLS = (limits.lastRow - limits.firstRow + 1) * limits.columns;
const CODES_WORDS = 1 + 4 + 1 + PLANE_CELLS / 4;
const whole = new Uint8Array(PLANE_CELLS).fill(code("w"));
const codes = (count: number): TeletextCellProgram => {
  const program = plane.program();
  for (let index = 0; index < count; index += 1) program.codes(limits.firstRow, 0, PLANE_CELLS / limits.columns, limits.columns, whole);
  return program;
};
const under = Math.floor(limits.maxProgramWords / CODES_WORDS);
conformance.returns("teletext.program.words.under", "TeletextCellProgram.codes,TeletextCellProgram.commit", "a program of fewer than MAX_PROGRAM_WORDS words is taken", () => codes(under).commit());
conformance.throws("teletext.program.words.past", "TeletextCellProgram.codes,TeletextCellProgram.commit", "a program of more than MAX_PROGRAM_WORDS words is refused", "RangeError", () => codes(under + 1).commit(), "MAX_PROGRAM_WORDS");
conformance.finish();
