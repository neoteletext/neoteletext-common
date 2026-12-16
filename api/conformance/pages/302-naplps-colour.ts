/*! nt { "api": 3, "renderer": "naplps" } */
// NAPLPS: the colour map, BLINK and animateColor (script-api.md sections 7.1, 7.8, 7.9, 7.11 and 3.9)
// Ticks: 180
const n = nt.naplps;
/** The colour map's 16 entries (section 7.1, DEC-5767); nominal black and white are 0 and 7 (section 7.8). */
const ENTRIES = 16;
const NOMINAL_BLACK = 0;
const NOMINAL_WHITE = 7;
/** BLINK's intervals: tenths of a second, 0 to 63, one byte each (section 7.9). */
const MOST_TENTHS = 63;
const RED: NaplpsColor = { green: 0, red: 1, blue: 0 };
/** An animation's length and the ticks to wait past it for its finished promise. */
const DURATION_MS = 500;
const SETTLE_TICKS = 90;

// Section 7.8: define allocates the lowest entry not yet used that is neither nominal black nor nominal white, and a
// RangeError when none is left.
const expectedEntries = Array.from({ length: ENTRIES }, (_, entry) => entry).filter((entry) => entry !== NOMINAL_BLACK && entry !== NOMINAL_WHITE);
const given: number[] = [];
for (let index = 0; index < expectedEntries.length; index += 1) {
  try {
    given.push(n.colorMap.define(`colour-${index}`, { green: index / ENTRIES, red: 0.5, blue: 0.25 }));
  } catch {
    given.push(-1);
  }
}
conformance.equal("naplps.colour.define-order", "Naplps.colorMap,NaplpsColorMap.define", "define gives 1 to 6 then 8 to 15, the lowest entry left that is not 0 or 7", given, expectedEntries);
conformance.throws("naplps.colour.define-none-left", "NaplpsColorMap.define", "define with no entry left is a RangeError", "RangeError", () => n.colorMap.define("one-too-many", RED));
conformance.throws("naplps.colour.define-type", "NaplpsColorMap.define", "define with a colour that is not an object is a TypeError", "TypeError", () => conformance.call(n.colorMap, "define", "bad", 3));

// Section 7.8: set redefines any entry 0 to 15.
conformance.returns("naplps.colour.set-least", "NaplpsColorMap.set", "set takes entry 0", () => n.colorMap.set(0, RED));
conformance.returns("naplps.colour.set-greatest", "NaplpsColorMap.set", "set takes entry 15", () => n.colorMap.set(ENTRIES - 1, RED));
conformance.throws("naplps.colour.set-past", "NaplpsColorMap.set", "entry 16, one past the map, is a RangeError", "RangeError", () => n.colorMap.set(ENTRIES, RED));
conformance.throws("naplps.colour.set-negative", "NaplpsColorMap.set", "entry -1 is a RangeError", "RangeError", () => n.colorMap.set(-1, RED));
conformance.throws("naplps.colour.set-entry-type", "NaplpsColorMap.set", "an entry given as a string is a TypeError", "TypeError", () => conformance.call(n.colorMap, "set", "1", RED));
// Section 7.1: each primary is an intensity from 0 to 1.
conformance.returns("naplps.colour.intensity-bounds", "NaplpsColorMap.set", "intensities of exactly 0 and 1 are taken", () => n.colorMap.set(1, { green: 0, red: 1, blue: 1 }));
conformance.throws("naplps.colour.intensity-past", "NaplpsColorMap.set", "an intensity of 1.5 is a RangeError", "RangeError", () => n.colorMap.set(1, { green: 1.5, red: 0, blue: 0 }));
conformance.throws("naplps.colour.intensity-negative", "NaplpsColorMap.set", "an intensity of -0.25 is a RangeError", "RangeError", () => n.colorMap.set(1, { green: -0.25, red: 0, blue: 0 }));
conformance.throws("naplps.colour.intensity-missing", "NaplpsColorMap.set", "a colour without blue is a TypeError", "TypeError", () => conformance.call(n.colorMap, "set", 1, { green: 1, red: 0 }));
// Section 5.6: colour changes are not rate-limited (DEC-7724, DEC-7729; the browser no longer counts them, TODO-7721).
conformance.returns("naplps.colour.set-rate", "NaplpsColorMap.set", "ten changes of one entry in one step are all taken", () => {
  for (let index = 0; index < 10; index += 1) n.colorMap.set(2, { green: index % 2, red: 0, blue: 0 });
});

