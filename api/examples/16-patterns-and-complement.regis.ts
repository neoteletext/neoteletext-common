/*! nt { "api": 3, "renderer": "regis", "pointer": "move" } */
// ReGIS's write controls (chapter 3): the nine standard line patterns (table 3-1) at the default pattern
// multiplication and at 4, a binary pattern and its negative, drawn once on the base; and a selection band that
// follows the pointer, drawn by complement writing, so that it shows over any colour beneath it.
// Expected base: W(I(W))P[40,50]V(W(P1))[+400]P[480,50]V(W(P1(M4)))[+400]P[40,80]V(W(P2))[+400] … then
// P[40,350]V(W(P11100100))[+400]P[480,350]V(W(P11100100,N1))[+400]
// Expected band from [100,100] to [300,200]: W(C,P4)P[100,100]V(B)[300][,200][100](E)
const g = nt.regis;
const STANDARD: RegisPattern[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const DOTS: RegisPattern = "11100100"; // 2 to 8 bits (section 3.2.2)
const line = (x: number, y: number, write: RegisWriteControls): RegisCommand[] => [{ position: [[x, y]] }, { vector: [["+400", null]], write }];
g.screen([
  { write: { foregroundIntensity: "W" } },
  ...STANDARD.flatMap((pattern, i) => [...line(40, 50 + i * 30, { pattern }), ...line(480, 50 + i * 30, { pattern, patternMultiplication: 4 })]),
  ...line(40, 350, { pattern: DOTS }),
  ...line(480, 350, { pattern: DOTS, negativePattern: true }),
]);
g.drawing("band", { layer: 3 });
let anchor: readonly [number, number] | null = null;
nt.addEventListener("pointerdown", (event) => {
  anchor = [event.x, event.y];
});
nt.addEventListener("pointermove", (event) => {
  if (anchor === null) return;
  // Complement "changes the binary code for that pixel to its opposite value" (section 3.5.3), here of the
  // locations beneath the band as composed (regis-v2.md rule 2), whatever their colours.
  g.define("band", [
    { write: { writingStyle: "complement", pattern: 4 } },
    { position: [anchor] },
    { vector: [{ begin: "bounded" }, [event.x, null], [null, event.y], [anchor[0], null], { end: true }] },
  ]);
});
nt.addEventListener("pointerup", (event) => {
  if (anchor !== null) nt.log(`SELECTED ${anchor[0]},${anchor[1]} to ${event.x},${event.y}`);
  anchor = null;
});
