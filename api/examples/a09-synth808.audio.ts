/*! nt { "api": 3, "keys": ["d"] } */
// synth808: drums by name on a clock at 118 beats a minute, the first step of each bar accented (S808-4); D lengthens
// BD DECAY by its name.
const clock = nt.sound.clock({ tempo: 118 });
const drums = nt.sound.channels[3].start("synth808");
clock.addEventListener("step", (step) => {
  const hits: synth808Drum[] = ["closed_hi_hat"];
  if (step.position % 8 === 0) hits.push("bass_drum");
  if (step.position % 8 === 4) hits.push("snare_drum");
  drums.hit(hits, { accent: step.position === 0, at: step });
});
clock.start();
nt.addEventListener("keydown", (event) => {
  if (event.key === "d") drums.set("bd_decay", 110);
});
