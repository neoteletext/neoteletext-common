/*! nt { "api": 3, "renderer": "regis", "network": true, "pointer": "press" } */
// Task 14, ReGIS: a gauge, a live sparkline, an eight-row status table and a bar panel, fed at different rates.
// Each panel is a clipped parent drawing; each changing part is a child whose contents are defined again.
// Clicking a panel expands it over the others; a second click puts it back.
const g = nt.regis;
const PANEL = { width: 380, height: 220 };
const FULL = { x: 0, y: 0, width: 780, height: 460 };
const SPARK_POINTS = 60;
const names = ["gauge", "spark", "status", "bars"];
const grey = g.outputMap.define("grey", { l: 50 });
const orange = g.outputMap.define("orange", { h: 152, l: 50, s: 100 });
const home = (i: number): { x: number; y: number } => ({ x: 10 + (i % 2) * 400, y: 10 + Math.floor(i / 2) * 240 });
const frame: RegisCommand[] = [{ write: { foregroundIntensity: grey } }, { vector: [{ begin: "bounded" }, [`+${PANEL.width}`, null], [null, `+${PANEL.height}`], [`-${PANEL.width}`, null], { end: true }] }];
names.forEach((name, i) =>
  g.drawing(name, {
    class: "panel", detectable: true, layer: 1, ...home(i), clip: { x: 0, y: 0, ...PANEL },
    contents: [...frame, { write: { foregroundIntensity: "W" } }, { position: [[8, 6]] }, { text: name.toUpperCase() }],
  }),
);
// The gauge's dial: C(A d C): an arc of 180 degrees about the centre, from the current position, counterclockwise.
g.drawing("gauge-dial", { parent: "gauge", contents: [{ write: { foregroundIntensity: "W" } }, { position: [[310, 180]] }, { curve: { arc: 180, center: [190, 180] } }] });
g.drawing("gauge-needle", { parent: "gauge" });
g.drawing("spark-line", { parent: "spark" });
for (let row = 0; row < 8; row++) g.drawing(`status-${row}`, { parent: "status", x: 8, y: 30 + row * 22 });
g.drawing("bars-values", { parent: "bars" });

const spark: number[] = [];
const feed = new EventSource("dashboard");
feed.addEventListener("gauge", (event) => {
  const radians = ((180 + 1.8 * Number(event.data)) * Math.PI) / 180; // 0 to 100 across the upper half
  g.define("gauge-needle", [{ write: { foregroundIntensity: orange } }, { position: [[190, 180]] }, { vector: [[190 + Math.round(110 * Math.cos(radians)), 180 + Math.round(110 * Math.sin(radians))]] }]);
});
feed.addEventListener("spark", (event) => {
  spark.push(Number(event.data));
  if (spark.length > SPARK_POINTS) spark.shift();
  const points = spark.map((value, i): RegisExtent => [10 + i * 6, 200 - Math.round(value * 1.6)]);
  g.define("spark-line", [{ write: { foregroundIntensity: "G" } }, { position: [points[0]] }, { vector: points.slice(1) }]);
});
feed.addEventListener("status", (event) => {
  const rows = JSON.parse(event.data) as string[];
  rows.forEach((text, row) => g.define(`status-${row}`, [{ write: { foregroundIntensity: "W" } }, { text }]));
});
feed.addEventListener("bars", (event) => {
  const values = JSON.parse(event.data) as number[];
  // W(S[,200]): each horizontal line is shaded down to the baseline, ReGIS's own bar idiom.
  g.define("bars-values", [
    { write: { foregroundIntensity: "C", shading: { toY: 200 } } },
    ...values.flatMap((value, i): RegisCommand[] => [{ position: [[20 + i * 44, 200 - value]] }, { vector: [["+36", null]] }]),
  ]);
});

let expanded: string | null = null;
g.on("click", ".panel", (event) => {
  const name = event.path[event.path.length - 1];
  if (expanded === null) {
    expanded = name;
    g.set(".panel", { shown: false });
    g.set(name, { shown: true, clip: FULL });
    g.animate(name, [{ x: 10, y: 10 }], { duration: 300, easing: "ease-out" });
    nt.log(`EXPAND ${name}`);
  } else {
    const back = expanded;
    expanded = null;
    g.set(back, { clip: { x: 0, y: 0, ...PANEL } });
    g.animate(back, [home(names.indexOf(back))], { duration: 300, easing: "ease-in" }).finished.then(() => g.set(".panel", { shown: true }));
    nt.log(`COLLAPSE ${back}`);
  }
});
