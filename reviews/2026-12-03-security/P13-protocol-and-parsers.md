# P13: messages between processes and remaining parsers

Review of 3 December 2026. Targets: browser `reqresp` at 70c0025c, engine 4badd6dc, ReGIS renderer 5cab7d7, NAPLPS renderer 60e8816. Browser paths are relative to `native/`.

## Coverage

**Read:**
- `protocol`: the framing (`framing.rs`), the field reader and writers (`fields.rs`, `text.rs`, `bounds.rs`), and the top-level readers and writers for each pipe: decoder, fetcher, interface (to core and to interface), sound, keyboard, regis, links, console, subpages, script relay and web.
- For October B5, the class where a writer refuses what its reader accepts: every place where the trusted core forwards data from a helper to the interface. That covers `core/src/trusted_core/decoder_messages.rs`, `fetcher_messages.rs` (dispatch), `regis_pointer.rs`, `sound.rs`, `page_controls.rs::rows_from_decoder`, `core/src/links.rs` (run truncation), `core/src/console.rs` (cleaning) and `core/src/regis.rs::targets`. I also traced how errors propagate in `run.rs::event_loop`.
- `dbus`: `wire.rs` and `connection.rs` (signal matching by sender).
- `chooser`: `main.rs` and `portal.rs`.
- The broker's chooser handling: `core/src/broker.rs`, `ask_chooser` and `Chooser::start`.
- `sound`: the fix for F-55.
- `confine/src/unix/descriptors.rs`, to check that the fixes for F-56 and F-57 still hold.
- `site/src/websocket.rs`, in outline.

**Ran:**
- Name-based scripts that map the parser functions in the browser, the engine crates and the renderers to their fuzz targets and property tests.
- I tried a proof program for P13-1, built against the real `protocol` and `neoteletext` crates. The build failed because the user's disk quota on the `/tmp` tmpfs was exhausted by the shared target directories ("Disk quota exceeded"), so P13-1 rests on reading the code. I deleted the scratch crate.

**Not covered:**
- `dialog` (Windows and macOS native dialogs) beyond its return type.
- `sound-output` (the platform back ends).
- The semantics of the script relay and web client (requests per channel). These belong to another package. The protocol readers for them are fuzzed (`script_relay_pipes`, `web_from_client`, `web_to_client`).
- Whether the ReGIS renderer's partial repaint can leave drawing numbers in the pick record that have no origin. This decides whether P13-1 can be reached without a compromised decoder.

October regressions checked, none found:
- F-28: `clean_name` uses `is_clean`.
- F-29: `Fields::key` checks the page.
- F-55: a mixer is made only on `Define` or `Stream`.
- F-56 and F-57: the `cmsghdr` buffer is aligned and `cmsg_len` is bounded.
- F-74: `PAGE_LIMIT` is split into page messages.

Areas found clean:
- Framing is bounded before allocation.
- Every field is read strictly.
- `raw_text` re-cuts the text after lossy repair.
- Text a helper sends is cleaned by the core before it reaches the interface: titles, sub-page rows, notices, the channel log and the console.
- Link runs are truncated to the writer's bounds.
- Sound channel lists use the same bound on both sides.
- Sub-page counts are clamped.
- D-Bus: strict, budgeted, fuzzed, and replies and signals are matched by the owner's unique name.
- The chooser's output is read as one bounded absolute path, and the portal's `Response` must come from the portal's unique name.

## Findings

### P13-1 (medium): a decoder's ReGIS pick record that names more than 1,024 drawings ends the trusted core

**Locations (browser at 70c0025c):**
- `protocol/src/regis.rs:384-397`, `check_pick`. Used by both `read_pick` (`:365`) and `push_pick` (`:348`). It bounds origins (at most `MAX_PICK_ORIGINS`, 1,024) and runs (at most `MAX_PICK_RUNS`, 12,000). It does not require each run's drawing to be one of the origins.
- `core/src/regis.rs:138`, `PickRecords::targets`. Makes one target for each distinct non-zero drawing in the runs, so it can return up to 12,000 targets.
- `core/src/trusted_core/regis_pointer.rs:26-43`, `send_picture_targets`. Sends them all as `ToInterface::PictureTargets`.
- `protocol/src/regis.rs:739`, `push_targets`. Refuses more than `MAX_PICK_ORIGINS` targets.
- `core/src/trusted_core.rs:384`, `send`. Returns that refusal as `Err`. The `Regis` arm (`decoder_messages.rs:84-92`) and the `RegisLinks` arm (`:96-102`) pass it on with `?`, then `run.rs:34` does the same.
- `run.rs:328`, `event_loop`. Does `break Err(error)`, and `run.rs:197` kills the interface. The browser ends.

