# Security review, 3 December 2026: summary

## Scope
Frozen, read-only clones:

| Repository | Commit |
|---|---|
| neoteletext-browser, branch reqresp | 70c0025c |
| neoteletext-renderer-teletext, as pinned | 4badd6dc |
| neoteletext-renderer-regis | 5cab7d7 |
| neoteletext-renderer-naplps | 60e8816 |

The previous review was in October, at neoteletext-browser 494aa91 and engine e7d8927.

## Method
- Fifteen packages, P01 to P15, each with its own report in this folder.
- Reviewers read first, and ran something only to settle a specific question.
- A skeptic re-checked every high finding against the code.
- This summary merges overlaps and ranks the findings, using the skeptic's severity where there is one.
- The disk quota on /tmp/claude-1000 ran out partway through. P02, P05, P08, P09, P11 and P13 could not run anything after that point.
- P04-1 and P04-4 cited line numbers that do not exist. Re-reading neoteletext-browser native/confine/src/windows/attributes.rs (188 lines) gives the correct places: CreateProcessW at lines 171-182, the null attributes at 174-175, and `let policy = [policy, 0_u64];` at line 123.

## Counts
| Severity | Count |
|---|---|
| Critical | 0 |
| High | 5, all confirmed by the skeptic |
| Medium | 15 |
| Low | 17 |
| Info | 8 |

Nothing was refuted. October's L20 has regressed (now P14-1). Every other October finding is fixed, moot, accepted or partly fixed; P02 has the detail.

## Ranked findings
In the Verified column:
- **confirmed**: the skeptic re-checked the finding.
- **run**: the reviewer proved it by running something.
- **read**: it rests on reading the code only.

Every location below is in neoteletext-browser unless another repository is named.

### High
| # | Id | Verified | Location | Finding |
|---|---|---|---|---|
| 1 | P03-3 | confirmed (read) | native/confine/src/environment.rs:33-51 ENVIRONMENT_WINDOW; native/confine/src/linux/runtime.rs:85-95; native/confine/src/linux/paths.rs:187-189 | On X11, the interface holds a trusted X connection and the user's X authority file. Once compromised, it can type into the user's other programs and read their keys. The documents accept this only on the stale premise that the interface is trusted. |
| 2 | P03-2 | confirmed (read; reaching the socket was run) | native/confine/src/linux/runtime.rs:96-106; native/confine/src/linux/paths.rs:150; native/confine/src/linux/namespace.rs:46-47 | The sound helper parses channel-supplied instruments and MIDI, and it holds the PipeWire and PulseAudio sockets plus the cookie. Once compromised, it can load server modules, which gives it the microphone and the network. |
| 3 | P03-1 | confirmed (run) | native/confine/src/linux/seccomp.rs:38-81, :176-185; native/confine/src/linux/processes.rs:146-148 | prlimit64, setpriority and similar calls are left open. Helpers can kill or renice any of the user's processes, the broker included, which bypasses decision 94. |
| 4 | P04-1 | confirmed (read; not run on Windows) | native/confine/src/windows/container.rs:63-73; native/confine/src/windows/attributes.rs:171-182 | On Windows, a role's helpers share one AppContainer and get the default process access list. A compromised helper can probably open another channel's helper with full access. |
| 5 | P06-1 | confirmed (run) | native/update/src/files.rs:119-147 read_regular; native/update/src/accept.rs:123-145; native/launcher/src/trial.rs:75-76, :136-163, :193-195; native/confine/src/linux/landlock.rs:44-52 | A FIFO named manifest, left in staging by a compromised updater, hangs every start of the launcher while it holds the installation lock. Updates are frozen for good. |

