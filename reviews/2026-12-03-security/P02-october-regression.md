# P02: status of every earlier finding at the frozen commits

Reviewed 3 December 2026 against the frozen clones: browser `reqresp` at 70c0025c, teletext engine at 4badd6dc, ReGIS renderer at 5cab7d7, NAPLPS renderer at 60e8816.

**What I read.** All of `FIX-PLAN.md` from the 24 October review (F-01 to F-100, plus addendum F-101 to F-105 from A2), its decisions D-1 to D-16, and rdm records DEC-7262, DEC-7268 and TODO-7269 to TODO-7277 and TODO-7336 (request/response review findings S-03 to S-11). I mapped each October finding to its fix commit in `git log 494aa91..HEAD` (browser) and in the engine's log. At the frozen commits I then read the code each fix relies on: confine's Linux `apply`, `families`, `seccomp`, `private_runtime`; the macOS profile; the launcher's `prepare`, `candidates`, `accept`, `copy_and_accept` and `reconcile`; the broker's `judge_given` and `read_script_given`; the core's `relay` and `Budget`, frames, phone, windows and intents; the updater's root floor and transport; the engine's `space.rs`, redirect and interim-response handling, qrkeyboard and the fuzz list; and the script library's limits, host accounting, NAPLPS blink, batch protocol and web-client limits. I also read `docs/security-analysis.md` §16, `sandboxing.md` §9 and `sandboxing-security.md`.

