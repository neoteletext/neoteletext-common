/*! nt { "api": 3, "renderer": "teletext", "sounds": ["jingles.ttau", "synth7-bank.ttau"] } */
// Sound files: load, the sounds a file holds, a local sound's device, handles and release (script-api.md sections 3.5.5, 3.5.9)
// Ticks: 120

/** Section 10.6: SCRIPT_SOUND_HANDLES, the receiver's handles for loaded sounds, 192 to 254. */
const FIRST_SCRIPT_HANDLE = 192;
const LAST_SCRIPT_HANDLE = 254;
/** jingles.ttau's one sound, a sampled sound of 506 ms (api/examples/a14's kept run). */
const JINGLE = { label: "start", kind: "opus", duration: 506, local: false } as const;
/** synth7-bank.ttau's local instrument, played by api/examples/a02: a local sound has duration 0 (section 3.5.9). */
const LOCAL_LABEL = "synth7";

const inScriptHandles = (handle: number): boolean => Number.isInteger(handle) && handle >= FIRST_SCRIPT_HANDLE && handle <= LAST_SCRIPT_HANDLE;

// Section 3.5.9: a name the manifest does not declare rejects with TypeError.
conformance.rejects("sound.load.undeclared", "Sound.load", "loading a name the manifest does not declare rejects with a TypeError", "TypeError", () => nt.sound.load("talk.ttau"));
conformance.rejects("sound.load.bad-name", "Sound.load", "loading a name that breaks section 12.2's form rejects with a TypeError", "TypeError", () => nt.sound.load("../jingles.ttau"));

(async () => {
  try {
    const file = await nt.sound.load("jingles.ttau");
    const again = await nt.sound.load("jingles.ttau");
    conformance.ok("sound.load.same", "Sound.load", "a second load of a name this context holds gives the same SoundFile", file === again);
    conformance.equal("sound.file.name", "SoundFile.name", "the file's name is the name loaded", file.name, "jingles.ttau");
    conformance.ok("sound.file.frozen", "SoundFile.sounds", "the SoundFile and its sounds are frozen", Object.isFrozen(file) && Object.isFrozen(file.sounds) && file.sounds.every((one) => Object.isFrozen(one)));
    const first = file.sounds[0];
    conformance.equal(
      "sound.file.sounds",
      "SoundFile.sounds,LoadedSound.label,LoadedSound.kind,LoadedSound.duration,LoadedSound.local",
      "jingles.ttau holds one sound: start, sampled, 506 ms, not local",
      file.sounds.map((one) => ({ label: one.label, kind: one.kind, duration: one.duration, local: one.local })),
      [JINGLE],
    );
    conformance.ok("sound.file.handle-range", "LoadedSound.handle", "its handle is in SCRIPT_SOUND_HANDLES, 192 to 254", first !== undefined && inScriptHandles(first.handle), first);
    conformance.equal("sound.file.handle-by-label", "SoundFile.handle,LoadedSound.handle", "handle(label) gives the sound's handle", file.handle(JINGLE.label), first?.handle);
    conformance.equal("sound.file.handle-unknown", "SoundFile.handle", "handle of a label the file does not hold is undefined", file.handle("no such label"), undefined);

    const bank = await nt.sound.load("synth7-bank.ttau");
    const local = bank.sounds.find((one) => one.label === LOCAL_LABEL);
    conformance.equal("sound.file.local", "LoadedSound.kind,LoadedSound.local,LoadedSound.duration", "the bank file's local instrument is a synth7, local, with duration 0", local === undefined ? null : [local.kind, local.local, local.duration], ["synth7", true, 0]);
    if (local !== undefined) {
      // Section 3.5.5: a local sound gives its device, typed by its kind.
      const device = conformance.returns("sound.play.local-device", "AudioChannel.play,LoadedSound.local", "playing a local sound gives its device, live, of its kind, on the channel", () => nt.sound.channels[1].play(local.handle), (value) => value !== null && value.kind === "synth7" && value.live && value.channel === nt.sound.channels[1]);
      device?.stop();
    }

    // Section 3.5.9 `release`: frees the handles and makes them stale; a load after it loads again.
    const handle = file.handle(JINGLE.label);
    file.release();
    if (handle !== undefined) {
      conformance.throws("sound.file.released-handle", "SoundFile.release,AudioChannel.play", "a released file's handle is one this context no longer holds: a TypeError", "TypeError", () => nt.sound.channels[2].play(handle));
    }
    const reloaded = await nt.sound.load("jingles.ttau");
    conformance.ok("sound.file.reload", "SoundFile.release,Sound.load", "a load after release loads again: a new SoundFile", reloaded !== file && reloaded.name === file.name, reloaded.sounds);
    reloaded.release();
    bank.release();
  } catch (error) {
    conformance.ok("sound.file.flow", "-", "the page's loads and checks ran without an uncaught error", false, String(error));
  } finally {
    conformance.finish();
  }
})();
