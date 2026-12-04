# The effect path: how a sound reaches an echo, a reverb or a vocoder, and comes back

**Status.** A design proposal, 4 December 2026, recorded in rdm as DEC-7769, which waits for the owner's ruling. It is TODO-7019 step 5 and DEC-7018 item 5 step 3. It replaces the earlier proposal DEC-7022, keeping that proposal's mixer taps (built on the engine's branch `effect-path`) and changing where the effects run (DEC-7605 moved instrument work out of the sound helper), how they are bounded (REQ-7743), and how a script names them (the script API `nt`, version 2). The three effects that run on this path are designed in `~/devel/synthesizer-reference/echo/design.md` (DEC-7770), `reverb/design.md` (DEC-7771) and `vocoder/design.md` (DEC-7772). The writers' briefs are in `~/devel/synthesizer-reference/provenance/briefs/` (`effect-path.md`, `echo.md`, `reverb.md`, `vocoder.md`). DEVELOPMENT.md section 1 item 6 allows a design document while a design is shaped; at integration its rules become requirements and documentation items, and this document is then deleted.

**What was read.** rdm: DEC-7017, DEC-7018, DEC-7022, DEC-7030, REQ-6936, TODO-6949, DEC-6924 item 10, DEC-6410 item 2, DEC-7605, REQ-6535 version 9, REQ-7743, REQ-7747, TODO-7019. The engine at `livedevelopment` `6c561c03` and its branch `effect-path` at `e7397149` (`crates/neoteletext-audio-mix/src/mixer/taps.rs`, `pulled.rs`, `mixer.rs`); `neoteletext-audio-instruments` (`analog/`, `local.rs`, `lib.rs`); `neoteletext-audio`'s `codec.rs` (and the branch `synth303`, where synth303 takes code 20). The browser at `livedevelopment` `6a07e1b1`: `native/sound/src/audio/local.rs`, `link.rs`, `native/instruments/src/lib.rs`, `native/protocol/src/instruments.rs`. The script API `docs/script-api.md` version 2 (branch `reqresp`, sections 3.5, 10.2, 10.6). This repository's `docs/audio/midi-architecture.md` (MIDI-9, MIDI-78 to MIDI-83).

---

## 1. Terms

| Term | Meaning here |
|---|---|
| Audio channel | One of a view's four channels of the audio profile, 0 to 3 (`neoteletext_audio::CHANNELS`); each is one voice of the view's mixer. |
| Source | Whatever plays on an audio channel: a stored sound (a page's or a sound file's Opus sound), a stream (a live Opus sound, or a script's `SoundStream`), a synthesizer sound played from the server's event blocks, or a local sound (a synthesizer rendered just in time for a page's rules or script). |
| Effect | A local sound of an effect codec (section 4): it makes its samples from the samples of other audio channels. Three are designed: `tapeecho`, `hallreverb` and `bandvocoder`. |
| Tap | What one voice gave the mix over the last pulled block, after its gain and ducking (the engine's `Taps`, `mixer/taps.rs`). |
| Send, input level | How much of one audio channel an effect hears, 0 to 127. |
| Return | The effect's own output, mixed as the voice of its own audio channel. |
| Insert, take | An effect that replaces the direct sound of the channels it names in its take mask, as an insert effect replaces what it processes. |

---

## 2. The model

```
 channel 0: a stream (speech) ────────────┬──────────────────── direct path ──┐
 channel 1: a local synth7                ├──┬───────────────── direct path ──┤
                                          │  │                                 │
                          taps, one block late                                 │
                                          ▼  ▼                                 │
 channel 2: tapeecho     inputs: 0 at 40, 1 at 90 ──► echo ──── return ────────┤
                                                       │                       │
                                          taps ────────┘                       │
                                             ▼                                 ▼
 channel 3: hallreverb   inputs: 1 at 60, 2 at 100 ──► reverb ── return ──► sum ──► master, limiter, device
```

1. **An effect is a voice.** An effect occupies one of the view's four audio channels, as a local sound does, and is started, stopped, faded, ducked and scoped to its page exactly as one. Nothing new is needed for its return: its output is the voice of its channel, mixed at the channel's gain, with the channel's fades and ducking, then the master volume, the mute, the limiter (REQ-6933 where built) and the device. A page's rules read its level as any channel's (RULE-28).
2. **An effect hears the channels numbered below its own.** Each sample of the effect's block is computed from the taps of the channels below it, each scaled by its input level, one pulled block late (at most 128 samples, 2.67 milliseconds). The mixer already holds this rule: `Taps::may_read` yields silence for the reader's own channel and every higher one. A chain is made by numbering: an echo on channel 2 feeding a reverb on channel 3 is "echo into reverb". The rule's reason is the format's, not a limit on authors: a loop between effects would sound one pulled block late at every pass, so its timing would be the host's block length, which differs between hosts (a browser's 128 samples, another port's own), and the profile could then not say what a page sounds like. Ordering by channel number defines it exactly with no loss of what can be built on four channels.
3. **Send and insert are one mechanism.** With an empty take mask, the effect is a send: the sources are heard direct, and the effect's return is added. With channel `n` in the take mask, channel `n`'s direct path is left out of the sum by as much as the effect's gain stands at (built on `effect-path` as `Mixer::direct_levels`), so the effect's own gain ramp crossfades the dry source out and the processed sound in as it starts, and back as it stops. The source still plays and is still in the taps. A vocoder normally takes both its modulator and its carrier; an echo used as an insert takes its source and sets its own mix (section 3).
4. **Every source is a source.** Since every kind of sound plays on an audio channel, every kind can be sent to an effect, with nothing special for any:

| Source | How it is sent | Alignment with others |
|---|---|---|
| A sound file's or a page's stored Opus sound | It plays on channel `n`; an effect above `n` sets its input level for `n` | Sample-aligned with every other voice of the mixer |
| A stream (a live Opus sound; a script's `SoundStream`) | The same | A stream starts behind a stored sound by its buffer (`STREAM_TARGET_MS`, 400 ms), which the author allows for |
| A synthesizer sound from the server's event blocks | The same | Sample-aligned |
| A local sound (a key's note, a script's `nt.synth`) | The same | Sample-aligned; one block of input delay applies to it as to all |
| Another effect | Numbered below the effect that hears it | Each effect in a chain adds one block (2.67 ms) |

Magazine music (DEC-6924) is a source only where it plays on one of the view's audio channels.

5. **No microphone.** A page has no audio input, and none is added: the browser has no capture path, and adding one would bring an operating-system permission, a consent design and a leak (a page's rules can read a channel's level, RULE-28, and report it to the channel, which would send the envelope of the viewer's voice). The vocoder's modulator is therefore another channel's sound: a stream or sound file of speech, a sung or spoken sample, a drum loop, or a synthesizer.

---

## 3. Send levels, the return and the mix: the common controllers

An effect's settings are MIDI control changes (section 4). These controllers are common to every effect family and are defined here; each family's own controllers start at 102 (DEC-7770, DEC-7771, DEC-7772). Every number follows MIDI-78: 20 to 25 are coarse controllers MIDI 1.0 leaves undefined (MIDI 1.0 4.2 Table III), used as single controllers of 128 values, so their fine partners 52 to 57 are never used; 7, 120, 121 and 123 keep MIDI-9's common meaning.

| Controller | Setting | Values and law | At start |
|---|---|---|---|
| 7 | Return level: a gain on the effect's output, before the channel's own gain | MIDI-82's square law and slew | 127 |
| 20, 21, 22, 23 | Input level from audio channel 0, 1, 2, 3 | MIDI-82's square law, `(v × v) ÷ (127 × 127)`, slewed by at most 1/256 of full a sample so that a change does not click (MIDI-83) | 0: an effect hears nothing until told what to hear |
| 24 | Take mask: bit `n` (value 1, 2, 4, 8) takes channel `n`'s direct path | 0 to 15; values above 15 keep their low four bits. Bits for the effect's own or a higher channel are passed over by the mixer (`taps::below`) | 0: a send |
| 25 | Mix: the share of the processed sound in the effect's output, for an insert | `m = v ÷ 127`; dry gain `min(1, 2 (1 − m))`, wet gain `min(1, 2 m)`: both full at 64, so the middle keeps the source's level | 127: wet only, the right value for a send |
| 120 | All sound off: the effect's memory is emptied behind a 5 ms fade of its output | MIDI-9 | |
| 121 | Reset all controllers: as MIDI-9 and RP-015 say, an effect's settings are not reset; only the vocoder's sustain pedal and pitch bend are | MIDI-9 | |
| 123 | All notes off: the vocoder's own carrier releases its notes; the echo and the reverb have no notes | MIDI-9 | |

A level set for the effect's own channel or a higher one is kept and has no effect, since its taps are silence. The mix's dry path is the sum of the channels the effect takes, each at its input level: a send has no dry path (the source is heard directly), so mix only means something with a take mask.

**What a page usually does.**

| Use | Channels | Settings |
|---|---|---|
| Echo on one sound | the sound on 0, `tapeecho` on 1 | 20 at 100; mix 127 |
| A whole page in a hall | sounds on 0 to 2, `hallreverb` on 3 | 20, 21, 22 at about 70 each |
| An echo used as an insert on a stream | stream on 0, `tapeecho` on 1 | 20 at 127, take 1, mix 50 |
| Echo into reverb | sound on 0, `tapeecho` on 1, `hallreverb` on 2 | the echo: 20 at 100; the reverb: 20 at 60, 21 at 90 |
| Vocoder | speech on 0, `bandvocoder` on 1 with its own carrier played by notes | 20 at 127, take 1, modulator channel 0 |
| Vocoder with a synthesizer as carrier | speech on 0, synth on 1, `bandvocoder` on 2 | 20 and 21 at 127, take 3 |

---

## 4. How the audio profile names an effect and its settings

1. **Three new codecs, local only.** Each effect family is a codec of the audio profile, as each synthesizer family is (REQ-6411, DEC-6464), with its codec code also its family code: proposed **22 `tapeecho`, 23 `hallreverb`, 24 `bandvocoder`**, the next three free after synth303's 20 (DEC-7154) and the one the TR-808's emulation is expected to take, 21. If the TR-808 takes another code, the effects take the next three free, in this order; the build that adds them records the codes.
2. **An effect is always a local sound.** An effect's OBJECT carries the local tag (`TAG_LOCAL`, tag 9), one setup block (an event list at tick 0, at most `MAX_LOCAL_SETUP`, 1,005 bytes) and no banks; its rate code is 7 (48,000 Hz). An OBJECT of an effect codec without `TAG_LOCAL`, or with a banks tag, is refused and counted (it has no blocks to play, and no patch to name). It is started by a CONTROL record's play, sent by the server or held in a rule group, as any local sound is (RULE-60).
3. **Settings are control changes.** In the setup block, and afterwards in `LOCAL_MIDI` records (type 28) sent by the server (RULE-114), or by a rule group's `midi` command (DOC-6588, code 1), or by a script's `nt.effect` call (section 5). The vocoder's own carrier is played by note on and note off on its channel. No new record type, no new rule command, no new pipe operation is needed beyond section 6's.
4. **Each family's controller table is its family document**, `docs/audio/tapeecho.md`, `hallreverb.md` and `bandvocoder.md`, written at integration from DEC-7770, DEC-7771 and DEC-7772. The server checks each control change against the family of the sound it is in (MIDI-80).
5. **A receiver without effects** reads the code as reserved, counts it unsupported and starts nothing; since no take mask is then applied, every source is heard dry. No capability bit is spent and no record layout changes, so the profile's version does not rise.
6. **Presets live with the authors' tools**, not in the receiver: the kits, the server and the script API hold named presets ("slapback", "cathedral", "robot") as lists of control values, sent as control changes. The receiver has no program change for effects.
7. **This is an extension of the audio profile** (REQ-7747's sense): three codec codes, the OBJECT rule of item 2, and a receiver-side behaviour that does not exist today (a voice computed from other voices). The owner approved this work by DEC-7018 and the instruction of 4 December 2026 ("ok do all"); everything else on this path reuses what the profile carries already.

---

## 5. The script API: `nt.effect`

**Version 3 of the script API** (a family the engine gains is a new API version, script-api.md section 3.5). A script whose manifest names `api: 2` or lower sees no `nt.effect`. Every member compiles to operations the host boundary already has (script-api.md section 10.2): operation 32, `SYNTH_START`, with an effect's family code, and operation 33, `SYNTH_MIDI`, with status `0xB0` (and `0x90`, `0x80` for the vocoder's notes). It adds no operation, no event and no bound to the boundary; it adds three family names that `SYNTH_START` accepts. The bounds of section 3.5 apply: `MAX_SOUND_OPERATIONS_PER_CALLBACK` and `_PER_SECOND` count each control change sent, and `nt.sound.allowed` gates everything.

| Member | What it does | What it sends |
|---|---|---|
| `nt.effect.start(voice, family, { inputs = {}, take = [], gain = 100, preset, settings = {} })` | Starts an effect on `voice` (0 to `AUDIO_CHANNELS − 1`). `family` is `"tapeecho"`, `"hallreverb"` or `"bandvocoder"`. `inputs` maps a lower channel to its level, 0 to 127. `take` lists lower channels to take. `preset` names one of the family's presets; `settings` (applied after the preset) maps a setting's name to its value in the setting's unit (milliseconds, per cent, hertz, decibels, octaves, a count). A channel not below `voice` in `inputs` or `take` is a `RangeError`, as an unknown name or a value outside the setting's range is | `SYNTH_START (voice, family code, 0, gain)`, then one `SYNTH_MIDI` control change per input level, the take mask, and each setting, at the same tick |
| `nt.effect.set(voice, name, value)` | Changes one setting, in its unit | One or two control changes (a 14-bit setting sends its coarse and fine pair) |
| `nt.effect.input(voice, from, level)` | Sets one input level | Controller 20 + `from` |
| `nt.effect.take(voice, channels)` | Sets the take mask | Controller 24 |
| `nt.effect.clear(voice)` | Empties the effect's memory | Controller 120 |
| `nt.effect.stop(voice)` | Ends the effect | `SYNTH_STOP` (operation 35) |
| `nt.effect.settings(family)` | A frozen array of `{ name, unit, min, max, step, default }` for every setting, from the family's table | Nothing |
| `nt.effect.presets(family)` | A frozen array of preset names | Nothing |
| `nt.synth.noteOn(voice, …)`, `noteOff`, `bend` on a `bandvocoder` voice | Plays the vocoder's own carrier | `SYNTH_MIDI` as today |

**Units, not controller values.** A setting is given in its unit and turned into its controller value by the family's law in the host (REQ-7747: the host may compute). The value is rounded to the nearest the law can carry, and `nt.effect.settings` gives each setting's step, so a script can know what it will get. The law and its inverse are one table per family, generated from the family document and shared by the script host, the kits and the server, so that the three never disagree.

**Example.**

```js
nt.sound.stream(0, "talk.ttau");                                   // speech on channel 0
nt.effect.start(1, "bandvocoder", { inputs: { 0: 127 }, take: [0], preset: "robot" });
nt.effect.start(2, "hallreverb", { inputs: { 1: 80 }, settings: { decay: 2600, predelay: 25 } });
document.addEventListener("keydown", (e) => nt.synth.noteOn(1, 48 + "asdfghjk".indexOf(e.key), 100));
```

---

## 6. Mono or stereo: mono, with stereo-ready kernels

**Decided: the effects are mono on the wire, in the mixer and at the output, as everything is today.**

- **Why.** The owner ruled mono (DEC-6410 item 2, "ok mono."); stereo is the owner's open question (DEC-6924 item 10 (ii), REQ-6934, REQ-6935), and this design does not reopen it. Of the three effects, the echo and the vocoder are mono devices by nature and lose nothing. The reverb loses width but not density, decay or colour: its mono output is a third orthogonal tap pattern of its tank (not left plus right, which would cancel half the lines), so it is as dense as either side.
- **Ready for stereo at no cost.** Each kernel computes, beside its mono output, a left and a right output from the same state when asked (the reverb from two further tap patterns, the echo by placing its heads, the vocoder by alternating bands). Nothing on the wire depends on the number of output channels. If the owner rules stereo, only the instrument link's block (one more channel of samples), the mixer's render and the helper's `OUTPUT_CHANNELS` change.
- **What a listener should judge:** the reverb in mono against the same reverb heard in stereo through the render example, which writes both.

---

## 7. Where it runs: the instrument process

**Decided: the effects run in the instrument process (`neoteletext-instruments`, DEC-7605), fed by the sound helper's mixer, a block at a time, just in time, as local sounds already are.**

1. **The kernels** are a module `effects/` of the engine crate `neoteletext-audio-instruments`, features `tapeecho`, `hallreverb`, `bandvocoder` (and `spring`, section 8 of DEC-7770), each on `analog`: `no_std`, integer, no allocation, every kernel generic over storage its caller hands it. An effect is a `Local` of the instrument process like an instrument, with one more call: it renders a block from its inputs.
2. **The link carries the taps.** The render request for an effect's block (`protocol::instruments::Render`) gains the taps of the lower channels the effect reads: a mask (one byte) and, for each channel named, the newest `samples` tap samples (at most 128, signed 16-bit). The mixer hands them to `Pull::pull` already (`effect-path`); the sound helper copies them into the request it encodes on the stack. The block that comes back (`Block`) gains two bytes: the channels the effect wants to read next time (`reads`) and its take mask (`take`), both masked by the sound helper with `taps::below(voice)` before use. The sound helper therefore never reads a control change: it sends the taps the instrument process asked for in its last block (none for the first block, which is silent), and applies the take mask it was given. At most 3 channels a request: 769 more bytes a request, about 290 kilobytes a second for one effect, on a pipe that already carries every block's samples back.
3. **Why there, and not in the sound helper.** DEC-7605's rule is that the process holding the sound server's socket parses no channel data and runs no instrument; it receives only fixed-format samples and checked voice operations, and a test (`the_sound_helper_links_no_instrument`) keeps it so. An effect's settings arrive as control changes from the channel, and its kernels are the same kind of code as an instrument's. Running effects in the helper would either link the instruments crate into it again or invent a second, pre-parsed settings format for it, and in either case enlarge the attack surface of the one process with the socket. In the instrument process the effect needs nothing that process does not already have, except the taps, which are samples of the same view's own sounds.
4. **Why not in the decoder.** A decoder holds its channel's Opus sounds before the mixer places them, so it knows neither when a sound plays, at what gain, nor how it is ducked; the voices exist as time-aligned samples only in the mixer (DEC-7022 fact 1). A voice modulator could never meet its carrier there.
5. **Latency is unchanged.** The request and the block already cross between the two processes for every local sound (REQ-6535 item 5 includes "the round trip between the two processes"). An effect adds no hop and no buffer: it hears its inputs one pulled block late, as it would anywhere. REQ-6535's bounds concern a key's note and are not affected.
6. **Across channels.** The instrument process is one for the browser, holding every tab's local sounds (`MAX_INSTRUMENTS` = `MAX_TABS` × 4). An effect's request carries only its own view's taps, so one channel's effect never hears another's sounds. A compromised instrument process could see other views' taps, as it can already see their MIDI, and could signal them out through a page's meters (RULE-31), which a page can report. That exposure exists today for MIDI and the taps widen it to sampled sound. **Recommended, for the owner (open question 1):** one instrument process per channel identity, as script hosts are (DEC-7264), which closes both. It is not a condition of this design.
7. **Other hosts.** `neoteletext-script-run` renders through the same link with patient deadlines, so effects work in a rendered file. A tellyboy sink answers `plays_local()` false and plays everything dry. A port with its own mixer runs the kernels in-process, feeding them its mixer's taps.

---

## 8. Integer arithmetic

**Decided: integer, for all three effects, as the engine's rules require (DEVELOPMENT.md section 6).** Floating point would not be better even in the instrument process, for four measured or structural reasons:

1. **No subnormal stalls.** A decaying reverb or echo tail in floating point falls through the subnormal range, where x86 processors take a microcode assist on each operation (on the order of a hundred cycles). The usual cure is setting the processor's flush-to-zero flags, which safe Rust cannot do and the engine forbids unsafe code to do. Integer tails have no such range.
2. **Exact silence.** Products inside a loop round toward zero (Dattorro 1997 Part 1 section 1.3.4, p. 664: magnitude truncation "makes the reverberator output eventually go to absolute zero"), so every decay ends at exact zero, the kernel can tell it is idle exactly, and costs nothing until it hears something again.
3. **The same sound everywhere.** Integer kernels give the same samples on every processor and compiler, so a test compares whole renders bit for bit, and the standalone runner's file is what the browser plays.
4. **Fast enough.** The integer stand-ins of section 9 cost 0.3 to 3.5 per cent of one core of the reference machine per effect. Floating point might be faster still with wide vectors, but no effect is near its budget.

Formats: a tap sample is widened to `i32` with 8 fraction bits (full scale 2^23, inside `analog`'s `LEVEL` 2^24 and `LIMIT` 2^29), gains are Q28, products are 64-bit (`analog::fixed::mul_high` takes them whole on a 64-bit processor), and the crate gains one product that rounds toward zero, used on every path inside a loop.

---

## 9. The processor budget on oldvga

The reference machine is oldvga, an Intel Core i3-4130 (Haswell, 2013, 3.4 GHz, two cores, 3.3 GB of memory). A pulled block is 128 samples at 48,000 Hz: **2,667 microseconds**. On 4 December 2026 a throwaway benchmark of integer stand-ins for each design's inner loop (the same work per sample: the reads, interpolations, filters, matrix, saturator, oscillators and followers each design names; built with the browser's settings, release, default `x86-64` target), run on oldvga and twice for stability, gave:

| Effect, as designed | Measured on oldvga, per block | Share of one core | **Ceiling for the build** |
|---|---|---|---|
| `tapeecho`, four heads, the tape equation, 2× oversampled saturation | 8.2 µs | 0.31 % | 25 µs |
| its spring, 100 dispersive stages | 39.0 µs | 1.46 % | 80 µs |
| `hallreverb`, 16 lines, all modulated | 44.8 µs | 1.68 % | 90 µs |
| `bandvocoder`, 20 bands, its own carrier of 8 voices | 58.9 µs | 2.21 % | 120 µs |
| `bandvocoder`, 32 bands, the same carrier | 93.7 µs | 3.51 % | 190 µs |

The ceiling is about twice the stand-in, for what the stand-in leaves out (control-rate work, the idle check, the block's encoding). The build measures the real kernels on oldvga with the same method and reports them against these ceilings. A view's heaviest case, three effects (a 32-band vocoder, a reverb, an echo with its spring), measured 186 µs, 7 per cent of one core; its ceiling is 380 µs. An idle effect (silent inputs, empty memory) costs a check per block. The benchmark's source is kept in `~/devel/synthesizer-reference/provenance/designs/effects-bench/`.

---

## 10. The bounds, each under REQ-7743

REQ-7743 allows a constraint only for containment, a real resource measured, the protection of someone else, or a format. This design adds these and no others:

| Bound | Value | REQ-7743 item and derivation |
|---|---|---|
| The four audio channels | 4 | Item 4: the audio profile's channels, which effects share with every source |
| Hearing only lower channels | | Item 4: the profile's definition of what a page sounds like (section 2 item 2) |
| `MOST_EFFECT_BYTES`, the instrument process's effect memory | 32 MiB | Item 2, memory: 1 per cent of oldvga's 3,290 MiB, rounded down to a power of two. A start that would pass it is refused and counted, and its sources play dry. Each effect's memory is fixed when it starts, by its family and its setup (the echo's tape length) |
| Each family's memory at start | echo 50,740 bytes (0.5 s of tape) to 1,674,340 bytes (16.5 s), 405,900 at the default 4 s, its spring 20,192 more; reverb 265,080 bytes; vocoder under 8 KiB of inline state | Item 2: derived in each design; the only bound on them is `MOST_EFFECT_BYTES` |
| Work per block | constant per effect for its band count and spring setting | Item 2, processor: section 9's measured ceilings; the existing overrun stop (RULE-62, `LOCAL_OVERRUN_BUFFERS`) is the one processor bound, unchanged |

**Removed by this design, for want of a REQ-7743 reason:** DEC-7022's `MOST_EFFECTS` (2 a view) and `MOST_EFFECT_VIEWS` (8), which counted things rather than measuring the resource; its `MOST_EFFECT_TAIL` (a silence guard that ended every tail after a fixed time), since tails now end at exact zero by arithmetic and an author who freezes a reverb or runs an echo into self-oscillation asked for sound that lasts, as a looped sound does; and its per-family caps `MOST_ECHO_SAMPLES` and `MOST_REVERB_BYTES`, which `MOST_EFFECT_BYTES` replaces. Effects do not count toward `MOST_LOCAL_SOUNDS`: they are bounded by the channels and the measured resources above.

---

## 11. Security

1. **No new parser where the socket is.** The sound helper forwards samples of its own mixer and reads back two masks from a fixed-format block, each masked to the channels below the effect. It never reads a control change.
2. **No new parser at all.** The instrument process reads the setup block and control changes with the existing event-list and MIDI readers. Each setting is a total function of a value 0 to 127 (or a 14-bit pair); there is no length, offset or count in any setting, and the vocoder's band count chooses among six fixed layouts.
3. **Bounded work and memory.** Work per sample does not depend on the input or the settings, except the vocoder's band count and the echo's spring switch, both bounded. Memory is fixed at start, from storage the instrument process allocates and the kernel never grows.
4. **No runaway.** The echo's feedback passes a saturator and its tape stores 16 bits; the reverb's loop gain is at most 1 at every frequency by construction (an orthonormal matrix, all-passes, filters whose gain never exceeds their largest set gain); all arithmetic saturates; then the channel's gain and the limiter.
5. **Containment.** The effects run in the instrument process, confined as a decoder is (DEC-7605). Section 7 item 6 states what a compromised instrument process could see.
6. **Fuzzing.** A new target, `audio_effects`, gives each family arbitrary setup blocks, control changes, notes and taps, and asserts no panic, output in range, and exact silence after silent input once the family's longest decay has passed. `audio_records` gains the new codes; the browser's link fuzzing gains the request's taps and the block's two masks.

---

## 12. What changes in existing records and code

- **DEC-7022** is replaced by this design (DEC-7769 supersedes it, keeping its section 1 and the taps built on `effect-path`).
- **REQ-6936 and TODO-6949** (a reverb and a chorus per source in the sound helper, sends on controllers 91 and 93): to be revised to this path at integration. Controllers 91 and 93 are not free (93 is synth106's and synth60's chorus switch and synth80's coarse pitch, 91 a synth80 patch control), Opus sounds have no MIDI, and every instrument renders one mono sum. Their items on bounds, the limiter and measurement carry over.
- **TODO-6948**'s sends are withdrawn; **REQ-6937** (a tempo in the profile) stays deferred: a script or the server knows its tempo and sets the echo's time.
- **RULE-60** widens to the effect codes; **REQ-6535 item 1**'s family range ("13 to 18") widens likewise.
- **The browser:** `protocol::instruments` (the request's taps, the block's masks, the family range), the sound helper's `Locals` (copying taps, applying the take mask), the instrument process (effects as `Local`s, `MOST_EFFECT_BYTES`).
- **The script API:** version 3, section 3.5 gains `nt.effect`.

---

## 13. Order of work

1. The engine: the codes and the OBJECT rule in `neoteletext-audio`; the `effects/` framework in `neoteletext-audio-instruments` (the common controllers, the input stage, the mix, the idle test, the toward-zero product) with a pass-through test family that is never a codec; render examples.
2. The browser: the link's request and block, the helper, the instrument process, `MOST_EFFECT_BYTES`, the fuzzing.
3. The three kernels, by their writers, in their own worktrees, each on step 1: the echo first, then the reverb, then the vocoder.
4. Integration (TODO-7019 step 8): the family documents, the server's local sound kinds, the kits, `kit-calls.tsv`, the script API's version 3, a demonstration page on the audio channel.

---

## 14. Choices made here, and what a listener should judge

**Low-stakes choices made by this design:** the codes 22 to 24; the controller numbers; the mix law; presets in the tools rather than the receiver; mono with stereo-ready kernels; the instrument process; integer arithmetic; `MOST_EFFECT_BYTES` at 32 MiB; no tail cap; effects not counted as local sounds.

**A listener should judge:** whether the one block of input delay (2.67 ms per effect in a chain) is heard on an insert (it is not expected to be); the mix law's middle (both full); the reverb in mono against stereo.

**Open questions for the owner:**
1. One instrument process per channel identity (section 7 item 6), to close the cross-channel exposure that exists today for MIDI and that effects would widen to sampled sound.
2. Whether stereo (DEC-6924 item 10 (ii)) is wanted now that effects exist; the reverb gains most from it.
