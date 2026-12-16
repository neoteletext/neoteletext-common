/*! nt { "api": 3, "renderer": "naplps" } */
// NAPLPS: macro objects and regions, set, remove, bounds, overlaps and hits (script-api.md sections 7.10 and 10.6)
// Ticks: 60
const n = nt.naplps;
/** Section 10.6: MAX_OBJECT_FRAMES 8,150 (one NAPLPS_OBJECTS record's, DEC-8346), MAX_LABEL_BYTES 255; layers 1 to 3 and order -128 to 127 (section 7.10). */
const MAX_OBJECT_FRAMES = 8150;
const MAX_LABEL_BYTES = 255;
const MOST_ORDER = 127;
const ENTRIES = 16;
const U = 1 / 256;
n.defineMacro("frame", [{ op: "selectColor", entry: 7 }, { op: "setRectangle", pairs: [[[0, 0], [8 * U, 8 * U]]], filled: true }]);
// A rectangle on whole dots: x 240, y 120, 60 by 30 dots (section 7.10's conversion is exact for these).
const PLACE = { x: 0.25, y: 0.125, width: 0.0625, height: 0.03125 };

conformance.returns("naplps.objects.object", "Naplps.object", "a macro object of one frame is taken", () => n.object("one", { frames: ["frame"], layer: 2, ...PLACE, class: "thing", detectable: true, label: "One" }));
conformance.equal("naplps.objects.bounds", "Naplps.bounds,NaplpsBounds.x,NaplpsBounds.y,NaplpsBounds.width,NaplpsBounds.height", "bounds gives the rectangle as placed, on whole dots", n.bounds("one"), PLACE);
// Section 3.8: an id that names nothing is a TypeError.
conformance.throws("naplps.objects.bounds-unknown", "Naplps.bounds", "bounds of an id that names nothing is a TypeError", "TypeError", () => n.bounds("no-such-object"));
conformance.returns("naplps.objects.region", "Naplps.region", "a region is taken", () => n.region("area", { x: 0.28, y: 0.14, width: 0.1, height: 0.05, cover: 0, class: "thing zone", detectable: true }));
conformance.returns("naplps.objects.apart", "Naplps.object", "a second object, apart from the first, is taken", () => n.object("apart", { frames: ["frame"], layer: 1, x: 0.75, y: 0.4, width: 0.05, height: 0.05 }));
conformance.equal("naplps.objects.overlaps", "Naplps.overlaps", "the object and the region that covers its corner overlap", n.overlaps("one", "area"), true);
conformance.equal("naplps.objects.overlaps-not", "Naplps.overlaps", "two objects apart do not overlap", n.overlaps("one", "apart"), false);
conformance.equal("naplps.objects.hits", "Naplps.hits", "hits of the object, among the class zone (the second of the region's two classes), is the region", n.hits("one", ".zone"), ["area"]);
conformance.equal("naplps.objects.hits-none", "Naplps.hits", "hits of the apart object is none", n.hits("apart", ".zone"), []);
// Section 7.10: set sends the object again with these fields changed; it returns how many.
conformance.equal("naplps.objects.set-id", "Naplps.set", "set of one id changes one", n.set("one", { order: 5 }), 1);
conformance.equal("naplps.objects.set-class", "Naplps.set", "set of the class thing changes both its members", n.set(".thing", { shown: true }), 2);
conformance.equal("naplps.objects.set-none", "Naplps.set", "set of a class nothing has changes none", n.set(".nothing", { shown: true }), 0);
n.set("one", { shown: false });
conformance.equal("naplps.objects.bounds-hidden", "Naplps.bounds", "bounds of a hidden object is null", n.bounds("one"), null);
n.set("one", { shown: true });

