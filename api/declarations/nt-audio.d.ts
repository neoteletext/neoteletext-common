// The audio part of the script API, `nt.sound`, version 3, revised around the central model of 6 December 2026
// (docs/script-api.md section 3.5; rdm DEC-7830 as DEC-7904 revises it; TODO-7831). It adds `sound` to the
// generated nt-common.d.ts's `interface Nt` by declaration merging, and the gate type-checks it with
// api/examples/tsconfig.json together with the examples a*.audio.ts.
//
// Written by hand to match the instruments' tables (docs/page-rules.md appendix A, the instruments' `PARAMETERS`) until it
// is generated from them (gap M3 of section 3.5.13; TODO-7908). Each kind has its own interface in its own words (DEC-7880):
// there is no shared instrument type. What two devices both have has one name and one shape (the capabilities);
// what one device has keeps that device's word.
//
// Bounds are named as script-api.md section 10.6 names them; a call that would pass one throws a RangeError whose
// message begins with the name, and changes nothing. A wrong type, an unknown name, a device no longer live or a
// message the family does not take is a TypeError.

// ---------------------------------------------------------------- kinds

/** Every kind a page can start, by the program protocol's names (server.md SRV-3; DEC-6461). */
type SoundKind =
  | "synth6581"
  | "synth8580"
  | "synth7"
  | "synth106"
  | "synth60"
  | "synthd"
  | "synth53"
  | "synth52"
  | "synth51"
  | "synth8"
  | "synth80"
  | "synth303"
  | "synth808"
  | "tapeecho"
  | "hallreverb"
  | "bandvocoder";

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
  /** Or a fixed step in milliseconds, in place of `tempo`: 20 is a PAL frame, the SID's own pace. */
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

/** What one step of a setting measures (the devices' `midi::field::Unit`). */
type SettingUnit =
  | "position"
  | "panel number"
  | "choice"
  | "switch"
  | "semitones"
  | "cents"
  | "octaves"
  | "milliseconds"
  | "seconds"
  | "hertz"
  | "percent"
  | "decibels"
  | "MIDI key"
  | "count"
  | "register byte"
  | "bits";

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
  /** Present only where the instruments' core publishes the law. */
  readonly toUnit?: (value: number) => number;
  readonly fromUnit?: (quantity: number) => number;
}

/** A kind's settings by name, each in the device's own scale. */
type NumberSettings<Name extends string> = { readonly [N in Name]: number };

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

