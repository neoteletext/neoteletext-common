/*! nt { "api": 3, "renderer": "teletext" } */
// Teletext: host-run animation of sprites, animate and NtAnimation (script-api.md sections 5.7 and 3.9)
// Ticks: 120
const tt = nt.teletext;
/** Half a second: 30 ticks of the 60-tick clock (section 3.2), well inside the page's run. */
const SHORT_MS = 500;
/** Longer than the page's run, so that only a cancel or a replacement ends it. */
const LONG_MS = 10000;
/** Ticks after which the short animation has finished: its 30 and a margin. */
const AFTER_SHORT_TICKS = 45;

tt.defineObject("dot", { type: "passive", triplets: [{ function: "g0Character", column: 0, code: 0x2a }] });
const sprite = (id: string, row: number): void => tt.sprite(id, { frames: ["dot"], row, column: 2, rows: 1, columns: 1 });
sprite("mover", 5);
sprite("cancelled", 7);
sprite("replaced", 9);
// The refusals below act on a sprite of their own, so that one the host took would disturb no other check.
sprite("spare", 11);

const moving = conformance.returns("teletext.animate", "Teletext.animate", "animate returns a running animation", () => tt.animate("mover", [{ row: 5, column: 2 }, { row: 5, column: 12 }], { duration: SHORT_MS }), (animation) => animation.playState === "running");
if (moving !== undefined) {
  conformance.resolves("teletext.animate.finished", "NtAnimation.finished,NtAnimation.finished.completed", "finished resolves completed true at its end", () => moving.finished, (end) => end.completed === true);
  conformance.after(AFTER_SHORT_TICKS, "teletext.animate.end", () => {
    conformance.equal("teletext.animate.playState", "NtAnimation.playState", "playState is finished after its duration", moving.playState, "finished");
    conformance.equal("teletext.animate.bounds", "Teletext.animate,Teletext.bounds", "the sprite stands at the last keyframe", tt.bounds("mover"), { x: 12, y: 5, width: 1, height: 1 });
  });
}

const stopped = tt.animate("cancelled", [{ column: 2 }, { column: 30 }], { duration: LONG_MS });
stopped.cancel();
conformance.equal("teletext.animate.cancel", "NtAnimation.cancel,NtAnimation.playState", "cancel ends it: playState is cancelled", stopped.playState, "cancelled");
conformance.resolves("teletext.animate.cancel.finished", "NtAnimation.cancel,NtAnimation.finished,NtAnimation.finished.completed", "a cancelled animation's finished resolves completed false", () => stopped.finished, (end) => end.completed === false);

// One writer a property (section 3.9): a later animation of the same property ends the first, completed false.
const first = tt.animate("replaced", [{ column: 2 }, { column: 30 }], { duration: LONG_MS });
tt.animate("replaced", [{ column: 2 }, { column: 4 }], { duration: SHORT_MS });
conformance.resolves("teletext.animate.replaced", "Teletext.animate,NtAnimation.finished,NtAnimation.finished.completed", "an animation replaced by a later one resolves completed false", () => first.finished, (end) => end.completed === false);

conformance.throws("teletext.animate.nothing", "Teletext.animate", "animating an id that names nothing is a TypeError (section 3.8)", "TypeError", () => tt.animate("never-made", [{ row: 1 }], { duration: SHORT_MS }));
conformance.throws("teletext.animate.keyframes-type", "Teletext.animate", "keyframes that are not an array are a TypeError", "TypeError", () => conformance.call(tt, "animate", "spare", "fast", { duration: SHORT_MS }));
conformance.throws("teletext.animate.easing", "Teletext.animate", "an easing not of CSS Easing Functions is a TypeError", "TypeError", () => conformance.call(tt, "animate", "spare", [{ row: 6 }], { duration: SHORT_MS, easing: "bouncy" }));
conformance.finish();
