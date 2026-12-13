/*! nt { "api": 3, "renderer": "teletext" } */
// Starting a device with its options, patches both ways and a setting's units (script-api.md sections 3.5.4, 3.5.5)
// Ticks: 30

/** Section 10.6: MAX_GAIN, MAX_FADE_MS, SCHEDULE_HORIZON_MS. */
const MAX_GAIN = 100;
const MAX_FADE_MS = 10_000;
const SCHEDULE_HORIZON_MS = 1_000;
/** Section 3.5.4: the family's own patch bytes: 8 for synth303, 22 for synth808, 85 for synth80. */
const PATCH_BYTES = { synth303: 8, synth808: 22, synth80: 85 } as const;
/** synth303's table (api/generated/nt-audio-kinds.json): every knob 0 to 127, each starting at 64 but volume, 127. */
const KNOB_GREATEST = 127;
const KNOB_START = 64;
/** Values within the knobs' range that no start gives, so that a watched value shows where it came from. */
const PATCHED = 10;
const SETTLED = 20;
const NAMED = 99;

const channel = nt.sound.channels[0];

// Section 3.5.5 `start`: an unknown kind, an unknown setting and a wrong type are TypeErrors; values past their range
// RangeErrors (3.5.2).
conformance.throws("sound.start.unknown-kind", "AudioChannel.start", "an unknown kind is a TypeError", "TypeError", () => conformance.call(channel, "start", "synth9999"));
conformance.throws("sound.start.gain-past", "AudioChannel.start,StartOptions.gain", "a start's gain past MAX_GAIN is a RangeError naming it", "RangeError", () => channel.start("synth303", { gain: MAX_GAIN + 1 }), "MAX_GAIN");
conformance.throws("sound.start.duck-past", "AudioChannel.start,StartOptions.duck", "a start's duck of 7 is a RangeError", "RangeError", () => channel.start("synth303", { duck: 7 }));
conformance.throws("sound.start.fade-past", "AudioChannel.start,Fade.fade", "a start's fade past MAX_FADE_MS is a RangeError naming it", "RangeError", () => channel.start("synth303", { fade: MAX_FADE_MS + 1 }), "MAX_FADE_MS");
conformance.throws("sound.start.at-past", "AudioChannel.start,At.at", "a start's at past SCHEDULE_HORIZON_MS is a RangeError naming it", "RangeError", () => channel.start("synth303", { at: SCHEDULE_HORIZON_MS + 1 }), "SCHEDULE_HORIZON_MS");
conformance.throws("sound.start.setting-unknown", "AudioChannel.start,StartOptions.settings", "a start setting the kind does not have is a TypeError", "TypeError", () => conformance.call(channel, "start", "synth303", { settings: { no_such_knob: 1 } }));
conformance.throws("sound.start.setting-past", "AudioChannel.start,StartOptions.settings", "a start setting past its greatest is a RangeError", "RangeError", () => channel.start("synth303", { settings: { cutoff: KNOB_GREATEST + 1 } }));
conformance.throws("sound.start.patch-type", "AudioChannel.start,StartOptions.patch", "a patch that is neither bytes nor settings is a TypeError", "TypeError", () => conformance.call(channel, "start", "synth303", { patch: 5 }));

// Section 3.5.5: `patch` and `settings` both go in the setup block, `settings` applied after `patch`; settings left out
// of a named patch stand at the default patch (3.5.4).
const patched = channel.start("synth303", { gain: MAX_GAIN, duck: 0, patch: { cutoff: PATCHED, resonance: PATCHED }, settings: { cutoff: SETTLED } });
const fromBytes = nt.sound.channels[1].start("synth303", { patch: nt.sound.patch.pack("synth303", { env_mod: NAMED }) });
const watched = {
  cutoff: patched.watch("cutoff"),
  resonance: patched.watch("resonance"),
  decay: patched.watch("decay"),
  envMod: fromBytes.watch("env_mod"),
  bytesCutoff: fromBytes.watch("cutoff"),
};

// Section 3.5.4: pack gives the family's own bytes, unpack reads them back to settings through the family's check.
const packed = conformance.returns("sound.patch.pack-length", "PatchTools.pack,Sound.patch", "synth303's packed patch is its family's 8 bytes", () => nt.sound.patch.pack("synth303", { cutoff: PATCHED }), (bytes) => bytes instanceof Uint8Array && bytes.length === PATCH_BYTES.synth303);
conformance.equal("sound.patch.pack-synth808", "PatchTools.pack", "synth808's packed patch is 22 bytes", nt.sound.patch.pack("synth808", {}).length, PATCH_BYTES.synth808);
conformance.equal("sound.patch.pack-synth80", "PatchTools.pack", "synth80's packed patch is 85 bytes", nt.sound.patch.pack("synth80", {}).length, PATCH_BYTES.synth80);
if (packed !== undefined) {
  const unpacked = nt.sound.patch.unpack("synth303", packed);
  conformance.equal(
    "sound.patch.round-trip",
    "PatchTools.pack,PatchTools.unpack",
    "unpacking a packed patch gives the setting packed and every other at its start",
    [unpacked.cutoff, unpacked.resonance, unpacked.decay, unpacked.waveform],
    [PATCHED, KNOB_START, KNOB_START, "sawtooth"],
  );
}
conformance.throws("sound.patch.unpack-type", "PatchTools.unpack", "unpacking a plain array is a TypeError", "TypeError", () => conformance.call(nt.sound.patch, "unpack", "synth303", [0, 0, 0, 0, 0, 0, 0, 0]));
conformance.throws("sound.patch.unpack-short", "PatchTools.unpack", "unpacking bytes that fail the family's own patch check is a TypeError (section 3.5.2)", "TypeError", () => nt.sound.patch.unpack("synth303", new Uint8Array(1)));
conformance.throws("sound.patch.pack-kind", "PatchTools.pack", "packing an unknown kind is a TypeError", "TypeError", () => conformance.call(nt.sound.patch, "pack", "synth9999", {}));
conformance.throws("sound.patch.pack-unknown", "PatchTools.pack", "packing a setting the kind does not have is a TypeError", "TypeError", () => conformance.call(nt.sound.patch, "pack", "synth303", { no_such_knob: 1 }));
conformance.throws("sound.patch.pack-past", "PatchTools.pack", "packing a value past its greatest is a RangeError", "RangeError", () => nt.sound.patch.pack("synth303", { cutoff: KNOB_GREATEST + 1 }));

