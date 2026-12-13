/*! nt { "api": 3, "renderer": "teletext" } */
// The model's clock: tempo or period, steps, bars, swing, look-ahead, set, start and stop (script-api.md section 3.5.3)
// Ticks: 120

/** Section 3.5.3: a minute in milliseconds, for tempo in beats a minute. */
const MS_PER_MINUTE = 60_000;
/** Section 3.5.3's defaults: four steps a beat (sixteenths), four beats a bar, no swing, a look-ahead of 100 ms. */
const DEFAULT_STEPS_PER_BEAT = 4;
const DEFAULT_BEATS_PER_BAR = 4;
const DEFAULT_LOOKAHEAD_MS = 100;
/** Section 10.6: SCHEDULE_HORIZON_MS. */
const SCHEDULE_HORIZON_MS = 1_000;
/** Section 3.5.3's own example: 120 beats a minute make a sixteenth 125 milliseconds. */
const TEMPO = 120;
const SIXTEENTH_AT_120 = 125;
/** A PAL frame, section 3.5.3's fixed period. */
const PAL_FRAME_MS = 20;
/** A swing within 0 to 1: each odd step is delayed by this share of a step. */
const SWING = 0.25;
/** Ticks the clocks run before their steps are checked: enough for several bars at the periods used. */
const RUN_TICKS = 30;
/** A start that far ahead falls past the default look-ahead, so no step is handed out at the start. */
const LATE_START_MS = 500;
/** A tempo far past any music's, which the clock must take: it has no limit of its own (section 3.5.3; DEC-7884). */
const EXTREME_TEMPO = 100_000;
/** A gain within 0 to MAX_GAIN, scheduled at a step. */
const STEP_GAIN = 50;
/** Tolerance for arithmetic in milliseconds with fractions. */
const EPSILON = 1e-6;

const near = (a: number, b: number): boolean => Math.abs(a - b) < EPSILON;

// The defaults and the arithmetic of tempo, period and beat.
const plain = nt.sound.clock({ tempo: TEMPO });
conformance.equal(
  "sound.clock.tempo",
  "Sound.clock,Clock.tempo,Clock.period,Clock.beat,Clock.running,ClockOptions.tempo",
  "a clock at 120 beats a minute: a 125 ms step, a 500 ms beat, not running",
  [plain.tempo, plain.period, plain.beat, plain.running],
  [TEMPO, SIXTEENTH_AT_120, SIXTEENTH_AT_120 * DEFAULT_STEPS_PER_BEAT, false],
);
const frames = nt.sound.clock({ period: PAL_FRAME_MS });
conformance.equal(
  "sound.clock.period",
  "ClockOptions.period,Clock.period,Clock.beat,Clock.tempo",
  "a clock of a 20 ms period: the step is 20 ms, a beat four steps, the tempo what that makes",
  [frames.period, frames.beat, frames.tempo],
  [PAL_FRAME_MS, PAL_FRAME_MS * DEFAULT_STEPS_PER_BEAT, MS_PER_MINUTE / (PAL_FRAME_MS * DEFAULT_STEPS_PER_BEAT)],
);
conformance.returns("sound.clock.no-limit", "ClockOptions.tempo", "the clock takes a tempo of 100,000 beats a minute: it has no limit of its own", () => nt.sound.clock({ tempo: EXTREME_TEMPO }));
conformance.throws("sound.clock.tempo-type", "ClockOptions.tempo", "a tempo given as text is a TypeError", "TypeError", () => conformance.call(nt.sound, "clock", { tempo: "120" }));
conformance.throws("sound.clock.swing-past", "ClockOptions.swing", "a swing past 1 is a RangeError (0 to 1)", "RangeError", () => nt.sound.clock({ tempo: TEMPO, swing: 1.5 }));
conformance.throws("sound.clock.swing-negative", "ClockOptions.swing", "a swing below 0 is a RangeError", "RangeError", () => nt.sound.clock({ tempo: TEMPO, swing: -0.5 }));

// Steps: index from 0, position within the bar, beat in the bar, bar, at within the look-ahead, length with swing.
interface Seen {
  readonly steps: Step[];
}
const listen = (clock: Clock): Seen => {
  const seen: Seen = { steps: [] };
  clock.addEventListener("step", (step) => seen.steps.push(step));
  return seen;
};
const plainSeen = listen(plain);
plain.start();
conformance.equal("sound.clock.running", "Clock.start,Clock.running", "a started clock is running", plain.running, true);

const odd = nt.sound.clock({ tempo: TEMPO, stepsPerBeat: 3, beatsPerBar: 3, swing: SWING, lookahead: SCHEDULE_HORIZON_MS });
const oddSeen = listen(odd);
odd.start();

const late = nt.sound.clock({ tempo: TEMPO });
const lateSeen = listen(late);
late.start({ at: LATE_START_MS });
conformance.equal("sound.clock.start-at", "Clock.start,At.at", "a clock started 500 ms ahead hands out no step within the default 100 ms look-ahead", lateSeen.steps.length, 0);

// removeEventListener: a listener removed hears no more steps.
const removedSeen: Step[] = [];
const removed = (step: Step): void => {
  removedSeen.push(step);
};
plain.addEventListener("step", removed);
plain.removeEventListener("step", removed);
const before = removedSeen.length;

