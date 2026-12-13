/*! nt { "api": 3, "renderer": "teletext", "stream": true } */
// A stream: its metadata, play, pause, seek, gain, stop, its events and MAX_STREAMS (script-api.md section 3.5.9)
// Ticks: 240

/** Section 10.6: MAX_GAIN. MAX_STREAMS is 1, so a second stream is refused. */
const MAX_GAIN = 100;
/** A gain within 0 to MAX_GAIN that the default does not give. */
const CHOSEN_GAIN = 40;
/** Ticks given to each wait for a stream event. */
const WAIT_TICKS = 60;
/** How far before the stream's end a seek lands, so that it ends within the page's run: a quarter of a second. */
const BEFORE_END_MS = 250;
/** The channel the stream plays on. */
const CHANNEL = 1;

conformance.throws("sound.stream.channel-past", "Sound.stream", "a stream on audio channel 4, past AUDIO_CHANNELS - 1, is a RangeError", "RangeError", () => nt.sound.stream(4, "radio.ttau"));
conformance.throws("sound.stream.gain-past", "Sound.stream", "a stream's gain past MAX_GAIN is a RangeError naming it", "RangeError", () => nt.sound.stream(CHANNEL, "radio.ttau", { gain: MAX_GAIN + 1 }), "MAX_GAIN");
conformance.throws("sound.stream.bad-name", "Sound.stream", "a name that breaks section 12.2's form is a TypeError", "TypeError", () => nt.sound.stream(CHANNEL, "../radio.ttau"));

const heard: string[] = [];
const radio = nt.sound.stream(CHANNEL, "radio.ttau", { paused: true, gain: CHOSEN_GAIN, from: 0 });
for (const type of ["loadedmetadata", "playing", "waiting", "pause", "seeked", "timeupdate", "ended", "error"] as const) {
  radio.addEventListener(type, () => heard.push(type));
}
conformance.equal("sound.stream.opened", "SoundStream.name,SoundStream.paused,SoundStream.ended,SoundStream.gain", "a stream opened paused has its name, is paused, not ended, at its gain", [radio.name, radio.paused, radio.ended, radio.gain], ["radio.ttau", true, false, CHOSEN_GAIN]);
conformance.throws("sound.stream.most", "Sound.stream", "a second stream past MAX_STREAMS is a RangeError naming it", "RangeError", () => nt.sound.stream(2, "talk.ttau"), "MAX_STREAMS");

const waitFor = (type: string, id: string, then: () => void): void => {
  conformance.until(WAIT_TICKS, id, () => heard.includes(type), (held) => {
    conformance.ok(id, "SoundStream.addEventListener", `the stream raised ${type}`, held, heard);
    then();
  });
};

waitFor("loadedmetadata", "sound.stream.event-metadata", () => {
  conformance.ok("sound.stream.duration", "SoundStream.duration,SoundStream.label,SoundStream.buffered", "after loadedmetadata the duration is a positive number of milliseconds, the label text and buffered a number", radio.duration > 0 && typeof radio.label === "string" && typeof radio.buffered === "number" && radio.buffered >= 0, [radio.duration, radio.label, radio.buffered]);
  radio.play();
  conformance.equal("sound.stream.playing", "SoundStream.play,SoundStream.paused", "after play the stream is not paused", radio.paused, false);
  waitFor("playing", "sound.stream.event-playing", () => {
    waitFor("timeupdate", "sound.stream.event-timeupdate", () => {
      conformance.ok("sound.stream.current-time", "SoundStream.currentTime", "while it plays its current time moves on from 0", radio.currentTime > 0, radio.currentTime);
      radio.gain = MAX_GAIN;
      conformance.equal("sound.stream.gain", "SoundStream.gain", "a stream's gain is set and read back", radio.gain, MAX_GAIN);
      conformance.throws("sound.stream.gain-set-past", "SoundStream.gain", "setting a stream's gain past MAX_GAIN is a RangeError naming it", "RangeError", () => {
        radio.gain = MAX_GAIN + 1;
      }, "MAX_GAIN");
      // Section 3.5.5 `stop` on the channel of a playing stream pauses the stream, which keeps its place.
      nt.sound.channels[CHANNEL].stop();
      waitFor("pause", "sound.stream.event-pause", () => {
        conformance.equal("sound.stream.channel-stop-pauses", "AudioChannel.stop,SoundStream.paused", "a channel's stop pauses its stream", radio.paused, true);
        radio.seek(radio.duration - BEFORE_END_MS);
        waitFor("seeked", "sound.stream.event-seeked", () => {
          radio.play();
          waitFor("ended", "sound.stream.event-ended", () => {
            conformance.equal("sound.stream.ended", "SoundStream.ended,SoundStream.seek", "a stream played from near its end ends", radio.ended, true);
            radio.stop();
            conformance.throws("sound.stream.stopped-play", "SoundStream.stop,SoundStream.play", "after stop, play throws InvalidStateError", "InvalidStateError", () => radio.play());
            conformance.throws("sound.stream.stopped-pause", "SoundStream.pause", "after stop, pause throws InvalidStateError", "InvalidStateError", () => radio.pause());
            conformance.throws("sound.stream.stopped-seek", "SoundStream.seek", "after stop, seek throws InvalidStateError", "InvalidStateError", () => radio.seek(0));
            conformance.equal("sound.stream.no-error", "SoundStream.addEventListener", "the stream raised no error", heard.includes("error"), false);
          });
        });
      });
    });
  });
});
conformance.throws("sound.stream.seek-type", "SoundStream.seek", "a seek given as text is a TypeError", "TypeError", () => conformance.call(radio, "seek", "start"));
conformance.finish();
