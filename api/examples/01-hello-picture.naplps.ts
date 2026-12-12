/*! nt { "api": 3, "renderer": "naplps" } */
// Task 1, NAPLPS: sky, sea, a sun disc, and the caption "Harbour" on text row 2 of the 80 by 27 grid.
// Coordinates are the unit screen's (ANSI X3.110 4.2.2): y up; the display area is 1 wide and 0.5625 high.
const n = nt.naplps;
const NOMINAL_WHITE = 7; // the last grey of the default colour map (5.3.2.5.2, Figure 25)
const sky = n.colorMap.define("sky", { green: 0.75, red: 0, blue: 1 });
const sea = n.colorMap.define("sea", { green: 0, red: 0, blue: 0.5 });
const sun = n.colorMap.define("sun", { green: 1, red: 1, blue: 0 });
n.paint([
  // One operand stops short of 1, so a band is two halves: SET & RECTANGLE (a corner and a size), then RECTANGLE,
  // which starts where the first left the drawing point, "altered in x only, by the amount of the dx" (5.3.3.4.1).
  { op: "selectColor", entry: sky },
  { op: "setRectangle", pairs: [[[0, 0.25], [0.5, 0.3125]]], filled: true }, { op: "rectangle", sizes: [[0.5, 0.3125]], filled: true },
  { op: "selectColor", entry: sea },
  { op: "setRectangle", pairs: [[[0, 0], [0.5, 0.25]]], filled: true }, { op: "rectangle", sizes: [[0.5, 0.25]], filled: true },
  { op: "selectColor", entry: sun },
  { op: "setArc", start: [0.6875, 0.40625], steps: [[0.125, 0]], filled: true },
  { op: "selectColor", entry: NOMINAL_WHITE },
  { op: "gridText", row: 2, column: 4, text: "Harbour", size: "double-height" },
]);
