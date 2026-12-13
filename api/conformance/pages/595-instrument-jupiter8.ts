/*! nt { "api": 3, "renderer": "teletext" } */
// The Jupiter-8, synth8: its halves, assign modes, key modes, portamento, balance and arpeggio (script-api.md section 3.5.7)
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
const jupiter = nt.sound.channels[0].start("synth8", { keyMode: "split", split: "C3" });
const clock = nt.sound.clock({ tempo: CLOCK_TEMPO });
expectTracked("instrument.jupiter8.start-key-mode", "Jupiter8StartOptions.keyMode", "the start option keyMode \"split\" is key_mode's place 2", () => jupiter.watch("key_mode"), KEY_MODES.indexOf("split"));
expectTracked("instrument.jupiter8.start-split", "Jupiter8StartOptions.split", "the start option split \"C3\" is split_point 48", () => jupiter.watch("split_point"), C3);
conformance.throws("instrument.jupiter8.start-key-mode-unknown", "Jupiter8StartOptions.keyMode", "a start key mode other than whole, dual or split is a TypeError", "TypeError", () => conformance.call(nt.sound.channels[1], "start", "synth8", { keyMode: "layer" }));

// upper and lower: the two halves, MIDI channels 1 and 2 (S8-2), each with assign (S8-19).
conformance.ok("instrument.jupiter8.halves", "Jupiter8.upper,Jupiter8.lower", "upper and lower are two halves", jupiter.upper !== jupiter.lower && typeof jupiter.lower.noteOn === "function");
conformance.returns("instrument.jupiter8.assign-upper", "Jupiter8Half.assign,Jupiter8.upper", "the upper half takes the assign mode solo", () => jupiter.upper.assign("solo"));
conformance.returns("instrument.jupiter8.assign-lower", "Jupiter8Half.assign,Jupiter8.lower", "the lower half takes the assign mode unison", () => jupiter.lower.assign("unison"));
expectTracked("instrument.jupiter8.assign-upper-read", "Jupiter8Half.assign,Jupiter8.upper", "the upper half's assign_mode is the place of \"solo\"", () => jupiter.upper.watch("assign_mode"), ASSIGN_MODES.indexOf("solo"));
expectTracked("instrument.jupiter8.assign-lower-read", "Jupiter8Half.assign,Jupiter8.lower", "the lower half's assign_mode is the place of \"unison\", apart from the upper's", () => jupiter.lower.watch("assign_mode"), ASSIGN_MODES.indexOf("unison"));
conformance.throws("instrument.jupiter8.assign-unknown", "Jupiter8Half.assign", "an assign mode spelt as the setting's position, poly_1, is a TypeError: the verb takes poly-1", "TypeError", () => conformance.call(jupiter.upper, "assign", "poly_1"));

// portamento({ rate, mode }): controllers 118 and 5 (S8-15); "upper" is a TypeError until the engine has a message.
conformance.returns("instrument.jupiter8.portamento-on", "Jupiter8.portamento", "portamento on at rate 127 is taken", () => jupiter.portamento({ mode: "on", rate: MAX_MIDI_DATA }));
conformance.returns("instrument.jupiter8.portamento-off", "Jupiter8.portamento", "portamento off is taken", () => jupiter.portamento({ mode: "off" }));
conformance.throws("instrument.jupiter8.portamento-upper", "Jupiter8.portamento", "the mode \"upper\" is a TypeError (UPPER ONLY has no message)", "TypeError", () => jupiter.portamento({ mode: "upper" }));
conformance.throws("instrument.jupiter8.portamento-rate-past", "Jupiter8.portamento", "a rate of 128 is a RangeError naming MAX_MIDI_DATA", "RangeError", () => jupiter.portamento({ mode: "on", rate: MAX_MIDI_DATA + 1 }), "MAX_MIDI_DATA");

// balance(amount): controller 8 (S8-10).
conformance.returns("instrument.jupiter8.balance-zero", "Jupiter8.balance", "balance 0 is taken", () => jupiter.balance(0));
conformance.returns("instrument.jupiter8.balance-most", "Jupiter8.balance", "balance 127 is taken", () => jupiter.balance(MAX_MIDI_DATA));
conformance.throws("instrument.jupiter8.balance-past", "Jupiter8.balance", "balance 128 is a RangeError naming MAX_MIDI_DATA", "RangeError", () => jupiter.balance(MAX_MIDI_DATA + 1), "MAX_MIDI_DATA");

