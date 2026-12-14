/*! nt { "api": 3, "renderer": "teletext" } */
// synth7 in its own words: parts, operators, functions, the operator switch, controllers, memories, its voice name and a bank (script-api.md section 3.5.7)
// Ticks: 120

/** Section 3.5.7: parts 1 to 16 (S7-1); operators 1 to 6; memories internal and cartridge 1 to 32 (S7-50). */
const PARTS = 16;
const OPERATORS = 6;
const MEMORIES = 32;
/** Section 10.6 MAX_MIDI_DATA: a controller's or pressure's value is 0 to 127. */
const MAX_MIDI_DATA = 127;
/** Section 10.6 MOST_MESSAGE_BYTES: synth7's largest message is its 32-voice dump, 4,104 bytes (S7-41). */
const MOST_MESSAGE_BYTES = 4104;
/** S7-41: the dump's header, F0 43 0n 09 20 00, its 32 packed voices of 128 bytes, its checksum and F7. */
const DUMP_HEADER = [0xf0, 0x43, 0x00, 0x09, 0x20, 0x00];
const VOICE_BYTES = 128;
const DUMP_VOICES = 32;
const EOX = 0xf7;
/** S7-39: the checksum is taken in seven bits. */
const SEVEN_BITS = 128;
/** Section 10's packed voice: the name's ten characters are bytes 118 to 127. */
const NAME_OFFSET = 118;
const NAME_CHARACTERS = 10;
/** S7-51: the default voice, the maker's initial voice, is named "INIT VOICE" (the generated table's start values). */
const DEFAULT_NAME = "INIT VOICE";
/** Names the page writes: by the name parameters, and as voice 1 of a bank. */
const SET_NAME = "CONFORMING";
const BANK_NAME = "BANK VOICE";
/** S7-28: an algorithm is 0 to 31; an operator's output level 0 to 99; the portamento time 0 to 99. */
const ALGORITHM_MOST = 31;
const OUTPUT_LEVEL_SET = 88;
const PANEL_MOST = 99;
/** S7-30: operator 1 is bit 5 of the operator switch and operator 6 bit 0; all six on is 63. */
const ALL_OPERATORS = 0b111111;
const OPERATORS_1_3_5 = 0b101010;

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

/** A 32-voice dump (S7-41) of zero voices, voice 1 named `name`, with its checksum (S7-39). */
function bankDump(name: string): Uint8Array {
  const data = new Uint8Array(DUMP_VOICES * VOICE_BYTES);
  for (let index = 0; index < NAME_CHARACTERS; index += 1) data[NAME_OFFSET + index] = name.charCodeAt(index);
  const sum = data.reduce((total, one) => total + one, 0);
  return new Uint8Array([...DUMP_HEADER, ...data, (SEVEN_BITS - (sum % SEVEN_BITS)) % SEVEN_BITS, EOX]);
}
function nameSettings(name: string): Partial<SoundSettings["synth7"]> {
  const out: Record<string, number> = {};
  for (let index = 0; index < NAME_CHARACTERS; index += 1) out[`name_${index + 1}`] = name.charCodeAt(index);
  return out as unknown as Partial<SoundSettings["synth7"]>;
}

const synth7 = nt.sound.channels[0].start("synth7");

// part(1) to part(16), each a whole synth7 (S7-1, S7-3).
const second = conformance.returns("instrument.synth7.part-2", "synth7.part", "part(2) is a part", () => synth7.part(2));
conformance.returns("instrument.synth7.part-first", "synth7.part", "part(1) is a part", () => synth7.part(1), (part) => typeof part.noteOn === "function");
conformance.returns("instrument.synth7.part-last", "synth7.part", "part(16) is a part", () => synth7.part(PARTS), (part) => typeof part.noteOn === "function");
conformance.throws("instrument.synth7.part-zero", "synth7.part", "part(0) is a RangeError", "RangeError", () => synth7.part(0));
conformance.throws("instrument.synth7.part-past", "synth7.part", "part(17) is a RangeError", "RangeError", () => synth7.part(PARTS + 1));
conformance.throws("instrument.synth7.part-type", "synth7.part", "a part given as text is a TypeError", "TypeError", () => conformance.call(synth7, "part", "2"));
if (second !== undefined) {
  conformance.returns("instrument.synth7.part-set", "synth7.part", "part 2 sets its own algorithm, 31", () => second.set("algorithm", ALGORITHM_MOST));
  expectTracked("instrument.synth7.part-own", "synth7.part", "part 2 reads the algorithm it set", () => second.watch("algorithm"), ALGORITHM_MOST);
}
expectTracked("instrument.synth7.part-separate", "synth7.part", "part 1, the device, keeps its own algorithm: the default voice's 0 (S7-2, S7-51)", () => synth7.watch("algorithm"), 0);

