/*! nt { "api": 3, "renderer": "regis", "pointer": "move", "wheel": true } */
// ReGIS: pointer, wheel and painted events through on, picking and propagation (script-api.md sections 4.3, 4.4 and 6.11)
// Ticks: 60
// runs/206/input.txt moves, presses and turns the wheel over these drawings; the drawings are made first and in this
// order, so that the button is drawing number 1 and the scroller 3, the handles the input's enter, leave and wheel
// name. The button's painted report is the runner's decoder's own, made once when the button has finished painting.
const g = nt.regis;
/** Section 10.6: drawings whose painting is watched at once. */
const MAX_WATCHED_PAINTINGS = 1024;
/** The tick by which every line of the input has been delivered. */
const INPUT_DONE = 40;
const ON = "Regis.on";
const FIELDS = "NtPointerEventFields";

const filled = (side: number): RegisContents => [{ position: [[0, 0]] }, { vector: [[side, 0]], write: { shading: { toY: side } } }];
g.drawing("button", { x: 100, y: 100, detectable: true, contents: filled(100) });
g.drawing("knob", { parent: "button", x: 10, y: 10, detectable: true, contents: filled(20) });
g.drawing("scroller", { x: 400, y: 100, wheel: true, contents: filled(100) });
g.drawing("plain", { x: 600, y: 100, contents: filled(100) });

interface Seen {
  readonly type: string;
  readonly id: string;
  readonly path: readonly string[];
  readonly x: number;
  readonly y: number;
  readonly localX: number;
  readonly localY: number;
}
const seen = (event: NtPointerEvent): Seen => ({ type: event.type, id: event.id, path: [...event.path], x: event.x, y: event.y, localX: event.localX, localY: event.localY });
const downs: Seen[] = [];
const ups: string[] = [];
const clicks: Seen[] = [];
const types: string[] = [];
let removedHeard = 0;
const wheels: { deltaX: number; deltaY: number }[] = [];
const painted: string[] = [];

conformance.returns("regis.on.pointerdown", ON, "a pointerdown listener on a detectable drawing", () => g.on("pointerdown", "button", (event) => downs.push(seen(event))));
conformance.returns("regis.on.pointerup", ON, "a pointerup listener", () => g.on("pointerup", "button", (event) => ups.push(event.id)));
conformance.returns("regis.on.click", ON, "a click listener", () => g.on("click", "button", (event) => clicks.push(seen(event))));
conformance.returns("regis.on.enter", ON, "a pointerenter listener", () => g.on("pointerenter", "button", (event) => types.push(event.type)));
conformance.returns("regis.on.leave", ON, "a pointerleave listener", () => g.on("pointerleave", "button", (event) => types.push(event.type)));
conformance.returns("regis.on.move", ON, "a pointermove listener", () => g.on("pointermove", "button", (event) => { if (types[types.length - 1] !== event.type) types.push(event.type); }));
conformance.returns("regis.on.stop", ON, "a pointerup listener on the knob that stops propagation", () => g.on("pointerup", "knob", (event) => event.stopPropagation()));
const removable = g.on("pointerdown", "button", () => { removedHeard += 1; });
conformance.returns("regis.on.wheel", ON, "a wheel listener on a drawing whose wheel is set", () => g.on("wheel", "scroller", (event) => wheels.push({ deltaX: event.deltaX, deltaY: event.deltaY })));
conformance.returns("regis.on.painted", ON, "a painted listener", () => g.on("painted", "button", (event) => painted.push(event.id)));

conformance.throws("regis.on.not-detectable", ON, "a pointer listener on a drawing that is not detectable is a TypeError (section 4.3)", "TypeError", () => g.on("pointerdown", "plain", () => undefined));
conformance.throws("regis.on.wheel-not-set", ON, "a wheel listener on a drawing whose wheel is not set is a TypeError (section 4.3)", "TypeError", () => g.on("wheel", "button", () => undefined));
conformance.throws("regis.on.unknown-type", ON, "an event a drawing does not have is a TypeError", "TypeError", () => conformance.call(g, "on", "keydown", "button", () => undefined));
conformance.throws("regis.on.unknown-target", ON, "a listener on an id that names nothing is a TypeError (section 4.3)", "TypeError", () => g.on("pointerdown", "no-such-drawing", () => undefined));
conformance.throws("regis.on.handler-type", ON, "a handler that is not a function is a TypeError", "TypeError", () => conformance.call(g, "on", "pointerdown", "button", 5));

