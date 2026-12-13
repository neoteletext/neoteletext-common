/*! nt { "api": 3, "renderer": "teletext" } */
// The shared capabilities on a DX7: keys, bend, programs, a settings surface, raw, silence and stop (script-api.md sections 3.5.4, 3.5.6, 3.5.8)
// Ticks: 60

/** Section 10.6: SCHEDULE_HORIZON_MS, MOST_NOTE_LENGTH_MS, MIN_FADE_MS, MAX_FADE_MS, MOST_MESSAGE_BYTES (synth7: 4,104). */
const SCHEDULE_HORIZON_MS = 1_000;
const MOST_NOTE_LENGTH_MS = 3_600_000;
const MIN_FADE_MS = 5;
const MAX_FADE_MS = 10_000;
const MOST_MESSAGE_BYTES_SYNTH7 = 4_104;
/** MIDI's key and data range, 0 to 127 (section 3.5.6 `Keys`; MIDI-91). */
const MOST_KEY = 127;
const MOST_DATA = 127;
/** RULE-28 class 9: the bend's 14-bit number, 8,192 at rest, 0 to 16,383. */
const BEND_REST = 8_192;
const BEND_MOST = 16_383;
/** The DX7's memories (section 3.5.4; S7-50): internal 1 to 32 are programs 0 to 31, cartridge 1 to 32 are 32 to 63. */
const DX7_MEMORIES = 32;
/** A velocity the DX7 acts on, within MIDI's 1 to 127, chosen so the watched velocity shows it was taken. */
const VELOCITY = 93;
/** S7-43's parameter change of function parameter 65, PITCH BEND RANGE, on part 1, to 5 semitones: the bytes after F0. */
const BEND_RANGE_SEMITONES = 5;
const PARAMETER_CHANGE = [0x43, 0x10, 0x08, 0x41, BEND_RANGE_SEMITONES, 0xf7];
/** S7-28: operator 2's output level, 0 to 99, set through the operator's own surface. */
const OUTPUT_LEVEL = 92;
const OPERATOR_GREATEST = 99;
/** A note's length in milliseconds that ends within the page's run: three ticks of the 60-tick clock. */
const SHORT_NOTE_MS = 50;

const dx = nt.sound.channels[0].start("synth7");
const notes = dx.watch("notes");
const c4 = dx.watch({ value: "note", key: "C4" });
const c4Velocity = dx.watch({ value: "velocity", key: "C4" });
const g4 = dx.watch({ value: "note", key: 67 });
const bend = dx.watch("bend");
const program = dx.watch("program");
const operatorLevel = dx.operator(2).watch("output_level");
const prefixedLevel = dx.watch("op2_output_level");
const bendRange = dx.watch("pitch_bend_range");

// Section 3.5.6 `Keys`: a key is a MIDI key number or a name, "C4" being key 60; with velocity on the DX7.
conformance.returns("sound.keys.note-on", "Keys.noteOn", "noteOn of C4 with a velocity is taken", () => dx.noteOn("C4", { velocity: VELOCITY }));
conformance.returns("sound.keys.note-on-list", "Keys.noteOn", "noteOn of a list of keys, the least and greatest numbers among them, is taken", () => dx.noteOn([0, 67, MOST_KEY]));
conformance.throws("sound.keys.key-past", "Keys.noteOn", "key 128 is a RangeError", "RangeError", () => dx.noteOn(MOST_KEY + 1));
conformance.throws("sound.keys.key-name", "Keys.noteOn", "a key name that is no note is a TypeError", "TypeError", () => conformance.call(dx, "noteOn", "H4"));
conformance.throws("sound.keys.velocity-past", "Keys.noteOn", "velocity 128 is a RangeError", "RangeError", () => dx.noteOn("D4", { velocity: MOST_DATA + 1 }));
conformance.throws("sound.keys.note-length-past", "Keys.note", "a note's length past MOST_NOTE_LENGTH_MS is a RangeError naming it", "RangeError", () => dx.note("D4", { length: MOST_NOTE_LENGTH_MS + 1 }), "MOST_NOTE_LENGTH_MS");
conformance.throws("sound.keys.at-past", "Keys.noteOff,At.at", "a note off's at past SCHEDULE_HORIZON_MS is a RangeError naming it", "RangeError", () => dx.noteOff("C4", { at: SCHEDULE_HORIZON_MS + 1 }), "SCHEDULE_HORIZON_MS");

