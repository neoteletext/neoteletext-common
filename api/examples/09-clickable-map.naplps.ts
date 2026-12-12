/*! nt { "api": 3, "renderer": "naplps", "pointer": "press" } */
// Task 9, NAPLPS: the map is painted in the picture stream; each region is a region of the objects record over
// it, picked by its rectangle, whose hover look is a macro in gold drawn from the region's lower-left corner.
// Rectangles are laid out so they do not overlap.
const n = nt.naplps;
const NOMINAL_WHITE = 7;
const U = 1 / 256;
const names = ["North", "East", "West", "Centre", "South", "Isles"];
const land = n.colorMap.define("land", { green: 0.625, red: 0.125, blue: 0.25 });
const lit = n.colorMap.define("lit", { green: 0.875, red: 1, blue: 0 });
const navy = n.colorMap.define("navy", { green: 0, red: 0, blue: 0.5 });
// Each outline: a first vertex, then POLYGON's steps to the next (5.3.3.5); its rectangle spans 72 by 56 steps.
const STEPS: NaplpsPoint[] = [[72 * U, 5 * U], [-3 * U, -53 * U], [-67 * U, -3 * U]];
const first = (i: number): NaplpsPoint => [(16 + (i % 3) * 77) * U, (128 - Math.floor(i / 3) * 59) * U];
n.defineMacro("lit", [{ op: "selectColor", entry: lit }, { op: "setPolygon", first: [0, 51 * U], steps: STEPS, filled: true }]);
n.paint([
  { op: "selectColor", entry: navy }, { op: "reset", screen: "drawing-color" },
  { op: "selectColor", entry: land },
  ...names.map((_, i): NaplpsInstruction => ({ op: "setPolygon", first: first(i), steps: STEPS, filled: true })),
]);
names.forEach((name, i) => {
  const [x, y] = first(i);
  n.region(`region-${i}`, { class: "region", x, y: y - 51 * U, width: 72 * U, height: 56 * U, cover: navy, detectable: true, hover: "lit", label: name });
});
// The caption object covers grid row 25 and draws its macro unmoved: its origin is its own corner.
const row = n.cell(25, 0);
n.defineMacro("caption", []);
n.object("caption", { frames: ["caption"], layer: 3, x: 0, y: row.y, width: 1, height: row.height, originX: 0, originY: row.y });
n.on("click", ".region", (event) => {
  const name = names[Number(event.id.slice("region-".length))];
  nt.log(`SELECTED ${name}`);
  n.defineMacro("caption", [{ op: "selectColor", entry: NOMINAL_WHITE }, { op: "gridText", row: 25, column: 40 - name.length, text: name, size: "double-width" }]);
});
