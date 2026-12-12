/*! nt { "api": 3, "renderer": "regis", "pointer": "press" } */
// The ReGIS-text twin of 09-clickable-map.regis.ts (DEC-7818): the same picture and logic, written in ReGIS's own text
// through the `regis` template; both forms produce the same commands.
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
const sea = g.outputMap.define("sea", { h: 0, l: 27, s: 100 });
const land = g.outputMap.define("land", { h: 257, l: 37, s: 64 });
const lit = g.outputMap.define("lit", { h: 172, l: 50, s: 100 });
const coast = g.outputMap.define("coast", { h: 0, l: 0, s: 0 });
g.screen(regis`S(I${sea})S(E)`);
const shape = (points: RegisExtent[], location: number): RegisText =>
  regis`W(I${location})P${points[0]}F(V${points.slice(1)}${points[0]})W(I${coast})V(B)${points.slice(1)}(E)`;
regions.forEach(({ name, points }, i) => {
  g.drawing(`region-${i}-lit`, { shown: false, contents: shape(points, lit) });
  g.drawing(`region-${i}`, { class: "region", detectable: true, label: name, hover: `region-${i}-lit`, contents: shape(points, land) });
});
g.drawing("caption", { layer: 3 });
g.on("click", ".region", (event) => {
  const name = regions[Number(event.id.slice("region-".length))].name;
  nt.log(`SELECTED ${name}`);
  g.define("caption", regis`W(I(W))P[${480 - name.length * 9},480]T(S2)${name}`);
});
