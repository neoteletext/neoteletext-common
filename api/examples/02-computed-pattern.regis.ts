/*! nt { "api": 3, "renderer": "regis" } */
// Task 2, ReGIS: a seven-pointed star and a rosette of 36 circles. The petal is a macrograph called 36 times.
const g = nt.regis;
const around = (cx: number, cy: number, r: number, degrees: number): RegisExtent => [
  Math.round(cx + r * Math.cos((degrees * Math.PI) / 180)),
  Math.round(cy + r * Math.sin((degrees * Math.PI) / 180)),
];
const gold = g.outputMap.define("gold", { h: 172, l: 50, s: 100 });
// The star {7/2}: each point joins the one two places on. Its outline crosses itself, which the manual calls
// unpredictable (section 11.5); NeoTeletext's receiver fills by the even-odd rule, its own behaviour, so the
// centre stays empty here and not necessarily on a VT340.
const star = Array.from({ length: 7 }, (_, i) => around(200, 240, 150, -90 + (i * 720) / 7));
g.drawing("star", { contents: [{ write: { foregroundIntensity: gold } }, { position: [star[0]] }, { fill: [{ vector: [...star.slice(1), star[0]] }] }] });
g.macrograph("petal", [{ curve: { circle: { through: ["+60", null] } } }]);
g.drawing("rosette", {
  contents: Array.from({ length: 36 }, (_, i): RegisCommand[] => [
    { write: { foregroundIntensity: i % 2 === 0 ? "M" : "C" } },
    { position: [around(600, 240, 70, i * 10)] },
    { call: "petal" },
  ]).flat(),
});
