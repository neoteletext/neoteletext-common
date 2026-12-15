/*! nt { "api": 3, "renderer": "teletext" } */
// A channel's band levels: watch("bands"), ten values 0 to 255, one watch against MAX_WATCHED (script-api.md section 3.5.8; DEC-8300 item 7)
// Ticks: 30

/** Section 10.6: MAX_WATCHED, and SPECTRUM_BANDS, the band levels of one "bands" watch. */
const MAX_WATCHED = 32;
const SPECTRUM_BANDS = 10;
/** RULE-32's scale: 0 to 255. */
const MOST_LEVEL = 255;
/** A note long enough to sound through the two ticks the page waits. */
const NOTE_MS = 500;

const bands = nt.sound.channels[0].watch("bands");
conformance.equal("sound.bands.before", "AudioChannel.watch,WatchedBands.value", "before the first refresh the value is ten zeros", [...bands.value], new Array<number>(SPECTRUM_BANDS).fill(0));
conformance.equal("sound.bands.limits", "Sound.limits", "the card's spectrumBands is SPECTRUM_BANDS", nt.sound.limits.spectrumBands, SPECTRUM_BANDS);
nt.sound.channels[0].start("synth106").note("C3", { length: NOTE_MS });
conformance.after(2, "sound.bands.refreshed", () => {
  const value = bands.value;
  conformance.ok("sound.bands.shape", "WatchedBands.value", "the value is a frozen array of ten whole numbers 0 to 255", Object.isFrozen(value) && value.length === SPECTRUM_BANDS && value.every((level) => Number.isInteger(level) && level >= 0 && level <= MOST_LEVEL), value);
  // One "bands" watch is one place of MAX_WATCHED, however many values it carries.
  const levels: Watched[] = [];
  let refused: unknown = null;
  for (let index = 1; index < MAX_WATCHED; index += 1) {
    try {
      levels.push(nt.sound.channels[index % nt.sound.channels.length]?.watch("level") as Watched);
    } catch (error) {
      refused = error;
      break;
    }
  }
  conformance.equal("sound.bands.one-watch", "AudioChannel.watch", "with a bands watch, MAX_WATCHED − 1 levels are taken", [levels.length, refused === null ? null : String(refused)], [MAX_WATCHED - 1, null]);
  conformance.throws("sound.bands.past", "AudioChannel.watch", "a second bands watch past MAX_WATCHED is a RangeError naming it", "RangeError", () => nt.sound.channels[1].watch("bands"), "MAX_WATCHED");
  for (const level of levels) level.remove();
  bands.remove();
  conformance.returns("sound.bands.remove-frees", "WatchedBands.remove,AudioChannel.watch", "removing it frees its place", () => nt.sound.channels[1].watch("bands").remove());
  nt.sound.channels[0].stop();
  conformance.finish();
});
