/*! nt { "api": 3, "renderer": "teletext" } */
// A sequence over the clock: its step, replace, stop, fill and every (script-api.md sections 3.5.3, 3.5.7)
// Ticks: 240

/** A tempo whose sixteenth is 125 ms (section 3.5.3's example), so a four-step pattern turns twice a second. */
const TEMPO = 120;
/** Ticks the sequence runs before it is looked at: a second and a half, three turns of the pattern. */
const RUN_TICKS = 90;
/** Ticks after a stop in which a stopped sequence must not move. */
const STOPPED_TICKS = 20;
// The page runs RUN_TICKS twice and STOPPED_TICKS once, 200 ticks, with room for the harness's last lines.

const clock = nt.sound.clock({ tempo: TEMPO });
const bass = nt.sound.channels[0].start("synth303");
const four = bass.pattern({ notes: "A1 . A2 A1", accent: "x...", slide: "..x." });
const two = bass.pattern({ notes: "C2 C3" });
const fill = bass.pattern({ notes: "E2 E3 E2 E3" });

conformance.throws("sound.sequence.every-type", "SequenceOptions.every,Tb303.sequence", "every given as text is a TypeError", "TypeError", () => conformance.call(bass, "sequence", four, clock, { fill, every: "2" }));
conformance.throws("sound.sequence.clock-type", "Tb303.sequence", "a sequence with no clock is a TypeError", "TypeError", () => conformance.call(bass, "sequence", four, {}));
const sequence = bass.sequence(four, clock, { fill, every: 2 });
// The step the sequence plays next: 0 before the clock has handed out a step.
conformance.equal("sound.sequence.step-first", "Sequence.step,SequenceOptions.fill,SequenceOptions.every", "a sequence not yet stepped plays step 0 next", sequence.step, 0);
const seen = new Set<number>();
clock.addEventListener("step", () => seen.add(sequence.step));
clock.start();

conformance.after(RUN_TICKS, "sound.sequence.running", () => {
  conformance.ok("sound.sequence.steps", "Sequence.step", "the sequence's next step moves through the pattern's steps and no further", [...seen].every((step) => step >= 0 && step < four.steps) && seen.size > 1, [...seen]);
  // Replace takes effect from the pattern's next start: from then on the step is within the two-step pattern.
  conformance.returns("sound.sequence.replace", "Sequence.replace", "replace with a two-step pattern is taken", () => sequence.replace(two));
  conformance.throws("sound.sequence.replace-type", "Sequence.replace", "replace with something that is not a pattern is a TypeError", "TypeError", () => conformance.call(sequence, "replace", "C2 C3"));
  seen.clear();
  conformance.after(RUN_TICKS, "sound.sequence.replaced", () => {
    const after = [...seen];
    conformance.ok("sound.sequence.replaced", "Sequence.replace,Sequence.step", "after the replacement's start the next step is within its two steps", after.length > 0 && after.slice(-4).every((step) => step < two.steps), after);
    conformance.returns("sound.sequence.stop", "Sequence.stop", "the sequence stops", () => sequence.stop());
    const stoppedAt = sequence.step;
    conformance.after(STOPPED_TICKS, "sound.sequence.stopped", () => {
      conformance.equal("sound.sequence.stopped", "Sequence.stop,Sequence.step", "a stopped sequence's next step does not move while the clock runs", sequence.step, stoppedAt);
      clock.stop();
      bass.stop();
    });
  });
});
conformance.finish();
