/*! nt { "api": 3, "renderer": "regis", "pointer": "press" } */
// Task 9, ReGIS: six regions; each is a detectable drawing whose hover look (H) is a hidden drawing in gold,
// which the receiver draws under the pointer; picking is exact to the pixel. A click names the region.
const g = nt.regis;
const regions: { name: string; points: RegisExtent[] }[] = [
  { name: "North", points: [[100, 40], [380, 40], [360, 180], [120, 200]] },
  { name: "East", points: [[380, 40], [700, 60], [680, 220], [360, 180]] },
  { name: "West", points: [[120, 200], [360, 180], [340, 320], [80, 330]] },
  { name: "Centre", points: [[360, 180], [680, 220], [620, 340], [340, 320]] },
  { name: "South", points: [[80, 330], [340, 320], [320, 440], [120, 450]] },
  { name: "Isles", points: [[340, 320], [620, 340], [600, 450], [320, 440]] },
];
// Exact colours are locations: a letter matches the closest location, which a defined colour can change.
const sea = g.outputMap.define("sea", { h: 0, l: 27, s: 100 });
const land = g.outputMap.define("land", { h: 257, l: 37, s: 64 });
const lit = g.outputMap.define("lit", { h: 172, l: 50, s: 100 });
const coast = g.outputMap.define("coast", { h: 0, l: 0, s: 0 });
// The sea is the base: S(I) chooses the background location and S(E) erases the base to it (sections 2.5, 2.7).
g.screen([{ screen: [{ backgroundIntensity: sea }, { erase: true }] }]);
const shape = (points: RegisExtent[], foregroundIntensity: number): RegisCommand[] => [
  { write: { foregroundIntensity } }, { position: [points[0]] }, { fill: [{ vector: [...points.slice(1), points[0]] }] },
  { write: { foregroundIntensity: coast } }, { vector: [{ begin: "bounded" }, ...points.slice(1), { end: true }] },
];
regions.forEach(({ name, points }, i) => {
  g.drawing(`region-${i}-lit`, { shown: false, contents: shape(points, lit) });
  g.drawing(`region-${i}`, { class: "region", detectable: true, label: name, hover: `region-${i}-lit`, contents: shape(points, land) });
});
g.drawing("caption", { layer: 3 });
g.on("click", ".region", (event) => {
  const name = regions[Number(event.id.slice("region-".length))].name;
  nt.log(`SELECTED ${name}`);
  g.define("caption", [{ write: { foregroundIntensity: "W" } }, { position: [[480 - name.length * 9, 480]] }, { text: name, options: { size: 2 } }]);
});