**What I ran.** Read-only `git log` and `grep` over the clones. I ran no builds and no tests. Partway through, the volume holding `/tmp/claude-1000` hit its disk quota (other packages' builds), so the shell stopped working. The rest was done with the file reader alone.

**Not covered.** Windows-only fixes (F-04, F-22, F-25, F-58, F-59, F-70, F-82): code present, but their behaviour was verified by hand on the owner's VM, per the docs, not by me. Whether the ReGIS and NAPLPS renderers, now compiled in, fall under F-88's unsafe-code check (`check_engine_safe` scans only the teletext engine; `check_engine_gate` runs the engine's own gate, which I did not trace). TODO-7336 items 4 to 6 are gate trials, full-gate runs and timing measurements on macOS and Windows; reading code cannot show whether they were done. New code that took over a removed component is other packages' scope: the browser's script web client with its cookie jars, event streams and redirects. So is the trusted core's single-instance `hear_openings` thread, which does not use the per-helper budget.

## Status table

Status key: **fixed** (code named, at the frozen commit); **removed** (the code at fault no longer exists); **accepted** (by an rdm decision); **partly**; **open**; **regressed**. No finding has regressed.

### High (October)

| Id | Status | Where it is fixed now (browser unless named) |
|---|---|---|
| F-01 | fixed | Every helper gets an empty network namespace (`confine/src/linux.rs:55`), so abstract sockets are out of reach too. Only the interface and sound helper get `AF_UNIX` (`linux/paths.rs:153-162` `families`); they get it inside a private `/run` and `/tmp` (`linux/runtime.rs:178` `private_runtime`). `pidfd_getfd` is denied (`linux/seccomp.rs:47`), `NETLINK_ROUTE` alone is allowed (`:136-140`), and `DBUS_SESSION_BUS_ADDRESS` is not in `environment.rs`. |
| F-02 | fixed | `launcher/src/trial.rs:136-211` `accept`, `copy_and_accept`: a link as root is refused, and the version is copied, accepted, then renamed on every desktop. |
| F-03 | fixed, now the closing design of D-3 | `core/src/broker.rs:262-310` `read_given`, `judge_given`, `read_script_given`: per-file grants (REQ-1698). The file is opened with no link followed in its path, then judged by where it actually opened (DEC-7471 item 2). `source.rs:332` adds the `detect` check. |
| F-04 | fixed (Windows by hand, per the docs) | `confine/src/windows/container.rs:29,71`: the interface runs in an AppContainer. |

### Medium (October)

| Id | Status | Where |
|---|---|---|
| F-05 | fixed. The Linux residual is also closed: the broker now makes every connection (DEC-7502, `confine/src/broker/connect/server.rs:361-422`) | `confine/src/macos.rs` network rules |
| F-06 | fixed | `tuf/updater/src/client.rs:124-166` `root_floor` |
| F-07 | fixed | `update/src/accept.rs:69,79,141` (`manifest.sig`) |
| F-08 | fixed | `launcher/src/trial.rs:75-89`: a refused folder is removed, not marked bad; at most `MAX_CANDIDATES_PER_START` = 3 |
| F-09 | fixed; the macOS remainder is accepted (DEC-2415) | `update/src/layout.rs:106-129`; `launcher/src/start.rs:179-225` |
| F-10 | fixed | `core/src/budget.rs`; `trusted_core/processes.rs:890-915` `relay`, used for every helper's pipe |
| F-11 | fixed | `core/src/frames.rs:31` `MIN_FRAME_INTERVAL`; engine `neoteletext-core/src/consts/timing.rs:34` |
| F-12 | fixed | `core/src/trusted_core/channels.rs:254-266` |
| F-13 | removed | The engine's cookie jar was deleted (engine c5342ed6, DEC-6471). Cookies now live in the browser's script web client, outside this table. |
| F-14 | removed | DBSC deleted with the jar (engine c5342ed6) |
| F-15 | removed | No cookies on push: `neoteletext-web/src/agent/push.rs:164,271` |
| F-16 | removed | Forms withdrawn (engine 26750276, E.126) |
| F-17 | fixed, stronger | DEC-637 v4: the host is judged by address before any proxy; `docs/security-analysis.md:129` |
| F-18 | fixed (documentation) | `docs/interaction-security.md:93,127` |
| F-19 | fixed | `launcher/src/macos.rs:64-72` |
| F-20 | fixed | `protocol/src/keyboard.rs:152-177` `PAGE_NAVIGATION_KEYS` |
| F-21 | fixed | `confine/src/linux/seccomp.rs:247-263` `no_x32` |
| F-22 | fixed | `seccomp.rs:201-210` `terminal`; Windows: `DETACHED_PROCESS` (`sandboxing.md` §9.10) |
| F-23 | fixed | `update::platform::apparmor_profile`, used by `tuf/release/src/package.rs:158` |
| F-24 | fixed | `tuf/release/src/package.rs:362-364`; `scripts/check.sh:854-862` |
| F-25 | fixed | `launcher/build.rs:20`, `stub/build.rs`; static C runtime |
| F-26 | fixed; the remainder is accepted (DEC-2415) | `core/src/trusted_core/phone.rs:17,59` `PHONE_END_GRACE` |

### Low and Info (October), and the A2 addendum

| Id | Status | Where |
|---|---|---|
| F-27 | removed | The core's cookie control is gone (DEC-6471) |
| F-28 | fixed | `protocol/src/keyboard.rs:184-187` `clean_name` uses `is_clean` |
| F-29 | fixed | `protocol/src/fields.rs:121-123` `page_index` |
| F-30 | fixed | `core/src/trusted_core/channels.rs:340` |
| F-31 | fixed | `core/src/dropped.rs:7` `MAX_DROPPED_REPORTED` |
| F-32, F-33 | removed | The core's cookie file is gone; viewer keys replace it |
| F-34 | fixed | `confine/src/linux/namespace.rs:64-65`, `processes.rs:92-93` (`PR_SET_PDEATHSIG`) |
| F-35 | fixed | `core/src/private_file.rs:20,36,47,61` |
| F-36 | fixed | `protocol/src/text.rs:16-28` `MAX_COMBINING_RUN`; `interface-core/src/editor.rs:27` |
| F-37 | fixed | `dock-menu/src/lib.rs:20` |
| F-38 | fixed | engine `neoteletext-qrkeyboard/src/screen.rs:123` (`held`), test `screen/tests.rs:110` |
| F-39 | fixed | engine `screen.rs:156` |
| F-40 | fixed | `keyboard/src/keyboard.rs:166-176` |
| F-41 | fixed | `web-opener/src/lib.rs:64` |
| F-42 | removed | Engine cookies are gone |
| F-43 | fixed | engine `neoteletext-web/src/agent/secure.rs:24` |
| F-44 | fixed | engine `agent/response.rs:150-152,205-210` (`BadRedirect`) |
| F-45 | fixed | engine `channel.rs:413-420` (`ENCODED_SEPARATORS`) |
| F-46 | fixed | engine `neoteletext-local-access/src/space.rs:59-133` (NAT64, 6to4, Teredo, fec0::/10, 192.0.0.0/24, 198.18.0.0/15, ::/96) |
| F-47 | fixed | `launcher/src/start.rs:293-296` |
| F-48 | fixed | `launcher/src/unix.rs:53-57` |
| F-49 | fixed | `tuf/updater/src/client.rs:149-157` |
| F-50 | fixed | `update/src/accept.rs:123` `copy_release` |
| F-51 | fixed | `confine/src/macos.rs:15-30` (`-D` parameters) |
| **F-52** | **partly** | Reads are narrowed (`macos.rs:67`), but `launchservicesd` stays and the probe was never run. See P02-2. |
| F-53 | fixed | `core/src/bookmarks/import.rs:67` |
| F-54 | accepted (DEC-2415) | `interface-core/src/browser/typing.rs:369-379` cuts after the read |
| F-55 | fixed | `sound/src/audio.rs:15-20` |
| F-56, F-57 | fixed | `confine/src/unix/descriptors.rs:27,38,231` |
| F-58, F-59 | fixed | `confine/src/windows/process.rs:127-132`; `windows/attributes.rs:53,69` |
| F-60 | fixed | `confine/src/linux/seccomp.rs:176-185` `signals` |
| F-61 | fixed | `core/src/broker.rs:758-768` `OPEN_WEB_INTERVAL` |
| F-62 | fixed, stronger | The broker resolves, judges and connects (`confine/src/broker/connect/server.rs:361-422`) |
| F-63 | fixed | `fetcher/src/transport/opening.rs`; the web client's `OPEN_DEADLINE` (`fetcher/src/web/limits.rs:14`) |
| F-64 | fixed | `confine/src/environment.rs:71-73`; `core/src/trusted_core/phone.rs:90` |
| F-65 | fixed | `core/src/trusted_core/windows.rs:243` `forget_prompt` |
| F-66 | fixed | `core/src/trusted_core/intents.rs:317-321` |
| F-67 | fixed | `intents.rs:164-166,382` |
| F-68 | fixed | `core/src/trusted_core/settings.rs:336` |
| F-69 | fixed | `launcher/src/unix/linux.rs:242` |
| F-70 | fixed (measured: not reachable) | `docs/sandboxing-security.md:31` (TODO-2202) |
| F-71 | fixed | engine `screen.rs:115,276` |
| F-72 | fixed | `scripts/tools.sh:12-39` |
| F-73 | fixed | `scripts/release/build-linux.sh:7,37,40` |
| F-74 | fixed | `fetcher/src/pictured.rs:42` |
| F-75 | fixed | engine `http/response.rs:211-217` `is_interim` |
| F-76, F-77 | removed from the engine | Engine push is WebSocket only. The browser's new event-stream reader keeps the HTML standard's NUL rule (`fetcher/src/web/sse.rs:148-149`). |
| F-78 | fixed | `core/src/address.rs:81,370,420` |
| F-79 | fixed | `core/src/bookmarks.rs:166,185,270` |
| F-80 | fixed; the macOS remainder is accepted (DEC-2415) | `launcher/src/state.rs:25-53` |
| F-81 | fixed | `tuf/updater/src/transport.rs:36,72` |
| F-82 | fixed | No module-wide `allow(clippy::undocumented_unsafe_blocks)` remains |
| F-83 | fixed | `core/src/trusted_core/windows.rs:197-201` |
| F-84 | fixed | `core/src/trusted_core/console.rs:18-22` |
| F-85 | fixed | `core/src/trusted_core/processes.rs:471-479` |
| F-86 | fixed (test) | `core/src/links/destination.rs:96` |
| F-87 | fixed | `tuf/updater/src/transport.rs:198-208,319-326` |
| F-88 | fixed for the teletext engine | `scripts/check.sh:800-820`. The renderers are not traced (see Not covered). |
| F-89 | fixed | `release-identity/build.rs:68-71`; `installer/build.rs:64` |
| F-90 | fixed | engine `descriptor/parse.rs:195-204` |
| F-91 | removed | DBSC is gone |
| F-92 | fixed | engine `ws/reader.rs:256`, `bytes.rs:107-115`, `descriptor/template.rs:12` |
| F-93 | fixed | browser commit c42dc46b; `core/src/trusted_core/updates.rs:32` |
| F-94, F-95 | fixed (documentation) | `docs/sandboxing.md:244`; `docs/certificate-errors.md:45` |
| F-96 | fixed | engine `url/host.rs:157` |
| F-97 | fixed | engine `fuzz/fuzz_targets/contents.rs`, `zxnet_message.rs`, `ts_packets.rs` |
| F-98 | fixed | `core/src/trusted_core/hostile_tests.rs` |
| F-99, F-100 | no change (false positive, or noted only) | n/a |
| F-101 | fixed | `native/Cargo.lock`: ctutils 0.4.7, clipboard-win 5.4.3 |
| F-102 | fixed | engine `neoteletext-formats/src/tti/packed.rs:62`; test `tti/tests/enhancement.rs:141` |
| F-103 | fixed | engine `tti/fields.rs:17` |
| F-104 | fixed | `core/src/bookmarks/file.rs:127` |
| F-105 | fixed | `interface-core/src/lib.rs:20`, `draw-raster/src/lib.rs:19`, `draw-embedded/src/lib.rs:15` |

### Request/response review (22 November 2026)

| Record | Status | Where |
|---|---|---|
| DEC-7262 | in force | The build is on `reqresp`, not `main`, and item 3 says nothing ships before this review is dealt with. |
| S-03, TODO-7269 / DEC-7268 | fixed in code; the rdm to-do is still active | `fetcher/src/web/client.rs:1-7`: one process per partition; a start bearing another partition's token ends it. `core/src/trusted_core/scripts/web.rs:113-139` gives each partition a random token. `MAX_WEB_CLIENTS` = `MAX_TABS`. |
| S-04, TODO-7270 (done) | fixed | `script/src/limits.rs:53-99` (`FUEL_SLICE`, `TIME_CHECK_MARGIN`, `WATCHDOG_GRACE`); hostile tests `script/tests/hostile/{copy_cb,fill_cb,copy_top,budget}.js` |
| S-05, TODO-7271 (done) | fixed | Step and second budgets; `timers.js` |
| S-06, TODO-7272 | fixed in code; the rdm to-do is still active | `script/src/limits.rs:240-247` `MAX_BATCH_BYTES` (equal to the engine's `MAX_FRAME_BYTES`, asserted) and `MAX_HOST_STATE_BYTES`. `script/src/host.rs:890-901` counts the web, NAPLPS, teletext, UI and ReGIS state. `regismem.js` and `regisstage.js` are kept. A script process is held to 128 MiB by the OS (`confine/src/role.rs:12`), with at most 64 hosts. |
| **S-07, TODO-7273** | **partly** | See P02-3 |
| S-08, TODO-7274 | fixed in design and code; the rdm to-do is still active | `protocol/src/script/batch.rs:1-13`: a step is typed drawing commands only, never records or packets, for the open page alone |
| S-09, TODO-7275 (done) | fixed | DEC-7334 items 3 and 24; `throwobj.js`, `throwstack.js` |
| **S-10, TODO-7276** | **partly** | See P02-1 |
| **S-11, TODO-7277** | **partly** | The module's SHA-256 is checked, it is rebuilt, and the interpreter is allowed only in the script library (`scripts/check.sh:882` `check_script_engine_rebuilds`). Item 4 is open; see P02-4. |
| TODO-7336 | item 1 done, item 2 done, item 3 open (P02-4), items 4-6 cannot be checked by reading | above |

## Findings

### P02-1 (medium): scripts can still make the screen flash faster than three times a second (S-10, partly fixed)

**What was built.** Each colour entry may be redefined at most `MAX_COLOUR_SETS_PER_SECOND` = 6 times a second (`browser script/src/limits.rs:252-255`; `teletext/colours.rs`; the same check in `host/naplps.rs` `naplps_blink`).

**What TODO-7276 asked for and is missing:**

1. *NAPLPS blink has no minimum.* `host/naplps.rs:572-586` `naplps_blink` accepts any on/off time from 0 to `MAX_BLINK_TENTHS` (63). So `nt.naplps` blink with on = 1 and off = 1 tenth of a second is accepted. It is one colour change, counted once, and it starts a perpetual 5 Hz flash (10 transitions a second) between two entries over whatever area uses them. TODO-7276 item 2 asked for a refusal below a third of a second per cycle. No `MIN_BLINK` exists in the script limits or in the NAPLPS renderer (`naplps/crates/naplps/src/limits.rs` bounds only the number of blinks).
2. *Flashing without touching the colour table.* Item 3, the luminance bound on a sixel bitmap present, is not built. More broadly, the per-entry rule does not cover a script that flashes by drawing: rewriting rows 1-23 with alternating paper colours each step, a full-screen ReGIS or NAPLPS fill, or a bitmap present. The decoder shows a frame per field (`core/src/frames.rs:31`), so a large-area flash at well over 3 Hz is reachable from any channel's script.

**Attacker and effect.** Any channel, or any page file with a script, can show a large-area flash at 5 Hz or faster to a viewer with photosensitive epilepsy, against the bound TODO-7276 set (WCAG 2.3.1, ITU-R BT.1702). Reduced motion helps only viewers who have set it.

**Fix.** Add a floor on NAPLPS blink on and off times (a full cycle of at least a third of a second), as item 2 says. Add a per-page bound on large-area luminance change per second covering every drawing path (rows, ReGIS, NAPLPS, sixel present), not just colour-table writes. Change too fast is deferred, as the colour rule already does.

### P02-2 (low): the macOS interface still reaches LaunchServices, and the probe F-52 asked for was never run (F-52, partly fixed)

`browser confine/src/macos.rs:196-218` `INTERFACE_SERVICES` allows `com.apple.coreservices.launchservicesd`, `com.apple.lsd.mapdb` and `com.apple.coreservices.appleevents`. The F-52 fix narrowed the file reads (`macos.rs:53-67`). The `LSOpenCFURLRef` probe was handed to the owner: rdm TODO-1435 is still active, and `docs/sandboxing.md` §9.8 and `sandboxing-security.md:21` state the residual as unmeasured. Whether `appleevent-send` is refused under this profile is likewise "unmeasured" there.

**Attacker and effect.** A compromised interface process, for example through a fault in its text or drawing stack, may open an address in the default browser through LaunchServices. That is a network-equivalent channel out of a process that should have no network: it could send the pages or keys shown to it to an outside host.

**Fix.** Run the probe from TODO-1435. If LaunchServices opens URLs, deny the open operation alone (for example `lsopen`, or the specific mach messages) or broker it. Also run the `appleevent-send` probe.

### P02-3 (low): request rate limits exist per tab only, not per partition or browser-wide (S-07, partly fixed)

**What was built.** The web client holds each tab's request starts to `protocol::web::MAX_REQUESTS_PER_SECOND`, counted at start whether or not the request is later aborted (`browser fetcher/src/web/limits.rs:105-119`). It also has an in-flight cap (`:37`), an event-stream retry floor of 1 s (`:126`), and `soundstop.js`, `fetchabort*.js` and `sse*.js` kept as regression tests.

**Still missing from TODO-7273 item 2:** limits per partition and browser-wide; connections opened per second; event streams and WebSockets opened per minute; and bytes sent per second. One channel open in several tabs multiplies its rate by the number of tabs. Each tab is the viewer's own act, so this stays within one site's reach: a flood against the channel's own or a CORS-permitted server, and the viewer's own uplink.

**Fix.** Build item 2's partition-wide and browser-wide counters, or record the per-tab rate as the accepted design in rdm and close TODO-7273.

### P02-4 (low): no way to learn of security releases of QuickJS-ng and wasi-libc (S-11 item 4, TODO-7336 item 3, open)

The committed QuickJS module runs every hostile page's script. RustSec does not cover C code compiled to WebAssembly, and nothing else watches it. `browser docs/licensing.md` names neither quickjs-ng nor wasi-libc, nor the pinned `web-streams-polyfill` (commit 9081c577). So a published QuickJS memory-safety fix would go unnoticed until someone looks.

**Effect.** A known, fixed QuickJS bug would stay exploitable in shipped browsers for longer. The WebAssembly container and the confined process hold it there (defence in depth). Done, the fix closes this gap.

**Fix.** Record the three in `docs/licensing.md`'s reviewed native code. Add a gate step or a dated rdm to-do that checks the pinned versions against their upstream release and security notes.

## Bookkeeping, not security

The code for TODO-7269, TODO-7272 and TODO-7274 is built, but those records are still active in rdm. The renderer packages that own them should close them with their commits, or say what remains.
