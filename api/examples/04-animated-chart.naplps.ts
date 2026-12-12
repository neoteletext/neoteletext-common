/*! nt { "api": 3, "renderer": "naplps", "network": true } */
// Task 4, NAPLPS: the same live chart. Each bar is a macro object that rises; a navy object over the strip below
// the baseline, in a higher layer, hides the part of each bar still below it.
const n = nt.naplps;
const NOMINAL_WHITE = 7;
const BASELINE = 5 / 64; // the axis, up from the bottom of the display area
const UNIT = 1 / 256; // the height for each boat
const BAR = { width: 5 / 64, height: 5 / 16, pitch: 13 / 128, left: 5 / 64 };
const HIDDEN = BASELINE - BAR.height; // a bar's lower edge while its top is on the baseline
const navy = n.colorMap.define("navy", { green: 0, red: 0, blue: 0.5 });
const cyan = n.colorMap.define("cyan", { green: 1, red: 0, blue: 1 });
n.paint([
  { op: "selectColor", entry: navy },
  { op: "reset", screen: "drawing-color" }, // RESET: the display area to the drawing colour (5.3.2.9.2, Table 15)
  { op: "selectColor", entry: NOMINAL_WHITE },
  { op: "gridText", row: 1, column: 2, text: "Live harbour traffic" },
  { op: "setLine", pairs: [[[1 / 16, BASELINE], [15 / 16, BASELINE]]] },
]);
n.defineMacro("bar", [{ op: "selectColor", entry: cyan }, { op: "setRectangle", pairs: [[[0, 0], [BAR.width, BAR.height]]], filled: true }]);
n.defineMacro("mask", [{ op: "selectColor", entry: navy }, { op: "setRectangle", pairs: [[[0, 0], [0.5, BASELINE - UNIT]]], filled: true }, { op: "rectangle", sizes: [[0.5, BASELINE - UNIT]], filled: true }]);
for (let i = 0; i < 8; i++) n.object(`bar-${i}`, { frames: ["bar"], layer: 1, x: BAR.left + i * BAR.pitch, y: HIDDEN, width: BAR.width, height: BAR.height });
n.object("mask", { frames: ["mask"], layer: 2, x: 0, y: 0, width: 1, height: BASELINE - UNIT });
let updates = 0;
new EventSource("traffic").addEventListener("message", (event) => {
  const values = JSON.parse(event.data) as number[];
  values.forEach((value, i) => n.animate(`bar-${i}`, [{ y: HIDDEN + value * UNIT }], { duration: 500, easing: "ease-out" }));
  nt.log(`UPDATE ${++updates}`);
});
