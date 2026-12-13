/*! nt { "api": 3, "renderer": "naplps" } */
// NAPLPS: the ANIMATE record's operations and host-run animation (script-api.md sections 7.11 and 3.9)
// Ticks: 180
const n = nt.naplps;
const U = 1 / 256;
/** ANIMATE's frames are 0 to 255 (section 7.11); layers 1 to 3, order -128 to 127. */
const MOST_FRAME = 255;
const MOST_ORDER = 127;
const DURATION_MS = 500;
const SETTLE_TICKS = 60;
const SIZE = { width: 0.0625, height: 0.03125 };
n.defineMacro("up", [{ op: "selectColor", entry: 7 }, { op: "setRectangle", pairs: [[[0, 0], [8 * U, 8 * U]]], filled: true }]);
n.defineMacro("down", [{ op: "selectColor", entry: 7 }, { op: "setRectangle", pairs: [[[0, 0], [8 * U, 4 * U]]], filled: true }]);
n.object("mover", { frames: ["up", "down"], hover: "down", pressed: "up", alternative: "down", layer: 2, x: 0.25, y: 0.125, ...SIZE });
n.region("patch", { x: 0.5, y: 0.25, width: 0.1, height: 0.1, cover: 0 });
const a = n.animation;

// Section 7.11: show and hide (operations 5 and 6); bounds is null while hidden (section 7.10).
a.hide("mover");
conformance.equal("naplps.animation.hide", "NtAnimateOperations.hide,Naplps.animation,Naplps.bounds", "after hide the object's bounds is null", n.bounds("mover"), null);
a.show("mover");
conformance.equal("naplps.animation.show", "NtAnimateOperations.show,Naplps.bounds", "after show the object's bounds is its rectangle again", n.bounds("mover"), { x: 0.25, y: 0.125, ...SIZE });
// Operation 15: the rectangle's lower-left corner to (x, y), in whole dots: 0.5 is dot 480, 0.25 dot 240.
a.move("mover", 0.5, 0.25);
conformance.equal("naplps.animation.move", "NaplpsAnimation.move,Naplps.bounds", "move puts the rectangle's lower-left corner at (0.5, 0.25)", n.bounds("mover"), { x: 0.5, y: 0.25, ...SIZE });
conformance.throws("naplps.animation.move-unknown", "NaplpsAnimation.move", "move of an id that names nothing is a TypeError", "TypeError", () => a.move("no-such-object", 0, 0));
conformance.throws("naplps.animation.move-type", "NaplpsAnimation.move", "move with x given as a string is a TypeError", "TypeError", () => conformance.call(a, "move", "mover", "0.5", 0.25));
// Operation 16: layer 1 to 3, order -128 to 127.
conformance.returns("naplps.animation.order", "NtAnimateOperations.order", "order to layer 3, order 127, is taken", () => a.order("mover", 3, MOST_ORDER));
conformance.throws("naplps.animation.order-layer", "NtAnimateOperations.order", "order to layer 4 is a RangeError", "RangeError", () => a.order("mover", 4 as 3, 0));
conformance.throws("naplps.animation.order-past", "NtAnimateOperations.order", "order 128 is a RangeError", "RangeError", () => a.order("mover", 1, MOST_ORDER + 1));
// Operations 17 to 19 on a macro object: frames 0 to 255.
conformance.returns("naplps.animation.frame", "NtAnimateOperations.frame", "frame 1 of a two-frame object is taken", () => a.frame("mover", 1));
conformance.throws("naplps.animation.frame-past", "NtAnimateOperations.frame", "frame 256 is a RangeError", "RangeError", () => a.frame("mover", MOST_FRAME + 1));
conformance.throws("naplps.animation.frame-region", "NtAnimateOperations.frame", "frame of a region, which has no frames, is a TypeError", "TypeError", () => a.frame("patch", 0));
conformance.returns("naplps.animation.cycle", "NtAnimateOperations.cycle", "cycle of frames 0 to 1 every 8 ticks is taken", () => a.cycle("mover", 0, 1, 8));
conformance.returns("naplps.animation.stop-cycle", "NtAnimateOperations.stopCycle", "stopCycle is taken", () => a.stopCycle("mover"));
conformance.returns("naplps.animation.cycle-once", "NtAnimateOperations.cycle", "a once cycle is taken", () => a.cycle("mover", 0, 1, 4, { once: true }));
// Operation 7: hover, pressed and alternative on an object with looks; hover and pressed on a region; null for none.
conformance.returns("naplps.animation.look", "NtAnimateOperations.look", "look alternative on an object with looks is taken", () => a.look("mover", "alternative"));
conformance.returns("naplps.animation.look-none", "NtAnimateOperations.look", "look null is taken", () => a.look("mover", null));
conformance.returns("naplps.animation.look-region", "NtAnimateOperations.look", "look hover on a region is taken", () => a.look("patch", "hover"));
conformance.throws("naplps.animation.look-region-alternative", "NtAnimateOperations.look", "look alternative on a region, which has only hover and pressed, is a TypeError", "TypeError", () => a.look("patch", "alternative"));
conformance.returns("naplps.animation.reset", "NtAnimateOperations.reset", "reset forgets every value the script set", () => a.reset("mover"));

// Section 3.9 and 7.11: animate is host-run and gives an NtAnimation; a later animation of the same property of the
// same thing ends an earlier one.
const first = n.animate("mover", [{ x: 0.25 }, { x: 0.75 }], { duration: DURATION_MS * 4 });
conformance.equal("naplps.animation.animate", "Naplps.animate,NtAnimation.playState", "animate gives a running animation", first.playState, "running");
const second = n.animate("mover", [{ x: 0.25, y: 0.125 }, { x: 0.5, y: 0.25 }], { duration: DURATION_MS });
conformance.resolves("naplps.animation.animate-replaced", "Naplps.animate,NtAnimation.finished", "the earlier animation of the same thing finishes not completed", () => first.finished, (value) => !value.completed);
conformance.resolves("naplps.animation.animate-finished", "NtAnimation.finished", "the later one finishes completed", () => second.finished, (value) => value.completed);
conformance.throws("naplps.animation.animate-offset", "Naplps.animate", "a keyframe offset of 1.5, past 0 to 1, is a RangeError", "RangeError", () => n.animate("mover", [{ offset: 0, x: 0 }, { offset: 1.5, x: 0.5 }], { duration: DURATION_MS }));
conformance.throws("naplps.animation.animate-unknown", "Naplps.animate", "animate of an id that names nothing is a TypeError", "TypeError", () => n.animate("no-such-object", [{ x: 0 }, { x: 0.5 }], { duration: DURATION_MS }));
conformance.after(SETTLE_TICKS, "naplps.animation.settle", () => {
  conformance.equal("naplps.animation.animate-end", "Naplps.animate,Naplps.bounds", "when the animation has finished the object is at its last keyframe", n.bounds("mover"), { x: 0.5, y: 0.25, ...SIZE });
});
conformance.finish();
