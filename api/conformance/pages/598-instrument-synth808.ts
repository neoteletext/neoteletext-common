/*! nt { "api": 3, "renderer": "teletext" } */
// synth808: hits by drum name and key, accents, patterns with their accent row, and sequences (script-api.md section 3.5.7)
// Ticks: 150

/** S808-4 as section 3.5.7 gives it: an accented hit is velocity 127, a plain one 64. */
const ACCENT_VELOCITY = 127;
const PLAIN_VELOCITY = 64;
/** S808-3, the General MIDI percussion map: the bass drum is key 35 or 36, the snare 38, the cowbell 56, the claves 75. */
const BASS_DRUM_KEYS = [35, 36];
const COWBELL = 56;
const ACOUSTIC_SNARE = 38;
const CLAVES = 75;
/** Section 3.5.7: the drums, in snake case (DEC-7904 item 1). */
const DRUMS = ["bass_drum", "snare_drum", "low_tom", "mid_tom", "high_tom", "low_conga", "mid_conga", "high_conga", "rim_shot", "claves", "hand_clap", "maracas", "cowbell", "cymbal", "open_hi_hat", "closed_hi_hat"];
/** Section 10.6 MAX_MIDI_DATA: a key is 0 to 127. */
const MAX_MIDI_DATA = 127;
const CLOCK_TEMPO = 120;
/** Ticks the page lets the clock run: a third of a second, a few steps at 120 beats a minute in sixteenths. */
const RUN_TICKS = 20;
const SEQUENCE_STEPS = 16;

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
/**
 * Reads every pending value one step later, and runs `first`, which reads watches of its own, all before any watch is
 * removed (a remove resends the list), then `next`.
 */
function readTracked(step: string, next: () => void, first: () => void = () => undefined): void {
  conformance.after(1, step, () => {
    first();
    const due = pending.splice(0);
    for (const one of due) conformance.equal(one.id, one.members, one.description, one.watched.value, one.expected);
    for (const one of due) one.watched.remove();
    next();
  });
}

const drums = nt.sound.channels[0].start("synth808");
const sequenced = nt.sound.channels[1].start("synth808");

conformance.equal("instrument.synth808.drums", "synth808.hit", "the drums a hit names are section 3.5.7's sixteen", [...nt.sound.kinds.synth808.drums].sort(), [...DRUMS].sort());

// hit(drum or drums, { accent }): a note on for each drum at 127 for an accent or 64 for none (S808-4); a General
// MIDI percussion key is also taken (S808-3). A hit has no note off: it sounds until its circuit dies away (S808-5).
conformance.returns("instrument.synth808.hit-accent", "synth808.hit", "an accented hit of the bass drum by name is taken", () => drums.hit("bass_drum", { accent: true }));
conformance.returns("instrument.synth808.hit-key", "synth808.hit", "a plain hit of the cowbell by its key, 56, is taken", () => drums.hit(COWBELL));
conformance.returns("instrument.synth808.hit-list", "synth808.hit", "a hit of a list, the claves by name with another key, is taken", () => drums.hit(["claves", COWBELL], { accent: true }));
const bassDrum = BASS_DRUM_KEYS.map((key) => conformance.returns(`instrument.synth808.hit-accent-${key}.watch`, "synth808.hit", `key ${key}'s velocity can be watched`, () => drums.watch({ value: "velocity", key })));
expectTracked("instrument.synth808.hit-key-read", "synth808.hit", "the cowbell, struck plain then accented in a list, reads the list's 127", () => drums.watch({ value: "velocity", key: COWBELL }), ACCENT_VELOCITY);
conformance.returns("instrument.synth808.hit-plain", "synth808.hit", "a plain hit of the snare by key 38 is taken", () => drums.hit(ACOUSTIC_SNARE));
expectTracked("instrument.synth808.hit-plain-read", "synth808.hit", "a hit with no accent is struck at velocity 64", () => drums.watch({ value: "velocity", key: ACOUSTIC_SNARE }), PLAIN_VELOCITY);
expectTracked("instrument.synth808.hit-list-read", "synth808.hit", "the claves by name are key 75, struck accented", () => drums.watch({ value: "velocity", key: CLAVES }), ACCENT_VELOCITY);
conformance.throws("instrument.synth808.hit-unknown", "synth808.hit", "a drum synth808 does not have is a TypeError", "TypeError", () => conformance.call(drums, "hit", "gong"));
conformance.throws("instrument.synth808.hit-key-past", "synth808.hit", "key 128 is a RangeError naming MAX_MIDI_DATA", "RangeError", () => drums.hit(MAX_MIDI_DATA + 1), "MAX_MIDI_DATA");
// On a drum no check reads, so that a velocity taken in error strikes nothing another check reads.
conformance.throws("instrument.synth808.hit-velocity", "synth808.hit", "a velocity is a TypeError: synth808 takes an accent", "TypeError", () => conformance.call(drums, "hit", "cymbal", { velocity: 100 }));
conformance.ok("instrument.synth808.no-keyboard", "synth808.hit", "synth808 has no keyboard and no bend (S808-5, S808-6)", conformance.read(drums, "noteOn") === undefined && conformance.read(drums, "bend") === undefined);

