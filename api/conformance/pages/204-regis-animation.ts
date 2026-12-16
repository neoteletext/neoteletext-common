/*! nt { "api": 3, "renderer": "regis" } */
// ReGIS: the ANIMATE record's operations on drawings and host-run animation (script-api.md sections 3.9 and 6.10)
// Ticks: 120
const g = nt.regis;
const ops = g.animation;
/** Section 3.9: frames 0 to 255, periods 1 to 65,535 ticks, orders -128 to 127; ReGIS layers 0 to 3 (section 6.4). */
const MAX_FRAME = 65535;
const MAX_PERIOD = 65535;
const ORDER_GREATEST = 127;
const LAYER_GREATEST = 3;
/** Section 6.10: move is signed 16-bit pixels. */
const SIGNED_16_GREATEST = 32767;
const SIGNED_16_LEAST = -32768;
const MS_PER_TICK = 1000 / 60;
const ANIMATION_TICKS = 6;
const SIDE = 20;
const START_X = 100;
const START_Y = 100;
const MOVED_X = 300;
const MOVED_Y = 200;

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

// A filled square at the drawing's own origin (section 6.5: ReGIS has no rectangle; a line shaded to a reference line).
const square: RegisContents = [{ position: [[0, 0]] }, { vector: [[SIDE, 0]], write: { shading: { toY: SIDE } } }];
g.drawing("mover", { x: START_X, y: START_Y, contents: square });
g.drawing("frame-0", { shown: false, contents: square });
g.drawing("frame-1", { shown: false, contents: regis`P[0,0]V[10,10]` });
g.drawing("flipper", { x: 400, y: 100, frames: ["frame-0", "frame-1"] });
g.drawing("runner", { x: START_X, y: 300, contents: square });

const MOVE = "Regis.animation,RegisAnimation.move";
const OPS = "Regis.animation,NtAnimateOperations";
const BOX = "Regis.bounds,RegisBox.x,RegisBox.y,RegisBox.width,RegisBox.height";

conformance.after(1, "regis.ops.placed", () => {
  const placed = g.bounds("mover");
  conformance.ok("regis.ops.bounds-before", BOX, "the square's bounds start at its x and y", placed !== null && placed.x === START_X && placed.y === START_Y && placed.width > 0 && placed.height > 0, placed);
  conformance.returns("regis.ops.move", MOVE, "move to new x and y", () => ops.move("mover", MOVED_X, MOVED_Y));
  conformance.after(1, "regis.ops.moved", () => {
    const moved = g.bounds("mover");
    conformance.ok("regis.ops.bounds-moved", `${MOVE},${BOX}`, "the bounds follow the move, x then y (section 6.10)", moved !== null && placed !== null && moved.x === MOVED_X && moved.y === MOVED_Y && moved.width === placed.width && moved.height === placed.height, moved);
    conformance.returns("regis.ops.hide", `${OPS}.hide`, "hide", () => ops.hide("mover"));
    conformance.after(1, "regis.ops.hidden", () => {
      conformance.equal("regis.ops.bounds-hidden", `${OPS}.hide,Regis.bounds`, "a hidden drawing has no bounds: null (section 6.13)", g.bounds("mover"), null);
      conformance.returns("regis.ops.show", `${OPS}.show`, "show", () => ops.show("mover"));
      conformance.after(1, "regis.ops.shown", () => {
        conformance.ok("regis.ops.bounds-shown", `${OPS}.show,Regis.bounds`, "shown again, it has bounds", g.bounds("mover") !== null, g.bounds("mover"));
        conformance.returns("regis.ops.reset", `${OPS}.reset`, "reset forgets every value the script set", () => ops.reset("mover"));
        conformance.after(1, "regis.ops.reset-done", () => {
          const back = g.bounds("mover");
          conformance.ok("regis.ops.bounds-reset", `${OPS}.reset,${BOX}`, "after reset the drawing's own x and y apply again (section 3.9)", back !== null && back.x === START_X && back.y === START_Y, back);
        });
      });
    });
  });
});

