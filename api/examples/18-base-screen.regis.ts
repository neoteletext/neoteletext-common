/*! nt { "api": 3, "renderer": "regis", "tick": 6 } */
// A chart recorder on the base, ReGIS as the VT340 runs it (chapter 2). S(A) gives the 960 by 540 raster the
// coordinates [0,900] at the upper left and [1599,0] at the lower right, so y increases upward (section 2.1.2),
// at the default aspect ratio, so nothing is clipped (section 2.1.1). Each step scrolls the base left by STEP units
// (section 2.2: "the position you specify becomes the new upper-left corner"; "any data scrolled out of the
// boundaries of the screen is lost") and draws the newest segment at the right edge. Drawings do not scroll.
// Expected start: S(A[0,900][1599,0])S(I0)S(E)W(I(G))  Expected step: S[+8]P[1591,450]V[1599,463]
const g = nt.regis;
const STEP = 8; // addressing units a step
const RIGHT = 1599;
const TOP = 900;
g.screen([{ screen: [{ addressing: [[0, TOP], [RIGHT, 0]] }, { backgroundIntensity: 0 }, { erase: true }] }, { write: { foregroundIntensity: "G" } }]);
let level = TOP / 2;
nt.addEventListener("tick", () => {
  const next = Math.max(0, Math.min(TOP, level + Math.round((Math.random() - 0.5) * 80)));
  g.screen([{ screen: [{ scroll: [`+${STEP}`, null] }] }, { position: [[RIGHT - STEP, level]] }, { vector: [[RIGHT, next]] }]);
  level = next;
});
