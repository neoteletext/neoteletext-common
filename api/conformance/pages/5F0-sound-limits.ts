/*! nt { "api": 3, "renderer": "teletext", "stream": true } */
// Sound: every SoundLimits entry a script reaches, used at its bound and one past it, and the options a stream opens with (script-api.md sections 3.5.9 and 3.5.15; DEC-8112 item 3)
// Ticks: 240
// Each bound is the limits card's (api/limits/nt-audio.limits.json) as a named constant, checked against what
// nt.sound.limits reports. Five entries are not here, as no script can reach them: streamRateUnit (the unit a rate is
// held in, not a bound), spectrumBands (how many values a "bands" watch gives; a script passes no count),
// streamPeakMs, streamPeakSpans and streamPeaksPerReport (how the host gathers a stream's peaks, which a script never
// sees); the card marks them informative with that reason (DEC-8343).

// ---- The bounds, from the card and section 10.6.
/** `audioChannels`: the mixer's channels, 0 to 3 (RULE-27). */
const AUDIO_CHANNELS = 4;
/** `maxGain`: a gain is 0 to 100 (RULE-27). */
const MAX_GAIN = 100;
/** `maxWatched`: the metered watches of one page; this page has no rule table, so all are the script's (RULE-33). */
const MAX_WATCHED = 32;
/** `minStreamRate`, `maxStreamRate` and `streamRateUnit`: a rate is 0.5 to 2.0, held in hundredths (DEC-8301 item 1). */
const MIN_STREAM_RATE = 50;
const MAX_STREAM_RATE = 200;
const STREAM_RATE_UNIT = 100;
/** `equaliserBands` and `equaliserMostDecibels`: ten bands, each −12 to +12 whole decibels (GEQ-3). */
const EQUALISER_BANDS = 10;
const EQUALISER_MOST_DECIBELS = 12;
/** `maxStreamPeaks`: the most values one peaks call answers (DEC-8301 item 4). */
const MAX_STREAM_PEAKS = 4096;

// ---- What the page does with them.
/** The equaliser's channel: above channel 0, which it hears and takes as an insert (EFX-2, EFX-4). */
const EFFECT_CHANNEL = 1;
/** Where the stream opens, in milliseconds of the file, and at what gain: neither is the default (0, MAX_GAIN). */
const FROM_MS = 500;
const OPEN_GAIN = 40;
/** Ticks given to each wait for a stream event. */
const WAIT_TICKS = 60;

const limits = nt.sound.limits;
conformance.equal("sound.limit.card", "Sound.limits", "the card gives the bounds this page uses", [limits.audioChannels, limits.maxGain, limits.maxWatched, limits.minStreamRate, limits.maxStreamRate, limits.streamRateUnit, limits.equaliserBands, limits.equaliserMostDecibels, limits.maxStreamPeaks], [AUDIO_CHANNELS, MAX_GAIN, MAX_WATCHED, MIN_STREAM_RATE, MAX_STREAM_RATE, STREAM_RATE_UNIT, EQUALISER_BANDS, EQUALISER_MOST_DECIBELS, MAX_STREAM_PEAKS]);

// ---- maxGain on a channel.
const gaining = nt.sound.channels[0];
conformance.returns("sound.limit.maxGain.at-limit", "SoundLimits.maxGain,AudioChannel.gain", "a channel's gain of MAX_GAIN is taken", () => gaining.gain(MAX_GAIN));
conformance.throws("sound.limit.maxGain.past-limit", "SoundLimits.maxGain,AudioChannel.gain", "a channel's gain of MAX_GAIN + 1 is a RangeError naming MAX_GAIN", "RangeError", () => gaining.gain(MAX_GAIN + 1), "MAX_GAIN");

// ---- maxWatched: every place taken, then one more.
const watches: Watched[] = [];
let refused: unknown = null;
for (let index = 0; index < MAX_WATCHED; index += 1) {
  const channel = nt.sound.channels[index % AUDIO_CHANNELS];
  if (channel === undefined) break;
  try {
    watches.push(channel.watch("level"));
  } catch (error) {
    refused = error;
    break;
  }
}
conformance.equal("sound.limit.maxWatched.at-limit", "SoundLimits.maxWatched,AudioChannel.watch", "MAX_WATCHED watches are taken", [watches.length, refused === null ? null : String(refused)], [MAX_WATCHED, null]);
conformance.throws("sound.limit.maxWatched.past-limit", "SoundLimits.maxWatched,AudioChannel.watch", "one watch past MAX_WATCHED is a RangeError naming it", "RangeError", () => nt.sound.channels[0].watch("level"), "MAX_WATCHED");
for (const watch of watches) watch.remove();

