/*! nt { "api": 3, "renderer": "regis", "network": true } */
// Task 4, ReGIS: the chart fed every 2 seconds. Each bar is a full-height drawing, a child of a clipped panel:
// moving it down shows less of it, so its height animates as host-run ANIMATE moves.
const g = nt.regis;
const plot = { x: 80, y: 80, width: 640, height: 320 };
const unit = 4; // pixels for each boat
const bar = g.outputMap.define("bar", "C");
const silver = g.outputMap.define("silver", { l: 75 });
g.drawing("frame", {
  contents: [
    { write: { foregroundIntensity: "W" } }, { position: [[480 - 4 * 18, 20]] }, { text: "Live harbour traffic", options: { size: 2 } },
    { write: { foregroundIntensity: silver } }, { position: [[plot.x, plot.y]] }, { vector: [[plot.x, plot.y + plot.height], [plot.x + plot.width, plot.y + plot.height]] },
  ],
});
g.drawing("panel", { x: plot.x, y: plot.y, clip: { x: 0, y: 0, width: plot.width, height: plot.height } });
// A bar is ReGIS's shaded line: its top edge, shaded down to a reference line plot.height below (W(S1[,+320])).
g.macrograph("bar", [{ vector: [["+64", null]], write: { foregroundIntensity: bar, shading: { toY: `+${plot.height}` } } }]);
for (let i = 0; i < 8; i++) g.drawing(`bar-${i}`, { parent: "panel", x: 8 + i * 80, y: plot.height, contents: [{ call: "bar" }] });
let updates = 0;
new EventSource("traffic").addEventListener("message", (event) => {
  const values = JSON.parse(event.data) as number[];
  values.forEach((value, i) => g.animate(`bar-${i}`, [{ y: plot.height - value * unit }], { duration: 500, easing: "ease-out" }));
  nt.log(`UPDATE ${++updates}`);
});
