/*! nt { "api": 3, "renderer": "teletext" } */
// synth106 and synth60: hold, modulation, programs, synth106's portamento and synth60's arpeggio (script-api.md section 3.5.7)
// Ticks: 120

/** Section 10.6 MAX_MIDI_DATA: a controller's value is 0 to 127. */
const MAX_MIDI_DATA = 127;
/** S106-41: synth106's portamento takes 0 to 3,000 milliseconds an octave, T = 3 s x (v / greatest)^2. */
const PORTAMENTO_LONGEST_MS = 3000;
const PORTAMENTO_QUARTER_MS = PORTAMENTO_LONGEST_MS / 4;
/** S106-11: a program number is its group of 64, its bank of 8 and its patch: B-88 is 127, A-78 55. */
const PROGRAM_B88 = 127;
const PROGRAM_A78 = 55;
/** S106-42 as section 3.5.7 gives it: synth60's arpeggio range is 1 to 3 octaves. */
const ARPEGGIO_RANGE_MOST = 3;
/** The positions of synth60's arpeggio_mode (the generated table): up, up_and_down, down. */
const ARPEGGIO_MODES = ["up", "up_and_down", "down"];
const CLOCK_TEMPO = 120;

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

const synth106 = nt.sound.channels[0].start("synth106");
const synth60 = nt.sound.channels[1].start("synth60");
const clock = nt.sound.clock({ tempo: CLOCK_TEMPO });

// hold(down): controller 64 (S106-9); modulation(amount): controller 1 (S106-8), 0 to 127.
conformance.returns("instrument.synth106.hold-down", "synth106Common.hold", "hold(true) is taken", () => synth106.hold(true));
conformance.returns("instrument.synth106.hold-up", "synth106Common.hold", "hold(false) is taken", () => synth60.hold(false));
conformance.throws("instrument.synth106.hold-type", "synth106Common.hold", "hold given a number is a TypeError: it takes a boolean", "TypeError", () => conformance.call(synth106, "hold", 1));
conformance.returns("instrument.synth106.modulation-most", "synth106Common.modulation", "modulation 127 is taken", () => synth106.modulation(MAX_MIDI_DATA));
conformance.returns("instrument.synth106.modulation-zero", "synth106Common.modulation", "modulation 0 is taken", () => synth60.modulation(0));
conformance.throws("instrument.synth106.modulation-past", "synth106Common.modulation", "modulation 128 is a RangeError naming MAX_MIDI_DATA", "RangeError", () => synth106.modulation(MAX_MIDI_DATA + 1), "MAX_MIDI_DATA");
conformance.throws("instrument.synth106.modulation-negative", "synth106Common.modulation", "modulation -1 is a RangeError naming MAX_MIDI_DATA", "RangeError", () => synth60.modulation(-1), "MAX_MIDI_DATA");

// Programs by synth106's and synth60's own names (S106-11): synth106 A-11 to B-88, synth60 A-11 to A-78.
conformance.returns("instrument.synth106.program-b88", "Programs.program", "synth106 takes B-88", () => synth106.program("B-88"));
expectTracked("instrument.synth106.program-b88-read", "Programs.program", "B-88 is program 127", () => synth106.watch("program"), PROGRAM_B88);
conformance.returns("instrument.synth106.program-a78", "Programs.program", "synth60 takes A-78", () => synth60.program("A-78"));
expectTracked("instrument.synth106.program-a78-read", "Programs.program", "A-78 is program 55", () => synth60.watch("program"), PROGRAM_A78);
conformance.throws("instrument.synth106.program-60-b", "Programs.program", "synth60 refuses B-11 with a TypeError: its patches are A-11 to A-78", "TypeError", () => conformance.call(synth60, "program", "B-11"));
conformance.throws("instrument.synth106.program-60-a81", "Programs.program", "synth60 refuses A-81 with a TypeError", "TypeError", () => conformance.call(synth60, "program", "A-81"));
conformance.throws("instrument.synth106.program-106-c", "Programs.program", "synth106 refuses C-11 with a TypeError", "TypeError", () => conformance.call(synth106, "program", "C-11"));
conformance.throws("instrument.synth106.program-106-number", "Programs.program", "synth106 refuses a program number with a TypeError: it takes its own names", "TypeError", () => conformance.call(synth106, "program", 3));

