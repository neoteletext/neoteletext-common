/*! nt { "api": 3, "renderer": "teletext" } */
// synth303: steps, rests, accented notes, the slide switch, patterns and sequences (script-api.md section 3.5.7)
// Ticks: 150

/** S303-3 as section 3.5.7 gives it: an accent is velocity 127, a plain note 64. */
const ACCENT_VELOCITY = 127;
const PLAIN_VELOCITY = 64;
/** Keys by number (section 3.5.6: "C4" is 60). */
const C3 = 48;
const E3 = 52;
const G3 = 55;
/** A step long enough that its note is still held at the next step: half a second, 30 ticks. */
const LONG_STEP_MS = 500;
/** The pattern the sequence plays: sixteen steps, so that the step it plays next shows it advancing. */
const SEQUENCE_NOTES = "C2 D2 E2 F2 G2 A2 B2 C3 D3 E3 F3 G3 A3 B3 C4 D4";
const SEQUENCE_STEPS = 16;
const CLOCK_TEMPO = 120;
/** Ticks the page lets the clock run: a third of a second, a few steps at 120 beats a minute in sixteenths. */
const RUN_TICKS = 20;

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

const synth303 = nt.sound.channels[0].start("synth303");
const slider = nt.sound.channels[1].start("synth303");

// noteOn(key, { accent }) and noteOff: a key with an accent and no velocity (S303-3).
conformance.returns("instrument.synth303.note-on-accent", "synth303.noteOn", "noteOn(\"C4\", { accent: true }) is taken", () => synth303.noteOn("C4", { accent: true }));
conformance.returns("instrument.synth303.note-on-plain", "synth303.noteOn", "noteOn(62) with no accent is taken", () => synth303.noteOn(62));
expectTracked("instrument.synth303.note-on-accent-read", "synth303.noteOn", "an accented key is struck at velocity 127", () => synth303.watch({ value: "velocity", key: "C4" }), ACCENT_VELOCITY);
expectTracked("instrument.synth303.note-on-plain-read", "synth303.noteOn", "a plain key is struck at velocity 64", () => synth303.watch({ value: "velocity", key: 62 }), PLAIN_VELOCITY);
// On a key no check reads, so that a velocity taken in error strikes nothing another check reads.
conformance.throws("instrument.synth303.note-on-velocity", "synth303.noteOn", "a velocity is a TypeError: synth303 takes an accent", "TypeError", () => conformance.call(synth303, "noteOn", "C5", { velocity: 100 }));
conformance.throws("instrument.synth303.note-on-past", "synth303.noteOn", "key 128 is a RangeError naming MAX_MIDI_DATA", "RangeError", () => synth303.noteOn(128), "MAX_MIDI_DATA");
conformance.throws("instrument.synth303.note-on-name", "synth303.noteOn", "a key named H4 is a TypeError", "TypeError", () => conformance.call(synth303, "noteOn", "H4"));
conformance.throws("instrument.synth303.note-off-past", "synth303.noteOff", "noteOff of key 128 is a RangeError naming MAX_MIDI_DATA", "RangeError", () => synth303.noteOff(128), "MAX_MIDI_DATA");

// step(key, { accent, slide, gate, length }): a slide holds the gate into the next step, whose key is struck before
// this one is released (S303-13); the step's length comes from the Step given as at, or length.
conformance.returns("instrument.synth303.step-accent", "synth303.step", "an accented step of half a second with the gate held its whole length is taken", () => slider.step(C3, { accent: true, length: LONG_STEP_MS, gate: 1 }));
conformance.returns("instrument.synth303.step-slide", "synth303.step", "a slid step is taken", () => slider.step(E3, { slide: true, length: LONG_STEP_MS }));
conformance.returns("instrument.synth303.step-after-slide", "synth303.step", "the step after a slide is taken", () => slider.step(G3, { length: LONG_STEP_MS }));
expectTracked("instrument.synth303.step-accent-read", "synth303.step", "the accented step's key is struck at 127 and still held", () => slider.watch({ value: "velocity", key: C3 }), ACCENT_VELOCITY);
expectTracked("instrument.synth303.step-slid-released", "synth303.step", "the slid key is released when the next step's key is struck", () => slider.watch({ value: "velocity", key: E3 }), 0);
expectTracked("instrument.synth303.step-slid-into", "synth303.step", "the key slid into is struck plain", () => slider.watch({ value: "velocity", key: G3 }), PLAIN_VELOCITY);
conformance.throws("instrument.synth303.step-no-length", "synth303.step", "a step with no length and no Step as at is a TypeError", "TypeError", () => slider.step(C3));
conformance.throws("instrument.synth303.step-gate-zero", "synth303.step", "a gate of 0 is a RangeError: it is more than 0 and at most 1", "RangeError", () => slider.step(C3, { length: LONG_STEP_MS, gate: 0 }));
conformance.throws("instrument.synth303.step-gate-past", "synth303.step", "a gate past 1 is a RangeError", "RangeError", () => slider.step(C3, { length: LONG_STEP_MS, gate: 1.5 }));

