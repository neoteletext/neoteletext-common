/*! nt { "api": 3, "renderer": "teletext" } */
// The vocoder, bandvocoder: modulator, carrier, hold and freeze, and its start options (script-api.md section 3.5.7)
// Ticks: 120

/** The effect's channel: the highest, so that it hears channels 0 to 2 below it (EFX-2). */
const EFFECT_CHANNEL = 3;
/** BV-3: carrier, controller 103, is an audio channel 0 to 3, or 4 and above for the own carrier, 127 at the start. */
const OWN_CARRIER_LEAST = 4;
/** Section 3.5.6 Hears: an input level is 0 to 127. */
const LEVEL_MOST = 127;
const MODULATOR_LEVEL = 90;
/** BV-3 and BV-5 as section 3.5.7 gives them: freeze is release at 127. */
const FROZEN_RELEASE = 127;

/** Tracked values read at the next step (section 3.5.8; RULE-28: an effect's class 4 reads its settings). */
interface Pending {
  readonly id: string;
  readonly members: string;
  readonly description: string;
  readonly watched: Watched;
  /** The value, or a test of it where the specification gives a range. */
  readonly expected: number | ((value: number) => boolean);
}
const pending: Pending[] = [];
function expectTracked(id: string, members: string, description: string, watch: () => Watched, expected: number | ((value: number) => boolean)): void {
  const watched = conformance.returns(`${id}.watch`, members, `${description}: the value can be watched`, watch);
  if (watched !== undefined) pending.push({ id, members, description, watched, expected });
}
/** Reads every pending value one step later, all before any watch is removed, then `next`. */
function readTracked(step: string, next: () => void): void {
  conformance.after(1, step, () => {
    const due = pending.splice(0);
    for (const one of due) {
      const { expected } = one;
      if (typeof expected === "number") conformance.equal(one.id, one.members, one.description, one.watched.value, expected);
      else conformance.ok(one.id, one.members, one.description, expected(one.watched.value), one.watched.value);
    }
    for (const one of due) one.watched.remove();
    next();
  });
}

// The start options modulator and carrier set the roles at the start.
const vocoder = nt.sound.channels[EFFECT_CHANNEL].start("bandvocoder", { modulator: 1, carrier: 2 });
const startRelease = Number(vocoder.describe("release").start);
expectTracked("instrument.bandvocoder.start-modulator", "bandvocoderStartOptions.modulator", "the start option modulator 1 is the setting modulator", () => vocoder.watch("modulator"), 1);
expectTracked("instrument.bandvocoder.start-carrier", "bandvocoderStartOptions.carrier", "the start option carrier 2 is the setting carrier", () => vocoder.watch("carrier"), 2);
conformance.throws("instrument.bandvocoder.start-modulator-own", "bandvocoderStartOptions.modulator", "a start modulator not below the vocoder's channel is a RangeError", "RangeError", () => nt.sound.channels[1].start("bandvocoder", { modulator: 1 }));
conformance.throws("instrument.bandvocoder.start-carrier-unknown", "bandvocoderStartOptions.carrier", "a start carrier that is neither \"own\" nor a channel is a TypeError", "TypeError", () => conformance.call(nt.sound.channels[2], "start", "bandvocoder", { carrier: "theirs" }));

// hold(down): controller 64, its carrier's sustain (BV-2).
conformance.returns("instrument.bandvocoder.hold-down", "bandvocoder.hold", "hold(true) is taken", () => vocoder.hold(true));
conformance.returns("instrument.bandvocoder.hold-up", "bandvocoder.hold", "hold(false) is taken", () => vocoder.hold(false));
conformance.throws("instrument.bandvocoder.hold-type", "bandvocoder.hold", "hold given a number is a TypeError: it takes a boolean", "TypeError", () => conformance.call(vocoder, "hold", 1));

// freeze(on): release at 127, the bands' levels held (BV-3, BV-5), and back to the release it had.
conformance.returns("instrument.bandvocoder.freeze", "bandvocoder.freeze", "freeze(true) is taken", () => vocoder.freeze(true));
expectTracked("instrument.bandvocoder.frozen", "bandvocoder.freeze", "a frozen vocoder's release is 127", () => vocoder.watch("release"), FROZEN_RELEASE);

readTracked("instrument.bandvocoder.read-1", () => {
  // modulator(from, { level, keep }): the modulator's channel (controller 102), its input level (controller 20 + from)
  // and, unless keep, out of the mix (controller 24, bit `from`).
  conformance.returns("instrument.bandvocoder.modulator", "bandvocoder.modulator", "modulator(0, { level: 90 }) is taken", () => vocoder.modulator(0, { level: MODULATOR_LEVEL }));
  expectTracked("instrument.bandvocoder.modulator-channel", "bandvocoder.modulator", "the modulator is channel 0", () => vocoder.watch("modulator"), 0);
  expectTracked("instrument.bandvocoder.modulator-level", "bandvocoder.modulator", "the modulator's level is input_0", () => vocoder.watch("input_0"), MODULATOR_LEVEL);
  expectTracked("instrument.bandvocoder.modulator-taken", "bandvocoder.modulator", "without keep the modulator is taken out of the mix: take has bit 0", () => vocoder.watch("take"), 1 << 0);
  conformance.returns("instrument.bandvocoder.modulator-keep", "bandvocoder.modulator", "modulator(2, { keep: true }) is taken", () => nt.sound.channels[EFFECT_CHANNEL].start("bandvocoder").modulator(2, { keep: true }));
  conformance.throws("instrument.bandvocoder.modulator-own", "bandvocoder.modulator", "a modulator on the vocoder's own channel is a RangeError", "RangeError", () => vocoder.modulator(EFFECT_CHANNEL));
  conformance.throws("instrument.bandvocoder.modulator-level-past", "bandvocoder.modulator", "a modulator level of 128 is a RangeError", "RangeError", () => vocoder.modulator(0, { level: LEVEL_MOST + 1 }));
  // carrier("own" or a channel): controller 103.
  conformance.returns("instrument.bandvocoder.carrier-own", "bandvocoder.carrier", "carrier(\"own\") is taken", () => vocoder.carrier("own"));
  expectTracked("instrument.bandvocoder.carrier-own-read", "bandvocoder.carrier", "the own carrier is a carrier value of 4 or above (BV-3)", () => vocoder.watch("carrier"), (value) => value >= OWN_CARRIER_LEAST);
  conformance.throws("instrument.bandvocoder.carrier-own-channel", "bandvocoder.carrier", "a carrier on the vocoder's own channel is a RangeError", "RangeError", () => vocoder.carrier(EFFECT_CHANNEL));
  conformance.throws("instrument.bandvocoder.carrier-unknown", "bandvocoder.carrier", "a carrier that is neither \"own\" nor a channel is a TypeError", "TypeError", () => conformance.call(vocoder, "carrier", "theirs"));
  conformance.returns("instrument.bandvocoder.thaw", "bandvocoder.freeze", "freeze(false) is taken", () => vocoder.freeze(false));
  expectTracked("instrument.bandvocoder.thawed", "bandvocoder.freeze", "unfrozen, the release is back to the release it had, its start", () => vocoder.watch("release"), startRelease);
  readTracked("instrument.bandvocoder.read-2", () => {
    for (const channel of nt.sound.channels) channel.stop();
  });
});
conformance.finish();