// Section 3.5.6 `Bend`: amount -1 to 1 of the range, 0 at rest, the 14-bit number 8,192 (MIDI-91).
conformance.throws("sound.bend.past", "Bend.bend", "a bend past 1 is a RangeError", "RangeError", () => dx.bend(1.01));
conformance.throws("sound.bend.below", "Bend.bend", "a bend below -1 is a RangeError", "RangeError", () => dx.bend(-1.01));
conformance.throws("sound.bend.type", "Bend.bend", "a bend given as text is a TypeError", "TypeError", () => conformance.call(dx, "bend", "up"));
conformance.returns("sound.bend.range", "Bend.bendRange", "bendRange of 2 semitones and 0 cents is taken (MIDI-90)", () => dx.bendRange(2, 0));
dx.bend(1);

// Section 3.5.4 `Programs`: by the device's own address; the DX7's memories 1 to 32.
conformance.throws("sound.program.past", "Programs.program", "memory number 33 is a RangeError", "RangeError", () => dx.program({ memory: "internal", number: DX7_MEMORIES + 1 }));
conformance.throws("sound.program.zero", "Programs.program", "memory number 0 is a RangeError", "RangeError", () => dx.program({ memory: "internal", number: 0 }));
conformance.throws("sound.program.memory", "Programs.program", "a memory that is neither internal nor cartridge is a TypeError", "TypeError", () => conformance.call(dx, "program", { memory: "rom", number: 1 }));
dx.program({ memory: "cartridge", number: 1 });

// Section 3.5.4: a settings surface; operator(2) sets operator 2's settings without the op2_ prefix (S7-28).
const operator = dx.operator(2);
conformance.returns("sound.settings.set", "Settings.set,Dx7Part.operator", "an operator's surface sets output_level by its own name", () => operator.set("output_level", OUTPUT_LEVEL));
conformance.equal("sound.settings.describe", "Settings.describe", "an operator's surface describes output_level as 0 to 99", [operator.describe("output_level").least, operator.describe("output_level").greatest], [0, OPERATOR_GREATEST]);
conformance.throws("sound.settings.set-past", "Settings.set", "an operator's output_level of 100 is a RangeError", "RangeError", () => operator.set("output_level", OPERATOR_GREATEST + 1));
conformance.throws("sound.settings.unknown", "Settings.watch", "watching a setting the surface does not have is a TypeError", "TypeError", () => conformance.call(operator, "watch", "no_such_setting"));

// Section 3.5.4 `raw`: exactly the family's messages, checked by its own check.
conformance.returns("sound.raw.system-exclusive", "Raw.systemExclusive,Device.raw", "S7-43's parameter change of PITCH BEND RANGE is taken as raw system exclusive", () => dx.raw.systemExclusive(new Uint8Array(PARAMETER_CHANGE)));
conformance.throws("sound.raw.system-exclusive-type", "Raw.systemExclusive", "system exclusive bytes given as a plain array are a TypeError", "TypeError", () => conformance.call(dx.raw, "systemExclusive", PARAMETER_CHANGE));
conformance.throws("sound.raw.system-exclusive-past", "Raw.systemExclusive", "a system exclusive message past MOST_MESSAGE_BYTES is a RangeError naming it", "RangeError", () => dx.raw.systemExclusive(new Uint8Array(MOST_MESSAGE_BYTES_SYNTH7 + 1)), "MOST_MESSAGE_BYTES");
conformance.throws("sound.raw.system-exclusive-foreign", "Raw.systemExclusive", "a system exclusive message the family's interface does not define is a TypeError", "TypeError", () => dx.raw.systemExclusive(new Uint8Array([0x7e, 0x7f, 0x09, 0x01, 0xf7])));
conformance.returns("sound.raw.message", "Raw.message", "a raw note on, status 0x90, of key 62 is taken", () => dx.raw.message(0x90, 62, 100));
conformance.throws("sound.raw.message-data-past", "Raw.message", "a raw message's data byte of 128 is a RangeError", "RangeError", () => dx.raw.message(0x90, MOST_DATA + 1, 100));
conformance.returns("sound.raw.control", "Raw.control", "a raw control change of controller 1 on MIDI channel 1 is taken", () => dx.raw.control(1, 0, { midiChannel: 1 }));
conformance.throws("sound.raw.control-channel-past", "Raw.control", "MIDI channel 17 is a RangeError", "RangeError", () => dx.raw.control(1, 0, { midiChannel: 17 }));
conformance.throws("sound.raw.control-value-past", "Raw.control", "a controller value of 128 is a RangeError", "RangeError", () => dx.raw.control(1, MOST_DATA + 1));
const d4 = dx.watch({ value: "note", key: 62 });

