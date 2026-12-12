/*! nt { "api": 3, "renderer": "regis", "tick": 60 } */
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
  contents: [
    { write: { foregroundIntensity: "W" } },
    { position: [[cx, cy]] },
    { curve: { circle: { through: ["+200", null] } } },
    ...Array.from({ length: 12 }, (_, hour): RegisCommand[] => [{ position: [at(hour / 12, 180)] }, { vector: [at(hour / 12, 195)] }]).flat(),
  ],
});
const hands = ["hour", "minute", "second"];
hands.forEach((id) => g.drawing(id, { layer: 1 }));
const hand = (id: string, turn: number, length: number, foregroundIntensity: RegisForegroundIntensity): void =>
  g.define(id, [{ write: { foregroundIntensity } }, { position: [[cx, cy]] }, { vector: [at(turn, length)] }]);
const show = (): void => {
  const now = new Date();
  const seconds = now.getSeconds();
  const minutes = now.getMinutes() + seconds / 60;
  const hours = (now.getHours() % 12) + minutes / 60;
  hand("hour", hours / 12, 110, "W");
  hand("minute", minutes / 60, 170, "W");
  hand("second", seconds / 60, 185, "R");
};
show();
nt.addEventListener("tick", show);