### Medium
| # | Id | Verified | Location | Finding |
|---|---|---|---|---|
| 6 | P12-1 | read | native/interface-core/src/browser/address.rs:133-158 draw_address; native/interface-core/src/browser/toolbar.rs:81-144; native/core/src/session.rs:276 | A long host pushes the real domain out of the address field, beside a valid padlock. Any site owner can do this, with no compromise. |
| 7 | P09-1 | read | native/fetcher/src/web/policy.rs:108-165; native/fetcher/src/web/fetch.rs:76-78, :327-329 | Rule P8 (DEC-7282 item 3) is not built. An on-path attacker who replaces a plain-http channel's script can make credentialed cross-origin requests. |
| 8 | P02-1 | read | native/script/src/host/naplps.rs:572-586; native/script/src/limits.rs:252-255 | There is no minimum NAPLPS blink cycle and no bound on large-area flashing, so the screen can flash above 3 Hz. |
| 9 | P10-2 | run | native/decoder/src/engine/feed.rs:468-481, :241-256; native/decoder/src/engine.rs:408-411, :431-438; native/confine/src/linux.rs:45-50 | The decoder tables receiver_rows and started_pages grow without bound, and the decoder has no memory limit. Extrapolated, that is about 3 GB. |
| 10 | P10-1 | run | native/decoder/src/page_cache.rs:215-220, :247-254, :141-145 | Scope::One NAPLPS object records make the cache cost quadratic CPU: 167 s for 16 MiB of records. |
| 11 | P11-1 | run | native/decoder/src/regis.rs:618, :637, :158-205, :657-659; native/decoder/src/naplps.rs:741, :237-256 (renderers: neoteletext-renderer-regis and neoteletext-renderer-naplps) | Restarting a stream at offset 0 gives a fresh work allowance and repaint budget, which undoes ReGIS solved issues 008 and 013. |
| 12 | P11-2 | read | native/decoder/src/regis.rs:628-633; native/decoder/src/naplps.rs:751-755; native/decoder/src/engine/render.rs:132-145; native/decoder/src/page_cache.rs:150-165, :270-290; native/decoder/src/engine/animation.rs:146-167 | Evicting the sub-page on screen forces a free replay of its kept source, up to 32 MiB. |
| 13 | P11-3 | run | native/decoder/src/naplps.rs:1169-1196, :805 (renderer: neoteletext-renderer-naplps) | Stream-driven NAPLPS repaints have no budget: about 50 ms per 8-byte record, at every paint point. |
| 14 | P08-1 | read | native/fetcher/src/web/client.rs:477-508, :403; native/core/src/trusted_core/scripts/web.rs:193-218; native/confine/src/linux.rs:47 | A compromised script host can park unbounded upload bodies in the web client, which has no memory limit, until the machine runs out of memory. |
| 15 | P13-1 | read | native/protocol/src/regis.rs:384-397 check_pick; native/core/src/regis.rs:138; native/core/src/trusted_core/regis_pointer.rs:26-43; native/core/src/trusted_core/run.rs:328 | A pick record with runs naming more than 1,024 drawings, from a compromised decoder, ends the trusted core and the whole browser. |
| 16 | P03-4 | run | native/confine/src/unix.rs:94, :122; native/confine/src/linux/seccomp.rs:89, :201-210 | Helpers share the user's terminal, and TIOCSPGRP is allowed. A compromised helper can read what the user types in that terminal. |
| 17 | P03-5 | read | native/confine/src/linux/runtime.rs:31, :114-123; native/confine/src/linux/paths.rs:161 | The interface and sound helper reach named sockets outside /run and /tmp: snap and LXD, /var/snap/hwctl, SSH ControlMaster, gpg-agent. |
| 18 | P04-2 | read | native/confine/src/macos.rs:224-229, :163-168, :80 | The macOS interface reads every application's ~/Library/Preferences, and all of /Library and /private/var/db. |
| 19 | P04-3 | read | native/confine/src/windows/job.rs:56-60 | The Windows interface's job lacks UILIMIT_HANDLES, so it may read other windows' titles and possibly the screen. |
| 20 | P01-1 | run | native/core/Cargo.toml:29; native/fetcher/src/broker_rules.rs:62, :124; scripts/check.sh:344, :376-378 | The core and broker program links the whole network stack, against DEC-2355. The broker parses arguments the core supplies, and the push gate fails. |

