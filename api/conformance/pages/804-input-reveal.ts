/*! nt { "api": 3, "renderer": "regis", "keys": ["Reveal"], "tick": 1 } */
// The Reveal control on a picture page: a page that claims "Reveal" hears the viewer's Reveal as a keydown and a keyup
// of that key, and draws what it hid (script-api.md sections 4.2 and 4.6; DEC-8267)
// Ticks: 30

// runs/804/input.txt: the Reveal control at tick 5 and again at tick 15, as the browser gives it to a page that claims
// it (a keydown and its keyup of the key "Reveal"); the unclaimed key x at tick 20.
const g = nt.regis;
const DRAWING = "Regis.drawing";
const SET = "Regis.set";

/** What a key event carries beyond the declared fields (section 4.1: a DOM Event). */
function cancelable(event: NtKeyboardEvent): boolean {
  return conformance.read(event, "cancelable") as boolean;
}

// The answer, hidden until the viewer asks for Reveal, and hidden again at the next.
conformance.returns("input.reveal.drawing", DRAWING, "a hidden drawing holds the concealed answer", () =>
  g.drawing("answer", { x: 100, y: 100, shown: false, contents: [{ position: [[0, 0]] }, { text: "PARIS" }] }));
let revealed = false;
const heard: { type: string; key: string; repeat: boolean; cancelable: boolean }[] = [];
nt.addEventListener("keydown", (event) => {
  heard.push({ type: "keydown", key: event.key, repeat: event.repeat, cancelable: cancelable(event) });
  if (event.key !== "Reveal") return;
  revealed = !revealed;
  g.set("answer", { shown: revealed });
});
nt.addEventListener("keyup", (event) => {
  heard.push({ type: "keyup", key: event.key, repeat: event.repeat, cancelable: cancelable(event) });
});
const shownAt = new Map<number, boolean>();
nt.addEventListener("tick", () => shownAt.set(nt.now(), revealed));

const END_TICK = 25;
conformance.until(END_TICK + 5, "input.reveal.wait", () => nt.now() >= END_TICK, () => {
  conformance.equal("input.reveal.events", "NtEventMap.keydown,NtEventMap.keyup,NtKeyboardEventFields.key,NtKeyboardEventFields.repeat",
    "the Reveal control is a keydown then a keyup of the key Reveal, twice, and the unclaimed x is not heard",
    heard.map((one) => [one.type, one.key, one.repeat]),
    [["keydown", "Reveal", false], ["keyup", "Reveal", false], ["keydown", "Reveal", false], ["keyup", "Reveal", false]]);
  conformance.equal("input.reveal.cancelable", "NtEventMap.keydown", "its keydown is cancelable, as a claimed key's is, and its keyup is not",
    heard.slice(0, 2).map((one) => one.cancelable), [true, false]);
  conformance.equal("input.reveal.shown", SET, "the answer is shown after the first Reveal and hidden again after the second",
    [shownAt.get(4), shownAt.get(10), shownAt.get(20)], [false, true, false]);
});

conformance.finish();
