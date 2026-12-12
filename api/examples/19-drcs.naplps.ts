/*! nt { "api": 3, "renderer": "naplps" } */
// DEF DRCS (6.2.3) and its G-set (5.6): a boat drawn once as a character and written four times at the cursor.
// NAPLPS keeps DRCS as the standard defines it (DEC-7800 version 2); under DEC-6669 item 2 a DRCS character is the
// page's own character, never a way to write another script's text.
const n = nt.naplps;
const NOMINAL_WHITE = 7;
const U = 1 / 256;
const sea = n.colorMap.define("sea", { green: 0.25, red: 0, blue: 0.625 });
// Inside DEF DRCS, coordinates follow the character field's shape when DEF DRCS arrives (the default field,
// 1/40 by 5/128, taller than wide), its longer side 1: here 0.64 by 1.
n.defineCharacter("boat", [
  { op: "setPolygon", first: [0.04, 0.25], steps: [[0.56, 0], [-0.08, -0.15], [-0.4, 0]], filled: true },
  { op: "setLine", pairs: [[[0.32, 0.25], [0.32, 0.9]]] },
  { op: "setPolygon", first: [0.34, 0.85], steps: [[0.22, -0.5], [-0.22, 0]], filled: true },
]);
n.paint([
  { op: "selectColor", entry: sea }, { op: "reset", screen: "drawing-color" },
  { op: "selectColor", entry: NOMINAL_WHITE },
  { op: "pointSet", to: [40 * U, 48 * U] },
  { op: "drcs", characters: ["boat", "boat", "boat", "boat"] },
]);