// ---- equaliserBands and equaliserMostDecibels on the graphic equaliser.
const equaliser = nt.sound.channels[EFFECT_CHANNEL].start("graphicequaliser", { inputs: { 0: 127 }, take: [0] });
const extremes = Array.from({ length: EQUALISER_BANDS }, (_, band) => (band % 2 === 0 ? EQUALISER_MOST_DECIBELS : -EQUALISER_MOST_DECIBELS));
conformance.returns("sound.limit.equaliserBands.at-limit", "SoundLimits.equaliserBands,graphicequaliser.bands", "bands() of EQUALISER_BANDS gains is taken", () => equaliser.bands(new Array<number>(EQUALISER_BANDS).fill(0)));
conformance.throws("sound.limit.equaliserBands.past-limit", "SoundLimits.equaliserBands,graphicequaliser.bands", "bands() of EQUALISER_BANDS + 1 gains is a RangeError", "RangeError", () => equaliser.bands(new Array<number>(EQUALISER_BANDS + 1).fill(0)));
conformance.returns("sound.limit.equaliserMostDecibels.at-limit", "SoundLimits.equaliserMostDecibels,graphicequaliser.bands", "bands at +EQUALISER_MOST_DECIBELS and −EQUALISER_MOST_DECIBELS are taken", () => equaliser.bands(extremes));
conformance.throws("sound.limit.equaliserMostDecibels.past-limit", "SoundLimits.equaliserMostDecibels,graphicequaliser.bands", "a band at EQUALISER_MOST_DECIBELS + 1 is a RangeError", "RangeError", () => equaliser.bands(extremes.map((gain, band) => (band === 0 ? EQUALISER_MOST_DECIBELS + 1 : gain))));
nt.sound.channels[EFFECT_CHANNEL].stop();

// ---- audioChannels, and a stream opened with every option: on the last channel, part way in, quieter, paused, slowest.
const slowest = MIN_STREAM_RATE / STREAM_RATE_UNIT;
const fastest = MAX_STREAM_RATE / STREAM_RATE_UNIT;
conformance.throws("sound.limit.audioChannels.past-limit", "SoundLimits.audioChannels,Sound.stream", "a stream on channel AUDIO_CHANNELS is a RangeError", "RangeError", () => nt.sound.stream(AUDIO_CHANNELS, "radio.ttau"));
const radio = conformance.returns("sound.limit.audioChannels.at-limit", "SoundLimits.audioChannels,Sound.stream", "a stream on channel AUDIO_CHANNELS − 1 is taken", () => nt.sound.stream(AUDIO_CHANNELS - 1, "radio.ttau", { from: FROM_MS, gain: OPEN_GAIN, paused: true, playbackRate: slowest }));
if (radio === undefined) {
  conformance.finish();
} else {
  let loaded = false;
  radio.addEventListener("loadedmetadata", () => {
    loaded = true;
  });
  conformance.equal("sound.limit.options", "StreamOptions.gain,StreamOptions.paused,StreamOptions.playbackRate,SoundStream.gain,SoundStream.paused,SoundStream.playbackRate", "the stream has the gain, the pause and the rate it was opened with", [radio.gain, radio.paused, radio.playbackRate], [OPEN_GAIN, true, slowest]);
  conformance.until(WAIT_TICKS, "sound.limit.metadata", () => loaded, (held) => {
    conformance.ok("sound.limit.loaded", "SoundStream.addEventListener", "the stream's metadata arrived", held, null);
    conformance.equal("sound.limit.from", "StreamOptions.from,SoundStream.currentTime", "a paused stream opened from FROM_MS stands there", radio.currentTime, FROM_MS);
    // ---- minStreamRate and maxStreamRate, set on the open stream.
    conformance.returns("sound.limit.minStreamRate.at-limit", "SoundLimits.minStreamRate,SoundStream.playbackRate", "a rate of MIN_STREAM_RATE hundredths is taken", () => {
      radio.playbackRate = slowest;
      return radio.playbackRate;
    }, (rate) => rate === slowest);
    conformance.throws("sound.limit.minStreamRate.past-limit", "SoundLimits.minStreamRate,SoundStream.playbackRate", "a rate one hundredth below MIN_STREAM_RATE is a RangeError naming it", "RangeError", () => {
      radio.playbackRate = (MIN_STREAM_RATE - 1) / STREAM_RATE_UNIT;
    }, "MIN_STREAM_RATE");
    conformance.returns("sound.limit.maxStreamRate.at-limit", "SoundLimits.maxStreamRate,SoundStream.playbackRate", "a rate of MAX_STREAM_RATE hundredths is taken", () => {
      radio.playbackRate = fastest;
      return radio.playbackRate;
    }, (rate) => rate === fastest);
    conformance.throws("sound.limit.maxStreamRate.past-limit", "SoundLimits.maxStreamRate,SoundStream.playbackRate", "a rate one hundredth past MAX_STREAM_RATE is a RangeError naming it", "RangeError", () => {
      radio.playbackRate = (MAX_STREAM_RATE + 1) / STREAM_RATE_UNIT;
    }, "MAX_STREAM_RATE");
    // ---- maxStreamPeaks.
    conformance.returns("sound.limit.maxStreamPeaks.at-limit", "SoundLimits.maxStreamPeaks,SoundStream.peaks", "peaks of MAX_STREAM_PEAKS shares gives that many values", () => radio.peaks(0, radio.duration, MAX_STREAM_PEAKS), (peaks) => peaks.length === MAX_STREAM_PEAKS);
    conformance.throws("sound.limit.maxStreamPeaks.past-limit", "SoundLimits.maxStreamPeaks,SoundStream.peaks", "peaks of MAX_STREAM_PEAKS + 1 shares is a RangeError naming it", "RangeError", () => radio.peaks(0, radio.duration, MAX_STREAM_PEAKS + 1), "MAX_STREAM_PEAKS");
    radio.stop();
    conformance.finish();
  });
}
