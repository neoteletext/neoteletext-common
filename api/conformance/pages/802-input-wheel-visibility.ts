/*! nt { "api": 3, "renderer": "teletext", "wheel": true } */
// The wheel event on nt, and nt.hidden through a hide and a show (script-api.md sections 3.1, 3.3 and 4.2)
// Ticks: 50

// runs/802/input.txt: a wheel of 120 and -60 (1/120ths of a step) at column 3, row 7, at tick 4; the tab hidden at
// tick 10 and shown at tick 14.

// Section 4.2: the wheel is the viewer's except over a thing whose wheel attribute is set, so the wheel turns over a
// sprite that takes it at column 3, row 7; the runner picks a wheel line's thing as the browser does (DEC-8221).
/** The sprite's one frame: a passive object of one character, an asterisk (EN 300 706 Table 35, G0 code 2/10). */
const ASTERISK = 0x2a;
nt.teletext.defineObject("wheel-mark", { type: "passive", triplets: [{ function: "g0Character", column: 0, code: ASTERISK }] });
nt.teletext.sprite("wheel-area", { frames: ["wheel-mark"], row: 7, column: 3, rows: 1, columns: 1, wheel: true });
const wheels: { type: string; deltaX: number; deltaY: number; x: number; y: number; pointerType: string; isPrimary: boolean }[] = [];
nt.addEventListener("wheel", (event) => {
  wheels.push({ type: event.type, deltaX: event.deltaX, deltaY: event.deltaY, x: event.x, y: event.y, pointerType: event.pointerType, isPrimary: event.isPrimary });
});

// Section 3.3: nt.hidden is true only inside visibilitychange handlers before a pause; while paused the tick count
// does not advance (section 3.2).
const changes: { hidden: boolean; tick: number }[] = [];
conformance.call(nt, "addEventListener", "visibilitychange", () => {
  changes.push({ hidden: nt.hidden, tick: nt.now() });
});

const END_TICK = 25;
conformance.until(END_TICK + 10, "input.wheel.wait", () => nt.now() >= END_TICK, () => {
  const wheel = wheels[0];
  conformance.equal("input.wheel.event", "NtEventMap.wheel,NtWheelEvent.type", "nt hears the wheel", [wheels.length, wheel?.type], [1, "wheel"]);
  // Section 4.2: deltas in wheel steps, the interface's 1/120ths divided down, positive right and down.
  conformance.equal("input.wheel.deltas", "NtWheelEventFields.deltaX,NtWheelEventFields.deltaY", "deltaX and deltaY are in wheel steps: 120 is 1, -60 is -0.5",
    [wheel?.deltaX, wheel?.deltaY], [1, -0.5]);
  conformance.equal("input.wheel.pointer-fields", "NtPointerEventFields.x,NtPointerEventFields.y,NtPointerEventFields.pointerType,NtPointerEventFields.isPrimary",
    "the wheel carries the pointer's place, a mouse, primary", [wheel?.x, wheel?.y, wheel?.pointerType, wheel?.isPrimary], [3, 7, "mouse", true]);
  conformance.equal("input.visibility.hidden", "Nt.hidden", "nt.hidden is true in the handler of the hide and false in that of the show",
    changes.map((change) => change.hidden), [true, false]);
  const [hide, show] = changes;
  conformance.ok("input.visibility.paused", "Nt.now", "the tick count did not advance while the tab was hidden",
    hide !== undefined && show !== undefined && show.tick - hide.tick <= 1, changes);
  conformance.equal("input.visibility.after", "Nt.hidden", "nt.hidden is false after the show", nt.hidden, false);
});

conformance.finish();
