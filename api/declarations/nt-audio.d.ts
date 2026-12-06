// The audio part of the script API, `nt.sound`, version 3: what a page's JavaScript plays on NeoTeletext's audio
// profile. Design of 6 December 2026, specified in docs/script-api.md section 3.5 (rdm DEC-7830, TODO-7831).
// Written by hand, because the audio API has no schema yet; it adds `sound` to the generated nt-common.d.ts's
// `interface Nt` by declaration merging, and the gate type-checks it with api/examples/tsconfig.json together with
// the examples a*.audio.ts.
//
// The shape is the audio profile's, as REQ-7784 asks of every API: matched to what it drives, common only where the
// devices genuinely share something.
// - The mixer is the profile's four audio channels (neoteletext_audio::CHANNELS), each one voice; a CONTROL record
//   plays, stops or ramps the gain of one channel. `nt.sound.channels[n]` is channel n, and every sound, instrument
//   and effect plays on one of them.
// - An instrument is a local sound (page-rules.md RULE-60): the family's instrument made in the browser's sound
//   output stage and played message by message. Ten of the synthesizers speak MIDI 1.0 channel voice messages
//   through the adopted interface their family document names (midi-architecture.md MIDI-1; DEC-6453), so they
//   share one MIDI surface, `MidiInstrument`; each family's controllers, channel map, patch form and bank mapping
//   are its own document's, and are not restated here.
// - synth6581 and synth8580 speak ASID, register writes and nothing else (synth6581-synth8580.md S6581-52: no
//   notes), so their surface is `RegisterChip`, ASID's register data command.
// - An effect is a local sound too (effects.md EFX-1), set by control changes (EFX-8): `Effect`.
// - What a page's rules read (page-rules.md RULE-27, RULE-28) a script watches: `watch` gives a value the browser
//   refreshes before every step.
//
// Bounds are named as script-api.md section 10.6 names them; a call that would pass one throws a RangeError whose
// message begins with the name, and changes nothing. A wrong type, a stale object or a message the family does not
// take is a TypeError.

// ---------------------------------------------------------------- the kinds

/** The synthesizers that speak MIDI channel voice messages, by the names of the program protocol's kinds
 *  (server.md SRV-3; DEC-6461): synth7; synth106 and its variant synth60; synthd; synth53 and its variants synth52
 *  and synth51; synth8; synth80; synth303; synth808. */
type MidiKind =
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
  | "synth808";

/** The two chips of the synth6581 family, chosen by the OBJECT's chip tag (codec 12). */
type ChipKind = "synth6581" | "synth8580";

/** The effects, codecs 22 to 24 (effects.md EFX-6). */
type EffectKind = "tapeecho" | "hallreverb" | "bandvocoder";

type LocalKind = MidiKind | ChipKind | EffectKind;

/** One readable field of a kind: the engine's `PARAMETERS` table of the family (page-rules.md RULE-29, appendix A),
 *  in its order; the field's number is its index. An enumeration reads as the ordinal of its value. */
interface FieldDescription {
  readonly name: string;
  readonly least: number;
  readonly greatest: number;
  /** An enumeration's values in order; empty for a number. */
  readonly values: readonly string[];
}

/** What the host knows of a kind, from the engine's tables, frozen. */
interface KindDescription {
  readonly kind: LocalKind;
  /** The codec code, which is also the family code (codec.rs `Codec::code`): 12 to 18, 20 to 24. */
  readonly code: number;
  /** The variant within the family: 1 for synth60, synth52 and synth8580; 2 for synth51; 0 otherwise. */
  readonly variant: number;
  /** The readable fields (RULE-28 class 4): patch fields, ASID register IDs, or an effect's settings. */
  readonly fields: readonly FieldDescription[];
  /** The family document, for the controllers, the channel map and the patch form. */
  readonly document: string;
}

// ---------------------------------------------------------------- watching (RULE-27, RULE-28, RULE-33)

/**
 * A value the browser refreshes before every step, read as the page's rules read it: a signed integer, 0 when it
 * cannot be read (no sound, another kind's sound). Values the sound helper meters (`level`, `envelopeStage`,
 * `envelopeLevel`, `voices`) are up to one device buffer and one tick old; the rest are the decoder's own tracking of
 * every message it sent, exact. At most MAX_WATCHED of a context are watched at once.
 */
