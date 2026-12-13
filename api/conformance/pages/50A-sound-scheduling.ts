/*! nt { "api": 3, "renderer": "teletext" } */
// Scheduled messages: at, the ordering rules, clear, and the events the mixer may raise (script-api.md sections 3.5.3, 3.5.8, 3.5.10)
// Ticks: 120

/** A time ahead within SCHEDULE_HORIZON_MS (1,000): 400 ms, 24 ticks of the 60-tick clock. */
const AHEAD_MS = 400;
const AHEAD_TICKS = 24;
/** Ticks past the scheduled time before it is looked at: the value is exact from its `at` (section 3.5.8). */
const MARGIN_TICKS = 6;
/** Ticks before the scheduled time at which it is looked at too. */
const EARLY_TICKS = 6;
/** Values within synth303's knobs, 0 to 127, that no start gives (its knobs start at 64). */
const KNOB_START = 64;
const NOW_VALUE = 11;
const LATER_VALUE = 22;
const CLEARED_VALUE = 33;

const kept = nt.sound.channels[0].start("synth303");
const cleared = nt.sound.channels[1].start("synth303");
const keptCutoff = kept.watch("cutoff");
const keptResonance = kept.watch("resonance");
const clearedCutoff = cleared.watch("cutoff");

// Rule 1 of section 3.5.3: a message with no `at` takes effect at the step and does not cancel messages scheduled later.
kept.set("cutoff", LATER_VALUE, { at: AHEAD_MS });
kept.set("cutoff", NOW_VALUE);
// Rule 2: at the same `at`, settings take effect before notes; a setting and a note at one time both land.
kept.set("resonance", LATER_VALUE, { at: AHEAD_MS });
// clear() drops this device's messages scheduled and not yet due.
cleared.set("cutoff", CLEARED_VALUE, { at: AHEAD_MS });
conformance.returns("sound.device.clear", "Device.clear", "clear() is taken", () => cleared.clear());

// Section 3.5.10's events. In this page nothing is refused or degraded: a light page in the runner, which never
// degrades (section 3.5.11). An event that comes must have its declared fields.
const events: { type: string; fields: unknown }[] = [];
nt.sound.addEventListener("refused", (event) => events.push({ type: "refused", fields: { channel: event.channel, device: event.device === null ? null : event.device.kind, reason: event.reason } }));
nt.sound.addEventListener("degraded", (event) => events.push({ type: "degraded", fields: { channel: event.channel, device: event.device === null ? null : event.device.kind, step: event.step } }));
nt.sound.addEventListener("cue", (event) => events.push({ type: "cue", fields: { channel: event.channel, cue: event.cue } }));

conformance.after(1, "sound.schedule.now", () => {
  conformance.equal("sound.schedule.now", "Device.set,At.at,Watched.value", "a setting with no at reads at the next step, and the one scheduled later is not yet in force", [keptCutoff.value, keptResonance.value], [NOW_VALUE, KNOB_START]);
});
conformance.after(AHEAD_TICKS - EARLY_TICKS, "sound.schedule.early", () => {
  conformance.equal("sound.schedule.early", "At.at,Watched.value", "before its at a scheduled setting is not yet in force (section 3.5.8: from its at)", keptCutoff.value, NOW_VALUE);
});
conformance.after(AHEAD_TICKS + MARGIN_TICKS, "sound.schedule.due", () => {
  conformance.equal("sound.schedule.due", "At.at,Watched.value", "after its at the scheduled setting is in force: a later message with no at did not cancel it", [keptCutoff.value, keptResonance.value], [LATER_VALUE, LATER_VALUE]);
  conformance.equal("sound.schedule.cleared", "Device.clear,Watched.value", "a cleared device's scheduled setting never takes effect", clearedCutoff.value, KNOB_START);
  conformance.equal(
    "sound.events.none",
    "Sound.addEventListener,SoundEventMap.refused,SoundEventMap.degraded,SoundEventMap.cue",
    "a light page in which nothing is refused, degraded or cued raises none of those events",
    events,
    [],
  );
  kept.stop();
  cleared.stop();
});
conformance.finish();
