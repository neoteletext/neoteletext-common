/*! nt { "api": 3, "renderer": "naplps", "tick": 1, "keys": ["ArrowLeft", "ArrowRight"] } */
// Task 8, NAPLPS: a four-frame walker. Each frame is a macro drawn from the object's lower-left corner, its legs in
// the relative form of LINE; the object cycles its frames by itself (ANIMATE cycle) while it moves (ANIMATE move).
const n = nt.naplps;
const NOMINAL_WHITE = 7;
const U = 1 / 256; // one step of the default three-byte operands, the state an object's macro runs in
const SPEED = U; // a tick
const WALKER = { width: 8 * U, height: 14 * U };
const GROUND = 32 * U;
const right = n.displayArea.width - WALKER.width;
const skyBlue = n.colorMap.define("sky", { green: 0.8, red: 0.5, blue: 1 });
const yellow = n.colorMap.define("yellow", { green: 1, red: 1, blue: 0 });
const red = n.colorMap.define("red", { green: 0, red: 1, blue: 0 });
const green = n.colorMap.define("green", { green: 1, red: 0, blue: 0 });
[-1, 0, 1, 0].forEach((lift, i) =>
  n.defineMacro(`step-${i}`, [
    { op: "selectColor", entry: yellow }, { op: "setArc", start: [2 * U, 10 * U], steps: [[4 * U, 0]], filled: true },
    { op: "selectColor", entry: red }, { op: "setRectangle", pairs: [[[2 * U, 4 * U], [4 * U, 4 * U]]], filled: true },
    { op: "selectColor", entry: NOMINAL_WHITE }, { op: "pointSet", to: [(3 - lift) * U, 0] },
    { op: "line", to: [[lift * U, 4 * U], [2 * U, 0], [lift * U, -4 * U]], relative: true },
  ]),
);
n.paint([
  { op: "selectColor", entry: skyBlue }, { op: "reset", screen: "drawing-color" },
  { op: "selectColor", entry: green }, { op: "setRectangle", pairs: [[[0, 0], [0.5, GROUND]]], filled: true }, { op: "rectangle", sizes: [[0.5, GROUND]], filled: true },
]);
n.object("walker", { frames: ["step-0", "step-1", "step-2", "step-3"], layer: 2, x: 0.125, y: GROUND, ...WALKER, label: "Walker" });
let x = 0.125;
let walking = false;
let atEdge = false;
nt.addEventListener("tick", () => {
  const dx = (nt.keys.down("ArrowRight") ? SPEED : 0) - (nt.keys.down("ArrowLeft") ? SPEED : 0);
  const next = Math.min(right, Math.max(0, x + dx));
  const blocked = dx !== 0 && next === x;
  if (blocked && !atEdge) nt.log("EDGE");
  atEdge = blocked;
  const moving = next !== x;
  x = next;
  if (moving) n.animation.move("walker", x, GROUND);
  if (moving && !walking) n.animation.cycle("walker", 0, 3, 8);
  if (!moving && walking) n.animation.frame("walker", 0);
  walking = moving;
});
