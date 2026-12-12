/*! nt { "api": 3, "renderer": "regis" } */
// The ReGIS-text twin of 02-computed-pattern.regis.ts (DEC-7818): the same picture and logic, written in ReGIS's own text
// through the `regis` template; both forms produce the same commands.
// Task 2, ReGIS: a seven-pointed star and a rosette of 36 circles. The petal is a macrograph called 36 times.
const g = nt.regis;
const around = (cx: number, cy: number, r: number, degrees: number): RegisExtent => [
  Math.round(cx + r * Math.cos((degrees * Math.PI) / 180)),
  Math.round(cy + r * Math.sin((degrees * Math.PI) / 180)),
];
const gold = g.outputMap.define("gold", { h: 172, l: 50, s: 100 });
const star = Array.from({ length: 7 }, (_, i) => around(200, 240, 150, -90 + (i * 720) / 7));
g.drawing("star", { contents: regis`W(I${gold})P${star[0]}F(V${star.slice(1)}${star[0]})` });
const petal = g.macrograph("petal", regis`C[+60]`);
g.drawing("rosette", {
  contents: regis`${Array.from({ length: 36 }, (_, i) => regis`W(I(${i % 2 === 0 ? regis`M` : regis`C`}))P${around(600, 240, 70, i * 10)}${petal}`)}`,
});