conformance.throws("regis.ops.move-past", MOVE, "move to x 32,768 is past signed 16 bits", "RangeError", () => ops.move("mover", SIGNED_16_GREATEST + 1, 0));
conformance.throws("regis.ops.move-below", MOVE, "move to y -32,769 is past signed 16 bits", "RangeError", () => ops.move("mover", 0, SIGNED_16_LEAST - 1));
conformance.throws("regis.ops.move-unknown", MOVE, "move of an id that names nothing is a TypeError (section 3.8)", "TypeError", () => ops.move("no-such-drawing", 0, 0));
conformance.returns("regis.ops.order", `${OPS}.order`, "order: layer 3, order 127", () => ops.order("flipper", LAYER_GREATEST, ORDER_GREATEST));
conformance.returns("regis.ops.order-zero", `${OPS}.order`, "order: layer 0, order -128", () => ops.order("flipper", 0, -ORDER_GREATEST - 1));
conformance.throws("regis.ops.order-layer-past", `${OPS}.order`, "layer 4 is a RangeError: ReGIS layers are 0 to 3", "RangeError", () => conformance.call(ops, "order", "flipper", LAYER_GREATEST + 1, 0));
conformance.throws("regis.ops.order-past", `${OPS}.order`, "order 128 is a RangeError", "RangeError", () => ops.order("flipper", 1, ORDER_GREATEST + 1));
conformance.returns("regis.ops.frame", `${OPS}.frame`, "frame 1 of the frame list", () => ops.frame("flipper", 1));
conformance.returns("regis.ops.frame-max", `${OPS}.frame`, "frame 65,535, the last a two-byte frame number names (section 3.9; DEC-8346)", () => ops.frame("flipper", MAX_FRAME));
conformance.throws("regis.ops.frame-past", `${OPS}.frame`, "frame 65,536 is a RangeError", "RangeError", () => ops.frame("flipper", MAX_FRAME + 1));
conformance.throws("regis.ops.frame-negative", `${OPS}.frame`, "frame -1 is a RangeError", "RangeError", () => ops.frame("flipper", -1));
conformance.returns("regis.ops.cycle", `${OPS}.cycle`, "cycle frames 0 to 1, a tick each", () => ops.cycle("flipper", 0, 1, 1));
conformance.returns("regis.ops.cycle-period-max", `${OPS}.cycle`, "a period of 65,535 ticks (ANIM-14)", () => ops.cycle("flipper", 0, 1, MAX_PERIOD, { once: true }));
conformance.throws("regis.ops.cycle-period-past", `${OPS}.cycle`, "a period of 65,536 ticks is a RangeError", "RangeError", () => ops.cycle("flipper", 0, 1, MAX_PERIOD + 1));
conformance.throws("regis.ops.cycle-period-zero", `${OPS}.cycle`, "a period of 0 ticks is a RangeError: periods are 1 to 65,535", "RangeError", () => ops.cycle("flipper", 0, 1, 0));
conformance.throws("regis.ops.cycle-frame-past", `${OPS}.cycle`, "a last frame of 65,536 is a RangeError", "RangeError", () => ops.cycle("flipper", 0, MAX_FRAME + 1, 1));
refused("regis.ops.cycle-backwards", `${OPS}.cycle`, "a cycle whose first frame is after its last is refused", () => ops.cycle("flipper", 1, 0, 1));
conformance.throws("regis.ops.cycle-once-type", `${OPS}.cycle`, "once that is not a boolean is a TypeError", "TypeError", () => conformance.call(ops, "cycle", "flipper", 0, 1, 1, { once: "yes" }));
conformance.returns("regis.ops.stop-cycle", `${OPS}.stopCycle`, "stopCycle", () => ops.stopCycle("flipper"));
for (const look of ["hover", "pressed", "alternative", null] as const) {
  conformance.returns(`regis.ops.look-${String(look)}`, `${OPS}.look`, `look ${String(look)} (section 6.10: H, A, N or none)`, () => ops.look("flipper", look));
}
conformance.throws("regis.ops.look-unknown", `${OPS}.look`, "a look ReGIS does not have is a TypeError", "TypeError", () => conformance.call(ops, "look", "flipper", "focused"));
conformance.throws("regis.ops.show-unknown", `${OPS}.show`, "show of an id that names nothing is a TypeError (section 3.8)", "TypeError", () => ops.show("no-such-drawing"));
conformance.throws("regis.ops.reset-unknown", `${OPS}.reset`, "reset of an id that names nothing is a TypeError", "TypeError", () => ops.reset("no-such-drawing"));
conformance.throws("regis.ops.hide-unknown", `${OPS}.hide`, "hide of an id that names nothing is a TypeError", "TypeError", () => ops.hide("no-such-drawing"));
conformance.throws("regis.ops.stop-cycle-unknown", `${OPS}.stopCycle`, "stopCycle of an id that names nothing is a TypeError", "TypeError", () => ops.stopCycle("no-such-drawing"));

