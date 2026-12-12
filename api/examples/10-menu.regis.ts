/*! nt { "api": 3, "renderer": "regis", "pointer": "press", "keys": ["Tab", "ArrowUp", "ArrowDown", "Enter"] } */
// Task 10, ReGIS: four buttons with the receiver's hover (H) and pressed (A) looks, and the focus as the
// alternative look (N) forced by the ANIMATE look operation. Tab and the arrows move the focus; Enter or a click activates.
const g = nt.regis;
const items = ["Tides", "Weather", "Ferries", "Harbour cam"];
const dark = g.outputMap.define("button", { h: 0, l: 27, s: 100 });
const bright = g.outputMap.define("hover", "B");
const gold = g.outputMap.define("focus", { h: 172, l: 50, s: 100 });
const face = (id: string, paper: RegisForegroundIntensity, ink: RegisForegroundIntensity, text: string): void =>
  g.drawing(id, {
    shown: false,
    contents: [
      // The face: its top edge shaded down 48 pixels, W(S1[,+48]), ReGIS's filled box.
      { vector: [["+200", null]], write: { foregroundIntensity: paper, shading: { toY: "+48" } } },
      { write: { foregroundIntensity: ink } }, { position: [["-180", "+14"]] }, { text, options: { size: 1 } },
    ],
  });
items.forEach((text, i) => {
  face(`item-${i}`, dark, "W", text);
  face(`item-${i}-hover`, bright, "W", text);
  face(`item-${i}-pressed`, "C", "D", text);
  face(`item-${i}-focus`, gold, "D", text);
  g.drawing(`button-${i}`, {
    class: "button", detectable: true, label: text, x: 40, y: 80 + i * 64,
    source: `item-${i}`, hover: `item-${i}-hover`, pressed: `item-${i}-pressed`, alternative: `item-${i}-focus`,
  });
  g.drawing(`panel-${i}`, {
    class: "panel", shown: i === 0, x: 300, y: 100,
    contents: [{ write: { foregroundIntensity: "W" } }, { text: `${text}: panel ${i + 1}`, options: { size: 3 } }],
  });
});
let focus = 0;
const focusOn = (i: number): void => {
  g.animation.look(`button-${focus}`, null);
  focus = (i + items.length) % items.length;
  g.animation.look(`button-${focus}`, "alternative");
};
const activate = (i: number): void => {
  focusOn(i);
  g.set(".panel", { shown: false });
  g.set(`panel-${i}`, { shown: true });
  nt.log(`ACTIVATE ${i + 1}`);
};
focusOn(0);
g.on("click", ".button", (event) => activate(Number(event.id.slice("button-".length))));
nt.addEventListener("keydown", (event) => {
  if (event.key === "Tab" || event.key === "ArrowDown") focusOn(focus + 1);
  else if (event.key === "ArrowUp") focusOn(focus - 1);
  else if (event.key === "Enter") activate(focus);
  else return;
  event.preventDefault();
});
