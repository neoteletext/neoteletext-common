/*! nt { "api": 3, "renderer": "teletext" } */
// The CS-80, synth80: pressure, the ribbon, its two tones and their presets, sustain, glide, tune, programs and memories (script-api.md section 3.5.7)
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

const cs = nt.sound.channels[0].start("synth80");

// The start option tones: both tones from preset tones, by name (S80-42).
conformance.returns("instrument.cs80.start-tones", "Cs80StartOptions.tones", "a start with the tones STRING 1 and FLUTE is taken", () => nt.sound.channels[1].start("synth80", { tones: ["STRING 1", "FLUTE"] }));
conformance.throws("instrument.cs80.start-tones-unknown", "Cs80StartOptions.tones", "a start with a preset tone the CS-80 does not have is a TypeError", "TypeError", () => conformance.call(nt.sound.channels[2], "start", "synth80", { tones: ["KAZOO", "FLUTE"] }));
conformance.throws("instrument.cs80.start-tones-one", "Cs80StartOptions.tones", "a start with one tone is a TypeError: the option is two tones", "TypeError", () => conformance.call(nt.sound.channels[2], "start", "synth80", { tones: ["FLUTE"] }));

// tones[0] and tones[1]: each tone's 26 settings without the channel_n_ prefix, and preset(name) from the 22 (S80-42).
conformance.equal("instrument.cs80.tones", "Cs80.tones", "the CS-80 has two tones", cs.tones.length, 2);
conformance.returns("instrument.cs80.tone-1-set", "Cs80.tones", "tones[0].set(\"pw\", 100) is taken", () => cs.tones[0].set("pw", TONE_1_PW));
conformance.returns("instrument.cs80.tone-2-set", "Cs80.tones", "tones[1].set({ pw: 50 }) is taken", () => cs.tones[1].set({ pw: TONE_2_PW }));
expectTracked("instrument.cs80.tone-1-read", "Cs80.tones", "tone I's pw is the device's channel_1_pw", () => cs.watch("channel_1_pw"), TONE_1_PW);
expectTracked("instrument.cs80.tone-2-read", "Cs80.tones", "tone II's pw, watched on the tone without its prefix, is channel_2_pw", () => cs.tones[1].watch("pw"), TONE_2_PW);
conformance.equal("instrument.cs80.tone-describe", "Cs80.tones", "a tone describes its settings without the prefix: pw is 0 to 127", [cs.tones[0].describe("pw").least, cs.tones[0].describe("pw").greatest], [0, MAX_MIDI_DATA]);
conformance.returns("instrument.cs80.preset", "Cs80Tone.preset", "tones[1].preset(\"BRASS 1\") is taken", () => nt.sound.channels[1].start("synth80").tones[1].preset("BRASS 1"));
conformance.throws("instrument.cs80.preset-unknown", "Cs80Tone.preset", "a preset tone the CS-80 does not have is a TypeError", "TypeError", () => conformance.call(cs.tones[0], "preset", "KAZOO"));

// afterTouch: a key's pressure (S80-5) or every held key's (S80-6), 0 to 127. Gap M1.
conformance.returns("instrument.cs80.after-touch-key", "Cs80.afterTouch", "key C4's pressure 127 is taken", () => cs.afterTouch("C4", MAX_MIDI_DATA));
conformance.returns("instrument.cs80.after-touch-channel", "Cs80.afterTouch", "channel pressure 0 is taken", () => cs.afterTouch(0));
conformance.throws("instrument.cs80.after-touch-key-past", "Cs80.afterTouch", "a key's pressure of 128 is a RangeError naming MAX_MIDI_DATA", "RangeError", () => cs.afterTouch("C4", MAX_MIDI_DATA + 1), "MAX_MIDI_DATA");
conformance.throws("instrument.cs80.after-touch-channel-past", "Cs80.afterTouch", "channel pressure 128 is a RangeError naming MAX_MIDI_DATA", "RangeError", () => cs.afterTouch(MAX_MIDI_DATA + 1), "MAX_MIDI_DATA");
conformance.throws("instrument.cs80.after-touch-key-name", "Cs80.afterTouch", "a key named H4 is a TypeError", "TypeError", () => conformance.call(cs, "afterTouch", "H4", 1));

// ribbon(movement): -1 to 1 of the ribbon's length, 0 at rest (S80-48). Gap M5.
conformance.returns("instrument.cs80.ribbon-left", "Cs80.ribbon", "a movement of -1 is taken", () => cs.ribbon(-1));
conformance.returns("instrument.cs80.ribbon-rest", "Cs80.ribbon", "a movement of 0 is taken", () => cs.ribbon(0));
conformance.returns("instrument.cs80.ribbon-right", "Cs80.ribbon", "a movement of 1 is taken", () => cs.ribbon(1));
conformance.throws("instrument.cs80.ribbon-past", "Cs80.ribbon", "a movement past 1 is a RangeError", "RangeError", () => cs.ribbon(1.01));
conformance.throws("instrument.cs80.ribbon-below", "Cs80.ribbon", "a movement below -1 is a RangeError", "RangeError", () => cs.ribbon(-1.01));
conformance.throws("instrument.cs80.ribbon-type", "Cs80.ribbon", "a movement given as text is a TypeError", "TypeError", () => conformance.call(cs, "ribbon", "0"));

