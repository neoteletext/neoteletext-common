// The audio part of the script API, `nt.sound`, version 3, revised around the central model of 6 December 2026
// (docs/script-api.md section 3.5; rdm DEC-7830 as DEC-7904 revises it; TODO-7831). It adds `sound` to the
// generated nt-common.d.ts's `interface Nt` by declaration merging, and the gate type-checks it with
// api/examples/tsconfig.json together with the examples a*.audio.ts.
//
// What the instruments' tables say is generated from them (gap M3 of section 3.5.13; TODO-7908): the kinds, the units
// and each kind's settings, preset tones and drums are api/generated/nt-audio-settings.d.ts's `SoundKind`,
// `SettingUnit`, `SoundSettings`, `SoundPresets` and `SoundDrums`, written by api/tools/sound.mts from the engine's
// whole tables (`watch::settings`). The interfaces here, each device's verbs, are written by hand and use them. Each
// kind has its own interface in its own words (DEC-7880): there is no shared instrument type. What two devices both
// have has one name and one shape (the capabilities); what one device has keeps that device's word.
//
// Bounds are named as script-api.md section 10.6 names them; a call that would pass one throws a RangeError whose
// message begins with the name, and changes nothing. A wrong type, an unknown name, a device no longer live or a
// message the family does not take is a TypeError.

// ---------------------------------------------------------------- time

/**
 * When, after now, a message takes effect, in milliseconds with fractions, carried to the wire's 0.1 millisecond
 * (midi-architecture.md MIDI-5, MIDI-17): 0 to SCHEDULE_HORIZON_MS. A clock's `Step` may be given as it is. Without
 * `at` a message takes effect at the step; it does not cancel messages scheduled later, and at the same `at`
 * settings take effect before notes.
 */
interface At {
  readonly at?: number | Step;
}

/** One step a clock hands out, raised ahead of its time by the clock's look-ahead. */
interface Step {
  /** Steps since the clock started, from 0. */
  readonly index: number;
  /** The step's place in its bar, from 0. */
  readonly position: number;
  /** The beat in the bar, from 0. */
  readonly beat: number;
  /** The bar, from 0. */
  readonly bar: number;
  /** When the step falls, after now, in milliseconds: computed from the clock's start, never summed, so it never drifts. */
  readonly at: number;
  /** The step's length in milliseconds, swing included. */
  readonly length: number;
}

interface ClockOptions {
  /** Beats a minute. No limit of the clock's own. */
  readonly tempo?: number;
  /** Or a fixed step in milliseconds, in place of `tempo`: 20 is a PAL frame, synth6581's own pace. */
  readonly period?: number;
  /** Default 4, sixteenths. */
  readonly stepsPerBeat?: number;
  /** Default 4. */
  readonly beatsPerBar?: number;
  /** The share of a step each odd step is delayed, 0 to 1. Default 0. */
  readonly swing?: number;
  /** How far ahead steps are handed out while the tab is shown, in milliseconds. Default 100; while hidden, the horizon. */
  readonly lookahead?: number;
}

/** The model's clock: arithmetic over each step's time, which reads no audio clock and adds no timer finer than the tick. */
interface Clock {
  readonly tempo: number;
  /** A step's length in milliseconds, before swing. */
  readonly period: number;
  /** A beat's length in milliseconds, for times given in beats: a dotted eighth is `clock.beat * 0.75`. */
  readonly beat: number;
  readonly running: boolean;
  /** Starts from step 0 at `at` (default now). */
  start(options?: At): void;
  stop(): void;
  /** Takes effect from the next step. */
  set(options: ClockOptions): void;
  addEventListener(type: "step", listener: (step: Step) => void): void;
  removeEventListener(type: "step", listener: (step: Step) => void): void;
}

// ---------------------------------------------------------------- settings

/** A setting's description: every field has a written value, none absent. */
interface Setting {
  readonly name: string;
  readonly least: number;
  readonly greatest: number;
  /** A switch's or selector's positions by name, in order; empty for a number. */
  readonly positions: readonly string[];
  /** Its value on the family's default patch (MIDI-61). */
  readonly start: number | string | boolean;
  /** False where only the start can set it (tapeecho's `tape_length`, TE-3). */
  readonly settable: boolean;
  /** Why it changes nothing, or null (hallreverb's `size`, HR-5). */
  readonly inert: string | null;
  /** The panel's own section, in the device's words. */
  readonly group: string;
  /** The device's own ranking of its main controls, 1 first; null for the rest. */
  readonly priority: number | null;
  readonly unit: SettingUnit;
  /** The law from value to quantity as the family document states it, or null. */
  readonly law: string | null;
  /** Present only where the instruments' core publishes the law; null for a value that turns the control off. */
  readonly toUnit?: (value: number) => number | null;
  readonly fromUnit?: (quantity: number) => number;
}

