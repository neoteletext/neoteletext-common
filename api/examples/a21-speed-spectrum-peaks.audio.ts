/*! nt { "api": 3, "stream": true, "keys": ["ArrowUp", "ArrowDown"], "tick": 1 } */
// A stream's speed, its band levels and its decoded peaks (DEC-8300 items 5 and 7; script-api.md sections 3.5.8 and
// 3.5.9). Up and down change the speed a tenth at a time within the host's bounds, the pitch kept; the ten octave band
// levels are read every tick for a spectrum's bars; at each `progress` the decoded peaks of the whole stream are read
// for a waveform, −1 marking what is not decoded yet. Every bound comes from `nt.sound.limits`.
const limits = nt.sound.limits;
const slowest = limits.minStreamRate / limits.streamRateUnit;
const fastest = limits.maxStreamRate / limits.streamRateUnit;
const step = 0.1;
const columns = 64;
const talk = nt.sound.stream(0, "talk.ttau", { playbackRate: 1 });
nt.addEventListener("keydown", (event) => {
  if (event.key === "ArrowUp") talk.playbackRate = Math.min(fastest, talk.playbackRate + step);
  if (event.key === "ArrowDown") talk.playbackRate = Math.max(slowest, talk.playbackRate - step);
});
talk.addEventListener("ratechange", () => nt.log("speed", talk.playbackRate));
const bands = nt.sound.channels[0].watch("bands");
nt.addEventListener("tick", () => nt.log(bands.value.length === limits.spectrumBands, bands.value.join(" ")));
talk.addEventListener("progress", () => {
  const peaks = talk.peaks(0, talk.duration, Math.min(columns, limits.maxStreamPeaks));
  const decoded = peaks.filter((peak) => peak >= 0).length;
  nt.log("decoded", decoded, "of", peaks.length);
});
