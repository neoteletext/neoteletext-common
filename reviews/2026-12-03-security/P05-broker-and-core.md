# P05: broker and trusted core

Browser `reqresp` at 70c0025c, `native/core` and the broker half of `native/confine` (`confine/src/broker/server.rs`, `confine/src/instance.rs`, `confine/src/windows/instance.rs`). Engine 4badd6dc only for `ScriptName::parse`.

## Coverage

**Read.**
- `core/src/broker.rs`: `broker`, `judge_given`, `read_script_given`, `read_chosen_picture`, `read_chosen_font`, `save_chosen`, `ChosenSave`, `Chooser::start`, `ask_chooser`, `listen`, `instance_place`, `places`, `updater_grant`, `viewer_keys_key` and `paced`.
- `core/src/broker/access.rs` (all) and `core/src/source.rs` (`Places`, `Opened`, `open_file`, `read_script` and `Source::read_opened`).
- `confine/src/broker/server.rs` (`serve`, `answer`, `hear_declarations`, `start_helper`) and the request kinds in `confine/src/broker.rs`.
- `core/src/script_network.rs` (all) and `core/src/trusted_core/scripts/web.rs` (`relay_request`, `web_client_said`, `partition_of`, `web_tab_closes`). Also `script_said` in `trusted_core/scripts.rs`, plus `relay_to_client`, `is_request_kind` and `check_tab` in `protocol/src/web.rs`.
- `trusted_core/fetcher_messages.rs` (`fetched` and every arm), `trusted_core/redirects.rs`, `session/navigation.rs` (`server_redirect`, `redirect_tab`) and `address::redirect_destination`. Also `links/target.rs` `channel_address` and `links.rs` `descriptor`.
- `trusted_core/viewer_state.rs` (`state_reply`, `challenged`), `sealed_file.rs` and `private_file.rs`.
- `trusted_core/phone.rs` `phone_said`, plus `protocol/src/keyboard.rs` `clean_name` and its readers.
- `trusted_core/run.rs` (`handle`, `event_loop`, `arguments`), `launch.rs` `read`, `budget.rs` and the `relay` function in `trusted_core/processes.rs` with every caller.
- `trusted_core/processes.rs`: fetcher routing (`fetched_event`), `end`, `end_aside`, the snapshot fetcher and the spawn arguments.
- `trusted_core/strip.rs` `strip`, `refused`; `session/channel.rs` `set_name`, `set_contents`; `snapshots.rs` file naming.
- The `text.rs` and `fields.rs` text rules in `protocol/src`, and `chooser/src/main.rs` (how `parent` is used).

**Ran.** No builds and no tests. In the end the disk quota on the volume holding `/tmp/claude-1000` was used up (`EDQUOT`), so no further command could run. Every finding below is from reading.

**Not covered.**
- I did not audit every `?` on a path that a helper can trigger for non-I/O errors that would end the browser. I sampled the fetcher, phone and redirect paths: each one cleans text before `push_text`.
- Not read: `intents.rs`, `outside.rs`, `updates.rs` and `windows.rs` beyond `in_window_of`.
- The file parsers for bookmarks, history, session, grants and settings were not read in depth. Each has a fuzz target.
- `viewer_keys.rs`: the store's logic beyond `challenged`.
- The hostile-interface paths. Requirement 3.9's harness covers them.
- The Windows code paths are unverified on Windows.

**Checked and clean.**
- Broker file reads: no link is followed at any step, the opened path is compared with the path judged, the grant identity is checked for channels, hard links are refused, and every refusal gives one sentence.
- Saving and the chooser: the save folder must have the same identity as the one chosen, and the file is created in that open folder. The chooser's `parent` argument is parsed as a number.
- Script-host requests: the partition token is added by the core, the tab comes from the core's table, and process-only kinds are refused. Answers are routed only to tabs the client was given.
- Fetchers: messages are routed per process, and a tab that was never added goes nowhere. Redirects are limited to http and https; an https-to-http redirect is refused, and so is a page redirect to an unlisted page.
- Links never lead to a file.
- Phone keys outside a page open for typing: only keys that move between pages, and the digits of typed text.
- All helper text is cleaned before it reaches the interface and the strip.
- Every helper reader thread is budgeted (F-10).
- Viewer-key proofs are signed only for the identity of the core's own tab, and are rate-limited.
- Snapshot file names are hashes.
- Spawn arguments are built from canonical addresses.
- On Unix the single-instance socket is in a folder only this user can enter.

No earlier October finding in this area has regressed: F-03, F-10, F-20, F-26, F-28, F-35 and F-61 are fixed as their plans describe.

## Findings

### P05-1 (low): the Windows single-instance pipe can be squatted by another local user