// ---------------------------------------------------------------- host-run animation (sections 3.9 and 6.10)

const ANIMATE = "Regis.animate";
const duration = ANIMATION_TICKS * MS_PER_TICK;
const run = conformance.returns("regis.animate.start", `${ANIMATE},NtAnimation.playState`, "animate starts a host-run animation, running", () => g.animate("runner", [{ x: START_X }, { x: MOVED_X }], { duration }), (animation) => animation.playState === "running");
if (run !== undefined) {
  conformance.resolves("regis.animate.finished", `${ANIMATE},NtAnimation.finished`, "finished resolves with completed true at its end", () => run.finished, (end) => end.completed);
  conformance.until(ANIMATION_TICKS * 4, "regis.animate.until-finished", () => run.playState !== "running", () => {
    conformance.equal("regis.animate.finished-state", "NtAnimation.playState", "playState is finished after its end", run.playState, "finished");
    conformance.after(1, "regis.animate.landed", () => {
      const landed = g.bounds("runner");
      conformance.ok("regis.animate.end-place", `${ANIMATE},${BOX}`, "the drawing stands at the last keyframe's x", landed !== null && landed.x === MOVED_X, landed);
    });
  });
}
g.drawing("spinner", { x: 600, y: 100, contents: square });
const forever = g.animate("spinner", [{ shown: true }, { shown: false }], { duration, iterations: Infinity, direction: "alternate", easing: "steps(2)" });
conformance.equal("regis.animate.forever-running", "NtAnimation.playState", "an endless animation runs", forever.playState, "running");
conformance.after(ANIMATION_TICKS * 3, "regis.animate.cancel-later", () => {
  conformance.equal("regis.animate.forever-still", "NtAnimation.playState", "it still runs after three iterations' time", forever.playState, "running");
  conformance.returns("regis.animate.cancel", "NtAnimation.cancel", "cancel", () => forever.cancel());
  conformance.equal("regis.animate.cancel-state", "NtAnimation.playState", "a cancelled animation's playState is cancelled", forever.playState, "cancelled");
});
conformance.resolves("regis.animate.cancel-finished", "NtAnimation.cancel,NtAnimation.finished", "finished resolves with completed false when cancelled", () => forever.finished, (end) => !end.completed);
g.drawing("slider", { x: 600, y: 300, contents: square });
const slide = g.animate("slider", [{ x: 600, easing: "ease-in" }, { x: 700 }], { duration: duration * 10, delay: duration });
ops.move("slider", 650, 300);
conformance.resolves("regis.animate.one-writer", `${ANIMATE},${MOVE},NtAnimation.finished`, "the script's own move of the same drawing ends it, completed false (section 3.9)", () => slide.finished, (end) => !end.completed);
g.drawing("twice", { x: 800, y: 100, contents: square });
const first = g.animate("twice", [{ y: 100 }, { y: 200 }], { duration: duration * 10 });
g.animate("twice", [{ y: 200 }, { y: 100 }], { duration });
conformance.resolves("regis.animate.replaced", `${ANIMATE},NtAnimation.finished`, "a later animation of the same property ends the first, completed false", () => first.finished, (end) => !end.completed);
conformance.returns("regis.animate.zero-duration", ANIMATE, "a duration of 0 is rounded up to one tick (section 3.9)", () => g.animate("frame-0", [{ x: 0 }, { x: 10 }], { duration: 0 }));
conformance.returns("regis.animate.frames", ANIMATE, "keyframes of frames, with a cubic-bezier easing", () => g.animate("flipper", [{ frame: 0 }, { frame: 1 }], { duration, easing: "cubic-bezier(0.1, 0.2, 0.3, 0.4)" }));
conformance.throws("regis.animate.unknown", ANIMATE, "animate of an id that names nothing is a TypeError (section 3.8)", "TypeError", () => g.animate("no-such-drawing", [{ x: 0 }], { duration }));
refused("regis.animate.easing-unknown", ANIMATE, "an easing CSS does not have is refused", () => conformance.call(g, "animate", "frame-1", [{ x: 0 }, { x: 1 }], { duration, easing: "wobble" }));
refused("regis.animate.frame-past", ANIMATE, "a keyframe's frame of 65,536 is refused: frames are 0 to 65,535", () => conformance.call(g, "animate", "frame-1", [{ frame: MAX_FRAME + 1 }], { duration }));
conformance.finish();
