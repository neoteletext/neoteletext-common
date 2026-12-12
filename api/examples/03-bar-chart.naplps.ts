/*! nt { "api": 3, "renderer": "naplps" } */
// Task 3, NAPLPS: a bar chart of eight values. RECTANGLE from the drawing point moves it by the width, so the bars adjoin.
const n = nt.naplps;
const values = [12, 30, 22, 41, 35, 18, 27, 44];
const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Avg"];
const NOMINAL_WHITE = 7;
const BASELINE = 1 / 16; // the axis, up from the bottom of the display area
const UNIT = 1 / 128; // the height for each boat
const BAR_WIDTH = 3 / 32;
const LEFT = 3 / 32;
const AXIS = LEFT - 1 / 256;
const teal = n.colorMap.define("teal", { green: 0.5, red: 0, blue: 0.5 });
const cyan = n.colorMap.define("cyan", { green: 1, red: 0, blue: 1 });
n.paint([
  { op: "selectColor", entry: NOMINAL_WHITE },
  { op: "gridText", row: 1, column: 32, text: "Boats in harbour", size: "double-height" },
  { op: "setLine", pairs: [[[AXIS, 0.46875], [AXIS, BASELINE]], [[AXIS, BASELINE], [LEFT + values.length * BAR_WIDTH, BASELINE]]] },
  { op: "pointSet", to: [LEFT, BASELINE] },
  // A positive height draws upward from the baseline; each RECTANGLE leaves the point one bar to the right.
  ...values.flatMap((value, i): NaplpsInstruction[] => [
    { op: "selectColor", entry: i % 2 === 0 ? teal : cyan },
    { op: "rectangle", sizes: [[BAR_WIDTH, value * UNIT]], filled: true },
  ]),
  { op: "selectColor", entry: NOMINAL_WHITE },
  ...labels.map((text, i): NaplpsInstruction => ({ op: "gridText", row: 25, column: 8 + Math.round(i * 7.5), text })),
]);