/** What `set`, `watch` and `describe` share on every surface that holds settings. */
interface Settings<S> {
  set<N extends keyof S & string>(name: N, value: S[N], options?: At): void;
  set(settings: Partial<S>, options?: At): void;
  /** Watches a setting by name; tracked, exact, not counted against MAX_WATCHED. */
  watch(name: keyof S & string): Watched;
  describe(name: keyof S & string): Setting;
}

// ---------------------------------------------------------------- keys

type NoteLetter = "C" | "D" | "E" | "F" | "G" | "A" | "B";
type Octave = -1 | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
/** A key by name: "C4" is key 60, MIDI's middle C; "A4" is key 69. */
type NoteName = `${NoteLetter}${"" | "#" | "b"}${Octave}`;
/** A MIDI key number, 0 to 127, or its name. */
type Key = number | NoteName;

// ---------------------------------------------------------------- watching (RULE-27, RULE-28, RULE-33)

/**
 * A value the browser refreshes before every step, read as the page's rules read it: a signed integer, 0 until it is
 * first refreshed and whenever it cannot be read. Metered values (a channel's `level`, envelopes, voices) are up to
 * one device buffer and one tick old and count against MAX_WATCHED; tracked values are exact and do not.
 */
interface Watched {
  readonly value: number;
  /** Stops watching; the value stays as it was last refreshed. */
  remove(): void;
}

/** RULE-27: the channel's state. `level` 0 to 255 is the channel's peak over the last tick (RULE-32), metered. */
type ChannelValue = "playing" | "level" | "handle" | "gain" | "local";

/**
 * A channel's ten octave band levels (DEC-8300 item 7; section 3.5.8): lowest band first, at the ISO 266 centres 31.5 Hz
 * to 16 kHz, each 0 to 255 on RULE-32's scale, the largest magnitude through that band over the last tick, metered
 * where `level` is and refreshed with it. One watch against MAX_WATCHED.
 */
interface WatchedBands {
  /** `nt.sound.limits.spectrumBands` values, frozen, replaced by a new array at each refresh; all 0 until the first. */
  readonly value: readonly number[];
  /** Stops watching; the value stays as it was last refreshed. */
  remove(): void;
}

/** RULE-28's performance classes of an instrument: program, notes and bend tracked; envelopes and voices metered. */
type PerformanceValue =
  | "program"
  | "notes"
  | "bend"
  | "envelopeStage"
  | "envelopeLevel"
  | "voices"
  | { readonly value: "note" | "velocity"; readonly key: Key };

// ---------------------------------------------------------------- the shared core and the capabilities

/** The escape hatch: exactly the adopted interface's messages, checked by the family's own check. */
interface Raw {
  /** Any channel voice message the family takes, pressure included: status 0x80 to 0xEF, data 0 to 127. */
  message(status: number, data1: number, data2?: number, options?: At): void;
  /** A control change on the device's MIDI channel, or `midiChannel` 1 to 16. */
  control(controller: number, value: number, options?: At & { readonly midiChannel?: number }): void;
  /** A system exclusive message the family's interface defines, the bytes after 0xF0, up to MOST_MESSAGE_BYTES. */
  systemExclusive(bytes: Uint8Array, options?: At): void;
}

/**
 * Every device: one live instance of one kind, made by `start` or by `play` of a sound file's local sound. `S` is its
 * settings, the generated `SoundSettings` of its kind.
 */
interface Device<K extends SoundKind, W = never, S = SoundSettings[K]> {
  readonly kind: K;
  readonly channel: AudioChannel;
  /** False once it ended: stopped, its channel stopped, refused, stopped by the render budget, or its context closed. */
  readonly live: boolean;
  set<N extends keyof S & string>(name: N, value: S[N], options?: At): void;
  set(settings: Partial<S>, options?: At): void;
  /** A setting by name, or one of the device's performance values. */
  watch(what: (keyof S & string) | W): Watched;
  describe(name: keyof S & string): Setting;
  /** The whole panel: the family's own bytes, or named settings (those left out stand at the default patch). */
  patch(patch: Uint8Array | Partial<S>, options?: At): void;
  /** Controller 120, all sound off (MIDI-86, EFX-3). */
  silence(options?: At): void;
  /** Drops this device's messages scheduled and not yet due. */
  clear(): void;
  /** Ends it, dropping what is scheduled, and it is no longer live. */
  stop(options?: { readonly fade?: number } & At): void;
  readonly raw: Raw;
}

/** Keys, with velocity only where the device acts on it: `Keys<never>` refuses a velocity at compile time. */
interface Keys<V extends number = number> {
  noteOn(key: Key | readonly Key[], options?: { readonly velocity?: V } & At): void;
  noteOff(key: Key | readonly Key[], options?: At): void;
  /** A note on now and its off `length` milliseconds later (default 250, at most MOST_NOTE_LENGTH_MS). */
  note(key: Key | readonly Key[], options?: { readonly velocity?: V; readonly length?: number } & At): void;
  /** Controller 123 (MIDI-85). */
  allNotesOff(options?: At): void;
}