// Section 7.9: BLINK's on and off are 0 to 63 tenths; no groups ends the drawing colour's processes.
conformance.returns("naplps.colour.blink", "Naplps.paint", "BLINK of on and off 63 tenths is taken", () => n.paint([{ op: "selectColor", entry: 3 }, { op: "blink", groups: [{ to: 4, on: MOST_TENTHS, off: MOST_TENTHS }] }]));
conformance.returns("naplps.colour.blink-zero", "Naplps.paint", "BLINK of on 0, which ends the process on the pair, is taken", () => n.paint([{ op: "blink", groups: [{ to: 4, on: 0, off: 0 }] }]));
conformance.returns("naplps.colour.blink-none", "Naplps.paint", "BLINK with no groups is taken", () => n.paint([{ op: "blink" }]));
conformance.throws("naplps.colour.blink-past", "Naplps.paint", "BLINK of on 64 tenths, past one byte's 63, is a RangeError", "RangeError", () => n.paint([{ op: "blink", groups: [{ to: 4, on: MOST_TENTHS + 1, off: 1 }] }]));
conformance.throws("naplps.colour.blink-entry", "Naplps.paint", "BLINK to entry 16 is a RangeError", "RangeError", () => n.paint([{ op: "blink", groups: [{ to: ENTRIES, on: 1, off: 1 }] }]));

// Section 7.11 and 3.9: animateColor is host-run and gives an NtAnimation.
const animation = conformance.returns("naplps.colour.animate", "Naplps.animateColor,NtAnimation.playState", "animateColor gives a running animation", () => n.animateColor(3, [{ color: RED }, { color: { green: 0, red: 0, blue: 1 } }], { duration: DURATION_MS }), (value) => value.playState === "running");
if (animation !== undefined) {
  conformance.resolves("naplps.colour.animate-finished", "NtAnimation.finished", "its finished promise resolves completed once its duration has passed", () => animation.finished, (value) => value.completed);
}
const cancelled = n.animateColor(5, [{ color: RED }, { color: { green: 1, red: 1, blue: 1 } }], { duration: DURATION_MS * 4 });
cancelled.cancel();
conformance.equal("naplps.colour.animate-cancel", "NtAnimation.cancel,NtAnimation.playState", "cancel makes playState cancelled", cancelled.playState, "cancelled");
conformance.resolves("naplps.colour.animate-cancel-finished", "NtAnimation.finished", "a cancelled animation's finished resolves not completed", () => cancelled.finished, (value) => !value.completed);
// Section 3.9: a later animation of the same property of the same thing ends an earlier one.
const replaced = n.animateColor(6, [{ color: RED }, { color: { green: 1, red: 0, blue: 0 } }], { duration: DURATION_MS * 4 });
n.animateColor(6, [{ color: RED }, { color: { green: 0, red: 0, blue: 1 } }], { duration: DURATION_MS });
conformance.resolves("naplps.colour.animate-replaced", "Naplps.animateColor,NtAnimation.finished", "an animation of the same entry replaced by a later one finishes not completed", () => replaced.finished, (value) => !value.completed);
conformance.throws("naplps.colour.animate-entry", "Naplps.animateColor", "animateColor of entry 16 is a RangeError", "RangeError", () => n.animateColor(ENTRIES, [{ color: RED }], { duration: DURATION_MS }));
conformance.after(SETTLE_TICKS, "naplps.colour.settle", () => {
  if (animation !== undefined) conformance.equal("naplps.colour.animate-state-end", "NtAnimation.playState", "after its duration the animation's playState is finished", animation.playState, "finished");
});
conformance.ok("naplps.colour.white-kept", "NaplpsColorMap.define", "nominal white was never given by define", !given.includes(NOMINAL_WHITE), given);
conformance.finish();
