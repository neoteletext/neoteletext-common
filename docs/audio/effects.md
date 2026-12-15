# The effect path: how a sound reaches an echo, a reverb or a vocoder, and comes back

**Purpose.** This document specifies what every effect of the audio profile shares: how a sound on one audio channel reaches an effect on another and comes back, how the profile names an effect and its settings, the controllers every effect takes, what an effect costs and how it is bounded, and what a page's rules read of it. Each effect's own controllers are its family document: `tapeecho.md` (the tape echo), `hallreverb.md` (the hall reverb), `bandvocoder.md` (the channel vocoder) and `graphicequaliser.md` (the ten-band graphic equaliser, DEC-8300 item 6), in this folder. It is the basis for implementing effects in a receiver.

**Status.** The design was proposed on 4 December 2026 as DEC-7769 and decided on 6 December 2026 under the owner's rule DEC-7854, with DEC-7773's answers (mono kept, one instrument process per channel identity, the writers on Opus, patent searches first). It replaced the earlier proposal DEC-7022, keeping that proposal's mixer taps. This document was rewritten on 5 December 2026, at the effects' integration (TODO-7019 step 8), from the design into numbered requirements (EFX-n) stating what the engine's branch `effects` builds, each naming the tests that hold it; the design's reasons and alternatives stay in DEC-7769. The engine's side is built. *Amended on 13 December 2026:* so is the browser's, on its integration branch `integrate-2026-12-06b` (not yet on its main line): the instrument process runs effects with their taps and masks and holds their memory to `MOST_EFFECT_BYTES` (`native/instruments/src/lib.rs`; its tests `an_effect_hears_the_taps_it_is_given_and_answers_its_masks` and `effect_memory_is_held_to_its_bound` in `native/instruments/tests/serve.rs`), the sound helper mixes them (`native/sound/src/audio/local.rs` and `link.rs`), and a page's script starts one with `nt.sound.channels[n].start(kind, options)` (`native/script/src/sound.js`), as the runner's audio examples `a10.js` to `a13.js` do (TODO-7796, TODO-7831).

**Sources.** rdm: DEC-7769, DEC-7773, DEC-7022, DEC-7605, REQ-6535, REQ-7743, REQ-7747, TODO-7019, TODO-7796, TODO-7797. The engine at its branch `effects`: `crates/neoteletext-audio-mix/src/mixer/taps.rs` (the taps and the take mask), `crates/neoteletext-audio-instruments/src/effects/` (the framework, the common controllers, the families and their kernels), `crates/neoteletext-audio/src/codec.rs` and `record.rs` (the codecs and the OBJECT rule). This folder's `midi-architecture.md`, cited as MIDI-n; `page-rules.md`, cited as RULE-n.

---

## 1. Terms