### Low
| # | Id | Verified | Location | Finding |
|---|---|---|---|---|
| 21 | P05-2 | read | native/core/src/broker.rs:295-307; native/core/src/source.rs:429-452 | Script reads ignore the grant's file identity and decision 88's content rule. |
| 22 | P08-3 | read | native/fetcher/src/web/fetch.rs:683, :426-428 | A fetch declared local skips the mixed-content check and goes out in clear to a public host before the declaration is checked. |
| 23 | P09-2 | read | native/core/src/trusted_core/scripts/web.rs:150-167, :175-184; native/fetcher/src/web/fetch.rs:211-218; neoteletext-renderer-teletext crates/neoteletext-local-access/src/name.rs:72-88 | A *.localhost channel gets the loopback space by its name, yet the name is resolved through DNS when the local-access flag is on. |
| 24 | P08-2 | read | native/fetcher/src/web/connect.rs:138-157; native/fetcher/src/web/pool.rs:307; neoteletext-renderer-teletext crates/neoteletext-transport/src/tls.rs:22-27 | The TLS resumption store survives ForgetJar and is shared between requests with and without credentials. |
| 25 | P06-2 | read | native/tuf/updater/src/client.rs:137-163 | After a timestamp or snapshot key rotation, every check deletes the stored rollback record. |
| 26 | P06-3 | read | native/update/src/accept.rs:123-148, :173-178; native/launcher/src/trial.rs:193-201 | The launcher copies about 9 GiB per start before it checks the manifest signature. |
| 27 | P09-3 | read | native/script/src/container.rs:343-392, :399-417, :825, :839-856 | A context's top-level and close time escape the per-second budget. |
| 28 | P03-6 | read | native/confine/src/unix/descriptors.rs:107-114 | On Linux, helpers inherit descriptors the broker inherited without close-on-exec. |
| 29 | P05-1 | read | native/confine/src/windows/instance.rs:41-58, :64-66 | Another Windows user can take the single-instance pipe first and receive the addresses and file paths the user opens. |
| 30 | P04-4 | read | native/confine/src/windows/attributes.rs:123 | The second mitigation-policy word is zero: no CET shadow stacks and no strict CFG. |
| 31 | P02-2 | read | native/confine/src/macos.rs:196-218 | The macOS interface still reaches LaunchServices, and the probe (TODO-1435) was never run. |
| 32 | P02-3 | read | native/fetcher/src/web/limits.rs:37, :105-126 | Request rate limits are per tab only (TODO-7273 item 2). |
| 33 | P13-2 | read | native/fuzz/fuzz_targets/decoder_messages.rs etc.; native/core/src/trusted_core/hostile_tests.rs | No harness drives the core with decoded helper messages. |
| 34 | P07-1 | read | native/dock-menu/src/mac.rs:487-497 | A safe function, pointer_in_view, dereferences any usize it is given. |
| 35 | P02-4 | read | docs/licensing.md; scripts/check.sh:866-886 | Nothing tracks quickjs-ng, wasi-libc or polyfill security releases. |
| 36 | P14-1 | run | native/Cargo.toml:63-127; native/tuf/Cargo.toml:48,51; scripts/release/build-linux.sh:45-61 | git+file sources: a release cannot be rebuilt from public sources, so October's L20 has regressed. |
| 37 | P01-2 | read | docs/security-analysis.md sections 1, 4, 5.1, 5.8, 6, 17; docs/architecture.md sections 6.1, 6.5 | The threat documents leave out the script host and the web client, and contradict the code. |

