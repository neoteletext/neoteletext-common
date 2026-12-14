/*! nt { "api": 3, "renderer": "teletext" } */
// synth80: pressure, the ribbon, its two tones and their presets, sustain, glide, tune, programs and memories (script-api.md section 3.5.7)
// Ticks: 120

/** Section 10.6 MAX_MIDI_DATA: a data byte is 0 to 127. */
const MAX_MIDI_DATA = 127;
/** Values the page sets that no start or preset gives on the settings it reads. */
const TONE_1_PW = 100;
const TONE_2_PW = 50;
const MEMORY_PW = 10;
const MEMORY_MIX = 64;
const GLIDE_SPEED = 100;
/** The positions of glide_mode (the generated table; S80-27): portamento, off, glissando. */
const GLIDE_MODES = ["portamento", "off", "glissando"];
/** sustain_mode is a switch of 0 to 127 (the generated table): SUSTAIN II is on, its greatest; SUSTAIN I off, 0 (S80-32). */
const SWITCH_ON = 127;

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
/** Reads every pending value one step later, all before any watch is removed, then `next`. */
function readTracked(step: string, next: () => void): void {
  conformance.after(1, step, () => {
    const due = pending.splice(0);
    for (const one of due) conformance.equal(one.id, one.members, one.description, one.watched.value, one.expected);
    for (const one of due) one.watched.remove();
    next();
  });
}

const synth80 = nt.sound.channels[0].start("synth80");

// The start option tones: both tones from preset tones, by name (S80-42).
conformance.returns("instrument.synth80.start-tones", "synth80StartOptions.tones", "a start with the tones STRING 1 and FLUTE is taken", () => nt.sound.channels[1].start("synth80", { tones: ["STRING 1", "FLUTE"] }));
conformance.throws("instrument.synth80.start-tones-unknown", "synth80StartOptions.tones", "a start with a preset tone synth80 does not have is a TypeError", "TypeError", () => conformance.call(nt.sound.channels[2], "start", "synth80", { tones: ["KAZOO", "FLUTE"] }));
conformance.throws("instrument.synth80.start-tones-one", "synth80StartOptions.tones", "a start with one tone is a TypeError: the option is two tones", "TypeError", () => conformance.call(nt.sound.channels[2], "start", "synth80", { tones: ["FLUTE"] }));

// tones[0] and tones[1]: each tone's 26 settings without the channel_n_ prefix, and preset(name) from the 22 (S80-42).
conformance.equal("instrument.synth80.tones", "synth80.tones", "synth80 has two tones", synth80.tones.length, 2);
conformance.returns("instrument.synth80.tone-1-set", "synth80.tones", "tones[0].set(\"pw\", 100) is taken", () => synth80.tones[0].set("pw", TONE_1_PW));
conformance.returns("instrument.synth80.tone-2-set", "synth80.tones", "tones[1].set({ pw: 50 }) is taken", () => synth80.tones[1].set({ pw: TONE_2_PW }));
expectTracked("instrument.synth80.tone-1-read", "synth80.tones", "tone I's pw is the device's channel_1_pw", () => synth80.watch("channel_1_pw"), TONE_1_PW);
expectTracked("instrument.synth80.tone-2-read", "synth80.tones", "tone II's pw, watched on the tone without its prefix, is channel_2_pw", () => synth80.tones[1].watch("pw"), TONE_2_PW);
conformance.equal("instrument.synth80.tone-describe", "synth80.tones", "a tone describes its settings without the prefix: pw is 0 to 127", [synth80.tones[0].describe("pw").least, synth80.tones[0].describe("pw").greatest], [0, MAX_MIDI_DATA]);
conformance.returns("instrument.synth80.preset", "synth80Tone.preset", "tones[1].preset(\"BRASS 1\") is taken", () => nt.sound.channels[1].start("synth80").tones[1].preset("BRASS 1"));
conformance.throws("instrument.synth80.preset-unknown", "synth80Tone.preset", "a preset tone synth80 does not have is a TypeError", "TypeError", () => conformance.call(synth80.tones[0], "preset", "KAZOO"));

