/*! nt { "api": 3, "renderer": "teletext" } */
// The tape echo, tapeecho: what it hears (inputs and take, at the start and live) and its heads (script-api.md sections 3.5.6 and 3.5.7)
// Ticks: 120

/** The effect's channel: the highest, so that it hears channels 0 to 2 below it (EFX-2). */
const EFFECT_CHANNEL = 3;
/** Section 3.5.6 Hears: an input level is 0 to 127 (controllers 20 to 23). */
const LEVEL_MOST = 127;
/** Levels the page gives that no start value gives. */
const START_INPUT_0 = 100;
const START_INPUT_2 = 50;
const HEAD_3 = 64;
/** take is a mask of the lower channels whose direct sound it takes (controller 24), channel n being bit n. */
const TAKE_0_AND_2 = 0b101;

/** Tracked values read at the next step (section 3.5.8; RULE-28: an effect's class 4 reads its settings). */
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

// The start options inputs and take (EffectStartOptions): input levels from the channels below and the channels whose
// direct sound it takes.
const echo = nt.sound.channels[EFFECT_CHANNEL].start("tapeecho", { inputs: { 0: START_INPUT_0, 2: START_INPUT_2 }, take: [0, 2] });
expectTracked("instrument.tape-echo.start-input-0", "EffectStartOptions.inputs", "the start's input from channel 0 is input_0", () => echo.watch("input_0"), START_INPUT_0);
expectTracked("instrument.tape-echo.start-input-2", "EffectStartOptions.inputs", "the start's input from channel 2 is input_2", () => echo.watch("input_2"), START_INPUT_2);
expectTracked("instrument.tape-echo.start-take", "EffectStartOptions.take", "taking channels 0 and 2 is the mask 0b101", () => echo.watch("take"), TAKE_0_AND_2);
conformance.throws("instrument.tape-echo.start-input-own", "EffectStartOptions.inputs", "a start input from a channel not below the effect's own is a RangeError", "RangeError", () => nt.sound.channels[1].start("tapeecho", { inputs: { 2: 1 } }));
conformance.throws("instrument.tape-echo.start-input-past", "EffectStartOptions.inputs", "a start input level of 128 is a RangeError", "RangeError", () => nt.sound.channels[2].start("tapeecho", { inputs: { 0: LEVEL_MOST + 1 } }));
conformance.throws("instrument.tape-echo.start-take-own", "EffectStartOptions.take", "a start taking its own channel is a RangeError", "RangeError", () => nt.sound.channels[1].start("tapeecho", { take: [1] }));
conformance.throws("instrument.tape-echo.start-take-type", "EffectStartOptions.take", "a start take given as a number is a TypeError: it is a list of channels", "TypeError", () => conformance.call(nt.sound.channels[2], "start", "tapeecho", { take: 1 }));

// heads({ 1, 2, 3, 4 }): head_1 to head_4, each head's level.
conformance.returns("instrument.tape-echo.heads", "TapeEcho.heads", "heads 1 to 4 at 127, 0, 64 and 0 is taken", () => echo.heads({ 1: LEVEL_MOST, 2: 0, 3: HEAD_3, 4: 0 }));
expectTracked("instrument.tape-echo.head-1", "TapeEcho.heads", "head 1 is head_1", () => echo.watch("head_1"), LEVEL_MOST);
expectTracked("instrument.tape-echo.head-3", "TapeEcho.heads", "head 3 is head_3", () => echo.watch("head_3"), HEAD_3);
expectTracked("instrument.tape-echo.head-4", "TapeEcho.heads", "head 4, whose start is 127, reads the 0 given", () => echo.watch("head_4"), 0);
conformance.throws("instrument.tape-echo.heads-past", "TapeEcho.heads", "a head level of 128 is a RangeError", "RangeError", () => echo.heads({ 2: LEVEL_MOST + 1 }));
conformance.throws("instrument.tape-echo.heads-fifth", "TapeEcho.heads", "a fifth head is a TypeError: the echo has four", "TypeError", () => conformance.call(echo, "heads", { 5: 1 }));

readTracked("instrument.tape-echo.read-1", () => {
  // Hears, live (EFX-3, EFX-4): input(from, level) is controller 20 + from; take(channels) controller 24, [] a send.
  conformance.returns("instrument.tape-echo.input", "Hears.input", "input(1, 127) is taken", () => echo.input(1, LEVEL_MOST));
  conformance.returns("instrument.tape-echo.input-zero", "Hears.input", "input(0, 0) is taken", () => echo.input(0, 0));
  conformance.returns("instrument.tape-echo.take-send", "Hears.take", "take([]) makes it a send", () => echo.take([]));
  expectTracked("instrument.tape-echo.input-read", "Hears.input", "input from channel 1 is input_1", () => echo.watch("input_1"), LEVEL_MOST);
  expectTracked("instrument.tape-echo.input-zero-read", "Hears.input", "input from channel 0 reads the 0 given", () => echo.watch("input_0"), 0);
  expectTracked("instrument.tape-echo.take-send-read", "Hears.take", "a send takes no channel's direct sound: take is 0", () => echo.watch("take"), 0);
  conformance.throws("instrument.tape-echo.input-own", "Hears.input", "input from the effect's own channel is a RangeError: it hears only the channels below", "RangeError", () => echo.input(EFFECT_CHANNEL, 1));
  conformance.throws("instrument.tape-echo.input-past", "Hears.input", "an input level of 128 is a RangeError", "RangeError", () => echo.input(0, LEVEL_MOST + 1));
  conformance.throws("instrument.tape-echo.input-type", "Hears.input", "an input level given as text is a TypeError", "TypeError", () => conformance.call(echo, "input", 0, "1"));
  conformance.throws("instrument.tape-echo.take-own", "Hears.take", "taking the effect's own channel is a RangeError", "RangeError", () => echo.take([EFFECT_CHANNEL]));
  conformance.throws("instrument.tape-echo.take-type", "Hears.take", "take given a number is a TypeError: it takes a list", "TypeError", () => conformance.call(echo, "take", 0));
  readTracked("instrument.tape-echo.read-2", () => {
    for (const channel of nt.sound.channels) channel.stop();
  });
});
conformance.finish();