interface Bend {
  /** Pitch bend, -1 to 1 of the range, 0 at rest (the 14-bit number 8,192, MIDI-91). */
  bend(amount: number, options?: At): void;
  /** Registered parameter number 0 (MIDI-90). */
  bendRange(semitones: number, cents?: number): void;
}

/** Program change by the device's own address, with bank select where the family has it (MIDI-64). */
interface Programs<Address> {
  program(address: Address, options?: At): void;
}

/** An effect's routing (EFX-2 to EFX-4). */
interface Hears {
  /** The input level from a lower channel, 0 to 127 (controller 20 + from). */
  input(from: number, level: number, options?: At): void;
  /** The lower channels whose direct sound it takes (controller 24); [] makes it a send. */
  take(channels: readonly number[], options?: At): void;
}

// ---------------------------------------------------------------- synth6581, synth8580

/** One of the chip's three voices, in the chip's own vocabulary (S6581-52 as DEC-7904 item 9 amends it). Each member
 *  writes its register, keeping the bits the voice's other members last wrote there. */
interface synth6581Voice {
  /** Written as hertz x 16,777,216 / clockHz: 440 Hz on the PAL clock is 7,492. */
  frequency(hertz: number, options?: At): void;
  /** 0 to 4,095. */
  pulseWidth(width: number, options?: At): void;
  /** Several at once for the combined waveforms. */
  waveform(waveforms: { readonly triangle?: boolean; readonly sawtooth?: boolean; readonly pulse?: boolean; readonly noise?: boolean }, options?: At): void;
  gate(open: boolean, options?: At): void;
  /** Synchronised with the voice before it. */
  sync(on: boolean, options?: At): void;
  /** Ring-modulated by the voice before it. */
  ring(on: boolean, options?: At): void;
  /** The test bit. */
  test(on: boolean, options?: At): void;
  /** The chip's own 4-bit indices, 0 to 15. */
  envelope(envelope: { readonly attack?: number; readonly decay?: number; readonly sustain?: number; readonly release?: number }, options?: At): void;
  /** This voice's filter routing bit. */
  filtered(on: boolean, options?: At): void;
  /** RULE-28 classes 5 and 6 of this voice, metered. */
  watch(value: "envelopeStage" | "envelopeLevel"): Watched;
}

interface synth6581Filter {
  /** 0 to 2,047. */
  cutoff(cutoff: number, options?: At): void;
  /** 0 to 15. */
  resonance(resonance: number, options?: At): void;
  mode(mode: { readonly low?: boolean; readonly band?: boolean; readonly high?: boolean; readonly voice3Off?: boolean }, options?: At): void;
}

/** synth6581 and synth8580: no keys, no bend, no programs (S6581-52). */
interface synth6581 extends Omit<Device<"synth6581" | "synth8580", "voices">, "raw"> {
  readonly clock: "pal" | "ntsc";
  /** 985,248 on PAL, 1,022,727 on NTSC (S6581-39). */
  readonly clockHz: number;
  readonly voice: { readonly 1: synth6581Voice; readonly 2: synth6581Voice; readonly 3: synth6581Voice };
  readonly filter: synth6581Filter;
  /** The chip's own map, addresses 0x00 to 0x18; a list keeps its order. */
  poke(address: number, value: number, options?: At): void;
  poke(writes: readonly (readonly [address: number, value: number])[], options?: At): void;
  /** 0 to 15, the low four bits of address 0x18; at a sample rate with `at` it plays samples (rule 2.3.1). */
  volume(volume: number, options?: At): void;
  /** The chip takes no MIDI: its escape hatch is ASID's own register data. */
  readonly raw: {
    /** ASID's register data by register identifier, 0 to REGISTER_IDS - 1 (S6581-10, S6581-11). */
    write(registers: Readonly<Record<number, number>>, options?: At): void;
  };
}

// ---------------------------------------------------------------- synth7

/** One operator's settings without the `op<k>_` prefix: operator 1's, as every operator has the same (S7-28). */
type synth7OperatorSettings = {
  readonly [N in keyof SoundSettings["synth7"] as N extends `op1_${infer Field}` ? Field : never]: SoundSettings["synth7"][N];
};
/** The fourteen function parameters (S7-33), which the `functions` surface sets. */
type synth7FunctionSettings = Pick<
  SoundSettings["synth7"],
  | "mono_poly" | "pitch_bend_range" | "pitch_bend_step" | "portamento_mode" | "glissando" | "portamento_time"
  | "modulation_wheel_range" | "modulation_wheel_assign" | "foot_controller_range" | "foot_controller_assign"
  | "breath_controller_range" | "breath_controller_assign" | "after_touch_range" | "after_touch_assign"