// sustain("I" or "II"): the SUSTAIN mode (S80-32).
conformance.returns("instrument.cs80.sustain", "Cs80.sustain", "sustain(\"II\") is taken", () => cs.sustain("II"));
expectTracked("instrument.cs80.sustain-read", "Cs80.sustain", "SUSTAIN II reads the switch sustain_mode on", () => cs.watch("sustain_mode"), SWITCH_ON);
conformance.throws("instrument.cs80.sustain-unknown", "Cs80.sustain", "a sustain mode other than I or II is a TypeError", "TypeError", () => conformance.call(cs, "sustain", "III"));

// glide(mode, speed): glide_mode by name and glide_speed (S80-27).
conformance.returns("instrument.cs80.glide", "Cs80.glide", "glide(\"glissando\", 100) is taken", () => cs.glide("glissando", GLIDE_SPEED));
expectTracked("instrument.cs80.glide-mode", "Cs80.glide", "\"glissando\" is glide_mode's place 2", () => cs.watch("glide_mode"), GLIDE_MODES.indexOf("glissando"));
expectTracked("instrument.cs80.glide-speed", "Cs80.glide", "the speed is glide_speed", () => cs.watch("glide_speed"), GLIDE_SPEED);
conformance.throws("instrument.cs80.glide-unknown", "Cs80.glide", "a glide mode other than portamento, glissando or off is a TypeError", "TypeError", () => conformance.call(cs, "glide", "legato"));
conformance.throws("instrument.cs80.glide-speed-past", "Cs80.glide", "a glide speed of 128 is a RangeError", "RangeError", () => cs.glide("portamento", MAX_MIDI_DATA + 1));

// tune(coarse, fine): controllers 93 and 94 (S80-47), 0 to 127 each.
conformance.returns("instrument.cs80.tune-least", "Cs80.tune", "tune(0, 0) is taken", () => cs.tune(0, 0));
conformance.returns("instrument.cs80.tune-most", "Cs80.tune", "tune(127, 127) is taken", () => cs.tune(MAX_MIDI_DATA, MAX_MIDI_DATA));
conformance.throws("instrument.cs80.tune-coarse-past", "Cs80.tune", "a coarse tune of 128 is a RangeError naming MAX_MIDI_DATA", "RangeError", () => cs.tune(MAX_MIDI_DATA + 1, 0), "MAX_MIDI_DATA");
conformance.throws("instrument.cs80.tune-fine-past", "Cs80.tune", "a fine tune of 128 is a RangeError naming MAX_MIDI_DATA", "RangeError", () => cs.tune(0, MAX_MIDI_DATA + 1), "MAX_MIDI_DATA");

// program({ bank, program }): Deckard's Dream's banks (S80-35, S80-36); RULE-28's program is the program number. A
// program change sets all 85 controls to the patch chosen (S80-35), so this device's own program change comes after
// the settings set above and the memory are read; the refusals here change nothing.
conformance.returns("instrument.cs80.program-user", "Programs.program,Cs80Address.bank", "the bank user 2's program 0 is taken", () => nt.sound.channels[1].start("synth80").program({ bank: "user 2", program: 0 }));
conformance.throws("instrument.cs80.program-bank", "Cs80Address.bank", "a bank other than user 1, user 2 or factory is a TypeError", "TypeError", () => conformance.call(cs, "program", { bank: "user 3", program: 0 }));
conformance.throws("instrument.cs80.program-past", "Cs80Address.program", "program 128 is a RangeError naming MAX_MIDI_DATA", "RangeError", () => cs.program({ bank: "factory", program: MAX_MIDI_DATA + 1 }), "MAX_MIDI_DATA");

readTracked("instrument.cs80.read-1", () => {
  // memory(tones, master): a patch from two tones, preset names or settings, and a master section (S80-43).
  conformance.returns("instrument.cs80.memory", "Cs80.memory", "a memory of BRASS 1, a tone with pw 10 and a master mix of 64 is taken", () => cs.memory(["BRASS 1", { pw: MEMORY_PW }], { mix: MEMORY_MIX }));
  expectTracked("instrument.cs80.memory-tone", "Cs80.memory", "the memory's second tone gives channel_2_pw", () => cs.watch("channel_2_pw"), MEMORY_PW);
  expectTracked("instrument.cs80.memory-master", "Cs80.memory", "the memory's master section gives mix", () => cs.watch("mix"), MEMORY_MIX);
  conformance.throws("instrument.cs80.memory-one-tone", "Cs80.memory", "a memory of one tone is a TypeError", "TypeError", () => conformance.call(cs, "memory", ["BRASS 1"]));
  conformance.throws("instrument.cs80.memory-unknown", "Cs80.memory", "a memory naming a preset tone the CS-80 does not have is a TypeError", "TypeError", () => conformance.call(cs, "memory", ["KAZOO", "FLUTE"]));
  conformance.returns("instrument.cs80.sustain-one", "Cs80.sustain", "sustain(\"I\") is taken", () => nt.sound.channels[2].start("synth80").sustain("I"));
  readTracked("instrument.cs80.read-2", () => {
    conformance.returns("instrument.cs80.program", "Programs.program,Cs80Address.bank,Cs80Address.program", "the factory bank's program 127 is taken", () => cs.program({ bank: "factory", program: MAX_MIDI_DATA }));
    expectTracked("instrument.cs80.program-read", "Cs80Address.program", "the program reads 127", () => cs.watch("program"), MAX_MIDI_DATA);
    readTracked("instrument.cs80.read-3", () => {
      for (const channel of nt.sound.channels) channel.stop();
    });
  });
});
conformance.finish();