// operator(1 to 6): one operator's 21 settings without the op<k>_ prefix.
conformance.returns("instrument.synth7.operator-set", "synth7Part.operator", "operator(2).set(\"output_level\", 88) is taken", () => synth7.operator(2).set("output_level", OUTPUT_LEVEL_SET));
expectTracked("instrument.synth7.operator-prefixed", "synth7Part.operator", "operator 2's output_level is the device's op2_output_level", () => synth7.watch("op2_output_level"), OUTPUT_LEVEL_SET);
expectTracked("instrument.synth7.operator-watch", "synth7Part.operator", "operator(2).watch reads the same setting without its prefix", () => synth7.operator(2).watch("output_level"), OUTPUT_LEVEL_SET);
conformance.equal("instrument.synth7.operator-describe", "synth7Part.operator", "operator(6).describe(\"output_level\") gives 0 to 99", [synth7.operator(OPERATORS).describe("output_level").least, synth7.operator(OPERATORS).describe("output_level").greatest], [0, PANEL_MOST]);
conformance.throws("instrument.synth7.operator-zero", "synth7Part.operator", "operator(0) is a RangeError", "RangeError", () => conformance.call(synth7, "operator", 0));
conformance.throws("instrument.synth7.operator-past", "synth7Part.operator", "operator(7) is a RangeError", "RangeError", () => conformance.call(synth7, "operator", OPERATORS + 1));

// functions: the fourteen function parameters (S7-33), coded ones by name.
conformance.returns("instrument.synth7.functions-mono", "synth7Part.functions", "functions.set(\"mono_poly\", \"mono\") is taken", () => synth7.functions.set("mono_poly", "mono"));
expectTracked("instrument.synth7.functions-mono-read", "synth7Part.functions", "mono_poly reads the place of \"mono\", 1", () => synth7.functions.watch("mono_poly"), 1);
conformance.returns("instrument.synth7.functions-most", "synth7Part.functions", "a portamento time of 99 is taken", () => synth7.functions.set({ portamento_time: PANEL_MOST }));
expectTracked("instrument.synth7.functions-most-read", "synth7Part.functions", "the portamento time reads 99", () => synth7.watch("portamento_time"), PANEL_MOST);
conformance.throws("instrument.synth7.functions-past", "synth7Part.functions", "a portamento time of 100 is a RangeError", "RangeError", () => synth7.functions.set("portamento_time", PANEL_MOST + 1));
conformance.equal("instrument.synth7.functions-describe", "synth7Part.functions", "functions.describe(\"portamento_mode\") names its positions (S7-27)", synth7.functions.describe("portamento_mode").positions, ["retain_or_fingered", "follow_or_full_time"]);

// operators([on x 6]): voice parameter 155, operator 1 in bit 5 (S7-30).
conformance.returns("instrument.synth7.operators", "synth7Part.operators", "operators 1, 3 and 5 on is taken", () => synth7.operators([true, false, true, false, true, false]));
expectTracked("instrument.synth7.operators-read", "synth7Part.operators", "operators 1, 3 and 5 on is 0b101010, operator 1 in bit 5", () => synth7.watch("operator_switch"), OPERATORS_1_3_5);
conformance.throws("instrument.synth7.operators-short", "synth7Part.operators", "a switch of one boolean is a TypeError", "TypeError", () => conformance.call(synth7, "operators", [true]));

// afterTouch (gap M1), breath, foot and modulation: 0 to 127.
conformance.returns("instrument.synth7.after-touch", "synth7Part.afterTouch", "channel pressure 127 is taken", () => synth7.afterTouch(MAX_MIDI_DATA));
conformance.returns("instrument.synth7.after-touch-zero", "synth7Part.afterTouch", "channel pressure 0 is taken", () => synth7.afterTouch(0));
conformance.throws("instrument.synth7.after-touch-past", "synth7Part.afterTouch", "channel pressure 128 is a RangeError naming MAX_MIDI_DATA", "RangeError", () => synth7.afterTouch(MAX_MIDI_DATA + 1), "MAX_MIDI_DATA");
conformance.returns("instrument.synth7.breath", "synth7Part.breath", "breath 0 is taken", () => synth7.breath(0));
conformance.returns("instrument.synth7.foot", "synth7Part.foot", "foot 127 is taken", () => synth7.foot(MAX_MIDI_DATA));
conformance.returns("instrument.synth7.modulation", "synth7Part.modulation", "modulation 127 on part 2 is taken", () => synth7.part(2).modulation(MAX_MIDI_DATA));
conformance.throws("instrument.synth7.breath-past", "synth7Part.breath", "breath 128 is a RangeError naming MAX_MIDI_DATA", "RangeError", () => synth7.breath(MAX_MIDI_DATA + 1), "MAX_MIDI_DATA");
conformance.throws("instrument.synth7.foot-negative", "synth7Part.foot", "foot -1 is a RangeError naming MAX_MIDI_DATA", "RangeError", () => synth7.foot(-1), "MAX_MIDI_DATA");
conformance.throws("instrument.synth7.modulation-type", "synth7Part.modulation", "modulation given as text is a TypeError", "TypeError", () => conformance.call(synth7, "modulation", "64"));

