// hallreverb: an insert on a loaded sampled sound: channel 0 taken (EFX-4), mix at 64 so dry and wet are both full.
const file = await nt.sound.load("voice.ttau");
const handle = file.handle("hello");
const hall = nt.sound.channels[2].start("hallreverb", { inputs: { 0: 127 }, take: [0], settings: { decay: 90, mix: 64 } });
if (handle !== undefined) nt.sound.channels[0].play(handle, { loop: true });
const decay = hall.watch({ value: "field", field: "decay" });
nt.addEventListener("tick", () => nt.log(decay.value));
