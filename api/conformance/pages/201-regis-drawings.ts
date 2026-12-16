/*! nt { "api": 3, "renderer": "regis" } */
// ReGIS: numbered drawings, their ids and attributes, set, remove and removeAll (script-api.md sections 3.9 and 6.4)
// Ticks: 60
const g = nt.regis;
/** Section 10.6: an id's bytes, a label's bytes, a frame list's entries, the paint rate. */
const MAX_ID_BYTES = 255;
const MAX_LABEL_BYTES = 255;
const MAX_FRAME_ENTRIES = 65536;
const MAX_PAINT_RATE = 32767;
/** Section 6.4: x and y are signed 16-bit; order is NtOrder's -128 to 127 (section 3.9); layers 0 to 3. */
const SIGNED_16_LEAST = -32768;
const SIGNED_16_GREATEST = 32767;
const ORDER_LEAST = -128;
const ORDER_GREATEST = 127;
const LAYER_GREATEST = 3;

const DRAWING = "Regis.drawing";
const SET = "Regis.set";
const box = [{ position: [[100, 100]] }, { vector: [[200, 100], [200, 200], [100, 200], [100, 100]] }] as const;

/** Passes when `run` throws a TypeError or a RangeError: the specification says the call is refused, not which. */
function refused(id: string, members: string, description: string, run: () => unknown): void {
  let seen: unknown = "returned";
  try {
    run();
  } catch (error) {
    seen = error instanceof Error ? error.name : String(error);
  }
  conformance.ok(id, members, description, seen === "TypeError" || seen === "RangeError", seen);
}

// ---------------------------------------------------------------- ids (section 3.9)

conformance.returns("regis.drawing.make", DRAWING, "a drawing with contents", () => g.drawing("box", { contents: box }));
conformance.returns("regis.drawing.group", DRAWING, "a drawing with no contents is a group", () => g.drawing("group"));
{
  let message = "";
  let name = "returned";
  try {
    g.drawing("box", { contents: box });
  } catch (error) {
    name = error instanceof Error ? error.name : String(error);
    message = error instanceof Error ? error.message : "";
  }
  conformance.ok("regis.drawing.duplicate", DRAWING, "a second drawing with an id in use is a TypeError naming it (section 6.4)", name === "TypeError" && message.includes("box"), `${name}: ${message}`);
}
conformance.returns("regis.drawing.id-max", DRAWING, "an id of MAX_ID_BYTES bytes", () => g.drawing("i".repeat(MAX_ID_BYTES)));
conformance.throws("regis.drawing.id-past", DRAWING, "an id one byte past MAX_ID_BYTES is a RangeError naming it", "RangeError", () => g.drawing("i".repeat(MAX_ID_BYTES + 1)), "MAX_ID_BYTES");
conformance.returns("regis.drawing.id-utf8-max", DRAWING, "an id is counted in bytes of UTF-8: 127 two-byte letters fit", () => g.drawing("é".repeat(Math.floor(MAX_ID_BYTES / 2))));
conformance.throws("regis.drawing.id-utf8-past", DRAWING, "128 two-byte letters pass MAX_ID_BYTES", "RangeError", () => g.drawing("è".repeat(Math.floor(MAX_ID_BYTES / 2) + 1)), "MAX_ID_BYTES");
refused("regis.drawing.id-empty", DRAWING, "an empty id is refused: an id is 1 to MAX_ID_BYTES bytes", () => g.drawing(""));
refused("regis.drawing.id-class", DRAWING, "an id starting with a full stop is refused (section 3.9)", () => g.drawing(".dot"));
conformance.throws("regis.drawing.id-type", DRAWING, "an id that is not a string is a TypeError", "TypeError", () => conformance.call(g, "drawing", 7));

// ---------------------------------------------------------------- define (section 6.4)

const DEFINE = "Regis.define";
conformance.returns("regis.define.again", DEFINE, "define gives a drawing new contents", () => g.define("box", [{ position: [[10, 10]] }, { vector: [[20, 20]] }]));
conformance.returns("regis.define.same", DEFINE, "define with the contents last sent is taken (and sends nothing)", () => g.define("box", [{ position: [[10, 10]] }, { vector: [[20, 20]] }]));
conformance.returns("regis.define.text", DEFINE, "define with ReGIS text", () => g.define("group", regis`P[300,300]V[310,310]`));
conformance.throws("regis.define.unknown", DEFINE, "define of an id that names nothing is a TypeError (section 3.8)", "TypeError", () => g.define("no-such-drawing", box));
conformance.throws("regis.define.bad-contents", DEFINE, "define with a refused command changes nothing and is a TypeError", "TypeError", () => conformance.call(g, "define", "box", [{ raw: "D(Z)" }]));