// Section 3.5.4: toUnit and fromUnit are present only where the instruments' core publishes the law; the law is the
// family document's own, or null.
const transpose = nt.sound.kinds.synth7.settings.find((setting) => setting.name === "transpose");
const toUnit = transpose?.toUnit;
const fromUnit = transpose?.fromUnit;
if (transpose === undefined || toUnit === undefined || fromUnit === undefined) {
  conformance.ok("sound.setting.units-present", "Setting.toUnit,Setting.fromUnit", "synth7's transpose, whose law the table publishes, has toUnit and fromUnit", false, transpose);
} else {
  // S7-31 and the table's law floor((-24 + v × 1) ÷ 1) semitones: 0 is two octaves down, 24 none, 48 two octaves up.
  conformance.equal("sound.setting.to-unit", "Setting.toUnit", "transpose's toUnit gives semitones by the table's law", [toUnit(0), toUnit(24), toUnit(48)], [-24, 0, 24]);
  conformance.equal("sound.setting.from-unit", "Setting.fromUnit", "transpose's fromUnit gives the value whose semitones are nearest", [fromUnit(-24), fromUnit(0), fromUnit(24)], [0, 24, 48]);
  conformance.throws("sound.setting.to-unit-type", "Setting.toUnit", "toUnit of a value given as text is a TypeError", "TypeError", () => conformance.call(transpose, "toUnit", "24"));
}
const step = nt.sound.kinds.synth7.settings.find((setting) => setting.name === "pitch_bend_step");
// The table's law for pitch_bend_step is "off below 1": null for a value that turns the control off.
conformance.equal("sound.setting.to-unit-off", "Setting.toUnit", "toUnit is null for a value that turns the control off", step?.toUnit?.(0), null);
const cutoff = patched.describe("cutoff");
conformance.equal("sound.setting.no-law", "Setting.toUnit,Setting.fromUnit,Device.describe", "a setting with no published law has neither toUnit nor fromUnit", [cutoff.law, typeof cutoff.toUnit, typeof cutoff.fromUnit], [null, "undefined", "undefined"]);
// Section 3.5.4's own example: tapeecho's wow_rate, whose law tapeecho.md TE-3 states as "0.1 Hz × 50^(v ÷ 127)".
const wowRate = nt.sound.kinds.tapeecho.settings.find((setting) => setting.name === "wow_rate");
conformance.equal("sound.setting.law-family-document", "KindDescription.settings", "wow_rate's law is the family document's (section 3.5.4's example; tapeecho.md TE-3)", wowRate?.law, "0.1 Hz × 50^(v ÷ 127)");

// Section 3.5.4 `patch` on a device: the whole panel; settings left out stand at the default patch.
const panel = nt.sound.channels[2].start("synth303");
panel.set("cutoff", PATCHED);
panel.patch({ resonance: NAMED });
const panelWatch = { cutoff: panel.watch("cutoff"), resonance: panel.watch("resonance") };
conformance.throws("sound.device.patch-type", "Device.patch", "a patch given as a number is a TypeError", "TypeError", () => conformance.call(panel, "patch", 5));
conformance.throws("sound.device.patch-at-past", "Device.patch,At.at", "a patch's at past SCHEDULE_HORIZON_MS is a RangeError naming it", "RangeError", () => panel.patch({ resonance: NAMED }, { at: SCHEDULE_HORIZON_MS + 1 }), "SCHEDULE_HORIZON_MS");

conformance.after(1, "sound.start.watched", () => {
  conformance.equal(
    "sound.start.patch-then-settings",
    "StartOptions.patch,StartOptions.settings,StartOptions.gain,StartOptions.duck",
    "a start's settings follow its patch: cutoff from settings, resonance from the patch, decay at its start",
    [watched.cutoff.value, watched.resonance.value, watched.decay.value],
    [SETTLED, PATCHED, KNOB_START],
  );
  conformance.equal("sound.start.patch-bytes", "StartOptions.patch,PatchTools.pack", "a start's patch as the family's bytes sets the setting packed and leaves the others at their start", [watched.envMod.value, watched.bytesCutoff.value], [NAMED, KNOB_START]);
  conformance.equal("sound.device.patch-named", "Device.patch", "a device's named patch sets what it names and puts the rest back at the default patch", [panelWatch.cutoff.value, panelWatch.resonance.value], [KNOB_START, NAMED]);
});
conformance.finish();