**Location.**
- browser `native/confine/src/windows/instance.rs:41-58` `create` (default security attributes, `FILE_FLAG_FIRST_PIPE_INSTANCE`) and `:64-66` `connect` (a plain `OpenOptions` open, with no check of who serves the pipe).
- browser `native/core/src/broker.rs:337-343` `instance_place` (the name is `\\.\pipe\NeoTeletext-<USERNAME>`).
- browser `native/core/src/broker.rs:365-368` `hand_over`.

**Process.** The broker, which is unconfined.

**Attacker.** Another account on the same Windows machine, for example a shared or family PC or a terminal server. It creates `\\.\pipe\NeoTeletext-<victim>` with a permissive access list before the victim's browser starts.

**Description.**
- The victim's first start calls `Instance::bind`, which fails because `FILE_FLAG_FIRST_PIPE_INSTANCE` finds the pipe already there. `listen` logs this and carries on with no channel.
- Every later start (a registered `neottx:` link, `--open-link` or `--open-file`) then calls `hand_over`. That connects to the attacker's pipe, writes the `Opening::Outside` with its links and file paths, and exits, believing it handed them over.
- **Effect:** the other user learns every address and file path the victim opens from outside the browser, and the victim's link never opens.
- The client never checks that the server is its own user's process: no `GetNamedPipeServerProcessId` plus owner SID check, and no owner check of the pipe object.

**Evidence.** Read only, untested on Windows. `connect` is `OpenOptions::new().read(true).write(true).open(place)`, and `create` passes `ptr::null()` security attributes.

**Fix.** In `connect`, after the open, read the server's process with `GetNamedPipeServerProcessId`, open its token, and refuse unless the token user equals the current user's SID. Alternatively, check the pipe's owner with `GetSecurityInfo(OWNER_SECURITY_INFORMATION)`. When the bind fails because the pipe exists and is not ours, log it so that the squatting is seen.

### P05-2 (low): script reads ignore the grant's identity and the content rule of decision 88

**Location.**
- browser `native/core/src/broker.rs:295-307` `read_script_given`. It accepts `Admission::Granted(_)` and drops the identity.
- browser `native/core/src/source.rs:429-452` `read_script`.

**Process.** The broker.

**Attacker.** Either of these:
1. A compromised trusted core.
2. A page file the user opened from disk. It names, as its scripts, other `*.js` files in its own folder (script API specification section 12.7).

**Description.**
- **The identity is not checked.**
  - For a channel read, `judge_given` passes the grant's `FileIdentity` to `Source::read_opened`, so a different file or folder now at a granted path is refused (`NotTheSameFile`).
  - `read_script_given` only checks that `admit` returns `Granted`, then reads `<folder>/<name>.js` from whatever folder is now at that path.
  - So a grant for `/media/usb/news.tti` lets a script be read from a different stick mounted at `/media/usb`. A grant for a folder still serves scripts after the folder was deleted and re-created, for up to the grant's 90-day expiry.
- **The content is not checked.** A script's bytes are returned whatever they hold. Every channel read, by contrast, must be teletext that `detect` recognises or a bookmarks file.
- **Effect for a compromised core.** It can read any file named `[A-Za-z0-9_-]+.js` in the folder of any standing grant, stale grants included. That is a narrow way around decision 88, the content rule that holds back a compromised core.
- **Effect for a page file.** Its script host has a web client of the page's own partition (`partition_of` in `trusted_core/scripts/web.rs:175-184` gives a file page a partition and a public address space). So a hostile `.tti` opened from a downloads folder can run other `.js` files in that folder in its own context, read any globals they define, and send them out.

**Evidence.** Read: `broker.rs:299` `if !matches!(lock(access).admit(...), Admission::Granted(_))`, against `broker.rs:275-281`, where the identity reaches `read_opened` as `expected`.

**Fix.**
- Pass the grant's identity into `read_script` and refuse when the `Opened` given does not have it, as `read_opened` does.
- Consider allowing only scripts that the page file opened through that same grant named, rather than any name. Otherwise record in `security-analysis.md` section 5.8 that a script is the one exception to decision 88's content rule.

### P05-3 (info): the documented residual for file reads understates what a compromised interface alone can do

**Location.**
- browser `docs/security-analysis.md:275` (section 5.8): "the residual is a compromised core and interface together".
- browser `native/interface/src/app/outputs.rs:117-121` (`Output::Navigate` declares a typed file).
- browser `native/core/src/broker/access.rs:99-108` `declare`.

**Attacker.** A compromised interface process.

**Description.**
- The interface can declare any path on its broker channel, then send `ToCore::Navigate` with that path.
- The genuine core asks the broker, which reads the file as given: any T42, TTI or bookmarks file outside the refused places. The page's frames then go back to the interface.
- The interface can then send `ToCore::Navigate("https://attacker/?…")` to carry what it saw out through a fetcher.
- No compromised core is needed. This is the interface's standing as the user's hands, so it is not a code defect, but the stated residual is wrong.

**Evidence.** Read.

**Fix.** Correct section 5.8 and the rank 4 row of section 16 to say that a compromised interface alone can open any file the user could, and navigate anywhere.
