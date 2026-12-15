/*! nt { "api": 3, "renderer": "teletext", "stream": true } */
// A stream's playback rate and decoded peaks: playbackRate, ratechange, peaks and progress (script-api.md section 3.5.9; DEC-8300 items 5 and 7)
// Ticks: 240

/** Section 10.6: the rate's bounds in hundredths and MAX_STREAM_PEAKS. */
const MIN_STREAM_RATE = 50;
const MAX_STREAM_RATE = 200;
const STREAM_RATE_UNIT = 100;
const MAX_STREAM_PEAKS = 4096;
/** RULE-32's scale, and −1 for a share not decoded yet. */
const MOST_LEVEL = 255;
const NOT_DECODED = -1;
/** A rate given with more than hundredths, and what it reads back as. */
const FINE_RATE = 1.234;
const FINE_RATE_READ = 1.23;
const FAST = 1.5;
/** Ticks given to each wait for a stream event, and the peaks drawn. */
const WAIT_TICKS = 60;
const COLUMNS = 64;
const CHANNEL = 1;

const slowest = MIN_STREAM_RATE / STREAM_RATE_UNIT;
const fastest = MAX_STREAM_RATE / STREAM_RATE_UNIT;
conformance.equal("sound.rate.limits", "Sound.limits", "the card gives the rate's bounds and unit", [nt.sound.limits.minStreamRate, nt.sound.limits.maxStreamRate, nt.sound.limits.streamRateUnit], [MIN_STREAM_RATE, MAX_STREAM_RATE, STREAM_RATE_UNIT]);
conformance.throws("sound.rate.open-past", "Sound.stream", "a stream opened faster than MAX_STREAM_RATE is a RangeError naming it", "RangeError", () => nt.sound.stream(CHANNEL, "radio.ttau", { playbackRate: fastest + 1 }), "MAX_STREAM_RATE");

const heard: string[] = [];
const radio = nt.sound.stream(CHANNEL, "radio.ttau", { paused: true, playbackRate: FAST });
for (const type of ["loadedmetadata", "ratechange", "progress", "error"] as const) radio.addEventListener(type, () => heard.push(type));
conformance.equal("sound.rate.open", "Sound.stream,SoundStream.playbackRate", "the open's playbackRate is the stream's", radio.playbackRate, FAST);
conformance.throws("sound.peaks.before-metadata", "SoundStream.peaks", "peaks before loadedmetadata is an InvalidStateError", "InvalidStateError", () => radio.peaks(0, 1, 1));
radio.playbackRate = FINE_RATE;
conformance.equal("sound.rate.hundredths", "SoundStream.playbackRate", "a rate is rounded to hundredths", radio.playbackRate, FINE_RATE_READ);
conformance.throws("sound.rate.below", "SoundStream.playbackRate", "a rate below MIN_STREAM_RATE is a RangeError naming it", "RangeError", () => {
  radio.playbackRate = slowest - 0.1;
}, "MIN_STREAM_RATE");
conformance.throws("sound.rate.past", "SoundStream.playbackRate", "a rate past MAX_STREAM_RATE is a RangeError naming it", "RangeError", () => {
  radio.playbackRate = fastest + 0.1;
}, "MAX_STREAM_RATE");
conformance.throws("sound.rate.not-finite", "SoundStream.playbackRate", "a rate that is not a finite number is a TypeError", "TypeError", () => {
  radio.playbackRate = Number.NaN;
});
radio.playbackRate = fastest;

conformance.until(WAIT_TICKS, "sound.rate.event", () => heard.includes("ratechange") && heard.includes("loadedmetadata"), (held) => {
  conformance.ok("sound.rate.ratechange", "SoundStream.addEventListener", "a rate change raised ratechange", held, heard);
  conformance.throws("sound.peaks.count-past", "SoundStream.peaks", "a count past MAX_STREAM_PEAKS is a RangeError naming it", "RangeError", () => radio.peaks(0, radio.duration, MAX_STREAM_PEAKS + 1), "MAX_STREAM_PEAKS");
  conformance.throws("sound.peaks.count-none", "SoundStream.peaks", "a count of 0 is a RangeError", "RangeError", () => radio.peaks(0, radio.duration, 0));
  conformance.throws("sound.peaks.span-backwards", "SoundStream.peaks", "a span that ends before it starts is a RangeError", "RangeError", () => radio.peaks(radio.duration, 0, 1));
  conformance.throws("sound.peaks.span-past", "SoundStream.peaks", "a span past the duration is a RangeError", "RangeError", () => radio.peaks(0, radio.duration + 1, 1));
  radio.play();
  conformance.until(WAIT_TICKS, "sound.peaks.event", () => heard.includes("progress"), (arrived) => {
    conformance.ok("sound.peaks.progress", "SoundStream.addEventListener", "decoding raised progress", arrived, heard);
    const peaks = radio.peaks(0, radio.duration, COLUMNS);
    conformance.ok("sound.peaks.shape", "SoundStream.peaks", "peaks gives an Int16Array of count values, each −1 or 0 to 255", peaks instanceof Int16Array && peaks.length === COLUMNS && peaks.every((peak) => peak === NOT_DECODED || (peak >= 0 && peak <= MOST_LEVEL)), peaks);
    conformance.ok("sound.peaks.decoded", "SoundStream.peaks", "the start of a playing stream has been decoded", (peaks[0] ?? NOT_DECODED) >= 0, peaks[0]);
    conformance.equal("sound.rate.kept", "SoundStream.playbackRate", "the rate holds while playing", radio.playbackRate, fastest);
    radio.stop();
    conformance.throws("sound.rate.stopped", "SoundStream.playbackRate", "after stop, setting the rate is an InvalidStateError", "InvalidStateError", () => {
      radio.playbackRate = 1;
    });
    conformance.ok("sound.peaks.after-stop", "SoundStream.peaks", "after stop, peaks still answers what was decoded", radio.peaks(0, radio.duration, 1).length === 1, null);
    conformance.equal("sound.rate.no-error", "SoundStream.addEventListener", "the stream raised no error", heard.includes("error"), false);
    conformance.finish();
  });
});
