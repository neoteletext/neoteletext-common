/*! nt { "api": 3, "renderer": "naplps" } */
// NAPLPS's own text (5.3.2.3, 6.1.2, 6.2.7), not the grid: characters at the cursor in the character field TEXT
// sets; the C1 sizes; APS to place the cursor in fields of the current size, row 0 at the bottom; TEXT's
// intercharacter and interrow spacing, rotation and path; word wrap, underline and reverse video; and colour mode
// 2 (5.3.2.6.3), in which a character is drawn in the drawing colour on a cell of the background colour.
const n = nt.naplps;
const NOMINAL_WHITE = 7;
const navy = n.colorMap.define("navy", { green: 0, red: 0, blue: 0.375 });
const gold = n.colorMap.define("gold", { green: 0.75, red: 1, blue: 0 });
const quay = n.colorMap.define("quay", { green: 0.5, red: 0.5, blue: 0.5 });
n.paint([
  { op: "selectColor", entry: navy },
  { op: "reset", screen: "drawing-color" },
  // Colour mode 2: gold characters on navy cells.
  { op: "selectColor", entry: gold, background: navy },
  // DOUBLE SIZE (6.2.7.10): fields of 2/40 by 10/128; APS row 6 is y = 6 × 10/128, near the top of the display area.
  { op: "size", size: "double-size" },
  { op: "cursorTo", row: 6, column: 1 },
  { op: "characters", text: "Harbour" },
  // NORMAL TEXT (6.2.7.8) with TEXT's own spacing: 5/4 of the field between characters, 3/2 between rows.
  { op: "size", size: "normal" },
  { op: "text", spacing: 1.25, rowSpacing: 1.5 },
  { op: "selectColor", entry: NOMINAL_WHITE, background: navy },
  { op: "cursorTo", row: 9, column: 1 },
  { op: "wordWrap", on: true },
  { op: "characters", text: "Ferries leave the north quay on the hour. " },
  { op: "underline", on: true }, { op: "characters", text: "Last sailing 22:00." }, { op: "underline", on: false },
  { op: "cursorTo", row: 4, column: 1 },
  { op: "reverseVideo", on: true }, { op: "characters", text: " TIDE 4.1 m " }, { op: "reverseVideo", on: false },
  // A label up the quay: rotation 90 degrees counterclockwise and the path up (5.3.2.3.2, 5.3.2.3.3).
  { op: "selectColor", entry: quay, background: navy },
  { op: "text", rotation: 90, path: "up" },
  { op: "pointSet", to: [0.9, 0.0625] },
  { op: "characters", text: "NORTH QUAY" },
  { op: "text", rotation: 0, path: "right" },
]);