**Attacker:** a compromised decoder. The decoder parses each channel's teletext, ReGIS and NAPLPS from the network, so the attacker is a channel that gains code execution in its decoder.

**Effect:**
- One `Regis` message ends the trusted core and the whole browser, with every tab and channel in it.
- That goes beyond the decoder's own pipe. A decoder that misbehaves is meant to end its own pipe only and be restarted.
- An honest decoder cannot reach this through NAPLPS: it records only drawings that have an origin, and drops the pick when there are more than 1,024 (`decoder/src/naplps.rs:415-441`). I did not establish whether an honest ReGIS decoder can reach it (see Coverage).

**Reproduction:**
1. Build a `FromDecoder::Regis` with a whole ReGIS picture and `pick: Some(RegisPick { origins: vec![PickOrigin { drawing: 1, x: 0, y: 0 }], runs })`.
2. Make `runs` 2,000 runs `(n, 192)` for n = 1..=2000, with the remainder added to the last run so the runs cover `REGIS_PIXELS`.
3. `write_to_core` and `read_from_decoder` both accept it, because `check_pick` passes.
4. `PickRecords::hold` followed by `targets` returns 2,000 targets.
5. `write_to_interface(&ToInterface::PictureTargets { .. })` returns `BadValue("too many picture targets")`, and `Core::decoded` returns `Err`.

The proof program could not be built because of the quota (see Coverage).

**Fix:**
- In `check_pick`, refuse any run whose drawing is neither 0 nor one of the origins. This bounds the distinct drawings by `MAX_PICK_ORIGINS` on both sides and refuses the message at the decoder's own pipe.
- Also add a defence in `send_picture_targets`: truncate to `MAX_PICK_ORIGINS`, as `core/src/links.rs:396` truncates link runs.
- Regression test: the message above is refused by `read_from_decoder`.

### P13-2 (low): no fuzz or hostile harness drives the trusted core with helper messages, only their readers

**Locations:**
- `fuzz/fuzz_targets/decoder_messages.rs`, `fetcher_messages.rs`, `sound_messages.rs` and `phone_keys.rs` only decode, then `black_box` the result.
- `core/src/trusted_core/hostile_tests.rs` and `hostile_tests/real_helpers.rs` drive the core with a hostile interface only.

**Attacker:** a compromised decoder, fetcher, sound helper or keyboard.

**Effect:**
- P13-1 is in exactly this class: the core turns a helper's message into a message for the interface, and the interface writer refuses it, which ends the browser.
- The October findings F-28 and F-74 were the same class.
- Today nothing exercises, under fuzzing, the step from a decoded helper message to the core's own writes.

**Fix:** add a hostile-helper round to the existing harness. Feed `Core::decoded`, `Core::fetched` and the sound and keyboard handlers with arbitrary values from the protocol readers, and assert that no event ends the event loop.

## Fuzz inventory

Every reader of untrusted or less-trusted bytes that I found, mapped to its fuzz target or property test. The ones without coverage are ranked by exposure.

