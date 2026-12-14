/*! nt { "api": 3, "renderer": "teletext" } */
// synth8: its halves, assign modes, key modes, portamento, balance and arpeggio (script-api.md section 3.5.7)
// Ticks: 120

/** Section 10.6 MAX_MIDI_DATA: a controller's value is 0 to 127. */
const MAX_MIDI_DATA = 127;
/** Keys by name and number: "C3" is 48, "C5" 72 (section 3.5.6: "C4" is 60). */
const C3 = 48;
const C5 = 72;
/** The positions of the settings the page reads (the generated table; S8-18, S8-19, S8-32). */
const KEY_MODES = ["whole", "dual", "split"];
const ASSIGN_MODES = ["poly_1", "solo", "unison", "poly_2"];
const ARPEGGIO_MODES = ["up", "down", "up_and_down", "random"];
const ARPEGGIO_RANGES = ["1", "2", "3", "4"];
/** The arpeggio switch's field reads its greatest when on (the generated table: 0 to 127). */
const SWITCH_ON = 127;
const ARPEGGIO_RANGE_MOST = 4;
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

// The start options keyMode and split, carried by the local start as the OBJECT's tag 7 carries them; the decoder's
// tracker is fed the start's setup (RULE-29), so key_mode and split_point read them.
const synth8 = nt.sound.channels[0].start("synth8", { keyMode: "split", split: "C3" });
const clock = nt.sound.clock({ tempo: CLOCK_TEMPO });
expectTracked("instrument.synth8.start-key-mode", "synth8StartOptions.keyMode", "the start option keyMode \"split\" is key_mode's place 2", () => synth8.watch("key_mode"), KEY_MODES.indexOf("split"));
expectTracked("instrument.synth8.start-split", "synth8StartOptions.split", "the start option split \"C3\" is split_point 48", () => synth8.watch("split_point"), C3);
conformance.throws("instrument.synth8.start-key-mode-unknown", "synth8StartOptions.keyMode", "a start key mode other than whole, dual or split is a TypeError", "TypeError", () => conformance.call(nt.sound.channels[1], "start", "synth8", { keyMode: "layer" }));

// upper and lower: the two halves, MIDI channels 1 and 2 (S8-2), each with assign (S8-19).
conformance.ok("instrument.synth8.halves", "synth8.upper,synth8.lower", "upper and lower are two halves", synth8.upper !== synth8.lower && typeof synth8.lower.noteOn === "function");
conformance.returns("instrument.synth8.assign-upper", "synth8Half.assign,synth8.upper", "the upper half takes the assign mode solo", () => synth8.upper.assign("solo"));
conformance.returns("instrument.synth8.assign-lower", "synth8Half.assign,synth8.lower", "the lower half takes the assign mode unison", () => synth8.lower.assign("unison"));
expectTracked("instrument.synth8.assign-upper-read", "synth8Half.assign,synth8.upper", "the upper half's assign_mode is the place of \"solo\"", () => synth8.upper.watch("assign_mode"), ASSIGN_MODES.indexOf("solo"));
expectTracked("instrument.synth8.assign-lower-read", "synth8Half.assign,synth8.lower", "the lower half's assign_mode is the place of \"unison\", apart from the upper's", () => synth8.lower.watch("assign_mode"), ASSIGN_MODES.indexOf("unison"));
conformance.throws("instrument.synth8.assign-unknown", "synth8Half.assign", "an assign mode spelt as the setting's position, poly_1, is a TypeError: the verb takes poly-1", "TypeError", () => conformance.call(synth8.upper, "assign", "poly_1"));

// portamento({ rate, mode }): controllers 118 and 5 (S8-15); "upper" is a TypeError until the engine has a message.
conformance.returns("instrument.synth8.portamento-on", "synth8.portamento", "portamento on at rate 127 is taken", () => synth8.portamento({ mode: "on", rate: MAX_MIDI_DATA }));
conformance.returns("instrument.synth8.portamento-off", "synth8.portamento", "portamento off is taken", () => synth8.portamento({ mode: "off" }));
conformance.throws("instrument.synth8.portamento-upper", "synth8.portamento", "the mode \"upper\" is a TypeError (UPPER ONLY has no message)", "TypeError", () => synth8.portamento({ mode: "upper" }));
conformance.throws("instrument.synth8.portamento-rate-past", "synth8.portamento", "a rate of 128 is a RangeError naming MAX_MIDI_DATA", "RangeError", () => synth8.portamento({ mode: "on", rate: MAX_MIDI_DATA + 1 }), "MAX_MIDI_DATA");

