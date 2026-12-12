/*! nt { "api": 3, "renderer": "regis", "pointer": "move", "keys": ["c", "z"] } */
// Task 13, ReGIS: freehand pen, six colours, clear, and undo of the last stroke. A stroke is a run of drawings of
// at most 32 points each, as regis-v2.md advises ("one long line would be resent whole for every point"): only the
// last chunk is defined again as the pen moves, and undo removes every chunk of the last stroke.
const g = nt.regis;
const SWATCHES: RegisColorLetter[] = ["W", "R", "Y", "G", "C", "M"];
const TOP = 60; // the canvas starts below the tool bar
const CHUNK = 32; // points a drawing (regis-v2.md, the Model table)
let colour: RegisColorLetter = "W";
let strokes: string[][] = [];
let stroke: string[] | null = null;
let points: RegisExtent[] = [];
let next = 0;
SWATCHES.forEach((foreground, i) =>
  g.drawing(`swatch-${i}`, {
    class: "swatch", detectable: true, x: 10 + i * 50, y: 10,
    contents: [
      // A filled swatch is a shaded line (W(S1[,+40])); its frame a bounded vector back to the start.
      { vector: [["+40", null]], write: { foregroundIntensity: foreground, shading: { toY: "+40" } } },
      { position: [[0, 0]] },
      { write: { foregroundIntensity: "W" } },
      { vector: [{ begin: "bounded" }, ["+40", null], [null, "+40"], ["-40", null], { end: true }] },
    ],
  }),
);
const tool = (id: string, x: number): void =>
  g.drawing(id, { class: "tool", detectable: true, x, y: 20, contents: [{ write: { foregroundIntensity: "W" } }, { text: id.toUpperCase() }] });
tool("clear", 400);
tool("undo", 400 + g.measure("CLEAR ").width);
const clear = (): void => {
  strokes.flat().forEach((id) => g.remove(id));
  strokes = [];
};
const undo = (): void => strokes.pop()?.forEach((id) => g.remove(id));
const chunk = (): void => {
  const id = `stroke-${next++}`;
  g.drawing(id, { layer: 1 });
  stroke?.push(id);
};
const draw = (): void => {
  if (stroke === null) return;
  g.define(stroke[stroke.length - 1], [{ write: { foregroundIntensity: colour } }, { position: [points[0]] }, { vector: points.slice(1) }]);
};
g.on("click", ".swatch", (event) => (colour = SWATCHES[Number(event.id.slice("swatch-".length))]));
g.on("click", ".tool", (event) => (event.id === "clear" ? clear() : undo()));
nt.addEventListener("pointerdown", (event) => {
  if (event.y < TOP) return;
  stroke = [];
  points = [[event.x, event.y]];
  chunk();
  draw();
});
nt.addEventListener("pointermove", (event) => {
  if (stroke === null) return;
  const point: RegisExtent = [event.x, Math.max(TOP, event.y)];
  if (points.length === CHUNK) {
    points = [points[points.length - 1]]; // the next chunk starts where this one ends
    chunk();
  }
  points.push(point);
  draw();
});
nt.addEventListener("pointerup", () => {
  if (stroke !== null) strokes.push(stroke);
  stroke = null;
});
nt.addEventListener("keydown", (event) => {
  if (event.key === "c") clear();
  if (event.key === "z") undo();
});
