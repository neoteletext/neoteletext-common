/*! nt { "api": 3, "renderer": "teletext" } */
// Watching: refreshed before every step and the same through it, remove, MAX_WATCHED for metered values alone (script-api.md section 3.5.8)
// Ticks: 30

/** Section 10.6: MAX_WATCHED, the page's metered values (levels, envelopes, voices), the rule table's and the scripts'. */
const MAX_WATCHED = 32;
/** Section 3.5.8: tracked values are bounded by the script's memory, so a page can watch every one of the TR-808's 22
 *  knobs; this many tracked watches is far past MAX_WATCHED and far within any script's memory. */
const MANY_TRACKED = 256;
/** Section 10.6: AUDIO_CHANNELS. */
const AUDIO_CHANNELS = 4;
/** Values within synth303's knobs, 0 to 127, that no start gives (its knobs start at 64). */
const FIRST = 11;
const SECOND = 22;
const THIRD = 33;
/** synth303's knobs start at 64 (api/generated/nt-audio-kinds.json). */
const KNOB_START = 64;

/** An audio channel by a number computed at run time. */
const channelOf = (number: number): AudioChannel => {
  const channel = nt.sound.channels[number];
  if (channel === undefined) throw new RangeError(`no audio channel ${number}`);
  return channel;
};

const bass = nt.sound.channels[0].start("synth303");
bass.set({ cutoff: FIRST, resonance: SECOND, decay: THIRD });
const cutoff = bass.watch("cutoff");
const resonance = bass.watch("resonance");
const decay = bass.watch("decay");

conformance.throws("sound.watch.unknown", "Device.watch", "watching a setting the kind does not have is a TypeError", "TypeError", () => conformance.call(bass, "watch", "no_such_knob"));
conformance.throws("sound.watch.unknown-performance", "Device.watch", "watching a performance value that does not exist is a TypeError", "TypeError", () => conformance.call(bass, "watch", "loudness"));

conformance.after(1, "sound.watch.refreshed", () => {
  // Refreshed before the step, and the same for every callback of the step: reading, adding a watch and removing
  // another change none of the values already refreshed.
  conformance.equal("sound.watch.refreshed", "Device.watch,Watched.value", "three tracked settings read as set at the next step", [cutoff.value, resonance.value, decay.value], [FIRST, SECOND, THIRD]);
  const added = bass.watch("env_mod");
  conformance.equal("sound.watch.same-after-add", "Device.watch,Watched.value", "watching another value in the step leaves the others' values as refreshed", [cutoff.value, resonance.value, decay.value], [FIRST, SECOND, THIRD]);
  cutoff.remove();
  conformance.equal("sound.watch.same-after-remove", "Watched.remove,Watched.value", "removing one watch in the step leaves the others' values as refreshed", [resonance.value, decay.value], [SECOND, THIRD]);
  conformance.equal("sound.watch.removed-keeps", "Watched.remove,Watched.value", "a removed watch keeps the value it last had", cutoff.value, FIRST);
  bass.set("cutoff", SECOND);
  conformance.after(1, "sound.watch.removed-later", () => {
    conformance.equal("sound.watch.removed-frozen", "Watched.remove,Watched.value", "a removed watch does not follow later changes", cutoff.value, FIRST);
    conformance.equal("sound.watch.added-refreshed", "Watched.value", "a watch added in the last step reads its value now", added.value, KNOB_START);
    conformance.returns("sound.watch.remove-twice", "Watched.remove", "removing a removed watch again changes nothing and throws nothing", () => cutoff.remove());
    metered();
  });
});

// MAX_WATCHED: metered values (a channel's level, a device's voices and envelopes) together at most 32; tracked values
// are not counted (DEC-7904 item 14). The page has no rule table, so its scripts' metered values are the whole list.
const metered = (): void => {
  const levels: Watched[] = [];
  let refused: unknown = null;
  for (let index = 0; index < MAX_WATCHED; index += 1) {
    try {
      levels.push(channelOf(index % AUDIO_CHANNELS).watch("level"));
    } catch (error) {
      refused = error;
      break;
    }
  }
  conformance.equal("sound.watch.metered-most", "AudioChannel.watch", "MAX_WATCHED metered values are taken", [levels.length, refused === null ? null : String(refused)], [MAX_WATCHED, null]);
  conformance.throws("sound.watch.metered-past", "AudioChannel.watch", "one metered value past MAX_WATCHED is a RangeError naming it", "RangeError", () => nt.sound.channels[0].watch("level"), "MAX_WATCHED");
  conformance.throws("sound.watch.device-metered-past", "Device.watch", "a device's metered voices past MAX_WATCHED is a RangeError naming it", "RangeError", () => bass.watch("voices"), "MAX_WATCHED");
  conformance.returns("sound.watch.tracked-uncounted", "Device.watch,AudioChannel.watch", "a tracked value is still taken with MAX_WATCHED metered values watched", () => [bass.watch("tuning"), nt.sound.channels[1].watch("gain")]);
  levels.pop()?.remove();
  conformance.returns("sound.watch.remove-frees", "Watched.remove,Device.watch", "removing a metered watch frees its place for another", () => bass.watch("voices"));
  const tracked: Watched[] = [];
  let stopped: unknown = null;
  for (let index = 0; index < MANY_TRACKED; index += 1) {
    try {
      tracked.push(bass.watch("accent_level"));
    } catch (error) {
      stopped = error;
      break;
    }
  }
  conformance.equal("sound.watch.tracked-many", "Device.watch", "256 tracked watches are taken: tracked values are bounded by the script's memory, not by a count", [tracked.length, stopped === null ? null : String(stopped)], [MANY_TRACKED, null]);
};
conformance.finish();
