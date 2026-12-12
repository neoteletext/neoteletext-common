/*! nt { "api": 3, "renderer": "naplps", "pointer": "move", "keys": ["c", "z"] } */
// Task 13, NAPLPS: the same tool, in NAPLPS's own way. The picture stream is append-only: a stroke is LINE
// instructions appended as the pen moves, with a thick logical pel (DOMAIN, 5.3.2.2.6) and four-byte operands, whose
// step of 1/2048 is finer than a dot. Undo is a new generation that paints every stroke but the last again, which
// the host defers to the decoder's repaint meter.
const n = nt.naplps;
const U = 1 / 256;
const NOMINAL_BLACK = 0;
const NOMINAL_WHITE = 7;
const DRAWING_TOP = 0.5; // the toolbar is above
const SWATCH = { size: 10 * U, pitch: 13 * U, left: 3 * U, y: 132 * U };
const SWATCHES: NaplpsEntry[] = [
  NOMINAL_WHITE,
  n.colorMap.define("red", { green: 0, red: 1, blue: 0 }),
  n.colorMap.define("yellow", { green: 1, red: 1, blue: 0 }),
  n.colorMap.define("green", { green: 1, red: 0, blue: 0 }),
  n.colorMap.define("cyan", { green: 1, red: 0, blue: 1 }),
  n.colorMap.define("magenta", { green: 0, red: 1, blue: 1 }),
];
let colour: NaplpsEntry = NOMINAL_WHITE;
let strokes: NaplpsInstruction[][] = [];
let stroke: NaplpsInstruction[] | null = null;
const swatchCorner = (i: number): NaplpsPoint => [SWATCH.left + i * SWATCH.pitch, SWATCH.y];
const toolbar: NaplpsInstruction[] = [
  ...SWATCHES.flatMap((entry, i): NaplpsInstruction[] => [
    { op: "selectColor", entry }, { op: "setRectangle", pairs: [[swatchCorner(i), [SWATCH.size, SWATCH.size]]], filled: true },
    { op: "selectColor", entry: NOMINAL_WHITE }, { op: "setRectangle", pairs: [[swatchCorner(i), [SWATCH.size, SWATCH.size]]] },
  ]),
  { op: "gridText", row: 1, column: 40, text: "CLEAR" },
  { op: "gridText", row: 1, column: 50, text: "UNDO" },
  { op: "domain", multiValueBytes: 4, pel: [1 / 512, 1 / 512] },
];
n.paint(toolbar);
SWATCHES.forEach((_, i) => {
  const [x, y] = swatchCorner(i);
  n.region(`swatch-${i}`, { class: "swatch", x, y, width: SWATCH.size, height: SWATCH.size, cover: NOMINAL_BLACK, detectable: true });
});
const clearCell = n.cell(1, 40);
const undoCell = n.cell(1, 50);
n.region("clear", { class: "tool", x: clearCell.x, y: clearCell.y, width: 5 * clearCell.width, height: clearCell.height, cover: NOMINAL_BLACK, detectable: true });
n.region("undo", { class: "tool", x: undoCell.x, y: undoCell.y, width: 4 * undoCell.width, height: undoCell.height, cover: NOMINAL_BLACK, detectable: true });
const repaint = (): void => n.repaint([...toolbar, ...strokes.flat()]);
const clear = (): void => {
  strokes = [];
  repaint();
};
const undo = (): void => {
  if (strokes.pop() !== undefined) repaint();
};
n.on("click", ".swatch", (event) => (colour = SWATCHES[Number(event.id.slice("swatch-".length))]));
n.on("click", ".tool", (event) => (event.id === "clear" ? clear() : undo()));
nt.addEventListener("pointerdown", (event) => {
  if (event.y > DRAWING_TOP) return;
  stroke = [{ op: "selectColor", entry: colour }, { op: "pointSet", to: [event.x, event.y] }];
  n.paint(stroke);
});
nt.addEventListener("pointermove", (event) => {
  if (stroke === null) return;
  const segment: NaplpsInstruction = { op: "line", to: [[event.x, Math.min(DRAWING_TOP, event.y)]] };
  stroke.push(segment);
  n.paint([segment]);
});
nt.addEventListener("pointerup", () => {
  if (stroke !== null) strokes.push(stroke);
  stroke = null;
});
nt.addEventListener("keydown", (event) => {
  if (event.key === "c") clear();
  if (event.key === "z") undo();
});
