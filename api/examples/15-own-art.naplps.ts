/*! nt { "api": 3, "renderer": "naplps", "pointer": "press" } */
// Task 15, NAPLPS: a supplied historical fragment painted raw, a refused fragment caught and logged, a gull
// object over it that flaps (ANIMATE cycle) and flies (host-run moves), and one clickable region.
const n = nt.naplps;
const U = 1 / 256;
const NOMINAL_BLACK = 0;
const SO = 0x0e;
const SUB = 0x1a;
// DOMAIN (three-byte operands), SELECT COLOR, SET & RECT FILLED at (1/4, 1/4) sized 1/2 by 1/4, WAIT half a second.
// The host reads the fragment with the renderer's own reader, so it knows the DOMAIN and colour mode after it.
const ART = new Uint8Array([SO, 0x21, 0x48, 0x40, 0x40, 0x40, 0x3e, 0x50, 0x33, 0x49, 0x40, 0x40, 0x51, 0x40, 0x40, 0x3d, 0x5c, 0x45, SUB]);
const BAD = new Uint8Array([SO, 0x20, 0x7f, 0x7f]); // RESET, which a fragment may not hold
n.paint([{ op: "raw", bytes: ART }]);
try {
  n.paint([{ op: "raw", bytes: BAD }]);
} catch (error) {
  if (error instanceof TypeError) nt.log(`REFUSED ${error.detail?.path ?? ""}: ${error.message}`);
}
// An object's macro starts in the power-up state, drawing in nominal white. One frame in relative LINE steps,
// wings up; the other as INCREMENTAL LINE (5.3.3.6.4): a step of 2 by -2, "d" moves by both, "^" reverses dy.
n.defineMacro("gull-up", [{ op: "pointSet", to: [0, 0] }, { op: "line", to: [[2 * U, 2 * U], [2 * U, -2 * U], [2 * U, 2 * U], [2 * U, -2 * U]], relative: true }]);
n.defineMacro("gull-down", [{ op: "pointSet", to: [0, 2 * U] }, { op: "incrementalLine", step: [2 * U, -2 * U], moves: "d^d^d^d" }]);
n.object("gull", { frames: ["gull-up", "gull-down"], layer: 2, x: 16 * U, y: 90 * U, width: 8 * U, height: 3 * U, label: "Gull" });
n.animation.cycle("gull", 0, 1, 15);
n.animate("gull", [{ x: 16 * U }, { x: 240 * U }], { duration: 4000, direction: "alternate", iterations: Infinity });
n.region("lighthouse", { x: 107 * U, y: 43 * U, width: 43 * U, height: 21 * U, cover: NOMINAL_BLACK, detectable: true, label: "Lighthouse" });
n.on("click", "lighthouse", () => nt.log("CLICK Lighthouse"));
