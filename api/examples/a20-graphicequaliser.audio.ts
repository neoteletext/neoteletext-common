/*! nt { "api": 3, "stream": true, "keys": ["b", "v", "f"] } */
// graphicequaliser: an insert on a stream (DEC-8300 item 6; script-api.md section 3.5.7). The stream plays on channel 0;
// the equaliser on channel 1 hears it at full level and takes its direct sound (EFX-4), mix at 127 so only the
// equalised sound is heard. B lifts the bass, V shapes for a voice, F sets it flat. Each band moves one decibel a
// 128-sample block to its new gain, so no change clicks (GEQ-3).
const radio = nt.sound.stream(0, "radio.ttau");
const equaliser = nt.sound.channels[1].start("graphicequaliser", { inputs: { 0: 127 }, take: [0], settings: { mix: 127 } });
const most = nt.sound.limits.equaliserMostDecibels;
nt.addEventListener("keydown", (event) => {
  if (event.repeat) return;
  if (event.key === "b") equaliser.bands({ band_31_5: 6, band_63: most, band_125: 6 });
  if (event.key === "v") equaliser.bands([-most, -6, -3, 0, 2, 4, 4, 2, 0, -3]);
  if (event.key === "f") equaliser.flat();
});
const bass = equaliser.watch("band_63");
radio.addEventListener("timeupdate", () => nt.log(radio.currentTime, bass.value, equaliser.describe("band_63").unit));