### Info
- P01-3 (neoteletext-renderer-teletext THREAT-MODEL.md): no row for local-access or the connector.
- P04-5 (native/confine/src/lib.rs:7-10, native/confine/src/windows.rs:17-19, docs/sandboxing.md:48): stale Windows confinement text.
- P04-6 (native/confine/src/unix/memory.rs:15-16, :30): it is not verified that macOS enforces the script host's memory limit.
- P05-3 (docs/security-analysis.md:275, section 16 rank 4): a compromised interface alone is enough for file reads, not the core and interface together.
- P07-2 (native/confine/src/windows/handles.rs pipe; native/core/src/broker.rs:434, :558): the chooser can inherit helper pipe ends. Robustness only.
- P14-2 (native/tuf/release/src/package.rs:326-331, :352-366): the identity mark is read from the launcher only.
- P14-3 (scripts/release/build-macos.sh:35; native/draw-raster/fonts): no --locked; no font checksums.
- P15-1: four new fuzz targets, run clean, wait in the scratch folder work/P15/fuzz/fuzz_targets to be added to native/fuzz.

## Duplicates merged
There are no exact duplicates; each finding has a separate defect site. These overlaps are fixed together:
- P01-2, P04-5 and P05-3 (documentation).
- P08-1 and P10-2 (kernel memory limit for the web client and decoder roles).
- P03-6 and P07-2 (descriptor inheritance).
- P11-1, P11-2 and P11-3 (a work and repaint budget per sub-page).
- P13-2 and P15-1 (fuzzing of helper-facing paths).

## Refuted
None. Corrections only:
- P03-3: docs/architecture.md:342 and docs/native-interface-design.md:152 do accept X11 input injection, but on the stale premise that the interface is trusted. The finding stands.
- P04-1 and P04-4: line numbers corrected as above.

## Not covered, per package
- **P01:** a release build to confirm that hyper and tokio are unreachable; macOS and Windows not run; whether the head was pushed past the failing gate.
- **P02:** behaviour of the Windows-only fixes; whether F-88's unsafe-code gate covers the ReGIS and NAPLPS renderers; TODO-7336 items 4-6; the script web client's cookies, event streams and redirects; the core's hear_openings thread. The shell failed on the disk quota.
- **P03:** chunko not used, oldvga only; the X11 and Wayland cells; no sound-server module was loaded; named sockets outside /run not exercised; the AppArmor program list.
- **P04:** nothing run (by-hand checks C1 to C6 are in its report); Apple's system.sb not read.
- **P05:** a full `?` audit on helper paths; intents.rs, outside.rs, updates.rs and windows.rs; the bookmarks, history, session, grants and settings parsers in depth; viewer_keys.rs; Windows paths; no proof runs.
- **P06:** macOS and Windows; transport.rs line by line (F-81 and F-87 not re-tested); signing in tuf/release repo.rs; WinVerifyTrust.
- **P07:** no runs on Windows or macOS; no Miri or sanitizers; third-party crate internals.
- **P08:** no runs; the engine's HTTP/1.1, WebSocket and server-sent-events parsers in depth; the HTTP/3 and QUIC state machines; fetcher process.rs and tabs; the broker's sockets.rs; the engine's proxy.rs.
- **P09:** renderer host calls line by line; the decoder's BATCH reading; QuickJS-ng 0.18.0 and wasmi 2.0.2 advisories; no proof runs.
- **P10:** opus and synthesizer signal processing; the RULE-120 run budget; image-crate internals; links::Lines (looks unbounded but showed no growth, cause unknown).
- **P11:** the picture text encoder; regis-minify; whether eight-bit controls or macrograph reports are enabled (the grep failed); P11-2 not reproduced at decoder level.
- **P12:** nothing run; winit, arboard and fontique; the interface's confinement profiles; look-alikes in all panels; F-98 harness coverage.
- **P13:** no proof of P13-1; whether an honest ReGIS decoder can produce the bad record; dialog and sound-output back ends.
- **P14:** advisories after 2026-11-22; whether the pins exist on GitHub; the fuzz lockfiles; a release build.
- **P15:** a harness for the core's helper messages; the QUIC glue; 10 fuzzing minutes unused.