// balance(amount): controller 8 (S8-10).
conformance.returns("instrument.synth8.balance-zero", "synth8.balance", "balance 0 is taken", () => synth8.balance(0));
conformance.returns("instrument.synth8.balance-most", "synth8.balance", "balance 127 is taken", () => synth8.balance(MAX_MIDI_DATA));
conformance.throws("instrument.synth8.balance-past", "synth8.balance", "balance 128 is a RangeError naming MAX_MIDI_DATA", "RangeError", () => synth8.balance(MAX_MIDI_DATA + 1), "MAX_MIDI_DATA");

// arpeggio({ mode, range, clock } or false): the settings arpeggio_mode, arpeggio_range and arpeggio_clock (S8-32). Gap M5.
conformance.returns("instrument.synth8.arpeggio", "synth8.arpeggio,Arpeggio.clock,Arpeggio.range", "an arpeggio at random over 4 octaves on the page's clock is taken", () => synth8.arpeggio({ mode: "random", range: ARPEGGIO_RANGE_MOST, clock }));
expectTracked("instrument.synth8.arpeggio-on", "synth8.arpeggio", "the arpeggio switch reads on", () => synth8.watch("arpeggio"), SWITCH_ON);
expectTracked("instrument.synth8.arpeggio-mode", "synth8.arpeggio", "\"random\" is arpeggio_mode's place 3", () => synth8.watch("arpeggio_mode"), ARPEGGIO_MODES.indexOf("random"));
expectTracked("instrument.synth8.arpeggio-range", "synth8.arpeggio,Arpeggio.range", "a range of 4 is the place of \"4\", 3", () => synth8.watch("arpeggio_range"), ARPEGGIO_RANGES.indexOf(String(ARPEGGIO_RANGE_MOST)));
conformance.throws("instrument.synth8.arpeggio-range-past", "synth8.arpeggio,Arpeggio.range", "a range of 5 octaves is a RangeError", "RangeError", () => synth8.arpeggio({ mode: "up", range: ARPEGGIO_RANGE_MOST + 1, clock }));
conformance.throws("instrument.synth8.arpeggio-mode-unknown", "synth8.arpeggio", "a mode the setting does not have is a TypeError", "TypeError", () => conformance.call(synth8, "arpeggio", { mode: "sideways", range: 1, clock }));

readTracked("instrument.synth8.read-1", () => {
  // keyMode(mode, { split }): whole, dual or split, live, the setting key_mode by name and split_point (S8-18). Gap M5.
  conformance.returns("instrument.synth8.key-mode", "synth8.keyMode", "keyMode(\"dual\", { split: \"C5\" }) is taken", () => synth8.keyMode("dual", { split: "C5" }));
  expectTracked("instrument.synth8.key-mode-read", "synth8.keyMode", "\"dual\" is key_mode's place 1", () => synth8.watch("key_mode"), KEY_MODES.indexOf("dual"));
  expectTracked("instrument.synth8.key-mode-split", "synth8.keyMode", "the split \"C5\" is split_point 72", () => synth8.watch("split_point"), C5);
  conformance.throws("instrument.synth8.key-mode-unknown", "synth8.keyMode", "a key mode other than whole, dual or split is a TypeError", "TypeError", () => conformance.call(synth8, "keyMode", "layer"));
  conformance.throws("instrument.synth8.key-mode-split-past", "synth8.keyMode", "a split at key 128 is a RangeError naming MAX_MIDI_DATA", "RangeError", () => synth8.keyMode("split", { split: MAX_MIDI_DATA + 1 }), "MAX_MIDI_DATA");
  // The device's own assign is its upper half's (the device acts as the upper half, MIDI channel 1).
  conformance.returns("instrument.synth8.assign-device", "synth8Half.assign", "the device takes the assign mode poly-2", () => synth8.assign("poly-2"));
  expectTracked("instrument.synth8.assign-device-read", "synth8Half.assign,synth8.upper", "the device's assign is the upper half's: assign_mode reads \"poly_2\"'s place", () => synth8.upper.watch("assign_mode"), ASSIGN_MODES.indexOf("poly_2"));
  // The mode as section 3.5.7 names it and nt-audio.d.ts declares it.
  conformance.returns("instrument.synth8.arpeggio-mode-specified", "synth8.arpeggio", "the mode \"up_and_down\", as section 3.5.7 names it and nt-audio.d.ts declares it, is taken", () => synth8.arpeggio({ mode: "up_and_down", range: 1, clock }));
  conformance.returns("instrument.synth8.arpeggio-off", "synth8.arpeggio", "arpeggio(false) is taken", () => synth8.arpeggio(false));
  expectTracked("instrument.synth8.arpeggio-off-read", "synth8.arpeggio", "arpeggio(false) turns the arpeggio switch off", () => synth8.watch("arpeggio"), 0);
  readTracked("instrument.synth8.read-2", () => {
    clock.stop();
    synth8.stop();
  });
});
conformance.finish();
