# P09 Channel scripts: QuickJS in wasmi

Security review of 3 December 2026. Frozen clones: neoteletext-browser `reqresp` at 70c0025c, neoteletext-renderer-teletext at 4badd6dc. Paths are given as repository + path:line at those commits.

## What was read

- neoteletext-browser `native/script`: `machine.rs` (the wasmi configuration, every import, every read from and write to the module's memory, `enter`/`bounded` fuel slicing), `limits.rs`, `watchdog.rs`, `container.rs` (opening, closing, delivery, step and second budgets), `host.rs` (the dispatch `Host::call`, `navigate`, `scope`, `room`, `take_batch`), `qjs/shim.c` (`js_host`, `nt_context_open`, `run_jobs`), `qjs/build.sh`, `prelude.js` head.
- neoteletext-browser `native/script-host` (`main.rs`, `lib.rs`: the serve loop, source assembly, context opening).
- The trusted core's script decisions: `core/src/script_network.rs`, `core/src/trusted_core/scripts.rs` (network claim, relay, every end path of a script host), `core/src/trusted_core/scripts/web.rs` (partitions, web-client start, `channel_space`), `core/src/trusted_core/script_gate/navigate.rs`, `core/src/links/script.rs`, `core/src/script_keys.rs`; `protocol/src/web.rs` `relay_to_client`.
- Where a script's network decisions land: `fetcher/src/web/policy.rs` (`ChannelPolicy`), `fetcher/src/broker_rules.rs`, `fetcher/src/web/fetch.rs` (`is_loopback`, the askers); engine `crates/neoteletext-local-access/src/name.rs` `judge_host`.
- Confinement of `Role::Script` on Linux (`confine/src/linux.rs` `apply`, the seccomp signal rule, Landlock role table).
- Design: neoteletext-common `docs/script-api.md` sections 1, 2, 2.1, 9.2 to 9.4, 11.1 to 11.3; rdm DEC-7282, DEC-7315, TODO-7321.
- The October review (2026-10-24-security) has no finding on scripts; nothing to re-check for regression.

## What was run

- The module rebuild, once: `native/script/qjs/build.sh --check` on a copy of `qjs/`, with the three archives already downloaded in `neoteletext-browser/tools/script-engine` copied to a fresh work folder (so every archive was unpacked afresh and wasi-libc rebuilt). Result: `nt-quickjs.wasm, 1109379 bytes, SHA-256 301056fafb6fa373a76ccbca295f6a312ef1e5dff5d257174527c72c05ee4a4e`, equal to the committed module and to `nt-quickjs.wasm.sha256`; the bulk-memory scan of the disassembly passed. 25 s.

## What was not covered

- The renderer-specific host calls in depth (`host/regis*`, `host/naplps*`, `teletext/*`, `ui*`) beyond their bounding by `room`, the payload bounds and the deadline; the decoder's reading of a BATCH (decoder package).
- The web client's own FETCH, CORS, cookie and redirect logic beyond whether `ChannelPolicy` rule P8 exists (fetcher/web-client package).
- QuickJS-ng 0.18.0 and wasmi 2.0.2 themselves (no advisory database was consulted; no network).
- The script loading path (decoder `take_script_names`, channel fetcher) beyond P5's statement.
- Nothing was fuzzed or run against a live browser. The scratch volume ran out of quota part way through the review, which also ruled out building test cases for the findings below; each is from reading.

## Result in brief

The container itself is sound. wasmi has fuel metering, a recursion cap, bulk memory, tail calls, multi-memory and the other unneeded proposals off, a 64 MiB memory cap with one instance, one memory and one table. Every import checks every pointer and length against the module's memory with checked arithmetic before reading (`machine.rs:198-215`, `host_call` 248-315, `fd_write` 321-351), bounds counts before reading, and traps on anything outside. Any trap stops the container for good. No host call re-enters the module. Deadlines are read per fuel slice, per 64 KiB copied, and before and after every import, with a watchdog that ends the process 10 ms past a deadline. The crate denies the panicking lints. The script host is confined as the decoder is. The core relays a script host's network frames by kind and length only, adds the tab and the partition token itself, and starts no network for a host whose decoder did not report it. Navigation is re-decided by the core with the viewer's own activation. `build.sh` pins all three inputs by SHA-256, and the module rebuilds bit for bit.

There are three findings. All concern policy around the container, not the container.

---

## P09-1 (medium): A plain-http channel's scripts are not held to their own channel (rule P8, DEC-7282 item 3 as accepted)

**Where.** neoteletext-browser `native/fetcher/src/web/policy.rs:108-165` (`ChannelPolicy`: `new`, `is_secure_context`, `relation`, `is_same_origin`; there is no `network_reach`); `native/fetcher/src/web/fetch.rs:76-78` and `:327-329` (`asker`, the only use of `is_secure_context` in a request's path); `native/fetcher/src/broker_rules.rs:67`.

**What the design says.** script-api.md section 2 rule P8 and departure D27: "A channel served over plain `http:` is not a secure context: its scripts' requests, event streams and sockets reach only addresses that are `InChannel`", implemented as `ChannelPolicy::network_reach()`. The owner accepted DEC-7282 item 3 on 22 November 2026 ("I ACCEPT ALL RECOMMENDATIONS", the exception covering only files from disk and the local network).

**What the code does.** `is_secure_context` feeds only the local-network asker (DEC-7315). No code compares a request's relation with the channel's scheme. A plain-http channel's script may `fetch` with `credentials: "include"`, open event streams and WebSockets to any public https origin, and read whatever CORS allows. The core cannot hold the rule: it reads no payload (`protocol/src/web.rs:1465` `relay_to_client`). The script host is untrusted. TODO-7321 item 8 lists P8 as unbuilt "if the owner confirms it", but the owner already has.

**Attacker and effect.** An on-path network attacker (public Wi-Fi, a hostile router) rewrites the script of any plain-http channel the viewer opens. That script runs in the channel's partition. It can make credentialed requests to every third-party API the genuine channel's scripts signed in to, because those cookies sit in this partition's jar. It reads the answers wherever those APIs' CORS allows the channel's origin, and it can use the viewer as a request source toward any public host. This is exactly the case DEC-7282 item 3 was accepted to close. It stays within one channel's partition, so it is medium.

**Fix.** Add `ChannelPolicy::network_reach()` (P8) and check it in `fetch`, event-stream open and socket open before the mode is judged. A partition that is not a potentially trustworthy origin may reach only `Relation::InChannel`, on the first address and every redirect. Close TODO-7321 item 8 as decided, not conditional. Add a regression test with an `http://host.example/a/` partition fetching `https://other.example/` that must fail with `TypeError` (it passes today).

## P09-2 (low): A channel at a name under `.localhost` is given the loopback address space by its name, while the name is resolved through DNS

**Where.** neoteletext-browser `native/core/src/trusted_core/scripts/web.rs:150-167` (`channel_space`) and `:175-184` (`Core::partition_of`, which passes `--page-space loopback`); `native/fetcher/src/web/fetch.rs:211-218` (`is_loopback`, by name), used by `ChannelPolicy::is_secure_context` (`policy.rs:142-144`); neoteletext-renderer-teletext `crates/neoteletext-local-access/src/name.rs:72-88` (`judge_host`: with the local-access flag, `x.localhost` is `HostCheck::Resolve`, an ordinary lookup).

**What the design says.** DEC-7315 item 5: "A page's own space is that of the address its response came from." Chrome can treat `*.localhost` as loopback by name only because it never sends those names to DNS.

**What the code does.** The trusted core makes any channel whose host is `localhost` or ends in `.localhost` a loopback page, and the web client also counts it a secure context, both from the name alone. When `--allow-local-ips` is set, the channel's own fetcher resolves such a name through the system resolver and accepts a public answer.

**Attacker and effect.** This needs a resolver that answers `evil.localhost` with an attacker's address (a hostile network's DNS, on a system whose resolver does not pin `.localhost`), plus a viewer with `--allow-local-ips` who follows a link to that address. The attacker's page then runs as a loopback page: its scripts reach the listed local and loopback services with no permission prompt (DEC-7315 item 6, first rule), and P8 would not apply to it once built. It is limited to developer mode and to the flag's list, so it is low.

**Fix.** Take the page space from the address the channel's response actually came from, as DEC-7315 item 5 says, with the channel fetcher reporting it to the core. Or, more cheaply, refuse in `judge_host`/the broker any answer for `localhost` or `*.localhost` that is not a loopback address, so that the name-based judgement is always true.

## P09-3 (low): A context's top level and its `close` handling are outside the per-second budget, so navigating within the channel doubles a container's sustained CPU

**Where.** neoteletext-browser `native/script/src/container.rs:343-392` (`Container::open_with_parts`: up to `START_TIME_LIMIT`, 1 s, added to `step_used` by `after_entry`), `:399-417` (`close`, up to `CLOSE_TIME_LIMIT`), `:825` (`step` sets `step_used` to zero before anything else), `:839-856` (only a step's own time enters the `second` window that `SECOND_TIME_BUDGET` judges); `native/script/src/host.rs:1305-1340` (`navigate`: inside the channel needs no activation, 2 a second).

**What the design says.** script-api.md section 3.2 rule 3 (TODO-7271): the script time a container may use in any 60 consecutive ticks is at most `SECOND_TIME_BUDGET` (500 ms), after which it is stopped.

**What the code does.** The time a page's top level spends is added to `step_used`, which the next step discards. It never reaches the second window. The same holds for a `close` handling.

**Attacker and effect.** A channel's page script spins for just under 1 s at its top level, then from its first timer calls `nt.navigate` to another page of its own channel (allowed without the viewer, under the 2-a-second bound). The next page does the same. The container keeps one processor core busy indefinitely instead of half of one, and it is never stopped for the second budget. Hidden tabs are paused and each script host is a single thread, so the effect is bounded at one core for each visible script tab. Low.

**Fix.** Add each opening's and each `close`'s elapsed script time to the `second` window at the tick it happened (keep it out of `step_used`, or add it after the reset). Or count openings within a second against the same budget and stop the container when the sum passes it.

---

## Supply chain (no finding)

`native/script/qjs/build.sh:47-57` pins quickjs-ng v0.18.0, wasi-sdk 34.0 (Linux x86-64 binary) and wasi-libc tag `wasi-sdk-34` by SHA-256 and refuses a mismatch (`fetch`, 111-119). It unpacks each archive into a folder named by its hash, rebuilds wasi-libc without bulk memory, maps build paths away, scans the finished module for bulk-memory instructions, and compares the result with the recorded hash. The rebuild above reproduced the committed module exactly. The remaining trust is in the wasi-sdk compiler binary itself, fixed by its hash.
