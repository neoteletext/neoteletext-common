/*! nt { "api": 3, "renderer": "teletext", "sounds": ["jingles.ttau"] } */
// An audio channel: play, gain, stop and its tracked values, at and past their bounds (script-api.md sections 3.5.3, 3.5.5, 3.5.8)
// Ticks: 150

/** Section 10.6: MAX_GAIN, MIN_FADE_MS, MAX_FADE_MS, SCHEDULE_HORIZON_MS, MAX_SOUND_NUMBER, SCRIPT_STREAM_HANDLE. */
const MAX_GAIN = 100;
const MIN_FADE_MS = 5;
const MAX_FADE_MS = 10_000;
const SCHEDULE_HORIZON_MS = 1_000;
const MAX_SOUND_NUMBER = 255;
const SCRIPT_STREAM_HANDLE = 255;
/** Section 10.6: SCRIPT_SOUND_HANDLES, the receiver's handles for loaded sounds, 192 to 254. */
const FIRST_SCRIPT_HANDLE = 192;
const LAST_SCRIPT_HANDLE = 254;
/** Section 3.5.5: `duck`, EN 300 708 Table 19's step, 0 to 6. */
const MOST_DUCK = 6;
/** A gain within range that no default gives, so that the watched gain shows it was taken. */
const CHOSEN_GAIN = 37;
/** jingles.ttau's one sound (api/examples/a14's kept run: "start opus 506"). */
const JINGLE_LABEL = "start";
const JINGLE_MS = 506;
/** Ticks of the 60-tick clock (section 3.2) the jingle lasts, and a margin for its ended report. */
const JINGLE_TICKS = Math.ceil((JINGLE_MS * 60) / 1000);
const ENDED_MARGIN_TICKS = 60;

const [playing, gaining, idle] = [nt.sound.channels[0], nt.sound.channels[1], nt.sound.channels[2]];

// Section 3.5.5 `gain`: 0 to MAX_GAIN; `fade` MIN_FADE_MS to MAX_FADE_MS; `at` 0 to SCHEDULE_HORIZON_MS (3.5.3). A
// value outside its range is a RangeError naming the bound, a wrong type a TypeError (3.5.2).
conformance.returns("sound.channel.gain-zero", "AudioChannel.gain", "a gain of 0 is taken", () => gaining.gain(0));
conformance.returns("sound.channel.gain-most", "AudioChannel.gain", "a gain of MAX_GAIN is taken", () => gaining.gain(MAX_GAIN));
conformance.throws("sound.channel.gain-past", "AudioChannel.gain", "a gain of MAX_GAIN + 1 is a RangeError naming MAX_GAIN", "RangeError", () => gaining.gain(MAX_GAIN + 1), "MAX_GAIN");
conformance.throws("sound.channel.gain-negative", "AudioChannel.gain", "a gain of -1 is a RangeError", "RangeError", () => gaining.gain(-1));
conformance.throws("sound.channel.gain-type", "AudioChannel.gain", "a gain given as text is a TypeError", "TypeError", () => conformance.call(gaining, "gain", "50"));
conformance.returns("sound.channel.fade-least", "AudioChannel.gain,Fade.fade", "a fade of MIN_FADE_MS is taken", () => gaining.gain(MAX_GAIN, { fade: MIN_FADE_MS }));
conformance.returns("sound.channel.fade-most", "AudioChannel.gain,Fade.fade", "a fade of MAX_FADE_MS is taken", () => gaining.gain(MAX_GAIN, { fade: MAX_FADE_MS }));
conformance.throws("sound.channel.fade-below", "AudioChannel.gain,Fade.fade", "a fade of MIN_FADE_MS - 1 is a RangeError naming MIN_FADE_MS", "RangeError", () => gaining.gain(MAX_GAIN, { fade: MIN_FADE_MS - 1 }), "MIN_FADE_MS");
conformance.throws("sound.channel.fade-type", "AudioChannel.gain,Fade.fade", "a fade given as text is a TypeError", "TypeError", () => conformance.call(gaining, "gain", MAX_GAIN, { fade: "5" }));
conformance.returns("sound.channel.at-zero", "AudioChannel.gain,At.at", "at 0 is taken", () => gaining.gain(MAX_GAIN, { at: 0 }));
conformance.returns("sound.channel.at-horizon", "AudioChannel.gain,At.at", "at SCHEDULE_HORIZON_MS is taken", () => gaining.gain(MAX_GAIN, { at: SCHEDULE_HORIZON_MS }));
conformance.returns("sound.channel.at-fraction", "AudioChannel.gain,At.at", "at with a fraction of a millisecond is taken (section 3.5.3)", () => gaining.gain(MAX_GAIN, { at: 12.34 }));
conformance.throws("sound.channel.at-past", "AudioChannel.gain,At.at", "at past SCHEDULE_HORIZON_MS is a RangeError naming it", "RangeError", () => gaining.gain(MAX_GAIN, { at: SCHEDULE_HORIZON_MS + 1 }), "SCHEDULE_HORIZON_MS");
conformance.throws("sound.channel.at-negative", "AudioChannel.gain,At.at", "at -1 is a RangeError naming SCHEDULE_HORIZON_MS", "RangeError", () => gaining.gain(MAX_GAIN, { at: -1 }), "SCHEDULE_HORIZON_MS");
conformance.throws("sound.channel.at-type", "AudioChannel.gain,At.at", "at given as text is a TypeError", "TypeError", () => conformance.call(gaining, "gain", MAX_GAIN, { at: "now" }));