// A Step may be given as `at` as it is (section 3.5.3).
let stepAsAt: string | null = null;
plain.addEventListener("step", (step) => {
  if (stepAsAt !== null) return;
  try {
    nt.sound.channels[3].gain(STEP_GAIN, { at: step });
    stepAsAt = "taken";
  } catch (error) {
    stepAsAt = String(error);
  }
});

conformance.after(RUN_TICKS, "sound.clock.steps", () => {
  const steps = plainSeen.steps;
  conformance.ok("sound.clock.steps-came", "Clock.addEventListener", "a running clock raised step events", steps.length > 0, steps.length);
  conformance.equal("sound.clock.index", "Step.index", "steps are indexed from 0, one after another", steps.map((step) => step.index), steps.map((_, index) => index));
  const perBar = DEFAULT_STEPS_PER_BEAT * DEFAULT_BEATS_PER_BAR;
  conformance.equal(
    "sound.clock.place",
    "Step.position,Step.beat,Step.bar",
    "each step's position is its place in the bar, its beat the beat in the bar, its bar the bar, all from 0",
    steps.map((step) => [step.position, step.beat, step.bar]),
    steps.map((step) => [step.index % perBar, Math.floor((step.index % perBar) / DEFAULT_STEPS_PER_BEAT), Math.floor(step.index / perBar)]),
  );
  conformance.equal("sound.clock.length", "Step.length", "with no swing every step is one period long", steps.filter((step) => !near(step.length, SIXTEENTH_AT_120)).map((step) => step.length), []);
  conformance.equal(
    "sound.clock.at-lookahead",
    "Step.at,ClockOptions.lookahead",
    "every step's at is from 0 to less than the default look-ahead of 100 ms",
    steps.filter((step) => !(step.at >= 0 && step.at < DEFAULT_LOOKAHEAD_MS)).map((step) => step.at),
    [],
  );
  conformance.equal("sound.clock.at-given", "At.at,Step.at", "a Step given as at is taken", stepAsAt, "taken");
  conformance.equal("sound.clock.removed", "Clock.removeEventListener", "a listener removed heard no step", removedSeen.length, before);
  const oddSteps = oddSeen.steps;
  const oddPerBar = 3 * 3;
  conformance.equal(
    "sound.clock.steps-per-beat",
    "ClockOptions.stepsPerBeat,ClockOptions.beatsPerBar,Step.position,Step.beat",
    "three steps a beat and three beats a bar: positions wrap at 9, beats at 3",
    oddSteps.map((step) => [step.position, step.beat]),
    oddSteps.map((step) => [step.index % oddPerBar, Math.floor((step.index % oddPerBar) / 3)]),
  );
  // Section 3.5.3: each odd step is delayed by swing × the step's length, so an even step lasts (1 + swing) steps
  // and an odd one (1 - swing).
  const period = MS_PER_MINUTE / (TEMPO * 3);
  conformance.equal(
    "sound.clock.swing",
    "ClockOptions.swing,Step.length",
    "with swing an even step lasts (1 + swing) periods and an odd one (1 - swing)",
    oddSteps.filter((step) => !near(step.length, step.index % 2 === 0 ? period * (1 + SWING) : period * (1 - SWING))).map((step) => [step.index, step.length]),
    [],
  );
  conformance.ok("sound.clock.lookahead-horizon", "ClockOptions.lookahead,Step.at", "with a look-ahead of SCHEDULE_HORIZON_MS steps are handed out up to a second ahead", oddSteps.some((step) => step.at > DEFAULT_LOOKAHEAD_MS) && oddSteps.every((step) => step.at <= SCHEDULE_HORIZON_MS), oddSteps.map((step) => step.at));
  conformance.ok("sound.clock.start-at-later", "Clock.start", "the late clock hands out its steps once they come within the look-ahead", lateSeen.steps.length > 0 && lateSeen.steps[0]?.index === 0, lateSeen.steps.length);

  // set takes effect from the next step: the new period applies to steps handed out afterwards.
  const counted = steps.length;
  plain.set({ tempo: TEMPO / 2 });
  conformance.equal("sound.clock.set", "Clock.set,Clock.tempo,Clock.period", "set changes the tempo and the period", [plain.tempo, plain.period], [TEMPO / 2, SIXTEENTH_AT_120 * 2]);
  conformance.throws("sound.clock.set-type", "Clock.set", "set with a tempo given as text is a TypeError", "TypeError", () => conformance.call(plain, "set", { tempo: "fast" }));
  conformance.after(RUN_TICKS, "sound.clock.after-set", () => {
    const later = plainSeen.steps.slice(counted + 1);
    conformance.ok("sound.clock.after-set", "Clock.set,Step.length", "steps after the set are the new period long", later.length > 0 && later.every((step) => near(step.length, SIXTEENTH_AT_120 * 2)), later.map((step) => step.length));
    conformance.equal("sound.clock.indices-continue", "Clock.set,Step.index", "the step index carries on across the set", plainSeen.steps.map((step) => step.index), plainSeen.steps.map((_, index) => index));
    plain.stop();
    odd.stop();
    late.stop();
    const stoppedAt = plainSeen.steps.length;
    conformance.equal("sound.clock.stopped", "Clock.stop,Clock.running", "a stopped clock is not running", plain.running, false);
    conformance.after(10, "sound.clock.silent", () => {
      conformance.equal("sound.clock.silent", "Clock.stop", "a stopped clock raises no more steps", plainSeen.steps.length, stoppedAt);
    });
  });
});
conformance.finish();
