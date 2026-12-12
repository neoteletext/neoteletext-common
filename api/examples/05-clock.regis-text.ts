/*! nt { "api": 3, "renderer": "regis", "tick": 60 } */
// The ReGIS-text twin of 05-clock.regis.ts (DEC-7818): the same picture and logic, written in ReGIS's own text
// through the `regis` template; both forms produce the same commands.
// Task 5, ReGIS: an analogue clock. Each hand's contents are defined again every second (D(B n) … D(E));
// a hand whose encoding did not change sends nothing.
const g = nt.regis;
const cx = 480;
const cy = 270;
const at = (turn: number, length: number): RegisExtent => [
  cx + Math.round(length * Math.sin(turn * 2 * Math.PI)),
  cy - Math.round(length * Math.cos(turn * 2 * Math.PI)),
];
g.drawing("face", {
  contents: regis`W(I(W))P[${cx},${cy}]C[+200]${Array.from({ length: 12 }, (_, hour) => regis`P${at(hour / 12, 180)}V${at(hour / 12, 195)}`)}`,
});
const hands = ["hour", "minute", "second"];
hands.forEach((id) => g.drawing(id, { layer: 1 }));
const hand = (id: string, turn: number, length: number, colour: RegisText): void =>
  g.define(id, regis`W(I(${colour}))P[${cx},${cy}]V${at(turn, length)}`);
const show = (): void => {
  const now = new Date();
  const seconds = now.getSeconds();
  const minutes = now.getMinutes() + seconds / 60;
  const hours = (now.getHours() % 12) + minutes / 60;
  hand("hour", hours / 12, 110, regis`W`);
  hand("minute", minutes / 60, 170, regis`W`);
  hand("second", seconds / 60, 185, regis`R`);
};
show();
nt.addEventListener("tick", show);
