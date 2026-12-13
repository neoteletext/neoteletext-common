/*! nt { "api": 3, "renderer": "teletext" } */
// The TR-808, synth808: hits by drum name and key, accents, patterns with their accent row, and sequences (script-api.md section 3.5.7)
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

conformance.equal("instrument.tr808.drums", "Tr808.hit", "the drums a hit names are section 3.5.7's sixteen", [...nt.sound.kinds.synth808.drums].sort(), [...DRUMS].sort());

// hit(drum or drums, { accent }): a note on for each drum at 127 for an accent or 64 for none (S808-4); a General
// MIDI percussion key is also taken (S808-3). A hit has no note off: it sounds until its circuit dies away (S808-5).
conformance.returns("instrument.tr808.hit-accent", "Tr808.hit", "an accented hit of the bass drum by name is taken", () => drums.hit("bass_drum", { accent: true }));
conformance.returns("instrument.tr808.hit-key", "Tr808.hit", "a plain hit of the cowbell by its key, 56, is taken", () => drums.hit(COWBELL));
conformance.returns("instrument.tr808.hit-list", "Tr808.hit", "a hit of a list, the claves by name with another key, is taken", () => drums.hit(["claves", COWBELL], { accent: true }));
const bassDrum = BASS_DRUM_KEYS.map((key) => conformance.returns(`instrument.tr808.hit-accent-${key}.watch`, "Tr808.hit", `key ${key}'s velocity can be watched`, () => drums.watch({ value: "velocity", key })));
expectTracked("instrument.tr808.hit-key-read", "Tr808.hit", "the cowbell, struck plain then accented in a list, reads the list's 127", () => drums.watch({ value: "velocity", key: COWBELL }), ACCENT_VELOCITY);
conformance.returns("instrument.tr808.hit-plain", "Tr808.hit", "a plain hit of the snare by key 38 is taken", () => drums.hit(ACOUSTIC_SNARE));
expectTracked("instrument.tr808.hit-plain-read", "Tr808.hit", "a hit with no accent is struck at velocity 64", () => drums.watch({ value: "velocity", key: ACOUSTIC_SNARE }), PLAIN_VELOCITY);
expectTracked("instrument.tr808.hit-list-read", "Tr808.hit", "the claves by name are key 75, struck accented", () => drums.watch({ value: "velocity", key: CLAVES }), ACCENT_VELOCITY);
conformance.throws("instrument.tr808.hit-unknown", "Tr808.hit", "a drum the TR-808 does not have is a TypeError", "TypeError", () => conformance.call(drums, "hit", "gong"));
conformance.throws("instrument.tr808.hit-key-past", "Tr808.hit", "key 128 is a RangeError naming MAX_MIDI_DATA", "RangeError", () => drums.hit(MAX_MIDI_DATA + 1), "MAX_MIDI_DATA");
// On a drum no check reads, so that a velocity taken in error strikes nothing another check reads.
conformance.throws("instrument.tr808.hit-velocity", "Tr808.hit", "a velocity is a TypeError: the TR-808 takes an accent", "TypeError", () => conformance.call(drums, "hit", "cymbal", { velocity: 100 }));
conformance.ok("instrument.tr808.no-keyboard", "Tr808.hit", "the TR-808 has no keyboard and no bend (S808-5, S808-6)", conformance.read(drums, "noteOn") === undefined && conformance.read(drums, "bend") === undefined);

// pattern({ drum: row, ..., accent: row }): a row a drum and the accent row (DEC-7904 item 10); its steps are its
// longest row's; no cap on the steps.
const pattern = conformance.returns("instrument.tr808.pattern", "Tr808.pattern", "a pattern of bass drum, snare and accent rows is taken", () => drums.pattern({ bass_drum: "x...x...", snare_drum: "....x...", accent: "x......." }));
conformance.equal("instrument.tr808.pattern-steps", "Tr808Pattern.steps", "a pattern's steps are its rows' length, 8", pattern?.steps, 8);
conformance.throws("instrument.tr808.pattern-unknown", "Tr808.pattern", "a row of a drum the TR-808 does not have is a TypeError", "TypeError", () => conformance.call(drums, "pattern", { gong: "x..." }));
conformance.throws("instrument.tr808.pattern-mark", "Tr808.pattern", "a row with a mark other than x and . is a TypeError", "TypeError", () => drums.pattern({ cowbell: "x-x-" }));
conformance.throws("instrument.tr808.pattern-type", "Tr808.pattern", "a pattern given as text is a TypeError", "TypeError", () => conformance.call(drums, "pattern", "x..."));
conformance.equal("instrument.tr808.pattern-long", "Tr808Pattern.steps", "no cap on a pattern's steps: 1,000 steps", drums.pattern({ cymbal: ".".repeat(1000) }).steps, 1000);

// sequence(pattern, clock): as on the TB-303.
const clock = nt.sound.clock({ tempo: CLOCK_TEMPO });
const sequence = conformance.returns("instrument.tr808.sequence", "Tr808.sequence", "a sixteen-step pattern sequenced on a clock is taken", () => sequenced.sequence(sequenced.pattern({ closed_hi_hat: "x".repeat(SEQUENCE_STEPS) }), clock));
conformance.equal("instrument.tr808.sequence-first", "Tr808.sequence", "before the clock starts, the step the sequence plays next is 0", sequence?.step, 0);
conformance.throws("instrument.tr808.sequence-empty", "Tr808.sequence", "a sequence of a pattern of no steps is a TypeError", "TypeError", () => sequenced.sequence(sequenced.pattern({}), clock));
clock.start();

readTracked("instrument.tr808.read-1", () => {
  for (const watched of bassDrum) watched?.remove();
  conformance.after(RUN_TICKS, "instrument.tr808.run", () => {
    const played = sequence?.step ?? 0;
    conformance.ok("instrument.tr808.sequence-advances", "Tr808.sequence", "after a third of a second on the clock the sequence has moved on and stays within its sixteen steps", played > 0 && played < SEQUENCE_STEPS, played);
    sequence?.stop();
    clock.stop();
    drums.stop();
    sequenced.stop();
  });
}, () => {
  const velocities = bassDrum.map((watched) => watched?.value ?? 0);
  conformance.ok("instrument.tr808.hit-accent-read", "Tr808.hit", "the bass drum by name is struck on key 35 or 36 at 127", velocities.includes(ACCENT_VELOCITY) && velocities.every((one) => one === 0 || one === ACCENT_VELOCITY), velocities);
});
conformance.finish();
