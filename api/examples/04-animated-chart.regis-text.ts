/*! nt { "api": 3, "renderer": "regis", "network": true } */
// The ReGIS-text twin of 04-animated-chart.regis.ts (DEC-7818): the same picture and logic, written in ReGIS's own text
// through the `regis` template; both forms produce the same commands.
// Task 4, ReGIS: the chart fed every 2 seconds. Each bar is a full-height drawing, a child of a clipped panel:
// moving it down shows less of it, so its height animates as host-run ANIMATE moves.
const g = nt.regis;
const plot = { x: 80, y: 80, width: 640, height: 320 };
const unit = 4;
const bar = g.outputMap.define("bar", "C");
const silver = g.outputMap.define("silver", { l: 75 });
g.drawing("frame", {
  contents: regis`W(I(W))P[${480 - 4 * 18},20]T(S2)'Live harbour traffic'W(I${silver})P[${plot.x},${plot.y}]V[${plot.x},${plot.y + plot.height}][${plot.x + plot.width},${plot.y + plot.height}]`,
});
g.drawing("panel", { x: plot.x, y: plot.y, clip: { x: 0, y: 0, width: plot.width, height: plot.height } });
const callBar = g.macrograph("bar", regis`V(W(I${bar},S1[,+${plot.height}]))[+64]`);
for (let i = 0; i < 8; i++) g.drawing(`bar-${i}`, { parent: "panel", x: 8 + i * 80, y: plot.height, contents: callBar });
let updates = 0;
new EventSource("traffic").addEventListener("message", (event) => {
  const values = JSON.parse(event.data) as number[];
  values.forEach((value, i) => g.animate(`bar-${i}`, [{ y: plot.height - value * unit }], { duration: 500, easing: "ease-out" }));
  nt.log(`UPDATE ${++updates}`);
});
