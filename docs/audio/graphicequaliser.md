# graphicequaliser: the programming interface

**Purpose.** This document specifies how graphicequaliser, NeoTeletext's ten-band graphic equaliser, is set up and controlled: the codec that names it, the controllers it takes and the law of each, its values at the start, what it does with every other message, the memory it takes, how it falls silent, what a page's rules read of it, and the figures its build is held to. It is the basis for implementing graphicequaliser's part of the effect path.

**Scope.** graphicequaliser only. What every effect shares (the input levels from the lower audio channels, the take mask, the mix, the return level, controllers 120, 121 and 123, the codec rule, where effects run, their arithmetic and their bounds) is `effects.md` in this folder, cited as EFX-n; the transport, the block and the common behaviours of every synthesizer are `midi-architecture.md`, cited as MIDI-n. This document states what a page, the server or a script can see and rely on.

**graphicequaliser's codec.** Code 25 of the audio profile, an effect: always a local sound, naming no bank (EFX-6; MIDI-107).

**Status.** Specified on 15 December 2026 from the owner's accepted ruling DEC-8300 item 6 ("a ten-band graphic equaliser at the ISO 266 octave centres (31.5 Hz to 16 kHz), each band from minus 12 to plus 12 decibels, built from the engine's own filter sections, specified beside tapeecho, hallreverb and bandvocoder, routed as they are"), with the build's choices in rdm DEC-8301 item 2 (TODO-8291, TODO-8292). Each requirement names the tests that are to hold it; the engine's build (`crates/neoteletext-audio-devices/src/effects/graphicequaliser/`) writes them.

---

## 1. Sources

| Short name here | File | What it is used for |
|---|---|---|
| **Zavalishin** | Vadim Zavalishin, "The Art of VA Filter Design", revision 2.1.2, `~/devel/synthesizer-reference/dsp/VAFilterDesign_2.1.2.pdf` | The trapezoidal state-variable filter (section 4.4) the engine's analogue blocks are written from, the bandwidth of the LP to BP substitution (section 4.6, equation 4.20), and the band-shelving filter (section 10.6, equation 10.19). |
| **ISO 266** | ISO 266:1997, Acoustics, preferred frequencies | The ten octave centres' nominal names, 31.5 Hz to 16 kHz. Not held locally (a paid standard); cited for the names only. |
| **IEC 61260-1** | IEC 61260-1:2014, Electroacoustics, octave-band and fractional-octave-band filters | The exact base-ten midband frequencies the nominal names stand for, 1,000 Hz × 10^(3x ÷ 10). Not held locally; the formula is the well-known base-ten octave ratio G = 10^(3/10), and the build's table prints the values it uses. |
| **DEC-8300, DEC-8301** | rdm | The ruling and the build's choices. |
| **The path** | `effects.md` in this folder | Everything every effect shares, cited as EFX-n. |

## 2. Terms

- **Band.** One of the ten octave bands, named by its ISO 266 nominal centre in hertz, and its setting, a gain in whole decibels at that centre.
- **Section.** One band's filter: Zavalishin's band-shelving filter on one trapezoidal state-variable filter.
- **Flat.** Every band at 0 dB: the equaliser passes its input unchanged.

## 3. Requirements

**GEQ-1. Codec and family.** graphicequaliser MUST be codec 25 and family code 25, an effect, built behind the instruments crate's feature `graphicequaliser`; a receiver without the feature reads code 25 as reserved and plays every source dry (EFX-6, EFX-7).
- Tests: the audio crate's codec tests of codes 22 to 25 and the wire vector row `graphicequaliser_local` (`effect_wire_vectors.rs`).

**GEQ-2. Messages taken.** graphicequaliser MUST take the common controllers of EFX-3 and its own single controllers 102 to 111 on every MIDI channel, every value 0 to 127. Note on, note off, pitch bend, program change, every other controller and any value above 127 are passed over and change no sample.
- Tests: `graphicequaliser_controls.rs` `notes_and_unknown_controllers_are_passed_over_and_change_nothing`.

**GEQ-3. The controllers, their laws and their values at the start.** Each band's gain is a whole number of decibels from −12 to +12, sent as 64 plus the decibels; a value below 52 reads as −12 dB and above 76 as +12 dB.

| Controller | Field | Nominal centre | Exact centre (1,000 Hz × 10^(3x ÷ 10)) | At the start |
|---|---|---|---|---|
| 102 | `band_31_5` | 31.5 Hz | 31.62 Hz (x = −5) | 64: 0 dB |
| 103 | `band_63` | 63 Hz | 63.10 Hz (x = −4) | 64: 0 dB |
| 104 | `band_125` | 125 Hz | 125.9 Hz (x = −3) | 64: 0 dB |
| 105 | `band_250` | 250 Hz | 251.2 Hz (x = −2) | 64: 0 dB |
| 106 | `band_500` | 500 Hz | 501.2 Hz (x = −1) | 64: 0 dB |
| 107 | `band_1000` | 1 kHz | 1,000 Hz (x = 0) | 64: 0 dB |
| 108 | `band_2000` | 2 kHz | 1,995 Hz (x = 1) | 64: 0 dB |
| 109 | `band_4000` | 4 kHz | 3,981 Hz (x = 2) | 64: 0 dB |
| 110 | `band_8000` | 8 kHz | 7,943 Hz (x = 3) | 64: 0 dB |
| 111 | `band_16000` | 16 kHz | 15,849 Hz (x = 4) | 64: 0 dB |

