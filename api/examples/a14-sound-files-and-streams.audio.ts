// Sound files and streams, as version 2 made them: a jingle from a loaded file, then a stream from the clock's place.
const file = await nt.sound.load("jingles.ttau");
for (const sound of file.sounds) nt.log(sound.label, sound.kind, sound.duration);
const jingle = file.handle("start");
if (jingle !== undefined) nt.sound.channels[0].play(jingle, { gain: 80 });
const radio = nt.sound.stream(1, "radio.ttau", { paused: true });
radio.addEventListener("loadedmetadata", () => {
  radio.seek(Date.now() % radio.duration);
  radio.play();
});
