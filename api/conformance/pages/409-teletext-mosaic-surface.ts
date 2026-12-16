/*! nt { "api": 3, "renderer": "teletext" } */
// Teletext: mosaic surfaces, their drawing, present, remove, ownership and bounds (script-api.md section 5.10)
// Ticks: 60
const tt = nt.teletext;
const plane = tt.page;
const limits = tt.limits;
const SPACE = 0x20;
const ALPHA_BLUE = 0x04;
const MOSAIC_GREEN = 0x12;
const MOSAIC_RED = 0x11;
const SEPARATED = 0x1a;
const BLACK_BACKGROUND = 0x1c;
const NEW_BACKGROUND = 0x1d;
/** A G1 block mosaic's code from its six sixels (clause 15.6.1; Table 47); see page 402. */
const mosaic = (sixels: number): number => 0x20 | (sixels & 0x1f) | ((sixels & 0x20) << 1);
/** Pixels a cell across and down (section 5.10: columns x 2 by rows x 3). */
const ACROSS = 2;
const DOWN = 3;
const cells = (row: number, column: number, count: number): number[] => Array.from({ length: count }, (_, index) => plane.at(row, column + index));

plane.clear();
// A surface of 2 rows by 3 columns at row 2 column 3, green on blue: the background's codes, then the Mosaic colour.
const surface = conformance.returns("teletext.mosaic", "Teletext.mosaic", "a surface over 2 rows by 3 columns is made", () => tt.mosaic(2, 3, 2, 3, { foreground: "green", background: "blue" }));
conformance.equal("teletext.mosaic.attributes", "Teletext.mosaic,TeletextPagePlane.at", "Alpha Blue, New Background, Mosaic Green in the cells before each row", [...cells(2, 0, 3), ...cells(3, 0, 3)], [ALPHA_BLUE, NEW_BACKGROUND, MOSAIC_GREEN, ALPHA_BLUE, NEW_BACKGROUND, MOSAIC_GREEN]);
conformance.equal("teletext.mosaic.blank", "Teletext.mosaic,TeletextPagePlane.at", "it is presented blank, every cell 2/0", cells(2, 3, 3), [SPACE, SPACE, SPACE]);
if (surface !== undefined) {
  // Drawing changes only the surface's pixels until present.
  surface.set(0, 0, true);
  conformance.equal("teletext.mosaic.not-yet", "TeletextMosaicSurface.set,TeletextPagePlane.at", "nothing shows until present", plane.at(2, 3), SPACE);
  conformance.equal("teletext.mosaic.present", "TeletextMosaicSurface.set,TeletextMosaicSurface.present", "present after one pixel changes one cell", surface.present(), 1);
  conformance.equal("teletext.mosaic.set", "TeletextMosaicSurface.set,TeletextMosaicSurface.present,TeletextPagePlane.at", "pixel (0, 0) is sixel 0 of the first cell", plane.at(2, 3), mosaic(0b000001));
  conformance.equal("teletext.mosaic.present.same", "TeletextMosaicSurface.present", "present with nothing changed changes no cell", surface.present(), 0);
  surface.clear();
  surface.line(0, 0, 3 * ACROSS - 1, 0);
  surface.present();
  conformance.equal("teletext.mosaic.line", "TeletextMosaicSurface.clear,TeletextMosaicSurface.line,TeletextPagePlane.at", "a line along the top lights the top two sixels of each cell, both ends included", cells(2, 3, 3), [mosaic(0b000011), mosaic(0b000011), mosaic(0b000011)]);
  surface.clear();
  surface.rect(0, 0, 3 * ACROSS, 2 * DOWN, { fill: true });
  surface.present();
  conformance.equal("teletext.mosaic.rect.fill", "TeletextMosaicSurface.rect,TeletextPagePlane.at", "a filled rectangle of the whole surface lights every sixel", [...cells(2, 3, 3), ...cells(3, 3, 3)], Array.from({ length: 6 }, () => mosaic(0b111111)));
  surface.clear();
  surface.rect(0, 0, ACROSS, DOWN);
  surface.present();
  conformance.equal("teletext.mosaic.rect.outline", "TeletextMosaicSurface.rect,TeletextPagePlane.at", "an outline of one cell's size lights its edge: all six sixels of a 2 by 3 cell", plane.at(2, 3), mosaic(0b111111));
  surface.clear();
  // BITS: rows from the top, each starting on a new byte, most significant bit first: 10 then 01.
  surface.bits(0, 0, ACROSS, 2, Uint8Array.of(0b10000000, 0b01000000));
  surface.present();
  conformance.equal("teletext.mosaic.bits", "TeletextMosaicSurface.bits,TeletextPagePlane.at", "bits 10 over 01 are sixels 0 and 3", plane.at(2, 3), mosaic(0b001001));
  // Bounds: a coordinate outside, or an extent of 0 or past the edge, is MOSAIC_SURFACE; nothing is clipped.
  conformance.throws("teletext.mosaic.set.outside", "TeletextMosaicSurface.set", "x at the width is outside", "RangeError", () => surface.set(3 * ACROSS, 0, true), "MOSAIC_SURFACE");
  conformance.throws("teletext.mosaic.set.negative", "TeletextMosaicSurface.set", "y -1 is outside", "RangeError", () => surface.set(0, -1, true), "MOSAIC_SURFACE");
  conformance.throws("teletext.mosaic.line.outside", "TeletextMosaicSurface.line", "a line ending outside is refused, not clipped", "RangeError", () => surface.line(0, 0, 0, 2 * DOWN), "MOSAIC_SURFACE");
  conformance.throws("teletext.mosaic.rect.zero", "TeletextMosaicSurface.rect", "a rectangle of width 0 is refused", "RangeError", () => surface.rect(0, 0, 0, 1), "MOSAIC_SURFACE");
  conformance.throws("teletext.mosaic.rect.past", "TeletextMosaicSurface.rect", "a rectangle past the edge is refused", "RangeError", () => surface.rect(1, 0, 3 * ACROSS, 1), "MOSAIC_SURFACE");
  let shortBits = false;
  try {
    surface.bits(0, 0, ACROSS, 2, Uint8Array.of(0));
  } catch (error) {
    shortBits = error instanceof RangeError || error instanceof TypeError;
  }
  conformance.ok("teletext.mosaic.bits.length", "TeletextMosaicSurface.bits", "bits of another length than height x ceil(width / 8) are refused (the error's class is not stated)", shortBits);
  // A refusal the call does not make would surface at present: the check catches it, so the page goes on.
  conformance.returns("teletext.mosaic.refused.unchanged", "TeletextMosaicSurface.present", "the refused calls drew nothing", () => surface.present(), (changed) => changed === 0);
  // Ownership: put, codes, clear and cell programs over its rectangle and attribute cells are a TypeError.
  conformance.throws("teletext.mosaic.owns.put", "Teletext.mosaic,TeletextPagePlane.put", "put on the surface's cells is a TypeError", "TypeError", () => plane.put(2, 4, "X"));
  conformance.throws("teletext.mosaic.owns.attribute", "Teletext.mosaic,TeletextPagePlane.codes", "codes over its attribute cells are a TypeError", "TypeError", () => plane.codes(3, 0, Uint8Array.of(0x41)));
  conformance.throws("teletext.mosaic.owns.program", "Teletext.mosaic,TeletextCellProgram.fill", "a cell program over it is a TypeError", "TypeError", () => plane.program().fill(2, 3, 1, 1, 0x41).commit());
  conformance.throws("teletext.mosaic.owns.clear", "Teletext.mosaic,TeletextPagePlane.clear", "clear over its rows is a TypeError", "TypeError", () => plane.clear(2, 2));
  conformance.throws("teletext.mosaic.owns.surface", "Teletext.mosaic", "another surface over it is a TypeError", "TypeError", () => tt.mosaic(3, 4, 1, 1, { foreground: "red" }));
  conformance.throws("teletext.mosaic.owns.bitmap", "Teletext.mosaic,TeletextBitmap.rows", "the bitmap's rows over it are a TypeError", "TypeError", () => tt.bitmap.rows(2, 3));
  conformance.returns("teletext.mosaic.beside", "TeletextPagePlane.put", "put beside the surface on its row is taken", () => plane.put(2, 10, "X"));
  // remove: the cells keep what they show; the handle names no surface after.
  const shown = plane.at(2, 3);
  surface.remove();
  conformance.equal("teletext.mosaic.remove", "TeletextMosaicSurface.remove,TeletextPagePlane.at", "a removed surface's cells keep what they show", plane.at(2, 3), shown);
  conformance.returns("teletext.mosaic.remove.free", "TeletextMosaicSurface.remove,TeletextPagePlane.put", "its cells are free again", () => plane.put(2, 4, "X"));
  conformance.throws("teletext.mosaic.removed-handle", "TeletextMosaicSurface.remove,TeletextMosaicSurface.present", "a removed surface's handle is a TypeError", "TypeError", () => surface.present());
}