interface Watched {
  readonly value: number;
  /** Stops watching; the value stays as it was last refreshed. */
  remove(): void;
}

/** RULE-27: the channel's state. `level` 0 to 255 is the channel's peak over the last tick (RULE-32). */
type ChannelValue = "playing" | "level" | "handle" | "gain" | "local";

/** RULE-28's classes, by name, for an instrument's part (`channel` 1 to 16, the family's channel map). */
type PartValue =
  | { readonly value: "program" | "notes" | "bend" | "envelopeStage" | "envelopeLevel" | "voices"; readonly channel?: number }
  | { readonly value: "note" | "velocity"; readonly key: number; readonly channel?: number }
  | { readonly value: "controller"; readonly controller: number; readonly channel?: number }
  | { readonly value: "field"; readonly field: string; readonly channel?: number };

// ---------------------------------------------------------------- the mixer

/** A CONTROL record's ramp and ducking (audio profile, REQ-AUD-006). */
interface Ramp {
  /** Milliseconds, MIN_FADE_MS to MAX_FADE_MS. Default MIN_FADE_MS. */
  readonly fade?: number;
}

interface PlayOptions extends Ramp {
  /** 0 to MAX_GAIN. Default MAX_GAIN. */
  readonly gain?: number;
  /** EN 300 708 Table 19's step, 0 (none) to 6: the other channels are attenuated to DUCK_PERCENT[step] while this plays. Default 0. */
  readonly duck?: number;
  /** FLAG_LOOP: repeats until the channel is stopped. Default false. */
  readonly loop?: boolean;
  /** FLAG_AFTER_CURRENT: starts when the channel's present sound ends. Default false. */
  readonly after?: boolean;
}

/** One MIDI control change of a setup, on MIDI channel `channel` (1 to 16, default 1). */
interface SetupControl {
  readonly controller: number;
  readonly value: number;
  readonly channel?: number;
}

/** One patch of a setup: the family's patch form (MIDI-54), for the part MIDI channel `channel` addresses. */
interface SetupPatch {
  readonly bytes: Uint8Array;
  readonly channel?: number;
}

interface StartOptions extends Ramp {
  readonly gain?: number;
  readonly duck?: number;
}

interface MidiStartOptions extends StartOptions {
  /** Patches applied before any sound, in order (MIDI-60's inline patch, in the setup block). */
  readonly patches?: readonly SetupPatch[];
  /** Control changes applied after the patches, before any sound. */
  readonly controls?: readonly SetupControl[];
}

interface Synth8StartOptions extends MidiStartOptions {
  /** synth8's key mode (synth8.md; the OBJECT's tag 7). Default "whole". */
  readonly keyMode?: "whole" | "dual" | "split";
  /** The split key, 0 to 127, for "split". Default 60. */
  readonly split?: number;
}

interface ChipStartOptions extends StartOptions {
  /**
   * The chip's clock (S6581-39): "pal", 985,248 Hz, or "ntsc", 1,022,727 Hz. The local start carries it as the
   * family's option byte, CLOCK_PAL (0) or CLOCK_NTSC (1), as RULE-60 reads bit 1 of the OBJECT's chip byte; the
   * same registers sound higher on the NTSC clock (S6581-28). Default "pal".
   */
  readonly clock?: "pal" | "ntsc";
  /** A full register update (S6581-50), applied before any sound. */
  readonly patch?: Uint8Array;
}

interface EffectStartOptions extends StartOptions {
  /** Input levels from the channels below the effect's own, 0 to 127 (controllers 20 to 23). */
  readonly inputs?: Readonly<Partial<Record<0 | 1 | 2, number>>>;
  /** Channels below its own whose direct sound the effect takes (controller 24). */
  readonly take?: readonly number[];
  /** Settings by field name, applied in the setup block, so that they stand at once (tapeecho's `tape_length` is read only here). */
  readonly settings?: Readonly<Record<string, number>>;
}