/** Every device: one live instance of one kind, made by `start` or by `play` of a sound file's local sound. */
interface Device<K extends SoundKind, S, W = never> {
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

// ---------------------------------------------------------------- the SID: synth6581, synth8580

/** By ASID register identifier (page-rules.md appendix A.1; S6581-11): each the register's byte, 0 to 255. */
type SidSettings = NumberSettings<
  | `voice${1 | 2 | 3}_${"frequency_low" | "frequency_high" | "pulse_width_low" | "pulse_width_high" | "attack_decay" | "sustain_release" | "control" | "control_second"}`
  | "filter_cutoff_low"
  | "filter_cutoff_high"
  | "filter_resonance_routing"
  | "filter_mode_volume"
>;

/** One of the chip's three voices, in the chip's own vocabulary (S6581-52 as DEC-7904 item 9 amends it). Each member
 *  writes its register, keeping the bits the voice's other members last wrote there. */
interface SidVoice {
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

interface SidFilter {
  /** 0 to 2,047. */
  cutoff(cutoff: number, options?: At): void;
  /** 0 to 15. */
  resonance(resonance: number, options?: At): void;
  mode(mode: { readonly low?: boolean; readonly band?: boolean; readonly high?: boolean; readonly voice3Off?: boolean }, options?: At): void;
}

/** The SID chip: no keys, no bend, no programs (S6581-52). */
interface Sid extends Omit<Device<"synth6581" | "synth8580", SidSettings, "voices">, "raw"> {
  readonly clock: "pal" | "ntsc";
  /** 985,248 on PAL, 1,022,727 on NTSC (S6581-39). */
  readonly clockHz: number;
  readonly voice: { readonly 1: SidVoice; readonly 2: SidVoice; readonly 3: SidVoice };
  readonly filter: SidFilter;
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

// ---------------------------------------------------------------- the DX7: synth7

type Dx7OperatorField =
  | "eg_rate_1" | "eg_rate_2" | "eg_rate_3" | "eg_rate_4"
  | "eg_level_1" | "eg_level_2" | "eg_level_3" | "eg_level_4"
  | "break_point" | "left_depth" | "right_depth" | "left_curve" | "right_curve"
  | "rate_scaling" | "amplitude_sensitivity" | "velocity_sensitivity" | "output_level"
  | "oscillator_mode" | "frequency_coarse" | "frequency_fine" | "detune";
type Dx7OperatorSettings = NumberSettings<Dx7OperatorField>;
type Dx7FunctionField =
  | "mono_poly" | "pitch_bend_range" | "pitch_bend_step" | "portamento_mode" | "glissando" | "portamento_time"
  | "modulation_wheel_range" | "modulation_wheel_assign" | "foot_controller_range" | "foot_controller_assign"
  | "breath_controller_range" | "breath_controller_assign" | "after_touch_range" | "after_touch_assign";
type Dx7FunctionSettings = NumberSettings<Dx7FunctionField>;
/** Appendix A.2: the operators' fields, the voice's and the functions'. */
type Dx7Settings = NumberSettings<
  | `op${1 | 2 | 3 | 4 | 5 | 6}_${Dx7OperatorField}`
  | `pitch_eg_rate_${1 | 2 | 3 | 4}` | `pitch_eg_level_${1 | 2 | 3 | 4}`
  | "algorithm" | "feedback" | "oscillator_sync" | "lfo_speed" | "lfo_delay" | "lfo_pitch_depth" | "lfo_amplitude_depth"
  | "lfo_sync" | "lfo_wave" | "pitch_sensitivity" | "transpose"
  | `name_${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10}` | "operator_switch"
  | Dx7FunctionField
>;
/** The DX7's memories (S7-50): internal 1 to 32, cartridge 1 to 32. */
interface Dx7Memory {
  readonly memory: "internal" | "cartridge";
  readonly number: number;
}

/** One part: a whole DX7 sharing the sixteen notes (S7-1, S7-3). */
interface Dx7Part extends Keys<number>, Bend, Programs<Dx7Memory>, Settings<Dx7Settings> {
  /** One operator's 21 settings without the `op<k>_` prefix. */
  operator(operator: 1 | 2 | 3 | 4 | 5 | 6): Settings<Dx7OperatorSettings>;
  /** The fourteen function parameters (S7-33). */
  readonly functions: Settings<Dx7FunctionSettings>;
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

interface Dx7 extends Device<"synth7", Dx7Settings, PerformanceValue>, Omit<Dx7Part, "set" | "watch" | "describe"> {
  /** Parts 1 to 16; the device itself acts as part 1. */
  part(part: number): Dx7Part;
  /** A 32-voice dump, its 4,104 bytes from 0xF0 to 0xF7 as a file holds it (S7-41), as the bank its programs choose
   *  among (DEC-7904 item 13; gap M7). */
  bank(bytes: Uint8Array): void;
}

// ---------------------------------------------------------------- the Juno-106 and Juno-60: synth106, synth60

type JunoSliders =
  | "lfo_rate" | "lfo_delay" | "dco_lfo" | "dco_pwm" | "noise_level" | "vcf_frequency" | "vcf_resonance"
  | "vcf_envelope" | "vcf_lfo" | "vcf_keyboard" | "vca_level" | "attack" | "decay" | "sustain" | "release" | "sub_level";
/** Appendix A.3. */
type Juno106Settings = NumberSettings<JunoSliders> & {
  readonly range: "feet_16" | "feet_8" | "feet_4";
  readonly pulse: boolean;
  readonly sawtooth: boolean;
  readonly chorus: "off" | "one" | "two";
  readonly pwm: "lfo" | "manual";
  readonly envelope_polarity: "positive" | "negative";
  readonly vca: "envelope" | "gate";
  readonly hpf: number;
};
/** Appendix A.4: the Juno-60's chorus has both, its pulse-width modulation the envelope, and the sub-oscillator a switch. */
type Juno60Settings = Omit<Juno106Settings, "chorus" | "pwm"> & {
  readonly chorus: "off" | "one" | "two" | "both";
  readonly pwm: "lfo" | "manual" | "envelope";
  readonly sub_switch: boolean;
};
type JunoDigit = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
/** S106-11: group, bank and patch, "A-11" to "B-88". */
type Juno106Address = `${"A" | "B"}-${JunoDigit}${JunoDigit}`;
/** The Juno-60's own 56, "A-11" to "A-78" (S106-11). */
type Juno60Address = `A-${1 | 2 | 3 | 4 | 5 | 6 | 7}${JunoDigit}`;

interface JunoCommon {
  /** Controller 64, the Juno's own name for it (S106-9). */
  hold(down: boolean, options?: At): void;
  /** Controller 1 (S106-8). */
  modulation(amount: number, options?: At): void;
}

interface Arpeggio {
  readonly mode: "up" | "down" | "up and down";
  /** Octaves, 1 to 3. */
  readonly range: number;
  readonly clock: Clock;
}

interface Juno106 extends Device<"synth106", Juno106Settings, PerformanceValue>, Keys<never>, Bend, Programs<Juno106Address>, JunoCommon {
  /** The Juno-106's portamento, built in the instrument (DEC-7904 item 11; gap M5). Time in milliseconds. */
  portamento(time: number | false, options?: At): void;
}

interface Juno60 extends Device<"synth60", Juno60Settings, PerformanceValue>, Keys<never>, Bend, Programs<Juno60Address>, JunoCommon {
  /** The Juno-60's arpeggiator, following the page's clock (DEC-7904 item 11; gap M5). */
  arpeggio(arpeggio: Arpeggio | false): void;
}

// ---------------------------------------------------------------- the Minimoog Model D: synthd

/** Appendix A.5: the 14-bit knobs 0 to 16,383, the switches and selectors 0 to 127. */
type MinimoogSettings = NumberSettings<
  | "glide" | "oscillator_2_frequency" | "oscillator_3_frequency" | "external_input_volume"
  | `oscillator_${1 | 2 | 3}_volume` | "noise_volume" | "cutoff_frequency" | "emphasis"
  | "filter_attack_time" | "filter_decay_time" | "filter_sustain_level" | "amount_of_contour"
  | "loudness_attack_time" | "loudness_decay_time" | "loudness_sustain_level" | "glide_switch"
  | `oscillator_${1 | 2 | 3}_range_octave` | "oscillator_3_control" | `oscillator_${1 | 2 | 3}_range_lo_hi`
  | "external_input_switch" | `oscillator_${1 | 2 | 3}_switch` | "noise_switch" | "decay_switch" | "tune"
  | "modulation_mix" | `oscillator_${1 | 2 | 3}_waveform` | "main_output_volume" | "oscillator_modulation"
  | "noise_colour" | "filter_modulation" | "keyboard_control_1" | "keyboard_control_2"
>;

interface Minimoog extends Device<"synthd", MinimoogSettings, PerformanceValue>, Keys<never>, Bend, Programs<number> {
  /** The GLIDE switch and knob together (SD-16, SD-17): a rate 1 to 16,383, or false. */
  glide(rate: number | false, options?: At): void;
  /** Controllers 1 and 33 (SD-9), 0 to 16,383. */
  modulation(amount: number, options?: At): void;
}

// ---------------------------------------------------------------- the Prophet-5: synth53, synth52, synth51

/** Appendix A.6. */
type Prophet5Settings = NumberSettings<
  | "osc_a_frequency" | "osc_b_frequency" | "osc_b_fine_tune" | "osc_a_saw" | "osc_a_square" | "osc_b_saw" | "osc_b_tri"
  | "osc_b_square" | "osc_a_pulse_width" | "osc_b_pulse_width" | "osc_sync" | "osc_b_low_freq" | "osc_b_keyboard"
  | "glide_rate" | "osc_a_level" | "osc_b_level" | "noise_level" | "cutoff" | "resonance" | "filter_keyboard_track"
  | "lfo_frequency" | "lfo_initial_amount" | "lfo_saw" | "lfo_tri" | "lfo_square" | "lfo_source_mix" | "lfo_freq_a"
  | "lfo_freq_b" | "lfo_freq_pw_a" | "lfo_freq_pw_b" | "lfo_filter" | "poly_mod_filt_env_amount" | "poly_mod_osc_b_amount"
  | "poly_mod_freq_a" | "poly_mod_pw" | "poly_mod_filter" | "vintage" | "aftertouch_to_filter" | "aftertouch_to_lfo"
  | "env_filter_amount" | "velocity_to_filter" | "velocity_to_amp" | "attack_filter" | "attack_vca" | "decay_filter"
  | "decay_vca" | "sustain_filter" | "sustain_vca" | "release_filter" | "release_vca" | "release_switch" | "unison"
  | "unison_voice_count" | "unison_detune" | `unison_note_${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10}`
  | "pitch_wheel_range" | "retrigger_and_unison"
>;
/** The panel's address (S53-25, S53-13): the user or factory set's group 1 to 5, bank 1 to 5, program 1 to 8. */
interface Prophet5Address {
  readonly set: "user" | "factory";
  readonly group: number;
  readonly bank: number;
  readonly program: number;
}
/** The Poly-Mod section by its own words, over the fields poly_mod_* (appendix A.6). */
interface PolyMod {
  set(
    settings: {
      readonly filter_envelope?: number;
      readonly oscillator_b?: number;
      readonly to_frequency_a?: boolean;
      readonly to_pulse_width_a?: boolean;
      readonly to_filter?: boolean;
    },
    options?: At,
  ): void;
}

interface Prophet5 extends Device<"synth53" | "synth52" | "synth51", Prophet5Settings, PerformanceValue>, Keys<never>, Bend, Programs<Prophet5Address> {
  readonly revision: 3 | 2 | 1;
  readonly polyMod: PolyMod;
  /** The unison fields (S53-42). */
  unison(unison: { readonly on: boolean; readonly voices?: number; readonly detune?: number }, options?: At): void;
  /** Controller 1 (S53-9). */
  modulation(amount: number, options?: At): void;
}

// ---------------------------------------------------------------- the Jupiter-8: synth8

/** Appendix A.7, each half's own. */
type Jupiter8Settings = NumberSettings<
  | "lfo_rate" | "lfo_delay_time" | "lfo_waveform" | "vco_lfo_mod" | "vco_env_mod" | "vco_modulator" | "pulse_width_mod"
  | "pulse_width_mod_source" | "cross_mod" | "vco1_range" | "vco1_waveform" | "vco2_sync" | "vco2_low_freq" | "vco2_range"
  | "vco2_fine_tune" | "vco2_waveform" | "vco1_level" | "vco2_level" | "hpf_cutoff" | "vcf_cutoff" | "vcf_resonance"
  | "vcf_slope" | "vcf_env_mod" | "vcf_envelope_select" | "vcf_lfo_mod" | "vcf_key_follow" | "vca_level" | "vca_lfo_mod"
  | "env1_attack" | "env1_decay" | "env1_sustain" | "env1_release" | "env1_polarity" | "env2_attack" | "env2_decay"
  | "env2_sustain" | "env2_release" | "assign_mode" | "env1_key_follow" | "env2_key_follow" | "vco1_bend" | "vco2_bend"
>;

/** One half, upper (MIDI channel 1) or lower (channel 2) (S8-2). */
interface Jupiter8Half extends Keys<never>, Bend, Programs<number>, Settings<Jupiter8Settings> {
  /** S8-19, field `assign_mode`. */
  assign(mode: "poly-1" | "poly-2" | "solo" | "unison", options?: At): void;
}

interface Jupiter8 extends Device<"synth8", Jupiter8Settings, PerformanceValue>, Omit<Jupiter8Half, "set" | "watch" | "describe"> {
  readonly upper: Jupiter8Half;
  readonly lower: Jupiter8Half;
  /** Whole, dual or split, live (S8-18; gap M5 for the message). */
  keyMode(mode: "whole" | "dual" | "split", options?: { readonly split?: Key } & At): void;
  /** Controllers 118 and 5 (S8-15). */
  portamento(portamento: { readonly rate?: number; readonly mode: "upper" | "off" | "on" }, options?: At): void;
  /** Controller 8 (S8-10). */
  balance(amount: number, options?: At): void;
  /** The Jupiter-8's arpeggiator, following the page's clock (DEC-7904 item 11; gap M5). */
  arpeggio(arpeggio: (Omit<Arpeggio, "mode"> & { readonly mode: "up" | "down" | "up and down" | "random" }) | false): void;
}

// ---------------------------------------------------------------- the CS-80: synth80

type Cs80ToneField =
  | "pwm_speed" | "pwm" | "pw" | "square" | "sawtooth" | "noise" | "hpf" | "hpf_resonance" | "lpf" | "lpf_resonance"
  | "filter_initial_level" | "filter_attack_level" | "filter_attack" | "filter_decay" | "filter_release" | "vcf_level"
  | "sine" | "amplifier_attack" | "amplifier_decay" | "amplifier_sustain" | "amplifier_release" | "level"
  | "initial_brilliance" | "initial_level" | "after_brilliance" | "after_level";
type Cs80ToneSettings = NumberSettings<Cs80ToneField>;
/** Appendix A.8. */
type Cs80Settings = NumberSettings<
  | "feet_1" | "feet_2" | "detune_channel_2" | "mix" | "brilliance" | "resonance" | "keyboard_brilliance_low"
  | "keyboard_brilliance_high" | "keyboard_level_low" | "keyboard_level_high" | "sub_oscillator_function"
  | "sub_oscillator_speed" | "sub_oscillator_vco" | "sub_oscillator_vcf" | "sub_oscillator_vca" | "touch_pitch_bend"
  | "touch_speed" | "touch_vco" | "touch_vcf" | "ring_modulator_attack_time" | "ring_modulator_decay_time"
  | "ring_modulator_depth" | "ring_modulator_speed" | "ring_modulator_modulation" | "sustain_mode" | "sustain"
  | "glide_mode" | "glide_speed" | "tremolo_chorus" | "chorus" | "tremolo" | "tremolo_chorus_speed" | "tremolo_chorus_depth"
  | `channel_${1 | 2}_${Cs80ToneField}`
>;
/** The 22 preset tones (S80-42). */
type Cs80Preset =
  | "STRING 1" | "STRING 2" | "STRING 3" | "STRING 4" | "BRASS 1" | "BRASS 2" | "BRASS 3" | "FLUTE" | "ELECTRIC PIANO"
  | "BASS" | "CLAVICHORD 1" | "CLAVICHORD 2" | "HARPSICHORD 1" | "HARPSICHORD 2" | "ORGAN 1" | "ORGAN 2"
  | "GUITAR 1" | "GUITAR 2" | "FUNKY 1" | "FUNKY 2" | "FUNKY 3" | "FUNKY 4";
/** One of the two tone channels of every voice. */
interface Cs80Tone extends Settings<Cs80ToneSettings> {
  preset(name: Cs80Preset, options?: At): void;
}
/** Deckard's Dream's banks, the first, second and third bank the sound names (S80-35, S80-36). */
interface Cs80Address {
  readonly bank: "user 1" | "user 2" | "factory";
  readonly program: number;
}

interface Cs80 extends Device<"synth80", Cs80Settings, PerformanceValue>, Keys<number>, Bend, Programs<Cs80Address> {
  /** Polyphonic key pressure (S80-5): that key's pressure, 0 to 127, through the AFTER levers. */
  afterTouch(key: Key, amount: number, options?: At): void;
  /** Channel pressure (S80-6): every held key. */
  afterTouch(amount: number, options?: At): void;
  /** The ribbon: the finger's movement from where it first touched, -1 to 1 of the ribbon's length, 0 at rest; the
   *  whole length rightwards is an octave up, leftwards down towards a sub-audio pitch (S80-48; gap M5). Not the bend:
   *  its law and reach differ. */
  ribbon(movement: number, options?: At): void;
  readonly tones: readonly [Cs80Tone, Cs80Tone];
  /** SUSTAIN I or II (S80-32). */
  sustain(mode: "I" | "II", options?: At): void;
  /** `glide_mode` and `glide_speed` (S80-27). */
  glide(mode: "portamento" | "glissando" | "off", speed?: number, options?: At): void;
  /** Controllers 93 and 94 (S80-47). */
  tune(coarse: number, fine: number, options?: At): void;
  /** A patch from two tones and a master section, as the CS-80's memories are (S80-43). */
  memory(tones: readonly [Cs80Preset | Partial<Cs80ToneSettings>, Cs80Preset | Partial<Cs80ToneSettings>], master?: Partial<Cs80Settings>, options?: At): void;
}

// ---------------------------------------------------------------- the TB-303: synth303

/** Appendix A.9; `accent_level` is the ACCENT knob (DEC-7904 item 1). */
type Tb303Settings = NumberSettings<"tuning" | "cutoff" | "resonance" | "env_mod" | "decay" | "accent_level" | "volume"> & {
  readonly waveform: "sawtooth" | "square";
};
/** The one row form (DEC-7904 item 10): one step a character or, for `notes`, one key a step separated by spaces. */
interface Tb303PatternRows {
  /** Keys by name or number, `.` for a rest. */
  readonly notes: string;
  /** `x` accents the step, `.` does not. */
  readonly accent?: string;
  /** `x` slides into the next step. */
  readonly slide?: string;
}
/** A parsed pattern; no cap on its steps. */
interface Tb303Pattern {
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

interface Tb303 extends Device<"synth303", Tb303Settings, PerformanceValue>, Bend, Programs<number> {
  /** The sequencer's step (S303-3, S303-13): `gate` is the share of the step held when not slid, default 0.5. */
  step(key: Key, options?: { readonly accent?: boolean; readonly slide?: boolean; readonly gate?: number; readonly length?: number } & At): void;
  /** A step with no note: ends a held slide. */
  rest(options?: At): void;
  noteOn(key: Key, options?: { readonly accent?: boolean } & At): void;
  noteOff(key: Key, options?: At): void;
  /** Controller 65 (S303-14). */
  slideSwitch(on: boolean, options?: At): void;
  pattern(rows: Tb303PatternRows): Tb303Pattern;
  sequence(pattern: Tb303Pattern, clock: Clock, options?: SequenceOptions<Tb303Pattern>): Sequence<Tb303Pattern>;
}

// ---------------------------------------------------------------- the TR-808: synth808

/** Appendix A.10; `accent_level` is ACCENT LEVEL (S808-12; DEC-7904 item 1). */
type Tr808Settings = NumberSettings<
  | "bd_level" | "bd_tone" | "bd_decay" | "sd_level" | "sd_tone" | "sd_snappy" | "lt_level" | "lt_tuning" | "mt_level"
  | "mt_tuning" | "ht_level" | "ht_tuning" | "rs_level" | "cp_level" | "cb_level" | "cy_level" | "cy_tone" | "cy_decay"
  | "oh_level" | "oh_decay" | "ch_level" | "accent_level"
>;
/** The drums by name (DEC-7904 item 1; S808-3); a switched pair's drum sets its circuit's switch. */
type Tr808Drum =
  | "bass_drum" | "snare_drum" | "low_tom" | "mid_tom" | "high_tom" | "low_conga" | "mid_conga" | "high_conga"
  | "rim_shot" | "claves" | "hand_clap" | "maracas" | "cowbell" | "cymbal" | "open_hi_hat" | "closed_hi_hat";
/** A row a drum and the accent row, which accents every drum struck on its step (DEC-7904 items 3 and 10). */
type Tr808PatternRows = { readonly [D in Tr808Drum | "accent"]?: string };
interface Tr808Pattern {
  readonly steps: number;
}

/** No keyboard, no bend, no note length: a hit sounds until its circuit dies away (S808-5, S808-6). */
interface Tr808 extends Device<"synth808", Tr808Settings, "program" | "voices" | { readonly value: "note" | "velocity"; readonly key: Key }>, Programs<number> {
  /** A note on for each drum at velocity 127 with an accent or 64 without (S808-4); a General MIDI key is also taken. */
  hit(drum: Tr808Drum | number | readonly (Tr808Drum | number)[], options?: { readonly accent?: boolean } & At): void;
  pattern(rows: Tr808PatternRows): Tr808Pattern;
  sequence(pattern: Tr808Pattern, clock: Clock, options?: SequenceOptions<Tr808Pattern>): Sequence<Tr808Pattern>;
}

// ---------------------------------------------------------------- the effects

/** The settings every effect shares (EFX-3): numbers 0 to 6 of appendix A.11 to A.13. */
type EffectCommonSettings = NumberSettings<"return" | "input_0" | "input_1" | "input_2" | "input_3" | "take" | "mix">;

/** Appendix A.11; `time` in milliseconds (the pair 27 and 59, TE-3); `tape_length` at the start only. */
type TapeEchoSettings = EffectCommonSettings &
  NumberSettings<
    | "time" | "feedback" | "head_1" | "head_2" | "head_3" | "head_4" | "wow_depth" | "wow_rate" | "flutter_depth"
    | "flutter_rate" | "tone" | "low_cut" | "drive" | "hiss" | "inertia" | "spring_level" | "spring_decay"
    | "spring_length" | "tape_length"
  >;
/** Appendix A.12; `size` is inert (HR-5). */
type HallReverbSettings = EffectCommonSettings &
  NumberSettings<"decay" | "pre_delay" | "size" | "damping" | "bass" | "depth" | "early_level" | "high_cut" | "low_cut">;
/** Appendix A.13; `bands` by its count (BV-3's value bands). */
type VocoderSettings = EffectCommonSettings &
  NumberSettings<
    | "modulator" | "carrier" | "release" | "attack" | "formant_shift" | "sensitivity" | "sibilance" | "air" | "gate"
    | "waveform" | "detune" | "carrier_noise"
  > & { readonly bands: 8 | 12 | 16 | 20 | 24 | 32 };

interface TapeEcho extends Device<"tapeecho", TapeEchoSettings>, Hears {
  /** Each head's level, `head_1` to `head_4`. */
  heads(levels: { readonly 1?: number; readonly 2?: number; readonly 3?: number; readonly 4?: number }, options?: At): void;
}

interface HallReverb extends Device<"hallreverb", HallReverbSettings>, Hears {
  /** `decay` at 127 (HR-3), and back to the decay it had. */
  freeze(on: boolean, options?: At): void;
}

/** After the VP-330: routed like an effect and played like an instrument (BV-2). */
interface Vocoder extends Device<"bandvocoder", VocoderSettings, PerformanceValue>, Hears, Keys<number>, Bend {
  /** The modulator's channel, its input level, and out of the mix unless `keep`, at once. */
  modulator(from: number, options?: { readonly level?: number; readonly keep?: boolean } & At): void;
  carrier(carrier: "own" | number, options?: At): void;
  /** Controller 64, its carrier's sustain (BV-2). */
  hold(down: boolean, options?: At): void;
  /** `release` at 127: the bands' levels held (BV-3, BV-5). */
  freeze(on: boolean, options?: At): void;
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

/** Options every start takes. `patch` and `settings` go in the setup block, so they stand before any sound. */
interface StartOptions<S> extends Fade, At {
  readonly gain?: number;
  readonly duck?: number;
  readonly patch?: Uint8Array | Partial<S>;
  readonly settings?: Partial<S>;
}

interface SidStartOptions extends StartOptions<SidSettings> {
  /** "pal", 985,248 Hz, or "ntsc", 1,022,727 Hz (S6581-39). Default "pal". */
  readonly clock?: "pal" | "ntsc";
}
interface Jupiter8StartOptions extends StartOptions<Jupiter8Settings> {
  /** The OBJECT's tag 7 (S8-18). Default "whole". */
  readonly keyMode?: "whole" | "dual" | "split";
  readonly split?: Key;
}
interface Cs80StartOptions extends StartOptions<Cs80Settings> {
  /** Both tones from preset tones (S80-42). */
  readonly tones?: readonly [Cs80Preset, Cs80Preset];
}
interface EffectStartOptions<S> extends StartOptions<S> {
  /** Input levels from the channels below, 0 to 127 (controllers 20 to 23). */
  readonly inputs?: Readonly<Partial<Record<0 | 1 | 2, number>>>;
  /** Channels below whose direct sound it takes (controller 24). */
  readonly take?: readonly number[];
}
interface VocoderStartOptions extends EffectStartOptions<VocoderSettings> {
  readonly modulator?: number;
  readonly carrier?: "own" | number;
}

/** Every kind's device and start options. */
interface DeviceOfKind {
  synth6581: [Sid, SidStartOptions];
  synth8580: [Sid, SidStartOptions];
  synth7: [Dx7, StartOptions<Dx7Settings>];
  synth106: [Juno106, StartOptions<Juno106Settings>];
  synth60: [Juno60, StartOptions<Juno60Settings>];
  synthd: [Minimoog, StartOptions<MinimoogSettings>];
  synth53: [Prophet5, StartOptions<Prophet5Settings>];
  synth52: [Prophet5, StartOptions<Prophet5Settings>];
  synth51: [Prophet5, StartOptions<Prophet5Settings>];
  synth8: [Jupiter8, Jupiter8StartOptions];
  synth80: [Cs80, Cs80StartOptions];
  synth303: [Tb303, StartOptions<Tb303Settings>];
  synth808: [Tr808, StartOptions<Tr808Settings>];
  tapeecho: [TapeEcho, EffectStartOptions<TapeEchoSettings>];
  hallreverb: [HallReverb, EffectStartOptions<HallReverbSettings>];
  bandvocoder: [Vocoder, VocoderStartOptions];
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
}

// ---------------------------------------------------------------- what the host knows of each kind

interface KindDescription {
  readonly kind: SoundKind;
  /** The codec code, which is also the family code: 12 to 18, 20 to 24. */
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
  /** The CS-80's preset tone names; [] elsewhere. */
  readonly presets: readonly string[];
  /** The TR-808's drum names; [] elsewhere. */
  readonly drums: readonly string[];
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

type StreamEventType = "loadedmetadata" | "playing" | "waiting" | "pause" | "seeked" | "timeupdate" | "ended" | "error";

interface SoundStream {
  readonly name: string;
  readonly label: string;
  readonly duration: number;
  readonly currentTime: number;
  readonly paused: boolean;
  readonly ended: boolean;
  readonly buffered: number;
  gain: number;
  play(): void;
  pause(): void;
  seek(milliseconds: number): void;
  stop(): void;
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
  pack<K extends SoundKind>(kind: K, settings: Partial<DeviceSettings<K>>): Uint8Array;
  /** Named settings from the family's bytes, through the family's own check. */
  unpack<K extends SoundKind>(kind: K, bytes: Uint8Array): DeviceSettings<K>;
}

type DeviceSettings<K extends SoundKind> = DeviceOfKind[K][1] extends StartOptions<infer S> ? S : never;

interface Sound {
  /** The mixer: audio channels 0 to AUDIO_CHANNELS - 1. */
  readonly channels: readonly [AudioChannel, AudioChannel, AudioChannel, AudioChannel];
  /** Every kind the host can start, from the instruments' tables. */
  readonly kinds: Readonly<Record<SoundKind, KindDescription>>;
  /** Sound commands used and left in this step, of SOUND_COMMAND_BUDGET. */
  readonly budget: { readonly used: number; readonly left: number };
  clock(options: ClockOptions): Clock;
  readonly patch: PatchTools;
  /** Loads a sound file the manifest's `sounds` names (section 12.8). */
  load(name: string): Promise<SoundFile>;
  /** Plays a stream file on a channel (section 12.8); needs the manifest's `stream: true`. */
  stream(channel: number, name: string, options?: { readonly from?: number; readonly gain?: number; readonly paused?: boolean }): SoundStream;
  addEventListener<E extends keyof SoundEventMap>(type: E, listener: (event: SoundEventMap[E]) => void): void;
}

interface Nt {
  /** The audio part of the API, the same on every renderer. */
  readonly sound: Sound;
}
