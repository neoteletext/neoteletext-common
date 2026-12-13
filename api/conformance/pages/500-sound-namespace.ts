/*! nt { "api": 3, "renderer": "teletext" } */
// The sound namespace, its mixer and kinds, and the step's command budget (script-api.md sections 3.5.2, 3.5.5, 3.5.6)
// Ticks: 30

/** Section 10.6: AUDIO_CHANNELS, the mixer's four channels. */
const AUDIO_CHANNELS = 4;
/** Section 10.6: SOUND_COMMAND_BUDGET, sound commands a step from both contexts together. */
const SOUND_COMMAND_BUDGET = 512;
/** A gain a channel may take, 0 to MAX_GAIN (section 3.5.5), for commands that cost one each. */
const SPENDING_GAIN = 50;
/** The channel the budget is spent on: one that nothing else of this page plays. */
const SPENDING_CHANNEL = 3;

const sound = nt.sound;

// Section 3.5.5: `nt.sound.channels` is a frozen array of the four AudioChannels, numbered 0 to AUDIO_CHANNELS - 1.
conformance.equal("sound.namespace.channels-count", "Nt.sound,Sound.channels", "nt.sound.channels holds AUDIO_CHANNELS channels", sound.channels.length, AUDIO_CHANNELS);
conformance.ok("sound.namespace.channels-frozen", "Sound.channels", "nt.sound.channels is a frozen array", Array.isArray(sound.channels) && Object.isFrozen(sound.channels));
conformance.equal(
  "sound.namespace.channel-numbers",
  "AudioChannel.number",
  "each channel's number is its place, 0 to AUDIO_CHANNELS - 1",
  sound.channels.map((channel) => channel.number),
  Array.from({ length: AUDIO_CHANNELS }, (_, index) => index),
);
conformance.ok("sound.namespace.channel-same", "Sound.channels", "nt.sound.channels gives the same channel objects each time it is read", sound.channels[0] === nt.sound.channels[0]);

// Section 3.5.6: `nt.sound.kinds` is a frozen record of every kind; parts are ["upper", "lower"] on synth8, "1" to
// "16" on synth7, [] elsewhere; pressure is "none", "channel" or "key and channel".
const kinds = Object.values(sound.kinds);
conformance.ok("sound.namespace.kinds-frozen", "Sound.kinds", "nt.sound.kinds is frozen", Object.isFrozen(sound.kinds));
conformance.equal("sound.kinds.parts-synth8", "KindDescription.parts", "synth8's parts are upper and lower", sound.kinds.synth8.parts, ["upper", "lower"]);
conformance.equal(
  "sound.kinds.parts-synth7",
  "KindDescription.parts",
  'synth7\'s parts are "1" to "16"',
  sound.kinds.synth7.parts,
  Array.from({ length: 16 }, (_, index) => String(index + 1)),
);
conformance.equal(
  "sound.kinds.parts-elsewhere",
  "KindDescription.parts",
  "every kind but synth7 and synth8 has no parts",
  kinds.filter((kind) => kind.kind !== "synth7" && kind.kind !== "synth8" && kind.parts.length > 0).map((kind) => kind.kind),
  [],
);
conformance.equal(
  "sound.kinds.pressure-values",
  "KindDescription.pressure",
  'every kind\'s pressure is "none", "channel" or "key and channel"',
  kinds.filter((kind) => !["none", "channel", "key and channel"].includes(kind.pressure)).map((kind) => [kind.kind, kind.pressure]),
  [],
);
// Section 3.5.6's table: the CS-80 acts on polyphonic key pressure and channel pressure (S80-5, S80-6); the DX7 on
// channel pressure (S7-22). The other kinds' pressure the section does not state, so it is not checked.
conformance.equal("sound.kinds.pressure-synth80", "KindDescription.pressure", "the CS-80 acts on key and channel pressure", sound.kinds.synth80.pressure, "key and channel");
conformance.equal("sound.kinds.pressure-synth7", "KindDescription.pressure", "the DX7 acts on channel pressure", sound.kinds.synth7.pressure, "channel");

// Section 3.5.2: `nt.sound.budget` reads the step's sound commands used and left of SOUND_COMMAND_BUDGET; every message
// is one command, counted at the call; the call that would pass the budget throws RangeError SOUND_COMMAND_BUDGET and
// sends nothing.
const before = sound.budget;
conformance.equal("sound.budget.whole", "Sound.budget,Sound.budget.used,Sound.budget.left", "used and left add up to SOUND_COMMAND_BUDGET", before.used + before.left, SOUND_COMMAND_BUDGET);
const spending = sound.channels[SPENDING_CHANNEL];
spending.gain(SPENDING_GAIN);
const afterOne = sound.budget;
conformance.equal("sound.budget.one-command", "Sound.budget.used,Sound.budget.left,AudioChannel.gain", "a channel's gain is one command: used rises by one and left falls by one", [afterOne.used - before.used, before.left - afterOne.left], [1, 1]);
let spent = 0;
while (sound.budget.left > 0 && spent < SOUND_COMMAND_BUDGET) {
  spending.gain(SPENDING_GAIN);
  spent += 1;
}
const full = sound.budget;
conformance.equal("sound.budget.spent", "Sound.budget.used,Sound.budget.left", "after spending every command left, used is SOUND_COMMAND_BUDGET and left 0", [full.used, full.left], [SOUND_COMMAND_BUDGET, 0]);
conformance.throws("sound.budget.past", "AudioChannel.gain,Sound.budget", "the call that would pass SOUND_COMMAND_BUDGET throws a RangeError naming it", "RangeError", () => spending.gain(SPENDING_GAIN), "SOUND_COMMAND_BUDGET");
conformance.equal("sound.budget.refused-uncounted", "Sound.budget.used", "a refused call is not counted (section 3.5.2)", sound.budget.used, SOUND_COMMAND_BUDGET);
conformance.after(1, "sound.budget.next-step", () => {
  const next = sound.budget;
  conformance.equal("sound.budget.next-step", "Sound.budget.used,Sound.budget.left", "the next step starts with the whole budget left", [next.used, next.left], [0, SOUND_COMMAND_BUDGET]);
});
conformance.finish();
