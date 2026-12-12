/*! nt { "api": 3, "renderer": "naplps" } */
// Task 1, minimal variant, NAPLPS: in the power-up colour mode 0, SET COLOR names the colour to draw with; then
// SET & ARC (filled) with one step, the full circle on that diameter (5.3.3.3).
nt.naplps.paint([{ op: "setColor", colors: [{ green: 1, red: 1, blue: 0 }] }, { op: "setArc", start: [0.375, 0.28125], steps: [[0.25, 0]], filled: true }]);
