/*! nt { "api": 3, "renderer": "regis", "pointer": "move" } */
// The ReGIS-text twin of 16-patterns-and-complement.regis.ts (DEC-7818): the same picture and logic, written in ReGIS's own text
// through the `regis` template; both forms produce the same commands.
// ReGIS's write controls (chapter 3): the nine standard line patterns (table 3-1) at the default pattern
// multiplication and at 4, a binary pattern and its negative, drawn once on the base; and a selection band that
// follows the pointer, drawn by complement writing, so that it shows over any colour beneath it.
// Expected base: W(I(W))P[40,50]V(W(P1))[+400]P[480,50]V(W(P1(M4)))[+400]P[40,80]V(W(P2))[+400] … then
// P[40,350]V(W(P11100100))[+400]P[480,350]V(W(P11100100,N1))[+400]
// Expected band from [100,100] to [300,200]: W(C,P4)P[100,100]V(B)[300][,200][100](E)
const g = nt.regis;
const DOTS = regis`11100100`;
g.screen(regis`W(I(W))${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((pattern, i) => regis`P[40,${50 + i * 30}]V(W(P${pattern}))[+400]P[480,${50 + i * 30}]V(W(P${pattern}(M4)))[+400]`)}P[40,350]V(W(P${DOTS}))[+400]P[480,350]V(W(P${DOTS},N1))[+400]`);
g.drawing("band", { layer: 3 });
let anchor: readonly [number, number] | null = null;
nt.addEventListener("pointerdown", (event) => {
  anchor = [event.x, event.y];
});
nt.addEventListener("pointermove", (event) => {
  if (anchor === null) return;
  g.define("band", regis`W(C,P4)P${anchor}V(B)[${event.x}][,${event.y}][${anchor[0]}](E)`);
});
nt.addEventListener("pointerup", (event) => {
  if (anchor !== null) nt.log(`SELECTED ${anchor[0]},${anchor[1]} to ${event.x},${event.y}`);
  anchor = null;
});
