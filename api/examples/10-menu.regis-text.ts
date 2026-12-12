/*! nt { "api": 3, "renderer": "regis", "pointer": "press", "keys": ["Tab", "ArrowUp", "ArrowDown", "Enter"] } */
// The ReGIS-text twin of 10-menu.regis.ts (DEC-7818): the same picture and logic, written in ReGIS's own text
// through the `regis` template; both forms produce the same commands.
// Task 10, ReGIS: four buttons with the receiver's hover (H) and pressed (A) looks, and the focus as the
// alternative look (N) forced by the ANIMATE look operation. Tab and the arrows move the focus; Enter or a click activates.
const g = nt.regis;
const items = ["Tides", "Weather", "Ferries", "Harbour cam"];
const dark = g.outputMap.define("button", { h: 0, l: 27, s: 100 });
const bright = g.outputMap.define("hover", "B");
const gold = g.outputMap.define("focus", { h: 172, l: 50, s: 100 });
const face = (id: string, paper: RegisText, ink: RegisText, text: string): void =>
  g.drawing(id, { shown: false, contents: regis`V(W(I${paper},S1[,+48]))[+200]W(I${ink})P[-180,+14]T(S1)${text}` });
items.forEach((text, i) => {
  face(`item-${i}`, regis`${dark}`, regis`(W)`, text);
  face(`item-${i}-hover`, regis`${bright}`, regis`(W)`, text);
  face(`item-${i}-pressed`, regis`(C)`, regis`(D)`, text);
  face(`item-${i}-focus`, regis`${gold}`, regis`(D)`, text);
  g.drawing(`button-${i}`, {
    class: "button", detectable: true, label: text, x: 40, y: 80 + i * 64,
    source: `item-${i}`, hover: `item-${i}-hover`, pressed: `item-${i}-pressed`, alternative: `item-${i}-focus`,
  });
  g.drawing(`panel-${i}`, { class: "panel", shown: i === 0, x: 300, y: 100, contents: regis`W(I(W))T(S3)${`${text}: panel ${i + 1}`}` });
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