// Section 3.5.5 `watch`: one of RULE-27's values, "playing", "level", "handle", "gain" or "local"; any other is a TypeError.
conformance.throws("sound.channel.watch-unknown", "AudioChannel.watch", "watching a value RULE-27 does not have is a TypeError", "TypeError", () => conformance.call(playing, "watch", "volume"));
// Section 3.5.8: the gain is tracked, "the channel's gain as last commanded" (RULE-27), exact at the next step.
gaining.gain(CHOSEN_GAIN);
const gainWatch = gaining.watch("gain");
// Section 3.5.8: a value reads 0 until it is first refreshed.
conformance.equal("sound.channel.watch-unrefreshed", "Watched.value", "a value watched in this step reads 0 until the next step refreshes it", gainWatch.value, 0);
conformance.after(1, "sound.channel.watch-gain", () => {
  conformance.equal("sound.channel.watch-gain", "AudioChannel.watch,Watched.value", "the watched gain is the gain last commanded, at the next step", gainWatch.value, CHOSEN_GAIN);
});

// Section 3.5.5 `play`: a handle in SCRIPT_SOUND_HANDLES this context does not hold, and SCRIPT_STREAM_HANDLE, are a
// TypeError; a handle is 1 to MAX_SOUND_NUMBER.
conformance.throws("sound.play.stream-handle", "AudioChannel.play", "playing SCRIPT_STREAM_HANDLE is a TypeError", "TypeError", () => idle.play(SCRIPT_STREAM_HANDLE));
conformance.throws("sound.play.past-number", "AudioChannel.play", "playing MAX_SOUND_NUMBER + 1 is a RangeError", "RangeError", () => idle.play(MAX_SOUND_NUMBER + 1));
conformance.throws("sound.play.zero", "AudioChannel.play", "playing handle 0, below 1, is a RangeError", "RangeError", () => idle.play(0));
conformance.throws("sound.play.type", "AudioChannel.play", "a handle given as text is a TypeError", "TypeError", () => conformance.call(idle, "play", "start"));

