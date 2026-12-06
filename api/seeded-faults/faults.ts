nt.naplps.paint([{ op: "setColor", colors: ["#fff"] }]);                 // 1 hex colour in NAPLPS
nt.naplps.paint([{ op: "selectColor", entry: "white" }]);                 // 2 teletext colour name in NAPLPS
nt.naplps.paint([{ op: "domain", multiValueBytes: 9 }]);                  // 3 longer than Table 5
nt.naplps.paint([{ op: "texture", line: "dot-dash" }]);                   // 4 not Table 12's name
nt.naplps.paint([{ op: "reset", colorMap: "map-only" }]);                 // 5 the old RESET name
nt.regis.drawing("a", { contents: [{ write: { foregroundIntensity: "#fd0" } }] }); // 6 hex in ReGIS
const w: 800 = nt.regis.width;                                            // 7 the old screen
nt.teletext.page.put(1, 1, "x", { ink: "red" });                          // 8 not EN 300 706's term
nt.teletext.colourMap.define("a", "#ffaa00");                             // 9 finer than 4 bits a primary
const l: 25 = nt.teletext.level;                                          // 10 not the standard's level number
nt.teletext.overlay.fullRowColor(1, 2);                                   // 11 renamed
nt.naplps.paint([{ op: "mosaics", cells: [1] }]);                         // 12 codes, not cells
// Version 4 (REVIEW-REQ-7784.md section 9):
nt.regis.drawing("b", { contents: [{ write: { pattern: "111001001" } }] }); // 13 a binary pattern is 2 to 8 bits (3.2.2)
nt.regis.colorMap.define("c", "R");                                       // 14 the manual's term is the output map
nt.regis.drawing("d", { contents: [{ write: { foreground: 1 } }] });      // 15 the manual's term is foreground intensity
nt.regis.background(0);                                                   // 16 S(I) is a screen option of the base
nt.regis.set("e", { visible: false });                                    // 17 the common vocabulary is `shown`
nt.regis.delete("f");                                                     // 18 the common vocabulary is `remove`
nt.regis.drawing("g", { contents: [{ text: "x", options: { direction: 90 } }] }); // 19 the manual's term is string tilt
nt.naplps.paint([{ op: "setRectangle", corner: [0, 0], sizes: [[0.1, 0.1]] }]); // 20 SET & RECTANGLE is corner-and-size pairs
nt.naplps.paint([{ op: "field", origin: [0, 0] }]);                       // 21 FIELD has no origin-only form (5.3.3.6.2)
nt.naplps.paint([{ op: "blink", groups: [{ to: 1, on: 1, off: 1 }, { to: 2, on: 1, off: 1 }] }]); // 22 only the last group may leave out its delay
nt.naplps.paint([{ op: "incrementalPoint", bitsPerPel: 4, rows: [[1]] }]); // 23 the standard's term is the packing counter
nt.naplps.paint([{ op: "rect", sizes: [[0.1, 0.1]] }]);                   // 24 RECTANGLE in full
nt.teletext.page.settings({ colourTableRemapping: { foregroundClut: 3, backgroundClut: 0 } }); // 25 not one of Table 4's eight
nt.teletext.page.settings({ sidePanels: { leftSidePanel: true, rightSidePanel: false, numberOfColumnsInSidePanels: 16 } }); // 26 no Side Panel Status Flag
nt.teletext.defineObject("h", { type: "passive", triplets: [{ function: "passiveObjectInvocation", object: { source: "local", id: "i" } }] }); // 27 a Passive Object invokes nothing (13.5)
nt.teletext.enhancement.program([{ function: "drcsCharacterInvocation", column: 0, code: 1 }]); // 28 DRCS is banned (REQ-2196)
nt.teletext.sprite("j", { frames: ["k"], row: 1, column: 1, rows: 1, columns: 1, kind: "active" }); // 29 the type is the object definition's
nt.teletext.enhancement.put(1, 1, "x", { set: "g3" });                    // 30 G3 is a triplet by its code, not a string
nt.regis.on("click", "m", (event) => event.deltaY);                       // 31 only a wheel event has deltas
nt.teletext.enhancement.program([{ function: "fullRowColour", row: 1, colour: 4, toBottom: true, column: 3 }]); // 32 Full Row Colour sets column 0 itself
nt.regis.load(1, "a", { A: [0] });                                         // 33 L is withdrawn (DEC-7800)
nt.regis.drawing("n", { contents: [{ text: "x", options: { alphabet: 1 } }] }); // 34 no loadable alphabets (DEC-7800)
nt.regis.drawing("o", { contents: [{ text: "x", options: { characterSet: { gl: "(>" } } }] }); // 35 DEC Technical is not a provided set
void w; void l;
