/*! nt { "api": 3, "renderer": "teletext" } */
// The hall reverb, hallreverb: freeze, decay at 127 and back to the decay it had (script-api.md section 3.5.7)
// Ticks: 120

/** HR-3 as section 3.5.7 gives it: freeze is decay at 127. */
const FROZEN_DECAY = 127;
/** A decay the page sets before freezing, which no start gives. */
const SET_DECAY = 40;
/** The effect hears channel 0 below it at this level, so that it has something to reverberate (EFX-2). */
const INPUT_LEVEL = 100;
const EFFECT_CHANNEL = 3;

/** Tracked values read at the next step (section 3.5.8; RULE-28: an effect's class 4 reads its settings). */
interface Pending {
  readonly id: string;
  readonly members: string;
  readonly description: string;
  readonly watched: Watched;
  readonly expected: number;
}
const pending: Pending[] = [];
function expectTracked(id: string, members: string, description: string, watch: () => Watched, expected: number): void {
  const watched = conformance.returns(`${id}.watch`, members, `${description}: the value can be watched`, watch);
  if (watched !== undefined) pending.push({ id, members, description, watched, expected });
}
/** Reads every pending value one step later, all before any watch is removed, then `next`. */
function readTracked(step: string, next: () => void): void {
  conformance.after(1, step, () => {
    const due = pending.splice(0);
    for (const one of due) conformance.equal(one.id, one.members, one.description, one.watched.value, one.expected);
    for (const one of due) one.watched.remove();
    next();
  });
}

const reverb = nt.sound.channels[EFFECT_CHANNEL].start("hallreverb", { inputs: { 0: INPUT_LEVEL } });
const startDecay = reverb.describe("decay").start;

conformance.returns("instrument.hallreverb.freeze", "hallreverb.freeze", "freeze(true) is taken", () => reverb.freeze(true));
expectTracked("instrument.hallreverb.frozen", "hallreverb.freeze", "a frozen reverb's decay is 127", () => reverb.watch("decay"), FROZEN_DECAY);
conformance.throws("instrument.hallreverb.freeze-type", "hallreverb.freeze", "freeze given a number is a TypeError: it takes a boolean", "TypeError", () => conformance.call(reverb, "freeze", 1));

readTracked("instrument.hallreverb.read-1", () => {
  conformance.returns("instrument.hallreverb.thaw", "hallreverb.freeze", "freeze(false) is taken", () => reverb.freeze(false));
  expectTracked("instrument.hallreverb.thawed", "hallreverb.freeze", "unfrozen, the decay is back to the decay it had, its start", () => reverb.watch("decay"), Number(startDecay));
  readTracked("instrument.hallreverb.read-2", () => {
    // The decay it had is the decay last set, not the start.
    conformance.returns("instrument.hallreverb.set-decay", "hallreverb.freeze", "a decay of 40 is set", () => reverb.set("decay", SET_DECAY));
    conformance.returns("instrument.hallreverb.freeze-again", "hallreverb.freeze", "freeze(true) after it is taken", () => reverb.freeze(true));
    conformance.after(1, "instrument.hallreverb.frozen-again", () => {
      conformance.returns("instrument.hallreverb.thaw-again", "hallreverb.freeze", "freeze(false) after it is taken", () => reverb.freeze(false));
      expectTracked("instrument.hallreverb.thawed-set", "hallreverb.freeze", "unfrozen, the decay is back to the 40 set before the freeze", () => reverb.watch("decay"), SET_DECAY);
      readTracked("instrument.hallreverb.read-3", () => reverb.stop());
    });
  });
});
conformance.finish();