// Making a surface: black is Black Background alone; separated writes Separated Mosaics; the cells must be free.
plane.clear(6, 6);
tt.mosaic(6, 4, 1, 1, { foreground: "red", background: "black", separated: true }).remove();
conformance.equal("teletext.mosaic.black-separated", "Teletext.mosaic,TeletextPagePlane.at", "Black Background, Separated Mosaics, then Mosaic Red", cells(6, 1, 3), [BLACK_BACKGROUND, SEPARATED, MOSAIC_RED]);
plane.put(8, 0, "AB");
conformance.throws("teletext.mosaic.occupied", "Teletext.mosaic", "an attribute cell holding a character is refused", "RangeError", () => tt.mosaic(8, 2, 1, 1, { foreground: "red", background: "blue" }), "TELETEXT_ATTRIBUTE_CELL");
conformance.throws("teletext.mosaic.row-0", "Teletext.mosaic", "a surface from row 0 is refused", "RangeError", () => tt.mosaic(0, 1, 1, 1, { foreground: "red" }));
conformance.throws("teletext.mosaic.past-row-23", "Teletext.mosaic", "a surface past row 23 is refused", "RangeError", () => tt.mosaic(limits.lastRow, 1, 2, 1, { foreground: "red" }));
conformance.throws("teletext.mosaic.black-foreground", "Teletext.mosaic", "a Mosaic colour is 1/1 to 1/7: black is refused", "RangeError", () => tt.mosaic(10, 1, 1, 1, { foreground: "black" }));

// MAX_SURFACES (section 5.10): as many as the plane holds, a cell and its attribute cell each, then RangeError
// MAX_SURFACES; a removed surface frees its place.
const made: TeletextMosaicSurface[] = [];
plane.clear();
conformance.returns("teletext.mosaic.max", "Teletext.mosaic", "MAX_SURFACES surfaces are taken", () => {
  for (let row = limits.firstRow; row <= limits.lastRow; row += 1) {
    for (let column = 1; column < limits.columns; column += 2) made.push(tt.mosaic(row, column, 1, 1, { foreground: "red" }));
  }
}, () => made.length === limits.maxSurfaces);
conformance.throws("teletext.mosaic.max.past", "Teletext.mosaic", "one surface more is refused", "RangeError", () => tt.mosaic(12, 10, 1, 1, { foreground: "red" }), "MAX_SURFACES");
made[0]?.remove();
conformance.returns("teletext.mosaic.max.after-remove", "TeletextMosaicSurface.remove,Teletext.mosaic", "a removed surface frees its place", () => tt.mosaic(limits.firstRow, 1, 1, 1, { foreground: "red" }));
conformance.finish();