// pattern({ drum: row, ..., accent: row }): a row a drum and the accent row (DEC-7904 item 10); its steps are its
// longest row's; no cap on the steps.
const pattern = conformance.returns("instrument.synth808.pattern", "synth808.pattern", "a pattern of bass drum, snare and accent rows is taken", () => drums.pattern({ bass_drum: "x...x...", snare_drum: "....x...", accent: "x......." }));
conformance.equal("instrument.synth808.pattern-steps", "synth808Pattern.steps", "a pattern's steps are its rows' length, 8", pattern?.steps, 8);
conformance.throws("instrument.synth808.pattern-unknown", "synth808.pattern", "a row of a drum synth808 does not have is a TypeError", "TypeError", () => conformance.call(drums, "pattern", { gong: "x..." }));
conformance.throws("instrument.synth808.pattern-mark", "synth808.pattern", "a row with a mark other than x and . is a TypeError", "TypeError", () => drums.pattern({ cowbell: "x-x-" }));
conformance.throws("instrument.synth808.pattern-type", "synth808.pattern", "a pattern given as text is a TypeError", "TypeError", () => conformance.call(drums, "pattern", "x..."));
conformance.equal("instrument.synth808.pattern-long", "synth808Pattern.steps", "no cap on a pattern's steps: 1,000 steps", drums.pattern({ cymbal: ".".repeat(1000) }).steps, 1000);

// sequence(pattern, clock): as on synth303.
const clock = nt.sound.clock({ tempo: CLOCK_TEMPO });
const sequence = conformance.returns("instrument.synth808.sequence", "synth808.sequence", "a sixteen-step pattern sequenced on a clock is taken", () => sequenced.sequence(sequenced.pattern({ closed_hi_hat: "x".repeat(SEQUENCE_STEPS) }), clock));
conformance.equal("instrument.synth808.sequence-first", "synth808.sequence", "before the clock starts, the step the sequence plays next is 0", sequence?.step, 0);
conformance.throws("instrument.synth808.sequence-empty", "synth808.sequence", "a sequence of a pattern of no steps is a TypeError", "TypeError", () => sequenced.sequence(sequenced.pattern({}), clock));
clock.start();

readTracked("instrument.synth808.read-1", () => {
  for (const watched of bassDrum) watched?.remove();
  conformance.after(RUN_TICKS, "instrument.synth808.run", () => {
    const played = sequence?.step ?? 0;
    conformance.ok("instrument.synth808.sequence-advances", "synth808.sequence", "after a third of a second on the clock the sequence has moved on and stays within its sixteen steps", played > 0 && played < SEQUENCE_STEPS, played);
    sequence?.stop();
    clock.stop();
    drums.stop();
    sequenced.stop();
  });
}, () => {
  const velocities = bassDrum.map((watched) => watched?.value ?? 0);
  conformance.ok("instrument.synth808.hit-accent-read", "synth808.hit", "the bass drum by name is struck on key 35 or 36 at 127", velocities.includes(ACCENT_VELOCITY) && velocities.every((one) => one === 0 || one === ACCENT_VELOCITY), velocities);
});
conformance.finish();
