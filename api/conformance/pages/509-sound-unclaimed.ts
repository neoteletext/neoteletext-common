/*! nt { "api": 3, "renderer": "teletext" } */
// A page that claims no stream and declares no sound file (script-api.md section 3.5.9)
// Ticks: 30

// Section 3.5.9: `nt.sound.stream` needs the manifest's `stream: true`, otherwise TypeError; `load` rejects with
// TypeError for a name the manifest does not declare.
conformance.throws("sound.unclaimed.stream", "Sound.stream", "a stream without the manifest's stream claim is a TypeError", "TypeError", () => nt.sound.stream(0, "radio.ttau"));
conformance.rejects("sound.unclaimed.load", "Sound.load", "a load with no sounds declared in the manifest rejects with a TypeError", "TypeError", () => nt.sound.load("jingles.ttau"));
conformance.finish();