>;
/** synth7's memories (S7-50): internal 1 to 32, cartridge 1 to 32. */
interface synth7Memory {
  readonly memory: "internal" | "cartridge";
  readonly number: number;
}

/** One part: a whole synth7 sharing the sixteen notes (S7-1, S7-3). */
interface synth7Part extends Keys<number>, Bend, Programs<synth7Memory>, Settings<SoundSettings["synth7"]> {
  /** One operator's 21 settings without the `op<k>_` prefix. */
  operator(operator: 1 | 2 | 3 | 4 | 5 | 6): Settings<synth7OperatorSettings>;
  /** The fourteen function parameters (S7-33). */
  readonly functions: Settings<synth7FunctionSettings>;
  /** The operator switch, voice parameter 155 (S7-30): operators 1 to 6. */
  operators(on: readonly [boolean, boolean, boolean, boolean, boolean, boolean], options?: At): void;
  /** Channel pressure, 0 to 127, through AFTER TOUCH RANGE and ASSIGN (S7-22). */
  afterTouch(amount: number, options?: At): void;
  /** Controller 2 (S7-10). */
  breath(amount: number, options?: At): void;
  /** Controller 4. */
  foot(amount: number, options?: At): void;
  /** Controller 1. */
  modulation(amount: number, options?: At): void;
  /** The present voice's ten characters (S7-32). */
  readonly voiceName: string;
}

interface synth7 extends Device<"synth7", PerformanceValue>, Omit<synth7Part, "set" | "watch" | "describe"> {
  /** Parts 1 to 16; the device itself acts as part 1. */
  part(part: number): synth7Part;
  /** A 32-voice dump, its 4,104 bytes from 0xF0 to 0xF7 as a file holds it (S7-41), as the bank its programs choose
   *  among (DEC-7904 item 13; gap M7). */
  bank(bytes: Uint8Array): void;
}

// ---------------------------------------------------------------- synth106, synth60

type synth106Digit = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
/** S106-11: group, bank and patch, "A-11" to "B-88". */
type synth106Address = `${"A" | "B"}-${synth106Digit}${synth106Digit}`;
/** synth60's own 56, "A-11" to "A-78" (S106-11). */
type synth60Address = `A-${1 | 2 | 3 | 4 | 5 | 6 | 7}${synth106Digit}`;

interface synth106Common {
  /** Controller 64, by the name synth106's and synth60's panels give it (S106-9). */
  hold(down: boolean, options?: At): void;
  /** Controller 1 (S106-8). */
  modulation(amount: number, options?: At): void;
}

interface Arpeggio {
  readonly mode: "up" | "down" | "up_and_down";
  /** Octaves, 1 to 3. */
  readonly range: number;
  readonly clock: Clock;
}

interface synth106 extends Device<"synth106", PerformanceValue>, Keys<never>, Bend, Programs<synth106Address>, synth106Common {
  /** synth106's portamento, built in the instrument (DEC-7904 item 11; gap M5). Time in milliseconds. */
  portamento(time: number | false, options?: At): void;
}

interface synth60 extends Device<"synth60", PerformanceValue>, Keys<never>, Bend, Programs<synth60Address>, synth106Common {
  /** synth60's arpeggiator, following the page's clock (DEC-7904 item 11; gap M5). */
  arpeggio(arpeggio: Arpeggio | false): void;
}

// ---------------------------------------------------------------- synthd

interface synthd extends Device<"synthd", PerformanceValue>, Keys<never>, Bend, Programs<number> {
  /** The GLIDE switch and knob together (SD-16, SD-17): a rate 1 to 16,383, or false. */
  glide(rate: number | false, options?: At): void;
  /** Controllers 1 and 33 (SD-9), 0 to 16,383. */
  modulation(amount: number, options?: At): void;
}

// ---------------------------------------------------------------- synth53, synth52, synth51

/** The panel's address (S53-25, S53-13): the user or factory set's group 1 to 5, bank 1 to 5, program 1 to 8. */
interface synth53Address {
  readonly set: "user" | "factory";
  readonly group: number;
  readonly bank: number;
  readonly program: number;
}
/** The Poly-Mod section by its own words, over the settings poly_mod_* (appendix A.6). */
interface PolyMod {
  set(
    settings: {
      readonly filter_envelope?: SoundSettings["synth53"]["poly_mod_filt_env_amount"];
      readonly oscillator_b?: SoundSettings["synth53"]["poly_mod_osc_b_amount"];
      readonly to_frequency_a?: SoundSettings["synth53"]["poly_mod_freq_a"];
      readonly to_pulse_width_a?: SoundSettings["synth53"]["poly_mod_pw"];
      readonly to_filter?: SoundSettings["synth53"]["poly_mod_filter"];
    },
    options?: At,
  ): void;
}