// The fields' bounds.
conformance.throws("naplps.objects.frames-none", "Naplps.object", "an object of no frames is refused", "RangeError", () => n.object("no-frames", { frames: [], ...PLACE }));
const manyFrames = new Array<string>(MAX_OBJECT_FRAMES).fill("frame");
conformance.returns("naplps.objects.frames-most", "Naplps.object", "an object of MAX_OBJECT_FRAMES frames is taken", () => n.object("frames-most", { frames: manyFrames, ...PLACE }));
conformance.throws("naplps.objects.frames-past", "Naplps.object", "an object of MAX_OBJECT_FRAMES + 1 frames is a RangeError", "RangeError", () => n.object("frames-past", { frames: [...manyFrames, "frame"], ...PLACE }), "MAX_OBJECT_FRAMES");
n.remove("frames-most");
conformance.throws("naplps.objects.frame-undefined", "Naplps.object", "an object whose frame is a macro never defined is a TypeError", "TypeError", () => n.object("bad-frame", { frames: ["no-such-macro"], ...PLACE }));
conformance.returns("naplps.objects.label-most", "Naplps.object", "a label of MAX_LABEL_BYTES bytes is taken", () => n.object("label-most", { frames: ["frame"], ...PLACE, label: "a".repeat(MAX_LABEL_BYTES) }));
conformance.throws("naplps.objects.label-past", "Naplps.object", "a label of MAX_LABEL_BYTES + 1 bytes is a RangeError naming MAX_LABEL_BYTES", "RangeError", () => n.object("label-past", { frames: ["frame"], ...PLACE, label: "a".repeat(MAX_LABEL_BYTES + 1) }), "MAX_LABEL_BYTES");
conformance.throws("naplps.objects.layer-zero", "Naplps.object", "layer 0, the picture stream's, is refused for an object", "RangeError", () => n.object("layer-zero", { frames: ["frame"], ...PLACE, layer: 0 as 1 }));
conformance.throws("naplps.objects.layer-past", "Naplps.object", "layer 4 is refused", "RangeError", () => n.object("layer-past", { frames: ["frame"], ...PLACE, layer: 4 as 3 }));
conformance.returns("naplps.objects.order-ends", "Naplps.object", "orders -128 and 127 are taken", () => {
  n.object("order-low", { frames: ["frame"], ...PLACE, order: -MOST_ORDER - 1 });
  n.object("order-high", { frames: ["frame"], ...PLACE, order: MOST_ORDER });
});
conformance.throws("naplps.objects.order-past", "Naplps.object", "order 128 is a RangeError", "RangeError", () => n.object("order-past", { frames: ["frame"], ...PLACE, order: MOST_ORDER + 1 }));
conformance.throws("naplps.objects.width-zero", "Naplps.object", "a width of 0, below one dot, is a RangeError", "RangeError", () => n.object("width-zero", { frames: ["frame"], ...PLACE, width: 0 }));
conformance.throws("naplps.objects.height-past", "Naplps.object", "a height of 0.6, past 540 dots, is a RangeError", "RangeError", () => n.object("height-past", { frames: ["frame"], ...PLACE, height: 0.6 }));
conformance.throws("naplps.objects.region-cover", "Naplps.region", "a region covered by entry 16 is a RangeError", "RangeError", () => n.region("bad-cover", { ...PLACE, cover: ENTRIES }));
conformance.throws("naplps.objects.region-missing", "Naplps.region", "a region with no cover is a TypeError", "TypeError", () => conformance.call(n, "region", "no-cover", PLACE));
conformance.throws("naplps.objects.object-type", "Naplps.object", "an object that is not an object is a TypeError", "TypeError", () => conformance.call(n, "object", "bad", 7));

// Section 7.10: remove returns how many, and frees the id.
conformance.equal("naplps.objects.remove-class", "Naplps.remove", "remove of the class thing removes its two", n.remove(".thing"), 2);
conformance.equal("naplps.objects.remove-gone", "Naplps.remove", "remove of an id already removed removes none", n.remove("one"), 0);
conformance.throws("naplps.objects.bounds-removed", "Naplps.bounds", "bounds of a removed object, an id that names nothing now, is a TypeError", "TypeError", () => n.bounds("one"));
conformance.equal("naplps.objects.remove-id", "Naplps.remove", "remove of one id removes one", n.remove("apart"), 1);
conformance.finish();