// The button's painted listener is the first watched painting; 31 more fill MAX_WATCHED_PAINTINGS.
for (let index = 0; index < MAX_WATCHED_PAINTINGS; index++) g.drawing(`watched-${index}`, { x: 10 * index, y: 500, contents: filled(5) });
conformance.returns("regis.on.painted-max", ON, "painted watched on MAX_WATCHED_PAINTINGS drawings at once", () => {
  for (let index = 0; index < MAX_WATCHED_PAINTINGS - 1; index++) g.on("painted", `watched-${index}`, () => undefined);
});
conformance.throws("regis.on.painted-past", ON, "one more is a RangeError naming MAX_WATCHED_PAINTINGS", "RangeError", () => g.on("painted", `watched-${MAX_WATCHED_PAINTINGS - 1}`, () => undefined), "MAX_WATCHED_PAINTINGS");

conformance.after(26, "regis.on.remove-listener", () => {
  conformance.equal("regis.on.removable-heard", ON, "the listener to be removed heard both presses so far", removedHeard, 2);
  conformance.returns("regis.on.remove", "NtListener.remove", "remove() ends the listening", () => removable.remove());
});

conformance.after(INPUT_DONE, "regis.on.after-input", () => {
  const [first, second, third] = downs;
  conformance.equal("regis.on.down-button", `${ON},${FIELDS}.type,${FIELDS}.id,${FIELDS}.path,${FIELDS}.x,${FIELDS}.y,${FIELDS}.localX,${FIELDS}.localY`, "a press on the button names it, at the screen's x and y and its own local x and y (section 6.11)", first, { type: "pointerdown", id: "button", path: ["button"], x: 150, y: 150, localX: 50, localY: 50 });
  conformance.equal("regis.on.down-knob", `${ON},${FIELDS}.id,${FIELDS}.path,${FIELDS}.localX,${FIELDS}.localY`, "a press on the knob bubbles to the button's listener naming the knob and its path, local to the knob (section 6.11)", second, { type: "pointerdown", id: "knob", path: ["knob", "button"], x: 115, y: 115, localX: 5, localY: 5 });
  conformance.equal("regis.on.down-third", ON, "the third press is heard", third?.id, "button");
  conformance.equal("regis.on.removed-silent", "NtListener.remove", "a removed listener hears no later press", removedHeard, 2);
  conformance.equal("regis.on.stopped", `${ON},NtPointerEvent.stopPropagation`, "the knob's release, stopped there, does not reach the button (section 6.11)", ups, ["button", "button"]);
  conformance.equal("regis.on.clicks", `${ON},${FIELDS}.type`, "a press and release on the button is a click", clicks.map((click) => [click.type, click.id]), [["click", "button"], ["click", "button"]]);
  conformance.equal("regis.on.enter-move-leave", `${ON},${FIELDS}.type`, "moving in, across and out gives pointerenter, pointermove and pointerleave", types.slice(0, 3), ["pointerenter", "pointermove", "pointerleave"]);
  conformance.equal("regis.on.wheel-amount", `${ON},NtWheelEventFields.deltaX,NtWheelEventFields.deltaY`, "the wheel over the scroller gives its amount in wheel steps (section 4.2)", wheels, [{ deltaX: 0, deltaY: 3 }]);
  // Section 6.11: one report when the drawing has finished painting; it is painted once, so heard once.
  conformance.equal("regis.on.painted-heard", ON, "the button's one painting is reported once (section 6.11)", painted.length, 1);
  conformance.ok("regis.on.painted-id", `${ON},RegisPaintedEvent.id`, "the painted event's id is the drawing listened to (section 6.11, { id })", painted.length > 0 && painted.every((id) => id === "button"), painted);
});
conformance.finish();