// portamento(time or false), synth106's (S106-41): v = greatest x sqrt(time / 3,000); outside 0 to 3,000 a
// RangeError naming FIELD_RANGE. Gap M5.
const greatestTime = synth106.describe("portamento_time").greatest;
conformance.returns("instrument.synth106.portamento-quarter", "synth106.portamento", "a portamento of 750 milliseconds an octave is taken", () => synth106.portamento(PORTAMENTO_QUARTER_MS));
expectTracked("instrument.synth106.portamento-on", "synth106.portamento", "a portamento time switches the portamento on", () => synth106.watch("portamento"), 1);
expectTracked("instrument.synth106.portamento-law", "synth106.portamento", "750 milliseconds is the knob at greatest x sqrt(750 / 3,000), to the nearest", () => synth106.watch("portamento_time"), Math.round(greatestTime * Math.sqrt(PORTAMENTO_QUARTER_MS / PORTAMENTO_LONGEST_MS)));
conformance.returns("instrument.synth106.portamento-longest", "synth106.portamento", "a portamento of 3,000 milliseconds is taken", () => nt.sound.channels[2].start("synth106").portamento(PORTAMENTO_LONGEST_MS));
conformance.returns("instrument.synth106.portamento-zero", "synth106.portamento", "a portamento of 0 milliseconds is taken", () => nt.sound.channels[3].start("synth106").portamento(0));
conformance.throws("instrument.synth106.portamento-past", "synth106.portamento", "3,001 milliseconds is a RangeError naming FIELD_RANGE", "RangeError", () => synth106.portamento(PORTAMENTO_LONGEST_MS + 1), "FIELD_RANGE");
conformance.throws("instrument.synth106.portamento-negative", "synth106.portamento", "-1 millisecond is a RangeError naming FIELD_RANGE", "RangeError", () => synth106.portamento(-1), "FIELD_RANGE");
conformance.throws("instrument.synth106.portamento-true", "synth106.portamento", "portamento(true) is a TypeError: it takes a time or false", "TypeError", () => conformance.call(synth106, "portamento", true));

// arpeggio({ mode, range 1 to 3, clock } or false), synth60's, the modes being the setting arpeggio_mode's names
// (section 3.5.7; TODO-8025 item 4). Gap M5.
conformance.equal("instrument.synth106.arpeggio-modes", "Arpeggio.mode", "synth60's arpeggio modes are its setting's positions", synth60.describe("arpeggio_mode").positions, ARPEGGIO_MODES);
conformance.returns("instrument.synth106.arpeggio", "synth60.arpeggio,Arpeggio.mode,Arpeggio.range,Arpeggio.clock", "an arpeggio down over 3 octaves on the page's clock is taken", () => synth60.arpeggio({ mode: "down", range: ARPEGGIO_RANGE_MOST, clock }));
expectTracked("instrument.synth106.arpeggio-on", "synth60.arpeggio", "an arpeggio switches arpeggio on", () => synth60.watch("arpeggio"), 1);
expectTracked("instrument.synth106.arpeggio-mode-read", "synth60.arpeggio,Arpeggio.mode", "\"down\" is arpeggio_mode's place 2", () => synth60.watch("arpeggio_mode"), ARPEGGIO_MODES.indexOf("down"));
expectTracked("instrument.synth106.arpeggio-range-read", "synth60.arpeggio,Arpeggio.range", "a range of 3 is arpeggio_range 3", () => synth60.watch("arpeggio_range"), ARPEGGIO_RANGE_MOST);
conformance.throws("instrument.synth106.arpeggio-mode-unknown", "Arpeggio.mode", "a mode the setting does not have is a TypeError", "TypeError", () => conformance.call(synth60, "arpeggio", { mode: "sideways", range: 1, clock }));
conformance.throws("instrument.synth106.arpeggio-range-past", "Arpeggio.range", "a range of 4 octaves is a RangeError", "RangeError", () => synth60.arpeggio({ mode: "up", range: ARPEGGIO_RANGE_MOST + 1, clock }));
conformance.throws("instrument.synth106.arpeggio-range-zero", "Arpeggio.range", "a range of 0 octaves is a RangeError", "RangeError", () => synth60.arpeggio({ mode: "up", range: 0, clock }));
conformance.throws("instrument.synth106.arpeggio-clock", "Arpeggio.clock", "a clock that is not one of nt.sound.clock's is a TypeError", "TypeError", () => conformance.call(synth60, "arpeggio", { mode: "up", range: 1, clock: {} }));

readTracked("instrument.synth106.read-1", () => {
  // After the arpeggio's settings were read: the mode as section 3.5.7 names it and nt-audio.d.ts declares it.
  conformance.returns("instrument.synth106.arpeggio-mode-specified", "Arpeggio.mode", "the mode \"up_and_down\", as section 3.5.7 names it and nt-audio.d.ts declares it, is taken", () => synth60.arpeggio({ mode: "up_and_down", range: 1, clock }));
  conformance.returns("instrument.synth106.arpeggio-off", "synth60.arpeggio", "arpeggio(false) is taken", () => synth60.arpeggio(false));
  conformance.returns("instrument.synth106.portamento-off", "synth106.portamento", "portamento(false) is taken", () => synth106.portamento(false));
  expectTracked("instrument.synth106.arpeggio-off-read", "synth60.arpeggio", "arpeggio(false) switches arpeggio off", () => synth60.watch("arpeggio"), 0);
  expectTracked("instrument.synth106.portamento-off-read", "synth106.portamento", "portamento(false) switches the portamento off", () => synth106.watch("portamento"), 0);
  readTracked("instrument.synth106.read-2", () => {
    clock.stop();
    for (const channel of nt.sound.channels) channel.stop();
  });
});
conformance.finish();