The field's value is the decibels, −12 to +12 (unit decibels), not the controller's value: `set("band_1000", -6)` sends controller 107 at 58. A gain given in the setup block stands at once; given later, each band's gain moves toward it by one decibel every pulled block (128 samples, 2.67 ms), so that no change clicks.
- Tests: `graphicequaliser_controls.rs` `each_band_is_its_controller_at_64_plus_its_decibels`, `values_beyond_the_range_are_held_at_twelve_decibels`, `a_change_moves_one_decibel_a_block`; `effects_rules.rs` (the values at the start).

**GEQ-4. The sections.** Each band MUST be Zavalishin's band-shelving filter (section 10.6, equation 10.19), H(s) = (s² + 2R M⁻¹ s + 1) ÷ (s² + 2R M s + 1), realised on the trapezoidal state-variable filter (section 4.4) as the input plus (M⁻² − 1) times the normalised band-pass output, its centre at the exact centre of GEQ-3 prewarped by the bilinear transform, its damping R = sinh(ln 2 ÷ 2) so that the half-gain points are one octave apart (equation 4.20), and M⁻² the band's gain. The ten sections MUST run in series, lowest first, in integer arithmetic only (REQ-GEN-016), their coefficients from a table a generator program writes. A band at 0 dB is unity and MAY be skipped.
- Tests: `graphicequaliser_figures.rs` `each_band_at_each_gain_is_within_half_a_decibel_of_it_at_its_centre`, `the_tables_are_what_the_generator_writes`.

**GEQ-5. Response.** With one band at +12 dB and the rest flat, the response MUST be +12 dB within 0.5 dB at that band's centre, and at each neighbouring centre as the design measured (+2.5 dB, less near the top of the range where the bilinear transform narrows the bands) within 0.5 dB; flat, the output MUST equal the input sample for sample. Every gain from −12 to +12 dB of every band MUST be within 0.5 dB of its setting at its centre, measured on a sine at the centre after the sections have settled.
- Tests: `graphicequaliser_figures.rs` `a_flat_equaliser_passes_its_input_exactly`, `one_band_raised_lifts_its_neighbours_as_designed`.

**GEQ-6. Headroom.** The sections' states MUST stay within the effect path's `LIMIT` for any input within full scale at any setting; the output is held to a 16-bit sample by the path (EFX-11), so a boost that passes full scale clips there, as an equaliser driven too hard does.
- Tests: `graphicequaliser_controls.rs` `full_scale_noise_with_every_band_raised_stays_within_the_limit`.

**GEQ-7. Exact silence and idle.** After its input stops, the output MUST reach exact zero within the kernel's stated tail, and the kernel is then idle (EFX-11).
- Tests: `graphicequaliser_controls.rs` `a_tail_reaches_exact_zero_within_its_stated_bound_then_idles`.

**GEQ-8. Memory.** graphicequaliser's state is inline: its storage MUST be none (EFX-10).
- Tests: `graphicequaliser_controls.rs` `the_storage_is_none`.

**GEQ-9. Controller 120.** All sound off MUST empty every section behind the path's 5 ms fade; the equaliser then answers as a new one.
- Tests: `graphicequaliser_controls.rs` `a_clear_empties_every_section_and_the_equaliser_answers_as_new`.

**GEQ-10. What a page's rules read.** A page's rules read graphicequaliser's settings as family code 25's fields, appendix A.14 of `page-rules.md`: the common fields 0 to 6, then `band_31_5` to `band_16000` as numbers 7 to 16, each its controller's value as last given, 64 plus the decibels held to 52 to 76 (a rule's values are unsigned, RULE-44), and 64 at the start. A script's `watch("band_1000")` reads the decibels, −12 to +12 (`script-api.md` 3.5.7). It has no notes and no envelope; its meter is idle and its loudness is its channel's level (RULE-31, RULE-32).
- Tests: the instruments crate's `effects_rules.rs`, the CLI's `rules_run.rs` `the_effects_and_their_field_names_resolve`.

**GEQ-11. Cost.** The kernel's time per 128-sample block MUST be measured on the reference machine (oldvga) with every band away from 0 dB, release build, and stated here; its ceiling is 25 µs, the tape echo's, about one per cent of a block.

## 4. NeoTeletext's own choices

The name; the ten ISO 266 octave bands; whole decibels from −12 to +12 sent as 64 plus the decibels; the band-shelving section at one octave; sections in series; one decibel a block; no storage. The reasons and the alternatives (a two-thirds-octave bandwidth, a parametric equaliser, the Audio EQ Cookbook's biquads) are DEC-8301's.
