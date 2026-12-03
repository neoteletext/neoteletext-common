# P15: fuzz targets for the biggest gaps

Frozen targets: neoteletext-browser `reqresp` at 70c0025c, neoteletext-renderer-teletext at 4badd6dc, neoteletext-renderer-regis at 5cab7d7, neoteletext-renderer-naplps at 60e8816.

**Result:** four new fuzz targets, each run for 5 minutes. None found a crash, timeout, leak or out-of-memory. There are no security findings. P15-1 is an info item: the targets should be added to the repository's gate.

## What I read

- Every parser or reader in `native/` (`pub fn read*`, `decode*`, `parse*`), checked against the 94 targets in `native/fuzz/fuzz_targets/`. I also listed the targets in `native/tuf/fuzz`, in the engine's `fuzz/`, in the NAPLPS renderer's `fuzz/`, and the ReGIS renderer's `regis-fuzz` property tests.
- P13's list of readers without a fuzz target (`P13-protocol-and-parsers.md`, "Without a fuzz target, by exposure").
- The four areas the package named first:
  - **The script host's host calls and messages.** These already have coverage-guided targets: `script_host_ops`, `script_host_handles`, `script_host_serve`, `script_batch_apply`, `script_js`, `script_link_to_host` and `script_relay_pipes`. `script_host_ops` picks from `Op::ALL` and from raw operation numbers, on ReGIS, NAPLPS and teletext pages. I read the only part they do not reach: the WebAssembly import glue in browser `native/script/src/machine.rs`. It is `host_call` at :248, `fd_write` at :321 and `read` at :199. Each length is checked against `MAX_HOST_INTS`, `MAX_HOST_BYTES`, `MAX_RESULT_BYTES`, `MAX_WRITE_VECTORS` and `MAX_WRITE_BYTES` before memory is read or allocated. Every pointer goes through `memory.get(start..checked_add)`. Nothing there needed a new target.
  - **Protocol messages new on reqresp.** Every protocol and broker reader whose sender is a helper or the network already has a target. That includes the broker's connect requests and the core's proxy lookup, which `broker_requests` and `broker_connect_requests` cover. The only readers without a target are those whose sender is the trusted core: `read_to_keyboard`, `decode_answer`, `decode_opening` and `read_to_updater`. P13 lists them as info.
  - **The D-Bus client's message reader.** `dbus_message` covers only `Message::decode`. Nothing covered how the connection reads a stream. That reading is the authentication line (`authentication_line`, browser `native/dbus/src/connection.rs:139`), `frame_length` plus `receive` (:176), and the reply, error and signal handling in `call` and `wait_for_signal`. This needed a new target.
  - **ReGIS input as the decoder feeds it.** Nothing fuzzed this with coverage guidance. `RegisPages::read` (browser `native/decoder/src/regis.rs:612`), `read_sheet` (:1012) and `read_paint` are the decoder's intake of a channel's REGIS, sheet and PAINT records. Behind them are the renderer's parser, replay and composer. The renderer itself has only `proptest` property tests. The browser's `engine` target reaches the intake only through the full transport framing. The NAPLPS intake (`native/decoder/src/naplps.rs:735`, :976) has the same gap at the decoder level, although the renderer has its own libFuzzer targets. P13's item 3 adds one more gap: user-chosen font files (`native/decoder/src/fonts.rs:97`).

## What I ran

All four targets are in `/tmp/claude-1000/-Users-andrewstuart-devel/034341a0-4678-4e0a-8809-958777e26769/scratchpad/security/work/P15/fuzz/`. They depend on the frozen clone's crates, and their seeds are in `work/P15/seeds/`. The scratch crate keeps the browser's own `native/fuzz/Cargo.toml` dependencies and `Cargo.lock`, and adds `neoteletext-web` with `default-features = false` (the same features the workspace uses). To move a target into the repository, copy its file into `native/fuzz/fuzz_targets/`, copy its `[[bin]]` entry, and add the `neoteletext-web` line.