interface synth53 extends Device<"synth53" | "synth52" | "synth51", PerformanceValue>, Keys<never>, Bend, Programs<synth53Address> {
  readonly revision: 3 | 2 | 1;
  readonly polyMod: PolyMod;
  /** The unison fields (S53-42). */
  unison(unison: { readonly on: boolean; readonly voices?: number; readonly detune?: number }, options?: At): void;
  /** Controller 1 (S53-9). */
  modulation(amount: number, options?: At): void;
}

// ---------------------------------------------------------------- synth8

/** One half, upper (MIDI channel 1) or lower (channel 2) (S8-2). */
interface synth8Half extends Keys<never>, Bend, Programs<number>, Settings<SoundSettings["synth8"]> {
  /** S8-19, field `assign_mode`. */
  assign(mode: "poly-1" | "poly-2" | "solo" | "unison", options?: At): void;
}

interface synth8 extends Device<"synth8", PerformanceValue>, Omit<synth8Half, "set" | "watch" | "describe"> {
  readonly upper: synth8Half;
  readonly lower: synth8Half;
  /** Whole, dual or split, live (S8-18; gap M5 for the message). */
  keyMode(mode: "whole" | "dual" | "split", options?: { readonly split?: Key } & At): void;
  /** Controllers 118 and 5 (S8-15). */
  portamento(portamento: { readonly rate?: number; readonly mode: "upper" | "off" | "on" }, options?: At): void;
  /** Controller 8 (S8-10). */
  balance(amount: number, options?: At): void;
  /** synth8's arpeggiator, following the page's clock (DEC-7904 item 11; gap M5). */
  arpeggio(arpeggio: (Omit<Arpeggio, "mode"> & { readonly mode: "up" | "down" | "up_and_down" | "random" }) | false): void;
}

// ---------------------------------------------------------------- synth80

/** One tone channel's settings without the `channel_<n>_` prefix: channel I's, as channel II has the same (S80-42). */
type synth80ToneSettings = {
  readonly [N in keyof SoundSettings["synth80"] as N extends `channel_1_${infer Field}` ? Field : never]: SoundSettings["synth80"][N];
};
/** One of the two tone channels of every voice. */
interface synth80Tone extends Settings<synth80ToneSettings> {
  /** One of the 22 preset tones (S80-42). */
  preset(name: SoundPresets["synth80"], options?: At): void;
}
/** Deckard's Dream's banks, the first, second and third bank the sound names (S80-35, S80-36). */
interface synth80Address {
  readonly bank: "user 1" | "user 2" | "factory";
  readonly program: number;
}

interface synth80 extends Device<"synth80", PerformanceValue>, Keys<number>, Bend, Programs<synth80Address> {
  /** Polyphonic key pressure (S80-5): that key's pressure, 0 to 127, through the AFTER levers. */
  afterTouch(key: Key, amount: number, options?: At): void;
  /** Channel pressure (S80-6): every held key. */
  afterTouch(amount: number, options?: At): void;
  /** The ribbon: the finger's movement from where it first touched, -1 to 1 of the ribbon's length, 0 at rest; the
   *  whole length rightwards is an octave up, leftwards down towards a sub-audio pitch (S80-48; gap M5). Not the bend:
   *  its law and reach differ. */
  ribbon(movement: number, options?: At): void;
  readonly tones: readonly [synth80Tone, synth80Tone];
  /** SUSTAIN I or II (S80-32). */
  sustain(mode: "I" | "II", options?: At): void;
  /** `glide_mode` and `glide_speed` (S80-27). */
  glide(mode: "portamento" | "glissando" | "off", speed?: number, options?: At): void;
  /** Controllers 93 and 94 (S80-47). */
  tune(coarse: number, fine: number, options?: At): void;
  /** A patch from two tones and a master section, as synth80's memories are (S80-43). */
  memory(
    tones: readonly [SoundPresets["synth80"] | Partial<synth80ToneSettings>, SoundPresets["synth80"] | Partial<synth80ToneSettings>],
    master?: Partial<SoundSettings["synth80"]>,
    options?: At,
  ): void;
}

// ---------------------------------------------------------------- synth303

/** The one row form (DEC-7904 item 10): one step a character or, for `notes`, one key a step separated by spaces. */
interface synth303PatternRows {
  /** Keys by name or number, `.` for a rest. */
  readonly notes: string;
  /** `x` accents the step, `.` does not. */
  readonly accent?: string;
  /** `x` slides into the next step. */
  readonly slide?: string;
}
/** A parsed pattern; no cap on its steps. */
interface synth303Pattern {
  readonly steps: number;
}
interface Sequence<P> {
  /** The step the sequence plays next. */
  readonly step: number;
  /** From the pattern's next start. */
  replace(pattern: P): void;
  stop(): void;
}
interface SequenceOptions<P> {
  /** Played in place of the last half bar of every `every`th bar. */
  readonly fill?: P;
  readonly every?: number;
}