(async () => {
  try {
    const file = await nt.sound.load("jingles.ttau");
    const handle = file.handle(JINGLE_LABEL);
    if (handle === undefined) {
      conformance.ok("sound.play.jingle-found", "SoundFile.handle", "jingles.ttau holds the sound labelled start", false, file.sounds);
      return;
    }
    const unheld = Array.from({ length: LAST_SCRIPT_HANDLE - FIRST_SCRIPT_HANDLE + 1 }, (_, index) => FIRST_SCRIPT_HANDLE + index).find((one) => one !== handle);
    if (unheld !== undefined) {
      conformance.throws("sound.play.unheld", "AudioChannel.play", "a handle in SCRIPT_SOUND_HANDLES this context does not hold is a TypeError", "TypeError", () => idle.play(unheld));
    }
    // PlayOptions at their bounds (section 3.5.5): gain 0 to MAX_GAIN, fade MIN_FADE_MS to MAX_FADE_MS, duck 0 to 6.
    conformance.throws("sound.play.gain-past", "AudioChannel.play,PlayOptions.gain", "a play's gain past MAX_GAIN is a RangeError naming it", "RangeError", () => idle.play(handle, { gain: MAX_GAIN + 1 }), "MAX_GAIN");
    conformance.throws("sound.play.fade-past", "AudioChannel.play,Fade.fade", "a play's fade past MAX_FADE_MS is a RangeError naming it", "RangeError", () => idle.play(handle, { fade: MAX_FADE_MS + 1 }), "MAX_FADE_MS");
    conformance.throws("sound.play.duck-past", "AudioChannel.play,PlayOptions.duck", "a duck of 7, past Table 19's steps, is a RangeError", "RangeError", () => idle.play(handle, { duck: MOST_DUCK + 1 }));
    conformance.throws("sound.play.duck-negative", "AudioChannel.play,PlayOptions.duck", "a duck of -1 is a RangeError", "RangeError", () => idle.play(handle, { duck: -1 }));
    conformance.throws("sound.play.at-past", "AudioChannel.play,At.at", "a play's at past SCHEDULE_HORIZON_MS is a RangeError naming it", "RangeError", () => idle.play(handle, { at: SCHEDULE_HORIZON_MS + 1 }), "SCHEDULE_HORIZON_MS");
    // Section 3.5.5: a stored sound gives null.
    conformance.returns(
      "sound.play.stored-null",
      "AudioChannel.play,PlayOptions.gain,PlayOptions.duck,PlayOptions.loop,PlayOptions.after,Fade.fade",
      "playing a loaded sampled sound with every option at a bound gives null",
      () => playing.play(handle, { gain: CHOSEN_GAIN, fade: MIN_FADE_MS, duck: MOST_DUCK, loop: false, after: false, at: 0 }),
      (value) => value === null,
    );
    const watching = { playing: playing.watch("playing"), handle: playing.watch("handle"), gain: playing.watch("gain"), local: playing.watch("local") };
    let ended: { channel: number } | null = null;
    nt.sound.addEventListener("ended", (event) => {
      if (event.channel === playing.number) ended = { channel: event.channel };
    });
    conformance.after(1, "sound.channel.watch-playing", () => {
      // RULE-27: playing 1 while any sound plays; handle the sound playing; gain as commanded; local 0 for a stored sound.
      conformance.equal(
        "sound.channel.watch-playing",
        "AudioChannel.watch,Watched.value",
        "at the next step the channel reads playing 1, the jingle's handle, the gain given, local 0",
        [watching.playing.value, watching.handle.value, watching.gain.value, watching.local.value],
        [1, handle, CHOSEN_GAIN, 0],
      );
    });
    conformance.until(JINGLE_TICKS + ENDED_MARGIN_TICKS, "sound.events.ended", () => ended !== null, (held) => {
      // Section 3.5.10: `ended` { channel } when what played on the channel ended by itself.
      conformance.ok("sound.events.ended", "Sound.addEventListener,SoundEventMap.ended,SoundEventMap.ended.channel", "the jingle's end by itself raises ended with its channel", held, ended);
      conformance.equal("sound.channel.watch-ended", "Watched.value", "after the jingle ended the channel reads playing 0 and handle -1 (RULE-27)", [watching.playing.value, watching.handle.value], [0, -1]);
      // Section 3.5.5 `stop`: a play then a stop; playing reads 0 once it is applied.
      playing.play(handle, { loop: true });
      conformance.after(1, "sound.channel.loop", () => {
        conformance.equal("sound.channel.loop-playing", "PlayOptions.loop,Watched.value", "a looped play reads playing 1", watching.playing.value, 1);
        conformance.throws("sound.channel.stop-fade-past", "AudioChannel.stop,Fade.fade", "a stop's fade past MAX_FADE_MS is a RangeError naming it", "RangeError", () => playing.stop({ fade: MAX_FADE_MS + 1 }), "MAX_FADE_MS");
        conformance.throws("sound.channel.stop-at-past", "AudioChannel.stop,At.at", "a stop's at past SCHEDULE_HORIZON_MS is a RangeError naming it", "RangeError", () => playing.stop({ at: SCHEDULE_HORIZON_MS + 1 }), "SCHEDULE_HORIZON_MS");
        conformance.returns("sound.channel.stop", "AudioChannel.stop,Fade.fade", "the channel stops with the least fade", () => playing.stop({ fade: MIN_FADE_MS }));
        conformance.after(2, "sound.channel.stopped", () => {
          conformance.equal("sound.channel.stopped", "AudioChannel.stop,Watched.value", "after the stop the channel reads playing 0", watching.playing.value, 0);
          for (const one of Object.values(watching)) one.remove();
        });
      });
    });
    // Section 3.5.5 `stop`: every device on the channel ends and is no longer live.
    const device = idle.start("synth303");
    idle.stop();
    conformance.equal("sound.channel.stop-ends-devices", "AudioChannel.stop,Device.live", "a channel's stop ends every device on it at once", device.live, false);
  } catch (error) {
    conformance.ok("sound.channel.flow", "-", "the page's checks ran without an uncaught error", false, String(error));
  } finally {
    conformance.finish();
  }
})();
