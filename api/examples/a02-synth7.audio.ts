// synth7: a loaded 32-voice bank, sixteen parts; part 2 (MIDI channel 2) plays a bass under part 1's chord.
const file = await nt.sound.load("synth7-bank.ttau");
const handle = file.handle("synth7");
const played = handle === undefined ? null : nt.sound.channels[0].play(handle);
if (played?.kind === "synth7") {
  played.program(10, { channel: 1 }); // the bank's eleventh voice on part 1
  played.program(3, { channel: 2 });
  for (const key of [60, 64, 67]) played.note(key, { velocity: 90, ticks: 120, channel: 1 });
  played.note(36, { velocity: 110, ticks: 120, channel: 2 });
}