interface synth303 extends Device<"synth303", PerformanceValue>, Bend, Programs<number> {
  /** The sequencer's step (S303-3, S303-13): `gate` is the share of the step held when not slid, default 0.5. */
  step(key: Key, options?: { readonly accent?: boolean; readonly slide?: boolean; readonly gate?: number; readonly length?: number } & At): void;
  /** A step with no note: ends a held slide. */
  rest(options?: At): void;
  noteOn(key: Key, options?: { readonly accent?: boolean } & At): void;
  noteOff(key: Key, options?: At): void;
  /** Controller 65 (S303-14). */
  slideSwitch(on: boolean, options?: At): void;
  pattern(rows: synth303PatternRows): synth303Pattern;
  sequence(pattern: synth303Pattern, clock: Clock, options?: SequenceOptions<synth303Pattern>): Sequence<synth303Pattern>;
}

// ---------------------------------------------------------------- synth808

/** A row a drum and the accent row, which accents every drum struck on its step (DEC-7904 items 3 and 10). */
/** A synth808 drum by name: the generated table's drums (S808-4), named here for scripts that list hits. */
type synth808Drum = SoundDrums["synth808"];
type synth808PatternRows = { readonly [D in synth808Drum | "accent"]?: string };
interface synth808Pattern {
  readonly steps: number;
}

/** No keyboard, no bend, no note length: a hit sounds until its circuit dies away (S808-5, S808-6). */
interface synth808 extends Device<"synth808", "program" | "voices" | { readonly value: "note" | "velocity"; readonly key: Key }>, Programs<number> {
  /**
   * A note on for each drum by name (DEC-7904 item 1; S808-3) at velocity 127 with an accent or 64 without (S808-4); a
   * General MIDI key is also taken. A switched pair's drum sets its circuit's switch.
   */
  hit(drum: synth808Drum | number | readonly (synth808Drum | number)[], options?: { readonly accent?: boolean } & At): void;
  pattern(rows: synth808PatternRows): synth808Pattern;
  sequence(pattern: synth808Pattern, clock: Clock, options?: SequenceOptions<synth808Pattern>): Sequence<synth808Pattern>;
}

// ---------------------------------------------------------------- the effects

interface tapeecho extends Device<"tapeecho">, Hears {
  /** Each head's level, `head_1` to `head_4`. */
  heads(levels: { readonly 1?: number; readonly 2?: number; readonly 3?: number; readonly 4?: number }, options?: At): void;
}

interface hallreverb extends Device<"hallreverb">, Hears {
  /** `decay` at 127 (HR-3), and back to the decay it had. */
  freeze(on: boolean, options?: At): void;
}

/** A band vocoder: routed like an effect and played like an instrument (BV-2). */
interface bandvocoder extends Device<"bandvocoder", PerformanceValue>, Hears, Keys<number>, Bend {
  /** The modulator's channel, its input level, and out of the mix unless `keep`, at once. */
  modulator(from: number, options?: { readonly level?: number; readonly keep?: boolean } & At): void;
  carrier(carrier: "own" | number, options?: At): void;
  /** Controller 64, its carrier's sustain (BV-2). */
  hold(down: boolean, options?: At): void;
  /** `release` at 127: the bands' levels held (BV-3, BV-5). */
  freeze(on: boolean, options?: At): void;
}

/** The ISO 266 octave bands of the graphic equaliser, by nominal centre in hertz (graphicequaliser.md GEQ-3). */
type EqualiserBand =
  | "band_31_5"
  | "band_63"
  | "band_125"
  | "band_250"
  | "band_500"
  | "band_1000"
  | "band_2000"
  | "band_4000"
  | "band_8000"
  | "band_16000";

/**
 * Ten octave bands, each −12 to +12 whole decibels (DEC-8300 item 6; GEQ-3 to GEQ-5). Placed on a channel above the one
 * it equalises, hearing it and taking its direct sound, it is an insert (EFX-2 to EFX-5).
 */
interface graphicequaliser extends Device<"graphicequaliser">, Hears {
  /**
   * Every band at once: `nt.sound.limits.equaliserBands` decibels lowest first, or a record of band names to decibels,
   * the bands left out unchanged. Each is a RangeError outside ±`equaliserMostDecibels`.
   */
  bands(gains: readonly number[] | { readonly [B in EqualiserBand]?: number }, options?: At): void;
  /** Every band to 0 dB: the input passes unchanged (GEQ-5). */
  flat(options?: At): void;
}

// ---------------------------------------------------------------- the mixer and starting

interface Fade {
  /** Milliseconds, MIN_FADE_MS to MAX_FADE_MS. Default MIN_FADE_MS. */
  readonly fade?: number;
}

interface PlayOptions extends Fade, At {
  /** 0 to MAX_GAIN. Default MAX_GAIN. */
  readonly gain?: number;
  /** EN 300 708 Table 19's step, 0 to 6. Default 0. */
  readonly duck?: number;
  readonly loop?: boolean;
  readonly after?: boolean;
}

