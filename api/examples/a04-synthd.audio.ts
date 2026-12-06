// synthD: one monophonic voice played legato with glide (controller 65) and the bend wheel at two octaves.
const voyager = nt.sound.channels[0].start("synthd", { controls: [{ controller: 65, value: 127 }] });
voyager.bendRange(24);
const stage = voyager.watch({ value: "envelopeStage" });
nt.addEventListener("keydown", (event) => {
  const key = "zxcvbnm".indexOf(event.key);
  if (key >= 0 && !event.repeat) voyager.noteOn(36 + [0, 2, 4, 5, 7, 9, 11][key]!, 100);
});
nt.addEventListener("keyup", (event) => {
  const key = "zxcvbnm".indexOf(event.key);
  if (key >= 0) voyager.noteOff(36 + [0, 2, 4, 5, 7, 9, 11][key]!);
});
nt.addEventListener("pointermove", (event) => voyager.bend(Math.round((event.x / 960) * 16383)));
nt.addEventListener("tick", () => nt.log(stage.value));