// ---------------------------------------------------------------- attributes (section 6.4's table)

let next = 0;
/** Makes a new drawing with these attributes, given as data so that the host's own checks are what is tested. */
const make = (attributes: object): unknown => conformance.call(g, "drawing", `attributes-${next++}`, attributes);
conformance.returns("regis.attr.x-least", DRAWING, "x of -32,768, the least signed 16-bit value", () => make({ x: SIGNED_16_LEAST }));
conformance.returns("regis.attr.x-greatest", DRAWING, "x of 32,767", () => make({ x: SIGNED_16_GREATEST }));
conformance.throws("regis.attr.x-past", DRAWING, "x of 32,768 is past signed 16 bits", "RangeError", () => make({ x: SIGNED_16_GREATEST + 1 }));
conformance.throws("regis.attr.y-below", DRAWING, "y of -32,769 is past signed 16 bits", "RangeError", () => make({ y: SIGNED_16_LEAST - 1 }));
conformance.throws("regis.attr.x-type", DRAWING, "x that is not a number is a TypeError", "TypeError", () => make({ x: "10" }));
conformance.returns("regis.attr.order-least", DRAWING, "order -128 (NtOrder, section 3.9)", () => make({ order: ORDER_LEAST }));
conformance.returns("regis.attr.order-greatest", DRAWING, "order 127", () => make({ order: ORDER_GREATEST }));
conformance.throws("regis.attr.order-past", DRAWING, "order 128 is out of -128 to 127", "RangeError", () => make({ order: ORDER_GREATEST + 1 }));
conformance.throws("regis.attr.order-below", DRAWING, "order -129 is out of -128 to 127", "RangeError", () => make({ order: ORDER_LEAST - 1 }));
conformance.returns("regis.attr.layer-zero", DRAWING, "layer 0, the background (section 6.4)", () => make({ layer: 0 }));
conformance.returns("regis.attr.layer-greatest", DRAWING, "layer 3, the overlay", () => make({ layer: LAYER_GREATEST }));
conformance.throws("regis.attr.layer-past", DRAWING, "layer 4 is a RangeError: layers are 0 to 3", "RangeError", () => make({ layer: LAYER_GREATEST + 1 }));
conformance.throws("regis.attr.shown-type", DRAWING, "shown that is not a boolean is a TypeError", "TypeError", () => make({ shown: "yes" }));
conformance.throws("regis.attr.detectable-type", DRAWING, "detectable that is not a boolean is a TypeError", "TypeError", () => make({ detectable: 1 }));
conformance.returns("regis.attr.paint-rate-zero", DRAWING, "paintRate 0, painted at once", () => make({ paintRate: 0 }));
conformance.returns("regis.attr.paint-rate-max", DRAWING, "paintRate MAX_PAINT_RATE", () => make({ paintRate: MAX_PAINT_RATE }));
conformance.returns("regis.attr.paint-rate-null", DRAWING, "paintRate null, the receiver's default", () => make({ paintRate: null }));
conformance.throws("regis.attr.paint-rate-past", DRAWING, "paintRate one past MAX_PAINT_RATE is a RangeError naming it", "RangeError", () => make({ paintRate: MAX_PAINT_RATE + 1 }), "MAX_PAINT_RATE");
conformance.returns("regis.attr.label-max", DRAWING, "a label of MAX_LABEL_BYTES (section 10.6)", () => make({ label: "l".repeat(MAX_LABEL_BYTES) }));
conformance.throws("regis.attr.label-past", DRAWING, "a label one byte past MAX_LABEL_BYTES is a RangeError naming it", "RangeError", () => make({ label: "l".repeat(MAX_LABEL_BYTES + 1) }), "MAX_LABEL_BYTES");
conformance.returns("regis.attr.frames-max", DRAWING, "a frame list of 1,024 ids (section 6.4; MAX_FRAME_ENTRIES is 65,536, more than one call carries)", () => make({ shown: true, frames: Array.from({ length: 1024 }, () => "group") }));
conformance.throws("regis.attr.frames-past", DRAWING, "MAX_FRAME_ENTRIES + 1 entries are more than one call carries, a RangeError naming MAX_HOST_BYTES", "RangeError", () => make({ frames: Array.from({ length: MAX_FRAME_ENTRIES + 1 }, () => "group") }), "MAX_HOST_BYTES");
refused("regis.attr.frames-empty", DRAWING, "an empty frame list is refused: a list holds 1 to 256 ids", () => make({ frames: [] }));
conformance.throws("regis.attr.frames-unknown", DRAWING, "a frame naming no drawing is a TypeError (section 3.8)", "TypeError", () => make({ frames: ["no-such-drawing"] }));
conformance.throws("regis.attr.parent-unknown", DRAWING, "a parent naming no drawing is a TypeError (section 3.8)", "TypeError", () => make({ parent: "no-such-drawing" }));
conformance.throws("regis.attr.source-unknown", DRAWING, "a source naming no drawing is a TypeError", "TypeError", () => make({ source: "no-such-drawing" }));
conformance.throws("regis.attr.hover-unknown", DRAWING, "a hover look naming no drawing is a TypeError", "TypeError", () => make({ hover: "no-such-drawing" }));
conformance.returns("regis.attr.references", DRAWING, "parent, source and the three looks naming drawings", () => make({ parent: "group", source: "box", hover: "box", pressed: "box", alternative: "box" }));
conformance.returns("regis.attr.clip", DRAWING, "a clip rectangle", () => make({ clip: { x: 0, y: 0, width: 50, height: 50 } }));
conformance.returns("regis.attr.clip-null", DRAWING, "a clip of null", () => make({ clip: null }));
conformance.throws("regis.attr.unknown", DRAWING, "an attribute the table does not have is refused", "TypeError", () => make({ colour: 3 }));