// afterTouch: a key's pressure (S80-5) or every held key's (S80-6), 0 to 127. Gap M1.
conformance.returns("instrument.synth80.after-touch-key", "synth80.afterTouch", "key C4's pressure 127 is taken", () => synth80.afterTouch("C4", MAX_MIDI_DATA));
conformance.returns("instrument.synth80.after-touch-channel", "synth80.afterTouch", "channel pressure 0 is taken", () => synth80.afterTouch(0));
conformance.throws("instrument.synth80.after-touch-key-past", "synth80.afterTouch", "a key's pressure of 128 is a RangeError naming MAX_MIDI_DATA", "RangeError", () => synth80.afterTouch("C4", MAX_MIDI_DATA + 1), "MAX_MIDI_DATA");
conformance.throws("instrument.synth80.after-touch-channel-past", "synth80.afterTouch", "channel pressure 128 is a RangeError naming MAX_MIDI_DATA", "RangeError", () => synth80.afterTouch(MAX_MIDI_DATA + 1), "MAX_MIDI_DATA");
conformance.throws("instrument.synth80.after-touch-key-name", "synth80.afterTouch", "a key named H4 is a TypeError", "TypeError", () => conformance.call(synth80, "afterTouch", "H4", 1));

// ribbon(movement): -1 to 1 of the ribbon's length, 0 at rest (S80-48). Gap M5.
conformance.returns("instrument.synth80.ribbon-left", "synth80.ribbon", "a movement of -1 is taken", () => synth80.ribbon(-1));
conformance.returns("instrument.synth80.ribbon-rest", "synth80.ribbon", "a movement of 0 is taken", () => synth80.ribbon(0));
conformance.returns("instrument.synth80.ribbon-right", "synth80.ribbon", "a movement of 1 is taken", () => synth80.ribbon(1));
conformance.throws("instrument.synth80.ribbon-past", "synth80.ribbon", "a movement past 1 is a RangeError", "RangeError", () => synth80.ribbon(1.01));
conformance.throws("instrument.synth80.ribbon-below", "synth80.ribbon", "a movement below -1 is a RangeError", "RangeError", () => synth80.ribbon(-1.01));
conformance.throws("instrument.synth80.ribbon-type", "synth80.ribbon", "a movement given as text is a TypeError", "TypeError", () => conformance.call(synth80, "ribbon", "0"));

// sustain("I" or "II"): the SUSTAIN mode (S80-32).
conformance.returns("instrument.synth80.sustain", "synth80.sustain", "sustain(\"II\") is taken", () => synth80.sustain("II"));
expectTracked("instrument.synth80.sustain-read", "synth80.sustain", "SUSTAIN II reads the switch sustain_mode on", () => synth80.watch("sustain_mode"), SWITCH_ON);
conformance.throws("instrument.synth80.sustain-unknown", "synth80.sustain", "a sustain mode other than I or II is a TypeError", "TypeError", () => conformance.call(synth80, "sustain", "III"));

// glide(mode, speed): glide_mode by name and glide_speed (S80-27).
conformance.returns("instrument.synth80.glide", "synth80.glide", "glide(\"glissando\", 100) is taken", () => synth80.glide("glissando", GLIDE_SPEED));
expectTracked("instrument.synth80.glide-mode", "synth80.glide", "\"glissando\" is glide_mode's place 2", () => synth80.watch("glide_mode"), GLIDE_MODES.indexOf("glissando"));
expectTracked("instrument.synth80.glide-speed", "synth80.glide", "the speed is glide_speed", () => synth80.watch("glide_speed"), GLIDE_SPEED);
conformance.throws("instrument.synth80.glide-unknown", "synth80.glide", "a glide mode other than portamento, glissando or off is a TypeError", "TypeError", () => conformance.call(synth80, "glide", "legato"));
conformance.throws("instrument.synth80.glide-speed-past", "synth80.glide", "a glide speed of 128 is a RangeError", "RangeError", () => synth80.glide("portamento", MAX_MIDI_DATA + 1));

