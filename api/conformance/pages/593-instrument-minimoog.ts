/*! nt { "api": 3, "renderer": "teletext" } */
// The Minimoog Model D, synthd: glide and modulation (script-api.md section 3.5.7)
// Ticks: 120

/** Section 3.5.7: a glide rate is 1 to 16,383 (SD-16, SD-17), a modulation 0 to 16,383 (SD-9): 14-bit knobs. */
const FOURTEEN_BIT_MOST = 16_383;
/** A glide rate that no default gives. */
const GLIDE_RATE = 1000;
/** The GLIDE switch's field reads its greatest when on and its least when off (the generated table: 0 to 127). */
const SWITCH_ON = 127;

/** Tracked values read at the next step (section 3.5.8). */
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

const moog = nt.sound.channels[0].start("synthd");
const other = nt.sound.channels[1].start("synthd");

// glide(rate or false): the GLIDE switch (controller 65) and knob (controllers 5 and 37) together; a rate of 0 is a
// RangeError, since a glide switched on at rate 0 does not glide (SD-21). The tracker reads each field after its
// control message (RULE-28's verification), so the knob and the switch read what was sent.
conformance.returns("instrument.minimoog.glide", "Minimoog.glide", "a glide rate of 1,000 is taken", () => moog.glide(GLIDE_RATE));
expectTracked("instrument.minimoog.glide-knob", "Minimoog.glide", "the GLIDE knob reads the rate, 1,000", () => moog.watch("glide"), GLIDE_RATE);
expectTracked("instrument.minimoog.glide-switch", "Minimoog.glide", "the GLIDE switch reads on", () => moog.watch("glide_switch"), SWITCH_ON);
conformance.returns("instrument.minimoog.glide-least", "Minimoog.glide", "a glide rate of 1 is taken", () => other.glide(1));
conformance.returns("instrument.minimoog.glide-most", "Minimoog.glide", "a glide rate of 16,383 is taken", () => other.glide(FOURTEEN_BIT_MOST));
conformance.throws("instrument.minimoog.glide-zero", "Minimoog.glide", "a glide rate of 0 is a RangeError (SD-21)", "RangeError", () => other.glide(0));
conformance.throws("instrument.minimoog.glide-past", "Minimoog.glide", "a glide rate of 16,384 is a RangeError", "RangeError", () => other.glide(FOURTEEN_BIT_MOST + 1));
conformance.throws("instrument.minimoog.glide-true", "Minimoog.glide", "glide(true) is a TypeError: it takes a rate or false", "TypeError", () => conformance.call(other, "glide", true));
conformance.throws("instrument.minimoog.glide-fraction", "Minimoog.glide", "a glide rate of 1.5 is a TypeError: the knob takes a whole number", "TypeError", () => other.glide(1.5));

// modulation(amount): controllers 1 and 33, 0 to 16,383 (SD-9).
conformance.returns("instrument.minimoog.modulation-zero", "Minimoog.modulation", "modulation 0 is taken", () => moog.modulation(0));
conformance.returns("instrument.minimoog.modulation-most", "Minimoog.modulation", "modulation 16,383 is taken", () => moog.modulation(FOURTEEN_BIT_MOST));
conformance.throws("instrument.minimoog.modulation-past", "Minimoog.modulation", "modulation 16,384 is a RangeError", "RangeError", () => moog.modulation(FOURTEEN_BIT_MOST + 1));
conformance.throws("instrument.minimoog.modulation-negative", "Minimoog.modulation", "modulation -1 is a RangeError", "RangeError", () => moog.modulation(-1));
conformance.throws("instrument.minimoog.modulation-type", "Minimoog.modulation", "modulation given as text is a TypeError", "TypeError", () => conformance.call(moog, "modulation", "1"));

readTracked("instrument.minimoog.read-1", () => {
  conformance.returns("instrument.minimoog.glide-off", "Minimoog.glide", "glide(false) is taken", () => moog.glide(false));
  expectTracked("instrument.minimoog.glide-off-switch", "Minimoog.glide", "glide(false) turns the GLIDE switch off", () => moog.watch("glide_switch"), 0);
  expectTracked("instrument.minimoog.glide-off-knob", "Minimoog.glide", "glide(false) leaves the GLIDE knob where it was", () => moog.watch("glide"), GLIDE_RATE);
  readTracked("instrument.minimoog.read-2", () => {
    moog.stop();
    other.stop();
  });
});
conformance.finish();