// program({ memory, number }): internal 1 to 32 are programs 0 to 31, the cartridge's 32 to 63 (S7-50). A program
// change loads the memory's voice over every voice parameter and sets the operator switch all on (S7-21), so the
// program changes this page makes come in steps after the voice parameters set above are read; the refusals here
// change nothing.
conformance.throws("instrument.synth7.program-zero", "synth7Memory.number", "memory number 0 is a RangeError", "RangeError", () => synth7.program({ memory: "internal", number: 0 }));
conformance.throws("instrument.synth7.program-past", "synth7Memory.number", "memory number 33 is a RangeError", "RangeError", () => synth7.program({ memory: "internal", number: MEMORIES + 1 }));
conformance.throws("instrument.synth7.program-memory", "synth7Memory.memory", "a memory other than internal or cartridge is a TypeError", "TypeError", () => conformance.call(synth7, "program", { memory: "rom", number: 1 }));

// voiceName: the present voice's ten characters (S7-32), read as its name parameters are, at the next step.
conformance.equal("instrument.synth7.voice-name-type", "synth7Part.voiceName", "voiceName is ten characters", synth7.voiceName.length, NAME_CHARACTERS);

// bank(bytes): a 32-voice dump (S7-41), gap M7.
const dump = bankDump(BANK_NAME);
conformance.equal("instrument.synth7.bank-length", "-", "the dump this page builds is S7-41's 4,104 bytes", dump.length, MOST_MESSAGE_BYTES);
conformance.throws("instrument.synth7.bank-past", "synth7.bank", "a dump of 4,105 bytes is a RangeError naming MOST_MESSAGE_BYTES", "RangeError", () => synth7.bank(new Uint8Array([...dump.subarray(0, MOST_MESSAGE_BYTES - 1), 0, EOX])), "MOST_MESSAGE_BYTES");
conformance.throws("instrument.synth7.bank-short", "synth7.bank", "a dump that is not 32 voices is a TypeError: a message the family does not take", "TypeError", () => synth7.bank(new Uint8Array([...DUMP_HEADER, 0, EOX])));
conformance.throws("instrument.synth7.bank-type", "synth7.bank", "a bank given as an array of numbers is a TypeError", "TypeError", () => conformance.call(synth7, "bank", Array.from(dump)));

const readDefaultName = (): void => conformance.equal("instrument.synth7.voice-name-default", "synth7Part.voiceName", "a new synth7 plays the default voice, \"INIT VOICE\" (S7-51)", synth7.voiceName, DEFAULT_NAME);
readTracked("instrument.synth7.read-1", () => {
  conformance.returns("instrument.synth7.voice-name-set", "synth7Part.voiceName", "the name parameters 145 to 154 are set", () => synth7.set(nameSettings(SET_NAME)));
  conformance.returns("instrument.synth7.bank", "synth7.bank", "a whole 32-voice dump is taken", () => synth7.bank(dump));
  conformance.after(1, "instrument.synth7.read-2", () => {
    conformance.equal("instrument.synth7.voice-name-written", "synth7Part.voiceName", "voiceName reads the name parameters as set", synth7.voiceName, SET_NAME);
    // A part takes a bank's voices at its next program change, and a program change sets all six operators on (S7-21, S7-42).
    conformance.returns("instrument.synth7.program-internal", "synth7Memory.memory,synth7Memory.number,synth7.bank", "internal memory 1 after the bank is taken", () => synth7.program({ memory: "internal", number: 1 }));
    expectTracked("instrument.synth7.program-internal-read", "synth7Memory.memory,synth7Memory.number", "internal memory 1 is program 0", () => synth7.watch("program"), 0);
    expectTracked("instrument.synth7.operators-after-program", "synth7Part.operators", "a program change sets the operator switch to all six on, 63 (S7-21)", () => synth7.watch("operator_switch"), ALL_OPERATORS);
    readTracked(
      "instrument.synth7.read-3",
      () => {
        conformance.returns("instrument.synth7.program-cartridge", "synth7Memory.memory,synth7Memory.number", "cartridge memory 32 is taken", () => synth7.program({ memory: "cartridge", number: MEMORIES }));
        expectTracked("instrument.synth7.program-cartridge-read", "synth7Memory.memory,synth7Memory.number", "cartridge memory 32 is program 63", () => synth7.watch("program"), 2 * MEMORIES - 1);
        readTracked("instrument.synth7.read-4", () => synth7.stop());
      },
      () => conformance.equal("instrument.synth7.bank-voice-name", "synth7.bank,synth7Part.voiceName", "after the bank and a program change to internal 1, voiceName is the bank's voice 1's name", synth7.voiceName, BANK_NAME),
    );
  });
}, readDefaultName);
conformance.finish();