// ---------------------------------------------------------------- set and class targets (sections 3.9 and 6.4)

g.drawing("rock-a", { class: "rock", contents: box });
g.drawing("rock-b", { class: "big rock", contents: box });
g.drawing("pebble", { class: "rocky", contents: box });
conformance.equal("regis.set.id", SET, "set on an id changes one drawing", g.set("rock-a", { x: 10 }), 1);
conformance.equal("regis.set.class", SET, "a class target names each drawing with that class name among its names: rock and big rock, not rocky (section 3.9)", g.set(".rock", { y: 5 }), 2);
conformance.equal("regis.set.class-other", SET, "the class 'big' names the one drawing with it", g.set(".big", { shown: true }), 1);
conformance.throws("regis.set.unknown", SET, "set on an id that names nothing is a TypeError (section 3.8)", "TypeError", () => g.set("no-such-drawing", { x: 1 }));
conformance.throws("regis.set.full-stop", SET, "a full stop alone is a TypeError (section 3.9)", "TypeError", () => g.set(".", { x: 1 }));
conformance.throws("regis.set.class-space", SET, "a class target holding a space is a TypeError (section 3.9)", "TypeError", () => g.set(".big rock", { x: 1 }));
conformance.throws("regis.set.bad-value", SET, "a refused attribute changes nothing and throws", "RangeError", () => conformance.call(g, "set", "rock-a", { layer: 9 }));
conformance.throws("regis.set.target-type", SET, "a target that is not a string is a TypeError", "TypeError", () => conformance.call(g, "set", 5, { x: 1 }));

// ---------------------------------------------------------------- remove and removeAll (section 6.4)

const REMOVE = "Regis.remove";
g.drawing("parent", { contents: box });
g.drawing("child", { parent: "parent", contents: box });
conformance.equal("regis.remove.id", REMOVE, "remove of a drawing with no children removes one", g.remove("pebble"), 1);
conformance.throws("regis.remove.gone", SET, "a removed drawing's id names nothing", "TypeError", () => g.set("pebble", { x: 1 }));
conformance.equal("regis.remove.class", REMOVE, "remove of a class removes each drawing of it", g.remove(".rock"), 2);
conformance.returns("regis.remove.parent", REMOVE, "remove of a parent", () => g.remove("parent"));
conformance.throws("regis.remove.children-gone", SET, "a removed parent's child goes with it", "TypeError", () => g.set("child", { x: 1 }));
conformance.returns("regis.remove.id-again", DRAWING, "a removed drawing's id may be given again", () => g.drawing("pebble"));
conformance.throws("regis.remove.unknown", REMOVE, "remove of an id that names nothing is a TypeError (section 3.8)", "TypeError", () => g.remove("no-such-drawing"));
conformance.throws("regis.remove.full-stop", REMOVE, "remove of a full stop alone is a TypeError (section 3.9)", "TypeError", () => g.remove("."));
const REMOVE_ALL = "Regis.removeAll";
conformance.returns("regis.remove-all", REMOVE_ALL, "removeAll", () => g.removeAll());
conformance.throws("regis.remove-all.gone", `${REMOVE_ALL},${SET}`, "after removeAll no drawing of the page is left", "TypeError", () => g.set("box", { x: 1 }));
conformance.returns("regis.remove-all.ids-free", `${REMOVE_ALL},${DRAWING}`, "after removeAll an id may be given again", () => g.drawing("box", { contents: box }));
conformance.finish();
