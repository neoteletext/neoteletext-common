/*! nt { "api": 3, "renderer": "regis", "tick": 60 } */
// The ReGIS-text twin of 17-plane-select.regis.ts (DEC-7818): the same picture and logic, written in ReGIS's own text
// through the `regis` template; both forms produce the same commands.
// Two pictures in one bitmap, kept apart by plane select (section 3.4) and shown in turn by the output map alone
// (section 2.4), the VT340's own page flip. Picture A is written with W(F3) into planes 0 and 1 (locations 1 to
// 3); picture B with W(F12) into planes 2 and 3 (locations 4, 8 and 12). Writing one never changes the other's
// bits. Showing A maps every location n to A's colour for n's low two bits; showing B, to B's for its high two.
// Nothing is drawn again to flip; sixteen S(M) are sent. This picture uses location numbers only: once every
// location is set, a colour letter would match whichever location is closest.
// Expected base: S(E)W(F3,I1)P[240,270]F(C[+150])W(I2)P[240,270]C[+100]W(F12,I4)P[560,170]V(W(S1[,370]))[+300]W(I8)P[600,320]T(S4)'B'
const g = nt.regis;
const BLACK: RegisColor = { h: 0, l: 0, s: 0 };
const A_COLOURS: readonly RegisColor[] = [BLACK, { h: 120, l: 50, s: 100 }, { h: 180, l: 50, s: 100 }, { h: 0, l: 100, s: 0 }];
const B_COLOURS: readonly RegisColor[] = [BLACK, { h: 0, l: 50, s: 100 }, { h: 300, l: 50, s: 100 }, { h: 0, l: 100, s: 0 }];
g.screen(regis`S(E)W(F3,I1)P[240,270]F(C[+150])W(I2)P[240,270]C[+100]W(F12,I4)P[560,170]V(W(S1[,370]))[+300]W(I8)P[600,320]T(S4)'B'`);
const show = (picture: "A" | "B"): void => {
  for (let location = 0; location < 16; location++)
    g.outputMap.set(location, picture === "A" ? A_COLOURS[location & 3] : B_COLOURS[location >> 2]);
};
let shown: "A" | "B" = "A";
show(shown);
let ticks = 0;
nt.addEventListener("tick", () => {
  if (++ticks % 2 !== 0) return;
  shown = shown === "A" ? "B" : "A";
  show(shown);
  nt.log(`SHOWING ${shown}`);
});