// slideSwitch(on): controller 65 (S303-14).
conformance.returns("instrument.synth303.slide-switch-on", "synth303.slideSwitch", "slideSwitch(true) is taken", () => synth303.slideSwitch(true));
conformance.returns("instrument.synth303.slide-switch-off", "synth303.slideSwitch", "slideSwitch(false) is taken", () => synth303.slideSwitch(false));
conformance.throws("instrument.synth303.slide-switch-type", "synth303.slideSwitch", "slideSwitch given a number is a TypeError: it takes a boolean", "TypeError", () => conformance.call(synth303, "slideSwitch", 1));

// pattern({ notes, accent, slide }): keys by name or number, `.` a rest, one a step separated by spaces; accent and
// slide rows of x and `.` (DEC-7904 item 10); no cap on the steps.
const pattern = conformance.returns("instrument.synth303.pattern", "synth303.pattern,synth303PatternRows.notes,synth303PatternRows.accent,synth303PatternRows.slide", "a pattern of four steps with a rest, an accent and a slide is taken", () => synth303.pattern({ notes: "C2 . E2 60", accent: "x...", slide: "..x." }));
conformance.equal("instrument.synth303.pattern-steps", "synth303Pattern.steps", "a pattern's steps are its notes' count, the rest included", pattern?.steps, 4);
conformance.equal("instrument.synth303.pattern-notes-only", "synth303PatternRows.notes,synth303Pattern.steps", "the accent and slide rows may be left out", synth303.pattern({ notes: "C2" }).steps, 1);
conformance.throws("instrument.synth303.pattern-accent-long", "synth303PatternRows.accent", "an accent row longer than the notes is a TypeError", "TypeError", () => synth303.pattern({ notes: "C2 D2", accent: "xxx" }));
conformance.throws("instrument.synth303.pattern-slide-mark", "synth303PatternRows.slide", "a slide row with a mark other than x and . is a TypeError", "TypeError", () => synth303.pattern({ notes: "C2 D2", slide: "xo" }));
conformance.throws("instrument.synth303.pattern-no-notes", "synth303PatternRows.notes", "a pattern with no notes row is a TypeError", "TypeError", () => conformance.call(synth303, "pattern", { accent: "x" }));
conformance.throws("instrument.synth303.pattern-bad-key", "synth303PatternRows.notes", "a notes row naming H2 is a TypeError", "TypeError", () => synth303.pattern({ notes: "C2 H2" }));
conformance.equal("instrument.synth303.pattern-long", "synth303Pattern.steps", "no cap on a pattern's steps: 1,000 steps", synth303.pattern({ notes: Array.from({ length: 1000 }, () => "C2").join(" ") }).steps, 1000);

// sequence(pattern, clock): plays a pattern on a clock from its next step; a Sequence with step, replace and stop.
const clock = nt.sound.clock({ tempo: CLOCK_TEMPO });
const sequence = conformance.returns("instrument.synth303.sequence", "synth303.sequence", "a sixteen-step pattern sequenced on a clock is taken", () => synth303.sequence(synth303.pattern({ notes: SEQUENCE_NOTES }), clock));
conformance.equal("instrument.synth303.sequence-first", "synth303.sequence", "before the clock starts, the step the sequence plays next is 0", sequence?.step, 0);
conformance.throws("instrument.synth303.sequence-empty", "synth303.sequence", "a sequence of a pattern of no steps is a TypeError", "TypeError", () => synth303.sequence(synth303.pattern({ notes: "" }), clock));
conformance.throws("instrument.synth303.sequence-not-pattern", "synth303.sequence", "a sequence of something that is not a pattern is a TypeError", "TypeError", () => conformance.call(synth303, "sequence", { steps: 4 }, clock));
clock.start();

readTracked("instrument.synth303.read-1", () => {
  conformance.returns("instrument.synth303.rest", "synth303.rest", "rest() is taken", () => slider.rest());
  conformance.after(RUN_TICKS, "instrument.synth303.run", () => {
    const played = sequence?.step ?? 0;
    conformance.ok("instrument.synth303.sequence-advances", "synth303.sequence", "after a third of a second on the clock the sequence has moved on and stays within its sixteen steps", played > 0 && played < SEQUENCE_STEPS, played);
    sequence?.stop();
    conformance.after(RUN_TICKS, "instrument.synth303.stopped", () => {
      conformance.equal("instrument.synth303.sequence-stopped", "synth303.sequence", "a stopped sequence plays no further step", sequence?.step, played);
      clock.stop();
      synth303.stop();
      slider.stop();
    });
  });
});
conformance.finish();
