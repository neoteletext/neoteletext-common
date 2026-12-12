/*! nt { "api": 3, "renderer": "naplps" } */
// Task 6, NAPLPS: a blinking lamp and shimmering water, played by the receiver's colour map alone: BLINK (5.3.2.7).
const n = nt.naplps;
const NOMINAL_WHITE = 7;
const U = 1 / 256; // one step of the default three-byte operands
const night = n.colorMap.define("night", { green: 0.0625, red: 0.0625, blue: 0.1875 });
const lamp = n.colorMap.define("lamp", { green: 0, red: 0, blue: 0 });
const swell = n.colorMap.define("swell", { green: 0.1875, red: 0, blue: 0.375 });
const trough = n.colorMap.define("trough", { green: 0.25, red: 0, blue: 0.5 });
const yellow = n.colorMap.define("yellow", { green: 1, red: 1, blue: 0 });
// Blink processes whose intervals end together run newest first, each on the map the one before left (5.3.2.7.2),
// so two entries blinking to each other would end the same colour. Each blinks to a copy that never blinks.
const swellCopy = n.colorMap.define("swell copy", { green: 0.1875, red: 0, blue: 0.375 });
const troughCopy = n.colorMap.define("trough copy", { green: 0.25, red: 0, blue: 0.5 });
n.paint([
  { op: "selectColor", entry: night }, { op: "reset", screen: "drawing-color" },
  { op: "selectColor", entry: swell }, { op: "setRectangle", pairs: [[[0, 26 * U], [0.5, 26 * U]]], filled: true }, { op: "rectangle", sizes: [[0.5, 26 * U]], filled: true },
  { op: "selectColor", entry: trough }, { op: "setRectangle", pairs: [[[0, 0], [0.5, 26 * U]]], filled: true }, { op: "rectangle", sizes: [[0.5, 26 * U]], filled: true },
  { op: "selectColor", entry: NOMINAL_WHITE }, { op: "setPolygon", first: [186 * U, 52 * U], steps: [[11 * U, 0], [-2 * U, 48 * U], [-6 * U, 0]], filled: true },
  { op: "selectColor", entry: lamp }, { op: "setArc", start: [188 * U, 104 * U], steps: [[8 * U, 0]], filled: true },
  // The lamp shows yellow for half a second, then its own black for half a second; the water's two blues change places.
  { op: "selectColor", entry: lamp }, { op: "blink", groups: [{ to: yellow, on: 5, off: 5 }] },
  { op: "selectColor", entry: swell }, { op: "blink", groups: [{ to: troughCopy, on: 8, off: 8 }] },
  { op: "selectColor", entry: trough }, { op: "blink", groups: [{ to: swellCopy, on: 8, off: 8 }] },
]);