| Term | Meaning here |
|---|---|
| Audio channel | One of a view's four channels of the audio profile, 0 to 3 (`neoteletext_audio::CHANNELS`); each is one voice of the view's mixer. |
| Source | Whatever plays on an audio channel: a stored sound (a page's or a sound file's Opus sound), a stream, a synthesizer sound played from the server's event blocks, or a local sound. |
| Effect | A local sound of an effect codec (EFX-6): it makes its samples from the samples of the audio channels below its own. The families are `tapeecho`, `hallreverb`, `bandvocoder` and `graphicequaliser`. |
| Tap | What one voice gave the mix over the last pulled block, after its gain and ducking (the engine's `Taps`). |
| Input level | How much of one audio channel an effect hears, 0 to 127 (controllers 20 to 23). |
| Return | The effect's own output, mixed as the voice of its own audio channel. |
| Take | An effect that names a channel in its take mask replaces that channel's direct sound, as an insert effect does. |

## 2. Requirements

**EFX-1. An effect is a voice.** An effect MUST occupy one of the view's four audio channels, as a local sound does, and be started, stopped, faded, ducked and scoped to its page exactly as one (RULE-60). Its output is the voice of its channel: the channel's gain, fades and ducking, then the master volume, the mute, the limiter and the device.
- Tests: the audio crate's `effects.rs` `a_play_of_an_effect_starts_it_as_a_local_sound`, `an_effect_is_refused_as_any_local_sound`; the instruments crate's `effects_path.rs` `an_effect_as_a_local_sound`.

**EFX-2. An effect hears the channels numbered below its own.** Each sample of an effect's block MUST be computed from the taps of the channels below its own, each at its input level, one pulled block late (at most 128 samples, 2.67 milliseconds); its own channel and every higher one are silence to it. A chain is made by numbering (an echo on channel 2 feeding a reverb on 3). A page has no audio input: no microphone is added, so a vocoder's modulator is another channel's sound.
- Tests: the mixer's `effect_path.rs` (`a_pulled_voice_reads_exactly_the_voices_below_its_own`, `a_pulled_voice_reads_a_lower_pulled_voice_and_not_a_higher_one`, `taps_are_read_oldest_first_and_end_just_before_the_block`, `a_copying_effect_is_heard_at_most_a_block_and_the_look_ahead_late`, `a_tap_holds_the_voice_after_its_gain_and_its_ducking`); the instruments crate's `effects_path.rs` `the_pass_through_gives_its_input_exactly_after_its_delay`, `taps_are_aligned_at_their_end`.

**EFX-3. The common controllers.** Every effect MUST take these, on every MIDI channel; each family's own start at 102:

| Controller | Setting | Law | At the start |
|---|---|---|---|
| 7 | Return level | MIDI-82's square law and slew | 127 |
| 20 to 23 | Input level from audio channel 0 to 3 | MIDI-82's square law, slewed by at most one 256th of full a sample once a sample has been rendered; a level given in the setup stands at once | 0 |
| 24 | Take mask: bit `n` takes channel `n`'s direct path | 0 to 15; a value above 15 keeps its low four bits; bits for the effect's own or a higher channel are passed over by the mixer | 0 |
| 25 | Mix: `m = v ÷ 127`, dry gain `min(1, 2 (1 − m))`, wet gain `min(1, 2 m)` | slewed as 7 is | 127 |
| 120 | All sound off: the effect's memory is emptied behind a 5 ms fade of its output, then it fades back in | MIDI-9 | |
| 121 | Reset all controllers: no effect setting is reset (MIDI-9, RP-015); only the vocoder's sustain pedal and pitch bend | MIDI-9 | |
| 123 to 127 | All notes off: the vocoder's own carrier releases its notes | MIDI-9 | |

A value above 127 and controller 122 are passed over. A level set for the effect's own channel or a higher one is kept and has no effect.
- Tests: `effects_path.rs` `the_common_settings_at_start`, `levels_follow_the_square_law_and_stand_at_once_before_the_first_sample`, `levels_slew_once_a_sample_has_been_rendered`, `the_take_mask_keeps_the_low_four_bits`, `the_mix_law_at_its_points`, `values_above_127_local_control_and_reset_change_no_setting`, `which_messages_reach_the_kernel`, `all_sound_off_fades_out_empties_and_fades_back_in`, `all_sound_off_empties_the_kernels_memory`; `effects_arithmetic.rs` `a_gain_set_where_it_stands_reads_back`, `from_nothing_a_gain_reaches_its_target_within_256_samples`.

**EFX-4. Send and insert are one mechanism.** With an empty take mask an effect MUST be a send: the sources are heard direct and its return added. With channel `n` in its take mask, channel `n`'s direct path MUST be left out of the sum by as much as the effect's own gain stands at, so that its gain ramp crossfades the dry source out and the processed sound in, and back when it stops; the source still plays and is still in the taps. Of two effects taking one channel, the stronger sets the dry level.
- Tests: the mixer's `effect_path.rs` (`a_full_take_removes_the_direct_path_and_leaves_the_wet`, `a_partial_take_leaves_the_rest_of_the_direct_path_and_follows_the_gain`, `the_take_crossfades_on_the_takers_own_gain_ramp`, `of_two_takers_of_one_voice_the_stronger_sets_the_dry_level`, `with_every_take_mask_empty_the_mix_is_the_sum_of_the_voices_bit_for_bit`); `effects_path.rs` `reads_and_take`.

**EFX-5. The dry path.** The mix's dry path MUST be the sum of the channels the effect takes, each at its input level; a send has no dry path.
- Tests: `effects_path.rs` `at_mix_0_the_output_is_the_taken_input`.

**EFX-6. Four codecs, local only.** Each effect family MUST be a codec of the audio profile whose code is its family code: 22 `tapeecho`, 23 `hallreverb`, 24 `bandvocoder`, 25 `graphicequaliser` (MIDI-107; code 25 by DEC-8300 item 6 and DEC-8301). An effect's OBJECT MUST carry the local tag (`TAG_LOCAL`, tag 9), one setup block (an event list at tick 0, at most 1,005 bytes), no banks tag and rate code 7 (48,000 Hz); an OBJECT of an effect codec without the local tag, with a banks tag, with another number of blocks or another rate MUST be refused and counted among records refused. An effect is started by a `CONTROL` record's play, sent by the server or held in a rule group, as any local sound is; the refusals for no page, a loop and `after_current` apply to it too, and it ends with its page.
- Tests: the wire vectors' rows `tapeecho_local`, `hallreverb_local`, `bandvocoder_local` and `graphicequaliser_local` (`effect_wire_vectors.rs`); the audio crate's `effects.rs` `the_effect_codecs`, `an_effects_object_is_a_local_sound`, `an_effects_object_that_is_no_local_sound_is_refused_and_counted`, `a_play_of_an_effect_starts_it_as_a_local_sound`, `an_effect_is_refused_as_any_local_sound`, `the_encoder_writes_an_effect_only_as_a_local_sound_without_banks`; the CLI's `sound_files.rs` `an_effect_of_each_family_packs_as_a_local_sound_with_no_bank`.

**EFX-7. A receiver without effects.** A receiver built without an effect's feature MUST read its code as reserved, start nothing, and so take no source's direct sound: every source is heard dry. No capability bit, record layout or profile version changes.
- Tests: the audio crate's `effects.rs` `the_effect_codecs` (each code read only with its feature); the record test `a_reserved_codec_is_read_and_left_for_the_receiver_to_ignore` (25, the first code no codec has).

**EFX-8. Settings are control changes.** An effect's settings MUST be control changes: in its setup block, then in `LOCAL_MIDI` records sent by the server or a rule group's `midi` command, or by a script. The vocoder's own carrier is played by note on and note off. An effect has no program change; presets live in the authors' tools as lists of control values.
- Tests: `effects_path.rs` `which_messages_reach_the_kernel`; the families' own tests.

**EFX-9. No count of instruments.** An effect MUST NOT be refused for the number of instruments or effects already playing: there is no such count. *Rewritten on 13 December 2026:* the count of two local sounds a view this item once named was withdrawn by DEC-7904 item 14, with its test. An effect is charged its measured render cost, as every local device is (the engine's `profile::local_charge`: hallreverb 857,889, tapeecho 734,994 and bandvocoder 1,596,907 instructions a block of 128 samples), which a desktop uses to share the audio thread fairly and a port with no clock uses to refuse a start past its `ReceiverLimits::local_capacity`; and it is bounded by its memory (EFX-10).
- Tests: the audio crate's `effects.rs` `an_effect_is_refused_as_any_local_sound` (an effect is refused only for what refuses any local sound).

**EFX-10. Memory.** Each effect's memory MUST be fixed when it starts, by its family and its setup (the echo's tape length), as cells of 16 bits and words of 32 bits the receiver hands it; storage of any other size, one cell or word more or fewer, MUST be refused. The receiver bounds the memory of all its effects together by `MOST_EFFECT_BYTES`, 32 MiB (REQ-7743 item 2: 1 per cent of the reference machine's 3,290 MiB, rounded down to a power of two); a start that would pass it is refused and its sources play dry. A size that would overflow is no size (`Storage::bytes` gives none).
- Tests: `effects_path.rs` `the_pass_throughs_storage`, `storage_of_any_other_size_is_refused`, `storage_bytes_never_wrap_and_the_bound_is_32_mebibytes`; each family's storage tests.

**EFX-11. Integer arithmetic, exact silence and idle.** Effects MUST compute in integers: samples with 8 fraction bits, gains Q28, every product inside a loop rounding toward zero, so that every decay ends at exact zero. An effect whose inputs are silent and whose memory is empty is idle: its output is exactly zero and it costs a check per block, the same samples as the full path gives. An effect is rendered in pulled blocks of 128 samples on one grid counted from its start, and controller 120 empties its memory at the end of the block on that grid in which its fade reached its foot, so the same taps give the same samples however a host cuts its renders; a host gives whole pulled blocks (REQ-6535 item 2). The pass-through and the vocoder give the same samples for every cut down to one sample; the tape echo and the hall reverb do not yet when rendered one sample at a time (TODO-7816).
- Tests: `effects_arithmetic.rs` `the_product_is_exact_and_rounded_toward_zero_at_the_edges`, `the_product_is_exact_and_rounded_toward_zero_for_random_values`, `the_halves_path_gives_the_same_upper_word`, `a_negative_tail_under_any_gain_below_one_ends_at_zero`; `effects_path.rs` `the_idle_test`, `the_cut_into_renders_is_invisible`; each family's silence tests.

**EFX-12. Mono.** Effects MUST be mono on the wire, in the mixer and at the output (DEC-6410 item 2, DEC-7773 item 1).
- Tests: none needed beyond the families' own: every kernel renders one channel.

**EFX-13. What a page's rules read.** A page's rules name an effect by its family code, 22 to 25, variant 0, and read its settings as its fields (`page-rules.md` RULE-28 and appendix A.11 to A.14): the common controllers 7 and 20 to 25 as fields 0 to 6, then the family's own in controller order, each the value last given or its value at the start. An effect has no envelope: its meter answers idle and zero (RULE-31), and its loudness is its channel's level (RULE-32).
- Tests: the instruments crate's `effects_rules.rs`, the CLI's `rules_run.rs` `the_effects_and_their_field_names_resolve`, the rule table's family-code test (codes 12 to 18 and 20 to 25); `effects_path.rs` `an_instrument_is_no_effect`.

**EFX-14. Where effects run.** In the browser, effects MUST run in the instrument process (`neoteletext-instruments`, DEC-7605), fed by the sound helper's mixer a block at a time: the render request carries the taps of the lower channels the effect asked for in its last block, and the block it returns carries two masks, the channels it reads and the channels it takes, which the sound helper masks to the channels below the effect. The sound helper reads no control change and links no instrument. One instrument process serves each channel identity (DEC-7773 item 2). Built on the browser's integration branch (TODO-7796).
- Tests: the browser's `native/instruments/tests/serve.rs`, `an_effect_hears_the_taps_it_is_given_and_answers_its_masks` and `effect_memory_is_held_to_its_bound`.

**EFX-15. Effects from a page's script.** Version 3 of the script API starts and sets an effect as `Effect`, `docs/script-api.md` section 3.5.6 (DEC-7830): an effect is started on its audio channel by `nt.sound.channels[n].start(kind, options)`, set by field name in the field's own scale through the engine's `effects::interface::setting` and `set_messages`, or by controller, and its settings are listed by `nt.sound.kinds`. `nt` has no `effect` namespace of its own, and the host keeps no table of units and no presets: presets are records of field values in a script or an author's tool. Built on the browser's integration branch (TODO-7831, which replaced TODO-7796 step 7): `native/script/src/sound.js`, run by the runner's audio examples `a10.js` to `a13.js` (`native/script-run/tests/audio_examples.rs`).

**EFX-16. Fuzzing.** The fuzz target `audio_effects` MUST give every effect family arbitrary setups, control changes, notes and taps and hold: no panic; storage refused at any size but the family's and within `MOST_EFFECT_BYTES`; both masks within the view's channels; exact silence once silent input has run for the family's stated tail. `audio_records` reads the effects' OBJECTs and their local starts. Every input that ever found a fault is kept in `fuzz/regressions/`.
- Tests: the fuzz targets `audio_effects` and `audio_records`, run for at least ten minutes each at the effects' integration.

**EFX-17. Cost.** On the reference machine (oldvga, an Intel Core i3-4130, 2,667 µs a 128-sample block), each family's kernel MUST stay within its design's ceiling: the echo 25 µs and its spring 80 µs more; the reverb 90 µs; the vocoder with its own carrier 120 µs at 20 bands and 190 µs at 32; the graphic equaliser 25 µs with every band away from 0 decibels (`graphicequaliser.md` GEQ-11). The path itself, measured by its writer on 5 December 2026: 0.035 µs a block idle with nothing heard, 0.222 µs with silent taps on three heard channels, 4.27 µs with three sounding channels as a send, 4.57 µs as an insert at mix 64 with a delay.
- Tests: `effects_cost.rs` `the_paths_cost_a_block` (release build, held to a budget with room on the machine it runs on, printing its figures); the families' costs are the writers' measures on oldvga (their documents' last requirement).

## 3. Choices made, and what a listener should judge

**Low-stakes choices of the design** (DEC-7769): the codes 22 to 24; the controller numbers; the mix law; presets in the tools rather than the receiver; mono with kernels that can be made stereo; the instrument process; integer arithmetic; `MOST_EFFECT_BYTES` at 32 MiB; no tail cap; effects not counted as local sounds.

**A listener should judge:** whether the one block of input delay (2.67 ms per effect in a chain) is heard on an insert; the mix law's middle (both full at 64); each family's own questions in its document.

**Questions decided under DEC-7854 on 6 December 2026:** one instrument process per channel identity (DEC-7773 item 2 answers yes); whether stereo is wanted now that effects exist (DEC-7773 item 1 answers no).