// arpeggio({ mode, range, clock } or false): the settings arpeggio_mode, arpeggio_range and arpeggio_clock (S8-32). Gap M5.
conformance.returns("instrument.jupiter8.arpeggio", "Jupiter8.arpeggio,Arpeggio.clock,Arpeggio.range", "an arpeggio at random over 4 octaves on the page's clock is taken", () => jupiter.arpeggio({ mode: "random", range: ARPEGGIO_RANGE_MOST, clock }));
expectTracked("instrument.jupiter8.arpeggio-on", "Jupiter8.arpeggio", "the arpeggio switch reads on", () => jupiter.watch("arpeggio"), SWITCH_ON);
expectTracked("instrument.jupiter8.arpeggio-mode", "Jupiter8.arpeggio", "\"random\" is arpeggio_mode's place 3", () => jupiter.watch("arpeggio_mode"), ARPEGGIO_MODES.indexOf("random"));
expectTracked("instrument.jupiter8.arpeggio-range", "Jupiter8.arpeggio,Arpeggio.range", "a range of 4 is the place of \"4\", 3", () => jupiter.watch("arpeggio_range"), ARPEGGIO_RANGES.indexOf(String(ARPEGGIO_RANGE_MOST)));
conformance.throws("instrument.jupiter8.arpeggio-range-past", "Jupiter8.arpeggio,Arpeggio.range", "a range of 5 octaves is a RangeError", "RangeError", () => jupiter.arpeggio({ mode: "up", range: ARPEGGIO_RANGE_MOST + 1, clock }));
conformance.throws("instrument.jupiter8.arpeggio-mode-unknown", "Jupiter8.arpeggio", "a mode the setting does not have is a TypeError", "TypeError", () => conformance.call(jupiter, "arpeggio", { mode: "sideways", range: 1, clock }));

readTracked("instrument.jupiter8.read-1", () => {
  // keyMode(mode, { split }): whole, dual or split, live, the setting key_mode by name and split_point (S8-18). Gap M5.
  conformance.returns("instrument.jupiter8.key-mode", "Jupiter8.keyMode", "keyMode(\"dual\", { split: \"C5\" }) is taken", () => jupiter.keyMode("dual", { split: "C5" }));
  expectTracked("instrument.jupiter8.key-mode-read", "Jupiter8.keyMode", "\"dual\" is key_mode's place 1", () => jupiter.watch("key_mode"), KEY_MODES.indexOf("dual"));
  expectTracked("instrument.jupiter8.key-mode-split", "Jupiter8.keyMode", "the split \"C5\" is split_point 72", () => jupiter.watch("split_point"), C5);
  conformance.throws("instrument.jupiter8.key-mode-unknown", "Jupiter8.keyMode", "a key mode other than whole, dual or split is a TypeError", "TypeError", () => conformance.call(jupiter, "keyMode", "layer"));
  conformance.throws("instrument.jupiter8.key-mode-split-past", "Jupiter8.keyMode", "a split at key 128 is a RangeError naming MAX_MIDI_DATA", "RangeError", () => jupiter.keyMode("split", { split: MAX_MIDI_DATA + 1 }), "MAX_MIDI_DATA");
  // The device's own assign is its upper half's (the device acts as the upper half, MIDI channel 1).
  conformance.returns("instrument.jupiter8.assign-device", "Jupiter8Half.assign", "the device takes the assign mode poly-2", () => jupiter.assign("poly-2"));
  expectTracked("instrument.jupiter8.assign-device-read", "Jupiter8Half.assign,Jupiter8.upper", "the device's assign is the upper half's: assign_mode reads \"poly_2\"'s place", () => jupiter.upper.watch("assign_mode"), ASSIGN_MODES.indexOf("poly_2"));
  // The declared mode "up and down" against the setting's name "up_and_down" (section 3.5.7).
  conformance.returns("instrument.jupiter8.arpeggio-mode-specified", "Jupiter8.arpeggio", "the mode \"up_and_down\", as section 3.5.7 names it, is taken", () => conformance.call(jupiter, "arpeggio", { mode: "up_and_down", range: 1, clock }));
  conformance.returns("instrument.jupiter8.arpeggio-mode-declared", "Jupiter8.arpeggio", "the mode \"up and down\", as nt-audio.d.ts declares it, is taken", () => jupiter.arpeggio({ mode: "up and down", range: 1, clock }));
  conformance.returns("instrument.jupiter8.arpeggio-off", "Jupiter8.arpeggio", "arpeggio(false) is taken", () => jupiter.arpeggio(false));
  expectTracked("instrument.jupiter8.arpeggio-off-read", "Jupiter8.arpeggio", "arpeggio(false) turns the arpeggio switch off", () => jupiter.watch("arpeggio"), 0);
  readTracked("instrument.jupiter8.read-2", () => {
    clock.stop();
    jupiter.stop();
  });
});
conformance.finish();