/**
 * Options every start of a kind `K` takes. `patch` and `settings`, by the kind's generated `SoundSettings`, go in the
 * setup block, so they stand before any sound.
 */
interface StartOptions<K extends SoundKind> extends Fade, At {
  readonly gain?: number;
  readonly duck?: number;
  readonly patch?: Uint8Array | Partial<SoundSettings[K]>;
  readonly settings?: Partial<SoundSettings[K]>;
}

interface synth6581StartOptions extends StartOptions<"synth6581" | "synth8580"> {
  /** "pal", 985,248 Hz, or "ntsc", 1,022,727 Hz (S6581-39). Default "pal". */
  readonly clock?: "pal" | "ntsc";
}
interface synth8StartOptions extends StartOptions<"synth8"> {
  /** The OBJECT's tag 7 (S8-18). Default "whole". */
  readonly keyMode?: "whole" | "dual" | "split";
  readonly split?: Key;
}
interface synth80StartOptions extends StartOptions<"synth80"> {
  /** Both tones from preset tones (S80-42). */
  readonly tones?: readonly [SoundPresets["synth80"], SoundPresets["synth80"]];
}
interface EffectStartOptions<K extends "tapeecho" | "hallreverb" | "bandvocoder" | "graphicequaliser"> extends StartOptions<K> {
  /** Input levels from the channels below, 0 to 127 (controllers 20 to 23). */
  readonly inputs?: Readonly<Partial<Record<0 | 1 | 2, number>>>;
  /** Channels below whose direct sound it takes (controller 24). */
  readonly take?: readonly number[];
}
interface bandvocoderStartOptions extends EffectStartOptions<"bandvocoder"> {
  readonly modulator?: number;
  readonly carrier?: "own" | number;
}

/** Every kind's device and start options. */
interface DeviceOfKind {
  synth6581: [synth6581, synth6581StartOptions];
  synth8580: [synth6581, synth6581StartOptions];
  synth7: [synth7, StartOptions<"synth7">];
  synth106: [synth106, StartOptions<"synth106">];
  synth60: [synth60, StartOptions<"synth60">];
  synthd: [synthd, StartOptions<"synthd">];
  synth53: [synth53, StartOptions<"synth53">];
  synth52: [synth53, StartOptions<"synth52">];
  synth51: [synth53, StartOptions<"synth51">];
  synth8: [synth8, synth8StartOptions];
  synth80: [synth80, synth80StartOptions];
  synth303: [synth303, StartOptions<"synth303">];
  synth808: [synth808, StartOptions<"synth808">];
  tapeecho: [tapeecho, EffectStartOptions<"tapeecho">];
  hallreverb: [hallreverb, EffectStartOptions<"hallreverb">];
  bandvocoder: [bandvocoder, bandvocoderStartOptions];
  graphicequaliser: [graphicequaliser, EffectStartOptions<"graphicequaliser">];
}

type AnyDevice = DeviceOfKind[SoundKind][0];

/** One of the four audio channels. Any number of devices may share one (DEC-7904 item 6). */
interface AudioChannel {
  /** 0 to AUDIO_CHANNELS - 1. An effect hears the channels below its own (EFX-2). */
  readonly number: number;
  /** Plays a sound by handle. A stored sound gives null; a sound file's local sound gives its device. */
  play(sound: number, options?: PlayOptions): AnyDevice | null;
  /** Starts a device of `kind` with no bank, on its default patch (MIDI-61) unless `patch` gives one. */
  start<K extends SoundKind>(kind: K, options?: DeviceOfKind[K][1]): DeviceOfKind[K][0];
  gain(gain: number, options?: Fade & At): void;
  /** Fades the channel out and ends every device on it. On a stream's channel it pauses the stream. */
  stop(options?: Fade & At): void;
  watch(value: ChannelValue): Watched;
  /** The channel's octave band levels (DEC-8300 item 7; section 3.5.8). */
  watch(value: "bands"): WatchedBands;
}

// ---------------------------------------------------------------- what the host knows of each kind

/** What the host knows of kind `K` (section 3.5.6); its settings, presets and drums are the generated tables'. */
interface KindDescription<K extends SoundKind> {
  readonly kind: K;
  /** The codec code, which is also the family code: 12 to 18, 20 to 25. */
  readonly code: number;
  /** 1 for synth60, synth52 and synth8580; 2 for synth51; 0 otherwise. */
  readonly variant: number;
  /** The family document. */
  readonly document: string;
  /** Every setting, in table order. */
  readonly settings: readonly Setting[];
  /** The part names: ["upper", "lower"] on synth8, "1" to "16" on synth7, [] elsewhere. */
  readonly parts: readonly string[];
  readonly pressure: "none" | "channel" | "key and channel";
  /** synth80's preset tone names; [] elsewhere. */
  readonly presets: readonly SoundPresets[K][];
  /** synth808's drum names; [] elsewhere. */
  readonly drums: readonly SoundDrums[K][];
}

