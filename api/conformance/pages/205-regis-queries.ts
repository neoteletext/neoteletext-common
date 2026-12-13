/*! nt { "api": 3, "renderer": "regis" } */
// ReGIS: bounds, overlaps, hits, measure and rotated (script-api.md sections 3.9, 6.5 and 6.13)
// Ticks: 60
const g = nt.regis;
const SIDE = 40;
const BOX = "Regis.bounds,RegisBox.x,RegisBox.y,RegisBox.width,RegisBox.height";
const MEASURE = "Regis.measure,RegisMeasure.width,RegisMeasure.height";
const ROTATED = "Regis.rotated";

/** A filled square at the drawing's own origin (section 6.5: a line shaded to a reference line). */
const square: RegisContents = [{ position: [[0, 0]] }, { vector: [[SIDE, 0]], write: { shading: { toY: SIDE } } }];
g.drawing("a", { x: 100, y: 100, contents: square });
g.drawing("b", { x: 120, y: 120, class: "target", layer: 1, contents: square });
g.drawing("c", { x: 130, y: 110, class: "target", layer: 2, contents: square });
g.drawing("d", { x: 110, y: 130, class: "target", layer: 1, order: 5, contents: square });
g.drawing("far", { x: 600, y: 400, class: "target", contents: square });
g.drawing("hidden", { x: 100, y: 100, shown: false, contents: square });
// The same circle written as ReGIS text and as typed commands (section 6.5's example).
g.drawing("sun-text", { contents: regis`P[480,270]W(I(Y))F(C[+120])` });
g.drawing("sun-typed", { contents: [{ position: [[480, 270]] }, { write: { foregroundIntensity: "Y" } }, { fill: [{ curve: { circle: { through: ["+120", null] } } }] }] });

conformance.after(1, "regis.query.drawn", () => {
  const a = g.bounds("a");
  conformance.ok("regis.query.bounds", BOX, "the square's bounds start at its x and y and cover its side", a !== null && a.x === 100 && a.y === 100 && a.width >= SIDE && a.width <= SIDE + 1 && a.height >= SIDE && a.height <= SIDE + 1, a);
  conformance.equal("regis.query.bounds-hidden", "Regis.bounds", "a drawing not shown has null bounds (section 6.13)", g.bounds("hidden"), null);
  conformance.equal("regis.query.forms-alike", BOX, "the text and typed forms of one picture have the same bounds (section 6.5)", g.bounds("sun-text"), g.bounds("sun-typed"));
  conformance.equal("regis.query.overlaps", "Regis.overlaps", "overlapping drawings overlap", g.overlaps("a", "b"), true);
  conformance.equal("regis.query.overlaps-apart", "Regis.overlaps", "drawings apart do not", g.overlaps("a", "far"), false);
  conformance.equal("regis.query.overlaps-symmetric", "Regis.overlaps", "overlaps is the same either way round", g.overlaps("b", "a"), true);
  conformance.equal("regis.query.hits", "Regis.hits", "hits gives the drawings of the class over a, topmost first: layer 2, then layer 1 by order (section 6.4)", g.hits("a", ".target"), ["c", "d", "b"]);
  conformance.equal("regis.query.hits-id", "Regis.hits", "hits with an id target", g.hits("a", "b"), ["b"]);
  conformance.equal("regis.query.hits-none", "Regis.hits", "hits gives none when none overlaps", g.hits("far", "a"), []);
  g.set("a", { x: 150 });
  conformance.after(1, "regis.query.moved", () => {
    const moved = g.bounds("a");
    conformance.ok("regis.query.bounds-set", `${BOX},Regis.set`, "after set the bounds move with x", moved !== null && a !== null && moved.x === 150 && moved.width === a.width, moved);
  });
});
conformance.throws("regis.query.bounds-unknown", "Regis.bounds", "bounds of an id that names nothing is a TypeError (section 3.8)", "TypeError", () => g.bounds("no-such-drawing"));
conformance.throws("regis.query.bounds-type", "Regis.bounds", "bounds of a number is a TypeError", "TypeError", () => conformance.call(g, "bounds", 1));
conformance.throws("regis.query.overlaps-unknown", "Regis.overlaps", "overlaps of an id that names nothing is a TypeError", "TypeError", () => g.overlaps("a", "no-such-drawing"));
conformance.throws("regis.query.hits-unknown", "Regis.hits", "hits of an id that names nothing is a TypeError", "TypeError", () => g.hits("no-such-drawing", ".target"));

// ---------------------------------------------------------------- measure (section 6.13; VT 7.5, table 7-3)