/** One of the four audio channels. */
interface AudioChannel {
  /** 0 to AUDIO_CHANNELS - 1. Lower channels are what an effect on a higher one hears (EFX-2). */
  readonly number: number;
  /**
   * Plays a sound by handle: one the channel announced in the page's file or `index.t42`, or one of a loaded
   * `SoundFile`. A stored sound gives null. A local sound (an instrument or an effect of a sound file, started with
   * the banks it names) gives the object that plays it.
   */
  play(sound: number, options?: PlayOptions): LocalSound | null;
  /** Starts a local instrument with no bank: the family's default patch (MIDI-61) unless `patches` gives one. */
  start(kind: "synth8", options?: Synth8StartOptions): MidiInstrument;
  start(kind: MidiKind, options?: MidiStartOptions): MidiInstrument;
  start(kind: ChipKind, options?: ChipStartOptions): RegisterChip;
  start(kind: "bandvocoder", options?: EffectStartOptions): Vocoder;
  start(kind: EffectKind, options?: EffectStartOptions): Effect;
  /** Ramps the channel's gain, 0 to MAX_GAIN (the CONTROL record's gain operation). */
  gain(gain: number, options?: Ramp): void;
  /** Fades the channel out and ends what plays on it. On a stream's channel it pauses the stream. */
  stop(options?: Ramp): void;
  watch(value: ChannelValue): Watched;
}

// ---------------------------------------------------------------- local sounds

interface LocalSoundBase {
  readonly kind: LocalKind;
  readonly channel: AudioChannel;
  /** False once it ended: stopped, replaced on its channel, or its context closed. Every call then throws TypeError. */
  readonly live: boolean;
  /** Ends it, releasing every note, and frees its channel. */
  stop(options?: Ramp): void;
}

interface MidiOptions {
  /** The MIDI channel, 1 to 16; the family's channel map says which part it addresses (MIDI-67 to MIDI-70). Default 1. */
  readonly channel?: number;
}

/** A synthesizer that speaks MIDI 1.0 channel voice messages through its family's adopted interface. */
interface MidiInstrument extends LocalSoundBase {
  readonly kind: MidiKind;
  /** Note on (0x9n): key 0 to 127, velocity 1 to 127; velocity 0 is a note off (MIDI-88). */
  noteOn(key: number, velocity: number, options?: MidiOptions): void;
  /** Note off (0x8n), with its release velocity, default 64. */
  noteOff(key: number, options?: MidiOptions & { readonly velocity?: number }): void;
  /** A note on now and its note off `ticks` later (1 to MAX_TIMER_TICKS, default 15), at most MAX_PENDING_NOTES waiting. */
  note(key: number, options?: MidiOptions & { readonly velocity?: number; readonly ticks?: number }): void;
  /** Control change (0xBn), controller 0 to 127, value 0 to 127: the family document's controllers. */
  control(controller: number, value: number, options?: MidiOptions): void;
  /** Program change (0xCn), 0 to 127, after bank select (controllers 0 and 32) where `bank` gives it (MIDI-64). */
  program(program: number, options?: MidiOptions & { readonly bank?: { readonly msb?: number; readonly lsb?: number } }): void;
  /** Pitch bend (0xEn), 0 to 16,383, 8,192 at rest (MIDI-91). */
  bend(value: number, options?: MidiOptions): void;
  /** Registered parameter 0, the bend range (MIDI-90): controllers 101, 100, 6, 38, then the null parameter. */
  bendRange(semitones: number, cents?: number, options?: MidiOptions): void;
  /** Controller 120 (MIDI-86). */
  allSoundOff(options?: MidiOptions): void;
  /** Controller 123 (MIDI-85). */
  allNotesOff(options?: MidiOptions): void;
  /** Controller 121 (MIDI-84, RP-015). */
  resetAllControllers(options?: MidiOptions): void;
  /** The family's patch form (MIDI-54, MIDI-60) sent inline to the part. Checked by the family's own patch check first. */
  patch(bytes: Uint8Array, options?: MidiOptions): void;
  /** A system exclusive message the family's adopted interface defines and its receiver takes (synth7, the synth106
   *  family and the synth53 family; a TypeError for the others), given as the bytes after its 0xF0: 1 to
   *  MOST_SYSTEM_EXCLUSIVE_BYTES of them, the last 0xF7 and every other 0 to 127, as the engine counts them. */
  systemExclusive(bytes: Uint8Array): void;
  watch(value: PartValue): Watched;
}

