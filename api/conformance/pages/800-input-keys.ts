/*! nt { "api": 3, "renderer": "teletext", "keys": ["ArrowUp", "Enter", " "], "tick": 1 } */
// Keys: keydown and keyup events, nt.keys.down and pressed, cancelling, claims (script-api.md sections 3.4, 4.2 and 4.6)
// Ticks: 40

// runs/800/input.txt: ArrowUp down at tick 5, a repeat at 8, up at 10; Enter at 15 and 16; the space bar at 20 and 21;
// the unclaimed x at 25 and 26.

/** What a key event carries beyond the declared fields (section 4.1: a DOM Event). */
interface Cancelable {
  readonly cancelable: boolean;
  readonly defaultPrevented: boolean;
}
function cancelable(event: NtKeyboardEvent): Cancelable {
  return { cancelable: conformance.read(event, "cancelable") as boolean, defaultPrevented: conformance.read(event, "defaultPrevented") as boolean };
}

interface Down {
  readonly key: string;
  readonly repeat: boolean;
  readonly tick: number;
  readonly down: boolean;
  readonly pressed: boolean;
  readonly cancelable: boolean;
  readonly prevented: boolean;
}
const downs: Down[] = [];
const ups: { key: string; tick: number; cancelable: boolean; prevented: boolean }[] = [];
const states = new Map<number, { down: boolean; pressed: boolean; unclaimed: boolean }>();

nt.addEventListener("keydown", (event) => {
  const down = nt.keys.down(event.key);
  const pressed = nt.keys.pressed(event.key);
  event.preventDefault();
  downs.push({ key: event.key, repeat: event.repeat, tick: nt.now(), down, pressed, cancelable: cancelable(event).cancelable, prevented: cancelable(event).defaultPrevented });
});
nt.addEventListener("keyup", (event) => {
  event.preventDefault();
  const state = cancelable(event);
  ups.push({ key: event.key, tick: nt.now(), cancelable: state.cancelable, prevented: state.defaultPrevented });
});
// Section 3.2: a step runs its input events before its tick event, so the tick sees the step's keys.
nt.addEventListener("tick", () => {
  states.set(nt.now(), { down: nt.keys.down("ArrowUp"), pressed: nt.keys.pressed("ArrowUp"), unclaimed: nt.keys.down("x") });
});
// A second keydown listener, removed after the first Enter: it does not hear the space bar.
const secondHeard: string[] = [];
const second = (event: NtKeyboardEvent): void => {
  secondHeard.push(event.key);
  if (event.key === "Enter") nt.removeEventListener("keydown", second);
};
nt.addEventListener("keydown", second);

const END_TICK = 30;
conformance.until(END_TICK + 5, "input.keys.wait", () => nt.now() >= END_TICK, () => {
  const first = downs[0];
  conformance.equal("input.keys.keydown", "NtEventMap.keydown,NtKeyboardEventFields.key,NtKeyboardEventFields.repeat", "the first keydown is ArrowUp, not a repeat",
    [first?.key, first?.repeat], ["ArrowUp", false]);
  conformance.equal("input.keys.down-in-handler", "Nt.keys.down,Nt.keys.pressed", "inside its keydown handler the key is down and pressed", [first?.down, first?.pressed], [true, true]);
  conformance.equal("input.keys.cancel-down", "NtKeyboardEvent.preventDefault", "keydown is cancelable and preventDefault cancels it", [first?.cancelable, first?.prevented], [true, true]);
  conformance.equal("input.keys.repeat", "NtKeyboardEventFields.repeat", "the second ArrowUp keydown is a repeat", [downs[1]?.key, downs[1]?.repeat], ["ArrowUp", true]);
  const pressedAt = first?.tick ?? -1;
  const upAt = ups.find((up) => up.key === "ArrowUp")?.tick ?? -1;
  conformance.equal("input.keys.pressed-step", "Nt.keys.pressed,Nt.keys.down", "on the step the key went down it is down and pressed",
    states.get(pressedAt), { down: true, pressed: true, unclaimed: false });
  conformance.equal("input.keys.held-step", "Nt.keys.pressed,Nt.keys.down", "on the next step it is down and no longer pressed",
    states.get(pressedAt + 1), { down: true, pressed: false, unclaimed: false });
  conformance.equal("input.keys.released-step", "Nt.keys.down", "on the step it went up it is no longer down", states.get(upAt)?.down, false);
  const up = ups[0];
  conformance.equal("input.keys.keyup", "NtEventMap.keyup,NtKeyboardEventFields.key", "keyup names ArrowUp", up?.key, "ArrowUp");
  conformance.equal("input.keys.cancel-up", "NtKeyboardEvent.preventDefault", "keyup is not cancelable: preventDefault changes nothing", [up?.cancelable, up?.prevented], [false, false]);
  conformance.ok("input.keys.space", "NtKeyboardEventFields.key", "the space bar's key is one space", downs.some((one) => one.key === " "), downs.map((one) => one.key));
  conformance.equal("input.keys.removed", "Nt.removeEventListener", "a keydown listener removed in its own handler hears no later key", secondHeard, ["ArrowUp", "ArrowUp", "Enter"]);
  // Sections 3.4 and 4.6: a key no manifest names is never down and is not offered to the script.
  conformance.ok("input.keys.unclaimed-down", "Nt.keys.down", "an unclaimed key is never down", [...states.values()].every((state) => !state.unclaimed));
  conformance.ok("input.keys.unclaimed-event", "NtEventMap.keydown", "an unclaimed key is not offered to the script", !downs.some((one) => one.key === "x"), downs.map((one) => one.key));
});

conformance.finish();