// Section 6.5: size 0 a 9 by 10 display cell, 1 9 by 20, 2 18 by 30, 3 27 by 45; each character moves on by the cell.
const CELLS: readonly (readonly [size: number, width: number, height: number])[] = [[0, 9, 10], [1, 9, 20], [2, 18, 30], [3, 27, 45]];
const TEXT = "abc";
for (const [size, width, height] of CELLS) {
  conformance.equal(`regis.measure.size-${size}`, MEASURE, `three characters at size ${size} take three ${width} by ${height} cells`, g.measure(TEXT, { size }), { width: width * TEXT.length, height });
}
conformance.throws("regis.measure.size-past", "Regis.measure", "size 17 is a RangeError", "RangeError", () => g.measure(TEXT, { size: 17 }));
conformance.throws("regis.measure.type", "Regis.measure", "measure of a number is a TypeError", "TypeError", () => conformance.call(g, "measure", 5));

// ---------------------------------------------------------------- rotated (section 6.13)

/** The first extent of the first command of `commands`, as JSON. */
const firstExtent = (commands: readonly RegisCommand[]): string => JSON.stringify((commands[0] as { position?: readonly unknown[] } | undefined)?.position?.[0]);
conformance.equal("regis.rotated.quarter", ROTATED, "a point east of the pivot turned 90 degrees counterclockwise is north of it: exact at 90 (section 6.13)", firstExtent(g.rotated([{ position: [[110, 100]] }], 90, [100, 100])), "[100,90]");
conformance.equal("regis.rotated.half", ROTATED, "turned 180 degrees it is west", firstExtent(g.rotated([{ position: [[110, 100]] }], 180, [100, 100])), "[90,100]");
conformance.equal("regis.rotated.zero", ROTATED, "turned 0 degrees it stays", firstExtent(g.rotated([{ position: [[110, 100]] }], 0, [100, 100])), "[110,100]");
conformance.equal("regis.rotated.halves", ROTATED, "60 degrees: x 100.5 rounds away from zero to 101, y 99.13 to 99 (section 6.13)", firstExtent(g.rotated([{ position: [[101, 100]] }], 60, [100, 100])), "[101,99]");
conformance.equal("regis.rotated.default-pivot", ROTATED, "with no pivot it turns about [0, 0]: [10, 0] turned -90 degrees, clockwise, is [0, 10]", firstExtent(g.rotated([{ position: [[10, 0]] }], -90)), "[0,10]");
conformance.returns("regis.rotated.text-form", ROTATED, "ReGIS text turns as the typed form does (section 6.13)", () => firstExtent(g.rotated(regis`P[110,100]`, 90, [100, 100])), (extent) => extent === "[100,90]");
conformance.returns("regis.rotated.text-45", ROTATED, "text at a multiple of 45 degrees turns", () => g.rotated([{ position: [[110, 100]] }, { text: "A" }], 45, [100, 100]));
conformance.returns("regis.rotated.pixel-vectors-90", ROTATED, "pixel vectors at a multiple of 45 degrees turn", () => g.rotated([{ position: [[110, 100]] }, { vector: [{ pixelVectors: "0246" }] }], 90, [100, 100]));
conformance.throws("regis.rotated.text-30", ROTATED, "text at 30 degrees is a RangeError", "RangeError", () => g.rotated([{ position: [[110, 100]] }, { text: "A" }], 30, [100, 100]));
conformance.throws("regis.rotated.pixel-vectors-30", ROTATED, "pixel vectors at 30 degrees are a RangeError", "RangeError", () => g.rotated([{ position: [[110, 100]] }, { vector: [{ pixelVectors: "0" }] }], 30, [100, 100]));
conformance.throws("regis.rotated.interpolated", ROTATED, "an interpolated curve is a RangeError", "RangeError", () => g.rotated([{ position: [[110, 100]] }, { curve: { open: [[120, 110], [130, 100]] } }], 90, [100, 100]));
g.macrograph("dot", regis`V[]`);
conformance.throws("regis.rotated.macrograph", ROTATED, "a macrograph call is a RangeError", "RangeError", () => g.rotated([{ position: [[110, 100]] }, { call: "dot" }], 90, [100, 100]));
conformance.throws("regis.rotated.raw", ROTATED, "raw is a RangeError", "RangeError", () => g.rotated([{ raw: "P[110,100]" }], 90, [100, 100]));
conformance.throws("regis.rotated.degrees-type", ROTATED, "degrees that are not a number are a TypeError", "TypeError", () => conformance.call(g, "rotated", [{ position: [[1, 1]] }], "90"));
conformance.finish();