**Covered:**
- **Browser `native/fuzz`, 90 targets.** All top-level protocol readers:
  - interface: `interface_messages` and `core_messages`;
  - decoder: `decoder_messages`, `decoder_requests` and `decoder_snapshot`;
  - fetcher: `fetcher_messages`, `fetcher_commands`, `state_messages` and `snapshot_messages`;
  - sound: `sound_messages`, `sound_requests` and `protocol_audio_local`;
  - keyboard: `phone_keys`;
  - script link and relay: `script_link_to_host`, `script_link_to_decoder` and `script_relay_pipes`;
  - web: `web_to_client` and `web_from_client`;
  - updater: `updater_messages`;
  - page image: `page_image`;
  - broker: `broker_requests`, `broker_replies`, `broker_openings`, `broker_connect_requests` and `broker_declarations`;
  - D-Bus: `dbus_message`.

  Also covered:
  - all core disk files: settings, history, session, grants, viewer key, bookmarks, Netscape, snapshot and launcher state;
  - the decoder's whole engine (`engine`);
  - the web client's parsers (cookie jar, event stream, content coding, WebSocket and others);
  - links and addresses;
  - the icon PNG;
  - script host operations.
- **`native/tuf/fuzz`:** `http_response`, `tuf_metadata` and `update_file_name`.
- **Engine `fuzz/`, 72 targets:**
  - network and HTTP/3: `http`, `http3_client`, `http3_reader`, `websocket`, `push_reader`, `proxy`, `alt_svc` and `pipe_frames`;
  - formats and pages: `formats`, `packets`, `ts_packets`, `bdf`, `enhancement`, `tti_enhancement`, `subpages` and `slicer`;
  - audio: `ogg_opus`, `opus_packets` and the `audio_*` targets;
  - rules and input: the `rules_*` and `input_*` targets;
  - qrkeyboard: the `qrkeyboard_*` targets;
  - records: the `*_records` targets.

  Engine crates and their fuzz-target counts: core 20, web 33, formats 9, rules 9, input 7, audio 5, qrkeyboard 4, picture 2, opus 2, http3 2, audio-instruments 2, slicer 1, local-access 1.
- **NAPLPS:** `naplps_stream`, `naplps_paced`, `naplps_objects` and `naplps_validator`.
- **ReGIS:** `regis-fuzz/tests/regis_replay.rs` and `regis_animation.rs`, as property tests with a kept corpus.

**Without a fuzz target, by exposure:**
1. **The trusted core's handling of decoded helper messages.** Medium exposure: every channel's decoder and fetcher face the network. See P13-2.
2. **Engine `neoteletext-transport/src/quic.rs`** (1,151 lines). This is the glue between `quinn-proto` and `neoteletext-http3` in the fetcher: server-opened streams, datagrams and stream buffers. Both libraries are fuzzed (upstream, and `http3_*`), but the glue's own bounds are covered only by unit tests (`quic/tests.rs`).
3. **The font parsers for a user-chosen font:**
   - The ReGIS `regis::Font::parse` (file up to 1 MiB) and the NAPLPS `naplps::StrokeFont::parse` (up to 256 KiB) parse in the decoder (`decoder/src/fonts.rs:100-101`). Every fuzz target and property test parses only the built-in font (`VT340` or `NEOTELETEXT`).
   - Exposure is low: the user has to choose the file, and it is parsed in the confined decoder.
4. **`confine` `read_frame`** in `unix/channel.rs:47`, `unix/connector.rs:52`, `windows/channel.rs:42` and `windows/connector.rs:75`. These are the broker's framing of helper requests. Low exposure: each is about 10 lines, bounded by `max` before allocating, and the payload decoders behind them are fuzzed.
5. **The chooser's `path_of_uri`** (`chooser/src/main.rs:177`), which reads the portal's URI. Low exposure: the sender is the desktop portal, matched by its unique name. It has unit tests only.
6. **`site/src/websocket.rs::parse`**, the development reference server's WebSocket frames. Low exposure: it runs only on the owner's own server, and is bounded by `MAX_MESSAGE`.
7. **Readers whose sender is the trusted core.** Info: their senders are the core, the most trusted side.
   - `protocol/src/keyboard.rs:283` `read_to_keyboard`
   - `update/src/wire.rs:261` `read_to_updater`
   - `confine/src/broker/connect.rs:362` `decode_answer`
   - `confine/src/broker/local_files.rs:234` `decode_opening`
   - `protocol/src/timed_test.rs:85` `read_threads_with`, behind a test feature.
8. **Engine crates with no parser:** `neoteletext-image` (writers only) and `neoteletext-audio-mix` (operations the core has already checked). None needed.
