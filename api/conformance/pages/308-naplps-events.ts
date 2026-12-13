/*! nt { "api": 3, "renderer": "naplps", "pointer": "move" } */
// NAPLPS: pointer events on objects and regions, and a once cycle's cycleend, through nt.naplps.on, with runs/308/input.txt (script-api.md sections 3.9, 4.2, 4.4 and 7.10)
// Ticks: 60
const n = nt.naplps;
/** Section 7.1: dot (X, Y) is the unit-screen point (X / 960, (539 - Y) / 960). */
const DOTS_ACROSS = 960;
const LAST_LINE = 539;
/** The input's pointer: dot (300, 270), inside the region (runs/308/input.txt). */
const DOT_X = 300;
const DOT_Y = 270;
const REGION = { x: 0.25, y: 0.25, width: 0.125, height: 0.0625 };
/** The tick by which the input's first five lines have been handled, and the one after the second click. */
const FIRST_CHECK_TICK = 20;
const SECOND_CHECK_TICK = 40;
/** Section 3.9, operation 18: "quiet" steps from frame 0 to frame 1 once, each frame shown CYCLE_PERIOD_TICKS ticks. */
const CYCLE_FIRST = 0;
const CYCLE_LAST = 1;
const CYCLE_PERIOD_TICKS = 4;
/** A second frame unlike the first: the dot drawn as a short line, 1/256 of the unit screen long. */
const SECOND_FRAME_LENGTH = 1 / 256;
const EPSILON = 1e-9;
const near = (a: number, b: number): boolean => Math.abs(a - b) < EPSILON;

n.region("button", { ...REGION, cover: 0, detectable: true, label: "Button" });
n.defineMacro("dot", [{ op: "pointSet", to: [0, 0] }, { op: "point", to: [[0, 0]] }]);
n.defineMacro("dot-wide", [{ op: "pointSet", to: [0, 0] }, { op: "line", to: [[SECOND_FRAME_LENGTH, 0]], relative: true }]);
// Made second, so it is object 2 of the page's record, the thing the input's cycleend line names.
n.object("quiet", { frames: ["dot", "dot-wide"], x: 0.75, y: 0.4, width: 0.05, height: 0.05 });

const heard: Record<string, NtPointerEvent[]> = { pointerenter: [], pointermove: [], pointerdown: [], pointerup: [], pointerleave: [], click: [] };
const listen = (type: NtPointerType): NtListener => n.on(type, "button", (event) => heard[type]?.push(event));
const listeners = (["pointerenter", "pointermove", "pointerdown", "pointerup", "pointerleave"] as const).map(listen);
const click = conformance.returns("naplps.events.on", "Naplps.on", "on takes a pointer listener on a detectable region", () => listen("click"));

// Section 7.10: any other type is a TypeError naming them; a pointer listener on an object that is not detectable is
// one; and section 3.8: an id that names nothing is one.
conformance.throws("naplps.events.on-type", "Naplps.on", "on with a type that is not an object's event is a TypeError", "TypeError", () => conformance.call(n, "on", "keydown", "button", () => undefined));
conformance.throws("naplps.events.on-undetectable", "Naplps.on", "a pointer listener on an object that is not detectable is a TypeError", "TypeError", () => n.on("click", "quiet", () => undefined));
conformance.throws("naplps.events.on-nothing", "Naplps.on", "on of a target that matches nothing is a TypeError", "TypeError", () => n.on("click", "no-such-object", () => undefined));
conformance.throws("naplps.events.on-handler", "Naplps.on", "on with a handler that is not a function is a TypeError", "TypeError", () => conformance.call(n, "on", "click", "button", 5));
const ended: NtCycleEndEvent[] = [];
conformance.returns("naplps.events.on-cycleend", "Naplps.on", "cycleend on an object that is not detectable is taken", () => n.on("cycleend", "quiet", (event) => ended.push(event)));

