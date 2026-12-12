/*! nt { "api": 3, "renderer": "regis" } */
// Task 1, ReGIS (960 by 540, DEC-7789; colours in ReGIS's HLS, hue 0 blue): sky, sea, a sun disc, and the caption "Harbour" near the top, in layer 0 (kept as its own raster).
// ReGIS has no rectangle: its filled box is one horizontal line shaded to a reference line, W(S1[,y]) (section 3.7.2).
// Expected contents: P[0,0]V(W(I8,S1[,289]))[959]P[,290]V(W(I9,S1[,539]))[959]W(I(Y))P[720,145]F(C[+50])W(I(W))P[40,40]T(S3)'Harbour'
const g = nt.regis;
const sky = g.outputMap.define("sky", { h: 315, l: 50, s: 100 }); // location 8: define takes 8 to 14 (the letters keep 0 to 7 and 15)
const sea = g.outputMap.define("sea", { h: 0, l: 27, s: 100 }); // location 9
g.outputMap.set(15, { h: 0, l: 100, s: 0 }); // W matches location 15, grey 75 per cent in table 2-3, which has no white
g.drawing("picture", {
  layer: 0,
  contents: [
    { position: [[0, 0]] }, { vector: [[959, null]], write: { foregroundIntensity: sky, shading: { toY: 289 } } },
    { position: [[null, 290]] }, { vector: [[959, null]], write: { foregroundIntensity: sea, shading: { toY: 539 } } },
    { write: { foregroundIntensity: "Y" } }, { position: [[720, 145]] }, { fill: [{ curve: { circle: { through: ["+50", null] } } }] },
    { write: { foregroundIntensity: "W" } }, { position: [[40, 40]] }, { text: "Harbour", options: { size: 3 } },
  ],
});
