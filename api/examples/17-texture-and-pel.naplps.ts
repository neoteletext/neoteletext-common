/*! nt { "api": 3, "renderer": "naplps" } */
// A harbour wall in a programmable texture (DEF TEXTURE, 6.2.4; TEXTURE's mask A, 5.3.2.4.4) and a buoy line drawn
// with a thick logical pel (DOMAIN, 5.3.2.2.6).
const n = nt.naplps;
const U = 1 / 256;
const MASK: NaplpsSize = [8 * U, 4 * U]; // a brick and its mortar
const brick = n.colorMap.define("brick", { green: 0.25, red: 0.75, blue: 0.125 });
const sea = n.colorMap.define("sea", { green: 0.25, red: 0, blue: 0.625 });
const buoy = n.colorMap.define("buoy", { green: 0.5, red: 1, blue: 0 });
// Inside DEF TEXTURE, coordinates run over the mask with its longer side as 1 (as for DRCS): here 1 by 0.5. Lines
// set the mask's bits; filling then draws the drawing colour where they are set.
n.defineTexture("A", MASK, [
  { op: "setLine", pairs: [[[0, 0], [0.99, 0]], [[0, 0.25], [0.99, 0.25]], [[0, 0], [0, 0.25]], [[0.5, 0.25], [0.5, 0.49]]] },
]);
n.paint([
  { op: "selectColor", entry: sea }, { op: "reset", screen: "drawing-color" },
  // The wall: SET & RECTANGLE (filled) in the texture pattern mask A, then RECTANGLE for the adjoining half.
  { op: "texture", fill: "mask-A" },
  { op: "selectColor", entry: brick },
  { op: "setRectangle", pairs: [[[0, 0], [0.5, 40 * U]]], filled: true }, { op: "rectangle", sizes: [[0.5, 40 * U]], filled: true },
  { op: "texture", fill: "solid" },
  // The buoy line: POINT draws the logical pel, a square of 2/256, at each point (5.3.3.1.4); then the pel back.
  { op: "selectColor", entry: buoy },
  { op: "domain", pel: [2 * U, 2 * U] },
  { op: "point", to: Array.from({ length: 12 }, (_, i): NaplpsPoint => [(60 + i * 14) * U, (90 + (i % 2) * 4) * U]) },
  { op: "domain", pel: [0, 0] },
]);
