/*! nt { "api": 3, "renderer": "naplps" } */
// Task 7, NAPLPS: three panels revealed a second apart by the receiver's WAIT, and a caption in English, Greek and Arabic.
const n = nt.naplps;
const NOMINAL_WHITE = 7;
const U = 1 / 256;
const navy = n.colorMap.define("navy", { green: 0, red: 0, blue: 0.5 });
const panels: { fill: NaplpsEntry; title: string }[] = [
  { fill: n.colorMap.define("red", { green: 0, red: 1, blue: 0 }), title: "Catch" },
  { fill: n.colorMap.define("green", { green: 1, red: 0, blue: 0 }), title: "Fleet" },
  { fill: n.colorMap.define("magenta", { green: 0, red: 1, blue: 1 }), title: "Trade" },
];
const yellow = n.colorMap.define("yellow", { green: 1, red: 1, blue: 0 });
n.paint([
  { op: "selectColor", entry: navy },
  { op: "reset", screen: "drawing-color" },
  ...panels.flatMap(({ fill, title }, i): NaplpsInstruction[] => [
    ...(i === 0 ? [] : [{ op: "wait", tenths: 10 } as const]),
    { op: "selectColor", entry: fill },
    { op: "setRectangle", pairs: [[[(8 + i * 82) * U, 32 * U], [75 * U, 80 * U]]], filled: true },
    { op: "selectColor", entry: NOMINAL_WHITE },
    { op: "gridText", row: 7, column: 5 + i * 26, text: title },
  ]),
  { op: "wait", tenths: 10 },
  { op: "selectColor", entry: yellow },
  { op: "gridText", row: 23, column: 4, text: "The harbour in numbers" },
  { op: "gridText", row: 24, column: 4, text: "Το λιμάνι σε αριθμούς", language: "el" },
  { op: "gridText", row: 25, column: 62, text: "الميناء بالأرقام", language: "ar" },
]);