conformance.after(1, "sound.capabilities.tracked", () => {
  // Section 3.5.8: a device's settings, notes, velocity, program and bend are tracked: exact at the next step.
  conformance.equal("sound.keys.tracked", "Keys.noteOn,Device.watch,Watched.value", "at the next step C4 and key 67 are down, C4 at its velocity, 5 keys down in all", [c4.value, c4Velocity.value, g4.value, d4.value, notes.value], [1, VELOCITY, 1, 1, 5]);
  conformance.equal("sound.bend.tracked", "Bend.bend,Watched.value", "a bend of 1 reads 16,383 (RULE-28 class 9)", bend.value, BEND_MOST);
  conformance.equal("sound.program.tracked", "Programs.program,Watched.value", "cartridge memory 1 reads program 32 (S7-50)", program.value, DX7_MEMORIES);
  conformance.equal("sound.settings.tracked", "Settings.watch,Watched.value", "operator 2's output_level reads as set, through the operator's surface and by its prefixed name", [operatorLevel.value, prefixedLevel.value], [OUTPUT_LEVEL, OUTPUT_LEVEL]);
  conformance.equal("sound.raw.tracked", "Raw.systemExclusive,Watched.value", "the raw parameter change sets PITCH BEND RANGE to 5 semitones", bendRange.value, BEND_RANGE_SEMITONES);
  dx.noteOff("C4");
  dx.bend(0);
  dx.note("E4", { velocity: VELOCITY, length: SHORT_NOTE_MS });
  const e4 = dx.watch({ value: "note", key: "E4" });
  conformance.after(1, "sound.keys.off", () => {
    conformance.equal("sound.keys.note-off", "Keys.noteOff,Watched.value", "after noteOff C4 reads 0", c4.value, 0);
    conformance.equal("sound.bend.rest", "Bend.bend,Watched.value", "a bend of 0 reads 8,192, at rest", bend.value, BEND_REST);
    conformance.equal("sound.keys.note-held", "Keys.note,Watched.value", "a note reads down while its length lasts", e4.value, 1);
    conformance.after(6, "sound.keys.note-ended", () => {
      conformance.equal("sound.keys.note-ended", "Keys.note,Watched.value", "a note reads up once its length has passed", e4.value, 0);
      dx.allNotesOff();
      conformance.after(1, "sound.keys.all-off", () => {
        conformance.equal("sound.keys.all-off", "Keys.allNotesOff,Watched.value", "after allNotesOff no key reads down (MIDI-85)", notes.value, 0);
        // Section 3.5.4: silence() is controller 120 on every device; then the device's stop ends it.
        conformance.returns("sound.device.silence", "Device.silence", "silence() is taken", () => dx.silence());
        conformance.throws("sound.device.silence-at-past", "Device.silence,At.at", "silence's at past SCHEDULE_HORIZON_MS is a RangeError naming it", "RangeError", () => dx.silence({ at: SCHEDULE_HORIZON_MS + 1 }), "SCHEDULE_HORIZON_MS");
        conformance.throws("sound.device.stop-fade-below", "Device.stop,Fade.fade", "a device's stop with a fade below MIN_FADE_MS is a RangeError naming it", "RangeError", () => dx.stop({ fade: MIN_FADE_MS - 1 }), "MIN_FADE_MS");
        conformance.throws("sound.device.stop-fade-past", "Device.stop,Fade.fade", "a device's stop with a fade past MAX_FADE_MS is a RangeError naming it", "RangeError", () => dx.stop({ fade: MAX_FADE_MS + 1 }), "MAX_FADE_MS");
        conformance.equal("sound.device.live-before-stop", "Device.live", "the refused stops left the device live", dx.live, true);
        dx.stop({ fade: MAX_FADE_MS });
        conformance.equal("sound.device.stopped", "Device.stop,Device.live", "a device's stop ends it at once", dx.live, false);
        conformance.throws("sound.device.stopped-note", "Keys.noteOn", "a note on a device no longer live is a TypeError", "TypeError", () => dx.noteOn("C4"));
        conformance.throws("sound.device.stopped-watch", "Device.watch", "watching on a device no longer live is a TypeError", "TypeError", () => dx.watch("notes"));
      });
    });
  });
});
conformance.finish();