/** synth6581 or synth8580: ASID's register data (S6581-10 to S6581-14), nothing else. */
interface RegisterChip extends LocalSoundBase {
  readonly kind: ChipKind;
  /**
   * Writes registers by ASID register ID, 0 to REGISTER_IDS - 1 (S6581-11), each a byte 0 to 255, as one register
   * data message (command 0x4E) in ID order, which is the order ASID writes them.
   */
  write(registers: Readonly<Record<number, number>>): void;
  watch(value: { readonly value: "register"; readonly id: number }): Watched;
  /** RULE-28 classes 5 to 7 of voice 1 to 3. */
  watch(value: { readonly value: "envelopeStage" | "envelopeLevel" | "voices"; readonly voice: 1 | 2 | 3 }): Watched;
}

/** An echo, a reverb or a vocoder on its channel, hearing the channels below it (effects.md). */
interface Effect extends LocalSoundBase {
  readonly kind: EffectKind;
  /** The input level from a lower channel, 0 to 127 (controller 20 + from). */
  input(from: number, level: number): void;
  /** The lower channels whose direct sound it takes (controller 24); [] makes it a send (EFX-4). */
  take(channels: readonly number[]): void;
  /** One setting by its field name, in the field's own scale (the family document's table): one control change, or
   *  for tapeecho's `time` in milliseconds the pair 27 and 59. `tape_length` after the start is a TypeError. */
  set(field: string, value: number): void;
  /** A control change the family document lists (controllers 7, 20 to 25, 102 and up, 120, 121, 123 to 127). */
  control(controller: number, value: number): void;
  /** Controller 120: empties its memory behind a 5 ms fade (EFX-3). */
  clear(): void;
  watch(value: { readonly value: "field"; readonly field: string }): Watched;
}

/** bandvocoder, whose own carrier is played by notes (BV-2). */
interface Vocoder extends Effect {
  readonly kind: "bandvocoder";
  noteOn(key: number, velocity: number): void;
  noteOff(key: number): void;
  note(key: number, options?: { readonly velocity?: number; readonly ticks?: number }): void;
  bend(value: number): void;
}

type LocalSound = MidiInstrument | RegisterChip | Effect;

// ---------------------------------------------------------------- sound files and streams (version 2, unchanged but for `kind`)

interface LoadedSound {
  readonly handle: number;
  readonly label: string;
  /** Whole milliseconds; 0 for a local sound, which plays until stopped. */
  readonly duration: number;
  /** "opus" for a sampled sound; otherwise the synthesizer's or effect's kind. */
  readonly kind: "opus" | LocalKind;
  /** Whether it is a local sound: `play` then gives the object that plays it. */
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

interface SoundEventMap {
  /** The viewer has pressed a key or the pointer in the tab: sound is allowed. */
  allowed: Record<string, never>;
  /** A cue point of a playing sound was heard (RULE-109). */
  cue: { readonly channel: number; readonly cue: number };
  /** What played on the channel ended by itself. */
  ended: { readonly channel: number };
  /** "start": the instrument process refused a local sound's start (MOST_LOCAL_SOUNDS, MOST_EFFECT_BYTES), which is
   *  then no longer live; "queue": the sound helper dropped messages past MAX_QUEUED_MIDI; "budget": the trusted core
   *  dropped commands past SOUND_COMMAND_BUDGET. */
  refused: { readonly channel: number; readonly reason: "start" | "queue" | "budget" };
}

interface Sound {
  /** Whether the viewer has pressed a key or the pointer in this tab yet; until then every sound call does nothing. */
  readonly allowed: boolean;
  /** The mixer: audio channels 0 to AUDIO_CHANNELS - 1. */
  readonly channels: readonly [AudioChannel, AudioChannel, AudioChannel, AudioChannel];
  /** What the host knows of every kind it can start, from the engine's tables. */
  readonly kinds: Readonly<Record<LocalKind, KindDescription>>;
  /** Loads a sound file the manifest's `sounds` names (section 12.8). */
  load(name: string): Promise<SoundFile>;
  /** Plays a stream file on a channel (section 12.8); needs the manifest's `stream: true`. */
  stream(channel: number, name: string, options?: { readonly from?: number; readonly gain?: number; readonly paused?: boolean }): SoundStream;
  addEventListener<K extends keyof SoundEventMap>(type: K, listener: (event: SoundEventMap[K]) => void): void;
}

interface Nt {
  /** The audio part of the API, the same on every renderer. */
  readonly sound: Sound;
}