// Sections 3.9 and 4.2: a cycle started with once stops at its last frame and a cycleend follows, carrying the type and
// the thing's id alone. It ends near tick 5 (the receiver starts it the tick after this step and shows frame 0 for
// CYCLE_PERIOD_TICKS ticks), and is looked for at the second check, long after.
n.animation.cycle("quiet", CYCLE_FIRST, CYCLE_LAST, CYCLE_PERIOD_TICKS, { once: true });

conformance.after(FIRST_CHECK_TICK, "naplps.events.first", () => {
  const down = heard["pointerdown"]?.[0];
  conformance.equal("naplps.events.down-count", "Naplps.on", "one pointerdown was heard", heard["pointerdown"]?.length, 1);
  if (down !== undefined) {
    // Section 7.10: x and y are the unit-screen point of the dot; localX and localY from the rectangle's lower-left.
    const x = DOT_X / DOTS_ACROSS;
    const y = (LAST_LINE - DOT_Y) / DOTS_ACROSS;
    conformance.ok("naplps.events.down-place", "NtPointerEventFields.x,NtPointerEventFields.y", "the event's x and y are the dot's unit-screen point", near(down.x, x) && near(down.y, y), { x: down.x, y: down.y });
    conformance.ok("naplps.events.down-local", "NtPointerEventFields.localX,NtPointerEventFields.localY", "localX and localY are from the region's lower-left corner", near(down.localX, x - REGION.x) && near(down.localY, y - REGION.y), { localX: down.localX, localY: down.localY });
    conformance.equal("naplps.events.down-target", "NtPointerEventFields.type,NtPointerEventFields.id,NtPointerEventFields.path", "the event names its type, the thing hit and its path", [down.type, down.id, down.path], ["pointerdown", "button", ["button"]]);
    conformance.equal("naplps.events.down-buttons", "NtPointerEventFields.button,NtPointerEventFields.buttons", "the press is button 0 with buttons 1", [down.button, down.buttons], [0, 1]);
    conformance.ok("naplps.events.down-pointer", "NtPointerEventFields.pointerId,NtPointerEventFields.pointerType,NtPointerEventFields.isPrimary", "the pointer is a primary mouse with a numeric id", typeof down.pointerId === "number" && down.pointerType === "mouse" && down.isPrimary, { pointerId: down.pointerId, pointerType: down.pointerType, isPrimary: down.isPrimary });
  }
  conformance.equal("naplps.events.up-count", "Naplps.on", "one pointerup was heard", heard["pointerup"]?.length, 1);
  // Section 4.2: click is the release on the thing that took the press.
  conformance.equal("naplps.events.click", "Naplps.on", "one click was heard, as the release on the region that took the press", heard["click"]?.map((event) => [event.type, event.id]), [["click", "button"]]);
  conformance.equal("naplps.events.enter", "Naplps.on", "one pointerenter was heard", heard["pointerenter"]?.length, 1);
  conformance.equal("naplps.events.move", "Naplps.on", "one pointermove was heard (the manifest asks for move)", heard["pointermove"]?.length, 1);
  conformance.equal("naplps.events.leave", "Naplps.on", "one pointerleave was heard", heard["pointerleave"]?.length, 1);
  click?.remove();
  for (const listener of listeners) listener.remove();
});
conformance.after(SECOND_CHECK_TICK, "naplps.events.second", () => {
  conformance.equal("naplps.events.removed", "NtListener.remove,Naplps.on", "after its listener's remove a second click is not heard", heard["click"]?.length, 1);
  conformance.equal("naplps.events.removed-down", "NtListener.remove", "nor a second pointerdown", heard["pointerdown"]?.length, 1);
  conformance.equal("naplps.events.cycleend", "Naplps.on,NtCycleEndEvent.type,NtCycleEndEvent.id", "the once cycle's end is heard once, with type \"cycleend\" and the object's id", ended.map((event) => [event.type, event.id]), [["cycleend", "quiet"]]);
});
conformance.finish();