// ---------------------------------------------------------------- sound files and streams (version 2)

interface LoadedSound {
  readonly handle: number;
  readonly label: string;
  /** Whole milliseconds; 0 for a local sound, which plays until stopped. */
  readonly duration: number;
  /** "opus" for a sampled sound; otherwise the synthesizer's or effect's kind. */
  readonly kind: "opus" | SoundKind;
  /** Whether `play` gives a device. */
  readonly local: boolean;
}

interface SoundFile {
  readonly name: string;
  readonly sounds: readonly LoadedSound[];
  handle(label: string): number | undefined;
  release(): void;
}

type StreamEventType =
  | "loadedmetadata"
  | "playing"
  | "waiting"
  | "pause"
  | "seeked"
  | "timeupdate"
  | "ratechange"
  | "progress"
  | "ended"
  | "error";

interface StreamOptions {
  /** Milliseconds of the file to start at. Default 0. */
  readonly from?: number;
  /** 0 to MAX_GAIN. Default MAX_GAIN. */
  readonly gain?: number;
  readonly paused?: boolean;
  /** As `SoundStream.playbackRate`. Default 1. */
  readonly playbackRate?: number;
}

interface SoundStream {
  readonly name: string;
  readonly label: string;
  readonly duration: number;
  readonly currentTime: number;
  readonly paused: boolean;
  readonly ended: boolean;
  readonly buffered: number;
  gain: number;
  /**
   * The speed, pitch kept (DEC-8300 item 5; section 3.5.9): `limits.minStreamRate ÷ limits.streamRateUnit` (0.5) to
   * `limits.maxStreamRate ÷ limits.streamRateUnit` (2.0), rounded to hundredths; a RangeError outside, a TypeError if
   * not finite. Heard within the stream's lead; times stay the file's milliseconds. Fires `ratechange`.
   */
  playbackRate: number;
  play(): void;
  pause(): void;
  seek(milliseconds: number): void;
  stop(): void;
  /**
   * The decoded sound's loudness over `from` to `to` milliseconds in `count` equal shares, 1 to
   * `limits.maxStreamPeaks` (DEC-8300 item 7; section 3.5.9): each 0 to 255 on RULE-32's scale, or −1 where nothing of
   * that share has been decoded yet. Answered at once from what the host holds; `progress` says when more arrived.
   */
  peaks(from: number, to: number, count: number): Int16Array;
  addEventListener(type: StreamEventType, listener: () => void): void;
}

// ---------------------------------------------------------------- events and the namespace

interface SoundEventMap {
  /** A cue point of a playing sound was heard (RULE-109). */
  cue: { readonly channel: number; readonly cue: number };
  /** What played on the channel ended by itself. */
  ended: { readonly channel: number };
  /** "start": the instrument process refused a start; "queue": scheduled messages dropped past MOST_SCHEDULED_BYTES;
   *  "budget": commands dropped past SOUND_COMMAND_BUDGET. */
  refused: { readonly channel: number; readonly device: AnyDevice | null; readonly reason: "start" | "queue" | "budget" };
  /** The render budget's ladder acted on this view (DEC-7888). */
  degraded: { readonly channel: number; readonly device: AnyDevice | null; readonly step: "voices" | "ahead" | "stopped" | "restored" };
}

interface PatchTools {
  /** The family's own bytes from named settings, through the family's packer. */
  pack<K extends SoundKind>(kind: K, settings: Partial<SoundSettings[K]>): Uint8Array;
  /** Named settings from the family's bytes, through the family's own check. */
  unpack<K extends SoundKind>(kind: K, bytes: Uint8Array): SoundSettings[K];
}

interface Sound {
  /** The mixer: audio channels 0 to AUDIO_CHANNELS - 1. */
  readonly channels: readonly [AudioChannel, AudioChannel, AudioChannel, AudioChannel];
  /** Every kind the host can start, from the instruments' tables. */
  readonly kinds: { readonly [K in SoundKind]: KindDescription<K> };
  /** The audio API's bounds (section 3.5.15; DEC-8301 item 6). */
  readonly limits: SoundLimits;
  /** Sound commands used and left in this step, of SOUND_COMMAND_BUDGET. */
  readonly budget: { readonly used: number; readonly left: number };
  clock(options: ClockOptions): Clock;
  readonly patch: PatchTools;
  /** Loads a sound file the manifest's `sounds` names (section 12.8). */
  load(name: string): Promise<SoundFile>;
  /** Plays a stream file on a channel (section 12.8); needs the manifest's `stream: true`. */
  stream(channel: number, name: string, options?: StreamOptions): SoundStream;
  addEventListener<E extends keyof SoundEventMap>(type: E, listener: (event: SoundEventMap[E]) => void): void;
}

interface Nt {
  /** The audio part of the API, the same on every renderer. */
  readonly sound: Sound;
}
