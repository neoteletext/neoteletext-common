/*! nt { "api": 3, "renderer": "regis", "keys": ["Hold"], "tick": 1 } */
// The Hold control on a picture page: a page that claims "Hold" hears the viewer's Hold as a keydown and a keyup of
// that key, and pauses its animation (script-api.md sections 4.2 and 4.6; DEC-8300 item 2)
// Ticks: 30

// runs/805/input.txt: the Hold control at tick 5 and again at tick 15, as the browser gives it to a page that claims
// it (a keydown and its keyup of the key "Hold"); the unclaimed key x at tick 20.
const g = nt.regis;
const DRAWING = "Regis.drawing";
const SET = "Regis.set";

/** What a key event carries beyond the declared fields (section 4.1: a DOM Event). */
function cancelable(event: NtKeyboardEvent): boolean {
  return conformance.read(event, "cancelable") as boolean;
}

// A marker that moves one step a tick, paused while the viewer holds the page.
conformance.returns("input.hold.drawing", DRAWING, "a drawing moved each tick", () =>
  g.drawing("marker", { x: 100, y: 100, contents: [{ position: [[0, 0]] }, { text: ">" }] }));
let paused = false;
let steps = 0;
const heard: { type: string; key: string; repeat: boolean; cancelable: boolean }[] = [];
nt.addEventListener("keydown", (event) => {
  heard.push({ type: "keydown", key: event.key, repeat: event.repeat, cancelable: cancelable(event) });
  if (event.key !== "Hold") return;
  // The page pauses itself, so the browser's freeze of the whole page is not wanted.
  event.preventDefault();
  paused = !paused;
});
nt.addEventListener("keyup", (event) => {
  heard.push({ type: "keyup", key: event.key, repeat: event.repeat, cancelable: cancelable(event) });
});
const stepsAt = new Map<number, number>();
nt.addEventListener("tick", () => {
  if (!paused) {
    steps += 1;
    g.set("marker", { x: 100 + steps });
  }
  stepsAt.set(nt.now(), steps);
});

const END_TICK = 25;
conformance.until(END_TICK + 5, "input.hold.wait", () => nt.now() >= END_TICK, () => {
  conformance.equal("input.hold.events", "NtEventMap.keydown,NtEventMap.keyup,NtKeyboardEventFields.key,NtKeyboardEventFields.repeat",
    "the Hold control is a keydown then a keyup of the key Hold, twice, and the unclaimed x is not heard",
    heard.map((one) => [one.type, one.key, one.repeat]),
    [["keydown", "Hold", false], ["keyup", "Hold", false], ["keydown", "Hold", false], ["keyup", "Hold", false]]);
  conformance.equal("input.hold.cancelable", "NtEventMap.keydown", "its keydown is cancelable, as a claimed key's is, and its keyup is not",
    heard.slice(0, 2).map((one) => one.cancelable), [true, false]);
  const moved = (from: number, to: number): number => (stepsAt.get(to) ?? 0) - (stepsAt.get(from) ?? 0);
  conformance.equal("input.hold.paused", SET, "the marker moves before the first Hold, stands still until the second, and moves after it",
    [moved(1, 4) > 0, moved(7, 14), moved(17, 24) > 0], [true, 0, true]);
});

conformance.finish();
