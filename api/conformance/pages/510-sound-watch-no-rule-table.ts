/*! nt { "api": 3, "renderer": "regis", "tick": 1 } */
// Metered values watched by a page with no rule table: the ReGIS demonstration's page 743 case, DEC-8053 (script-api.md section 3.5.8)
// Ticks: 150
//
// The regisdemo channel's page 743 watches its channel's level and synth106's voices and envelope stage with no rule
// table. In the browser the decoder tells the trusted core that watch list in a generation-0 RulesOpen, which the
// protocol reader refused as "rules of no table" until DEC-8053: the decoder stopped on its own message and was started
// again without end, and the page showed nothing. This page does the same and checks that it keeps running for its
// whole run and that every value it reads is a whole number in its documented range.
//
// The standalone runner does not take that path: it evaluates no rule table and hands the scripts' list straight to
// its mixer (script_locals.rs `script_watch_alone`), never encoding a RulesOpen (TODO-8055). So in the runner this page
// passes with or without DEC-8053's fix; it catches the fault only with REQ-8058 part 1's runner, which encodes the
// decoder's real messages, or in the browser (part 3).

/** RULE-27: a channel's level is its peak over the last tick, 0 to 255 (RULE-32). */
const MOST_LEVEL = 255;
/** RULE-28 class 5: an envelope's stage, 0 idle, 1 attack, 2 decay, 3 sustain, 4 release (RULE-31). */
const MOST_STAGE = 4;
/** RULE-28 class 7: the voices not idle, 0 to the family's voice count; synth106 has six (S106-34). */
const VOICES = 6;
/** Ticks the page watches, reading every value every tick: most of its run. */
const WATCH_TICKS = 120;
/** A chord of three keys, held for a second, then released, so the values move through attack, sustain and release. */
const CHORD = ["C4", "E4", "G4"] as const;
const HOLD_MS = 1_000;
/** The channel synth106 plays on, whose level is watched, as page 743's instrument plays on channel 0. */
const CHANNEL = 0;

const synth106 = nt.sound.channels[CHANNEL].start("synth106");
const level = nt.sound.channels[CHANNEL].watch("level");
const voices = synth106.watch("voices");
const stage = synth106.watch("envelopeStage");
synth106.note([...CHORD], { length: HOLD_MS });

const strays: { tick: number; level: number; voices: number; stage: number }[] = [];
let ticks = 0;
let mostLevel = 0;
let mostVoices = 0;
const stages = new Set<number>();
const whole = (value: number, most: number): boolean => Number.isInteger(value) && value >= 0 && value <= most;
nt.addEventListener("tick", () => {
  ticks += 1;
  const read = { tick: ticks, level: level.value, voices: voices.value, stage: stage.value };
  if (!whole(read.level, MOST_LEVEL) || !whole(read.voices, VOICES) || !whole(read.stage, MOST_STAGE)) strays.push(read);
  mostLevel = Math.max(mostLevel, read.level);
  mostVoices = Math.max(mostVoices, read.voices);
  stages.add(read.stage);
});

conformance.after(WATCH_TICKS, "sound.no-table.kept-running", () => {
  conformance.ok("sound.no-table.kept-running", "AudioChannel.watch,Device.watch", "a page with no rule table that watches metered values keeps running: its ticks came for its whole run", ticks >= WATCH_TICKS - 1, ticks);
  conformance.equal("sound.no-table.ranges", "Watched.value", "every level, voice count and envelope stage read is a whole number in its documented range", strays.slice(0, 3), []);
  // Metered values come from the sound as it is rendered (RULE-32, RULE-31): with a chord sounding the channel's level
  // and the voices sounding rise above 0, and the newest voice's envelope passes through more than one stage.
  conformance.ok("sound.no-table.level-heard", "AudioChannel.watch,Watched.value", "the channel's metered level rose above 0 while the chord sounded", mostLevel > 0, mostLevel);
  conformance.ok("sound.no-table.voices-heard", "Device.watch,Watched.value", "the metered voices rose to the chord's three", mostVoices === CHORD.length, mostVoices);
  conformance.ok("sound.no-table.stages-heard", "Device.watch,Watched.value", "the metered envelope stage took more than one value as the chord sounded and was released", stages.size > 1, [...stages]);
  synth106.stop();
});
conformance.finish();