// tune(coarse, fine): controllers 93 and 94 (S80-47), 0 to 127 each.
conformance.returns("instrument.synth80.tune-least", "synth80.tune", "tune(0, 0) is taken", () => synth80.tune(0, 0));
conformance.returns("instrument.synth80.tune-most", "synth80.tune", "tune(127, 127) is taken", () => synth80.tune(MAX_MIDI_DATA, MAX_MIDI_DATA));
conformance.throws("instrument.synth80.tune-coarse-past", "synth80.tune", "a coarse tune of 128 is a RangeError naming MAX_MIDI_DATA", "RangeError", () => synth80.tune(MAX_MIDI_DATA + 1, 0), "MAX_MIDI_DATA");
conformance.throws("instrument.synth80.tune-fine-past", "synth80.tune", "a fine tune of 128 is a RangeError naming MAX_MIDI_DATA", "RangeError", () => synth80.tune(0, MAX_MIDI_DATA + 1), "MAX_MIDI_DATA");

// program({ bank, program }): Deckard's Dream's banks (S80-35, S80-36); RULE-28's program is the program number. A
// program change sets all 85 controls to the patch chosen (S80-35), so this device's own program change comes after
// the settings set above and the memory are read; the refusals here change nothing.
conformance.returns("instrument.synth80.program-user", "Programs.program,synth80Address.bank", "the bank user 2's program 0 is taken", () => nt.sound.channels[1].start("synth80").program({ bank: "user 2", program: 0 }));
conformance.throws("instrument.synth80.program-bank", "synth80Address.bank", "a bank other than user 1, user 2 or factory is a TypeError", "TypeError", () => conformance.call(synth80, "program", { bank: "user 3", program: 0 }));
conformance.throws("instrument.synth80.program-past", "synth80Address.program", "program 128 is a RangeError naming MAX_MIDI_DATA", "RangeError", () => synth80.program({ bank: "factory", program: MAX_MIDI_DATA + 1 }), "MAX_MIDI_DATA");

readTracked("instrument.synth80.read-1", () => {
  // memory(tones, master): a patch from two tones, preset names or settings, and a master section (S80-43).
  conformance.returns("instrument.synth80.memory", "synth80.memory", "a memory of BRASS 1, a tone with pw 10 and a master mix of 64 is taken", () => synth80.memory(["BRASS 1", { pw: MEMORY_PW }], { mix: MEMORY_MIX }));
  expectTracked("instrument.synth80.memory-tone", "synth80.memory", "the memory's second tone gives channel_2_pw", () => synth80.watch("channel_2_pw"), MEMORY_PW);
  expectTracked("instrument.synth80.memory-master", "synth80.memory", "the memory's master section gives mix", () => synth80.watch("mix"), MEMORY_MIX);
  conformance.throws("instrument.synth80.memory-one-tone", "synth80.memory", "a memory of one tone is a TypeError", "TypeError", () => conformance.call(synth80, "memory", ["BRASS 1"]));
  conformance.throws("instrument.synth80.memory-unknown", "synth80.memory", "a memory naming a preset tone synth80 does not have is a TypeError", "TypeError", () => conformance.call(synth80, "memory", ["KAZOO", "FLUTE"]));
  conformance.returns("instrument.synth80.sustain-one", "synth80.sustain", "sustain(\"I\") is taken", () => nt.sound.channels[2].start("synth80").sustain("I"));
  readTracked("instrument.synth80.read-2", () => {
    conformance.returns("instrument.synth80.program", "Programs.program,synth80Address.bank,synth80Address.program", "the factory bank's program 127 is taken", () => synth80.program({ bank: "factory", program: MAX_MIDI_DATA }));
    expectTracked("instrument.synth80.program-read", "synth80Address.program", "the program reads 127", () => synth80.watch("program"), MAX_MIDI_DATA);
    readTracked("instrument.synth80.read-3", () => {
      for (const channel of nt.sound.channels) channel.stop();
    });
  });
});
conformance.finish();