The targets were built with `cargo +nightly-2026-10-01 fuzz build` and cargo-fuzz 0.13.2 from the browser's `tools/bin` (release, debug assertions, ASan). Each ran once with `-max_total_time=300 -timeout=10 -rss_limit_mb=2048`. The four ran in parallel as 4 processes, 20 minutes of fuzzing in all.

| Target | What it drives | Runs | Coverage (cov / ft) | Corpus | Result |
|---|---|---|---|---|---|
| `regis_decoder_pages` | `RegisPages`: stream records for two sub-pages (new generation, a resend from 0, or a continuation), sheets, PAINT values, `advance`, `take` with the repaint budget, picks, viewer, cursor, watch, forget, and the gradual and reduced settings | 25,069 | 4,703 / 21,569 | 1,751 | clean |
| `naplps_decoder_pages` | `NaplpsPages`: the same commands, with `objects_at`, `title`, `labels` and `take_notes` | 19,958 | 4,028 / 13,497 | 1,153 | clean |
| `picture_font_file` | `decoder::fonts::parse` for ReGIS and for NAPLPS. A font it accepts is then installed and used to draw text through `RegisPages` or `NaplpsPages` | 304,646 | 2,740 / 4,507 | 568 | clean |
| `dbus_connection` | `dbus::Connection::connect` against a real abstract-namespace socket that serves the input, then `expect_signal`, `call` and `wait_for_signal`. Input bit 0 prepends a clean `OK` line and the replies to `Hello` and `AddMatch`, and bit 1 adds a matching signal, so the input reaches the call loop | 1,076,356 | 1,070 / 2,360 | 92 | clean |

I replayed both decoder-page corpora with `-runs=0 -report_slow_units=1`. No input took 1 second or more. The ReGIS throughput is low: about 83 inputs per second, about 12 ms each under ASan. Most of that time goes on building a fresh sub-page (`Page::new` parses the built-in font and sets up 55 provided sets) and on the final full compose. So 5 minutes covers only shallow ground. I measured the cost of a fresh sub-page at about 0.7 ms under ASan: 90 new-generation records, 100 times, took 6.1 s. A channel can make its own decoder do this work, but the confined decoder belongs to that channel alone, and its renderer budgets already limit what one stream can draw. I am not reporting it.

## What I did not cover

- **The trusted core's handling of decoded helper messages** (P13-2, which P13 ranks as the biggest gap). Driving the core's state machine needs a harness of its own, and building one is beyond a quick package.
- **The engine's QUIC glue** (`neoteletext-transport/src/quic.rs`, P13's item 2). It needs a `quinn-proto` connection harness.
- **Script host and protocol targets.** I wrote none, for the reasons given above.
- 10 of the 30 minutes of fuzzing budget went unused.
- I did not rerun any existing target.

## Findings

### P15-1 (info): the decoder's intake of ReGIS and NAPLPS, user-chosen font files, and the D-Bus client's stream reading had no coverage-guided fuzz target

- **Locations:** browser `native/decoder/src/regis.rs:612` `RegisPages::read`, :1012 `RegisPages::read_sheet`; `native/decoder/src/naplps.rs:735` `NaplpsPages::read`, :976 `NaplpsPages::read_sheet`; `native/decoder/src/fonts.rs:97` `parse`; `native/dbus/src/connection.rs:139` `Connection::authentication_line`, :176 `Connection::receive`, :201 `Connection::call`, :308 `Connection::wait_for_signal`.
- **Attacker:** for the decoder targets, a channel sending REGIS, NAPLPS, sheet and PAINT records. For the font target, a font file the viewer downloads and chooses. For the D-Bus target, another program on the session bus.
- **What happened:** the four new targets ran for 5 minutes each and found nothing. Each target runs in a few seconds of setup, and the ReGIS one is the most exposed. They protect only once the gate runs them.
- **Fix:** add the four targets to `native/fuzz` and let `scripts/check.sh full` run them like every other target. `picture_font_file` needs `-max_len=32768` in `fuzz_options`, because the built-in fonts that seed it are 9 to 19 KB. `dbus_connection` is Linux only (abstract socket), so build it under `#[cfg(target_os = "linux")]` or leave it out of the macOS gate.
