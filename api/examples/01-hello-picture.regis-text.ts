/*! nt { "api": 3, "renderer": "regis" } */
// The ReGIS-text twin of 01-hello-picture.regis.ts (DEC-7818): the same picture and logic, written in ReGIS's own text
// through the `regis` template; both forms produce the same commands.
// Task 1, ReGIS (960 by 540, DEC-7789; colours in ReGIS's HLS, hue 0 blue): sky, sea, a sun disc, and the caption "Harbour" near the top, in layer 0 (kept as its own raster).
// ReGIS has no rectangle: its filled box is one horizontal line shaded to a reference line, W(S1[,y]) (section 3.7.2).
// Expected contents: P[0,0]V(W(I8,S1[,289]))[959]P[,290]V(W(I9,S1[,539]))[959]W(I(Y))P[720,145]F(C[+50])W(I(W))P[40,40]T(S3)'Harbour'
const g = nt.regis;
const sky = g.outputMap.define("sky", { h: 315, l: 50, s: 100 });
const sea = g.outputMap.define("sea", { h: 0, l: 27, s: 100 });
g.outputMap.set(15, { h: 0, l: 100, s: 0 });
g.drawing("picture", {
  layer: 0,
  contents: regis`P[0,0]V(W(I${sky},S1[,289]))[959]P[,290]V(W(I${sea},S1[,539]))[959]W(I(Y))P[720,145]F(C[+50])W(I(W))P[40,40]T(S3)'Harbour'`,
});
