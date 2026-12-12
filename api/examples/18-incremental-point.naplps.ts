/*! nt { "api": 3, "renderer": "naplps" } */
// INCREMENTAL POINT (5.3.3.6.3): a picture of 4 by 2 logical pels packed four bits a colour-map address. The field
// is placed with its origin at the upper left and a negative height, and the logical pel has a negative height,
// so the scan runs left to right along the top row and then down ("if dy is positive, the drawing point moves
// up"). Each row is 16 bits: two whole bytes of six and four bits of a third, whose last two bits are discarded
// when the next pel would leave the field, so the second row starts on a new byte.
// Expected (colour mode 1; DOMAIN's default three-byte operands):
//   FIELD 0x38, origin (0.5, 0.25) 0x51 0x40 0x40, size (1/32, -1/64) 0x47 0x4f 0x44
//   DOMAIN 2/1 with the pel (1/128, -1/128): 0x47 0x47 0x56 after DOMAIN's fixed byte
//   INCREMENTAL POINT 0x39, packing counter 4 0x44, then 0x44 0x63 0x50 (1 2 3 4) and 0x55 0x67 0x60 (5 6 7 8)
// Afterwards the drawing point is the field's origin.
const n = nt.naplps;
const ROWS: number[][] = [
  [1, 2, 3, 4],
  [5, 6, 7, 8],
];
n.paint([
  { op: "selectColor", entry: 7 },
  { op: "field", origin: [0.5, 0.25], size: [1 / 32, -1 / 64] },
  { op: "domain", pel: [1 / 128, -1 / 128] },
  { op: "incrementalPoint", packingCounter: 4, rows: ROWS },
  { op: "domain", pel: [0, 0] },
  { op: "field" }, // back to the unit screen (5.3.3.6.2)
]);
