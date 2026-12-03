# Security review, 3 December 2026: fix plan

The plan is in rank order, and covers every surviving finding of low severity or above. Each regression test must fail on the frozen code. Every repository is neoteletext-browser unless another is named.

## Groups to fix together
- **A. Linux confinement:** P03-1, P03-4, P03-6, P03-5, and the mknod part of P06-1.
- **B. Update chain:** P06-1, P06-3, P06-2.
- **C. Windows confinement:** P04-1, P04-3, P04-4, P05-1, P07-2.
- **D. Decoder budgets:** P10-1, P10-2, P11-1, P11-2, P11-3.
- **E. Memory limits for roles other than Script:** P10-2, P08-1.
- **F. Web client policy:** P09-1, P09-2, P08-3, P08-2, P02-3.
- **G. Helper messages into the core:** P13-1, P13-2 (adopt P15-1's targets at the same time).
- **H. Documentation:** P01-2, P04-5, P05-3, P01-3 (neoteletext-renderer-teletext), P02-2.
- **I. Supply chain:** P14-1, P02-4, P14-2, P14-3.

## High

### 1. P03-3: X11 interface (group A)
- **Fix:** the broker generates an untrusted X authority (xauth generate … untrusted) in the interface's runtime folder and passes only that. When WAYLAND_DISPLAY is set, pass neither DISPLAY nor XAUTHORITY.
- **Trade-off for the owner:** this probably loses MIT-SHM (DEC-6659 item 24).
- **Docs:** revise architecture.md:342 and native-interface-design.md:152.
- **Test:** under Xvfb, a probe confined as the interface calls XTestFakeKeyEvent and expects BadAccess, or finds the extension missing.

### 2. P03-2: sound helper
- **Fix:** split parsing from output. A decoder-confined instrument process parses instrument banks and MIDI, and only fixed-format, bounded PCM reaches the process that holds the sound socket. Failing that, connect as a restricted PipeWire client and do not mount pulse/native or read ~/.config/pulse.
- **Test:** a probe confined as the sound process that holds the socket finds no pulse/native in its runtime folder and cannot read ~/.config/pulse/cookie. On the PipeWire side, a load-module request is refused.

### 3. P03-1: process-number calls (group A)
- **Fix:** give every role a process namespace with the confined waiter. Otherwise, use seccomp to refuse prlimit64, sched_set*, ioprio_set, migrate_pages, move_pages, get_robust_list and process_madvise for any pid that is neither 0 nor the helper's own, and refuse setpriority unless it is PRIO_PROCESS on the helper itself.
- **Test:** a confine probe for each role calls prlimit64(RLIMIT_CPU) and setpriority on a sibling it does not own. It expects ESRCH or EPERM, and the sibling must survive.

### 4. P04-1: Windows shared container (group C)
- **Fix:** pass lpProcessAttributes and lpThreadAttributes to CreateProcessW (native/confine/src/windows/attributes.rs:174-175) with an access list granting only the user's SID and SYSTEM. A profile per instance is the alternative.
- **Test:** two probes of the same role call OpenProcess on each other and expect ERROR_ACCESS_DENIED. Run it on the Windows virtual machine.

### 5. P06-1: FIFO in staging (group B)
- **Fix:** in read_regular, open with O_NOFOLLOW|O_NONBLOCK, then fstat and refuse anything that is not a plain file. Remove MakeFifo, MakeSock, MakeChar and MakeBlock from writable Landlock rules, and deny mknod and mknodat in seccomp.
- **Test:** a launcher test with staging/<v>/manifest as a FIFO asserts that prepare returns and the folder is removed. It hangs today.

## Medium

### 6. P12-1: address field
- **Fix:** when not editing, if the scheme and host do not fit, right-align the end of the host behind an ellipsis, dropping the path first. Apply the same rule to the fallback tab title in Session::tabs.
- **Test:** an address with a host wider than the field asserts that the last label is drawn inside the text area.

### 7. P09-1: rule P8 (group F)
- **Fix:** add ChannelPolicy::network_reach. In fetch, event-stream open and socket open, checking the first address and every redirect, a partition that is not a potentially trustworthy origin may reach only InChannel addresses.
- **Test:** the partition http://host.example/a/ fetching https://other.example/ fails with TypeError.

### 8. P02-1: flashing
- **Fix:** refuse a NAPLPS blink whose full cycle is under a third of a second. Add a per-page bound on large-area luminance change per second covering rows, ReGIS, NAPLPS and sixel, which defers changes that come too fast.
- **Test:** blink with on=1, off=1 is refused, and a script alternating full-screen fills produces at most 3 transitions a second.

### 9. P10-2: decoder tables (groups D and E)
- **Fix:** drop a sub-page's receiver row when the store evicts it, and stop adding to started_pages once full_told is set. Give Role::Decoder an operating-system memory limit.
- **Test:** feed P10's ln and headers inputs and assert that both tables stay at or under store_pages entries.

### 10. P10-1: object records (group D)
- **Fix:** keep one record per object number, a Scope::One record replacing the held one, and keep the byte count up to date as records change instead of recounting.
- **Test:** 200,000 Scope::One records leave at most MAX_OBJECTS held, and the work done counts in linear time.

### 11. P11-1: stream restarts (group D; neoteletext-browser, renderers unchanged)
- **Fix:** keep the work allowance and the RepaintBudget in RegisPages and NaplpsPages, keyed by sub-page, so they survive a Page rebuild, and charge the sheet that is fed again to them.
- **Test:** N one-byte offset-0 records cost at most one allowance plus N × WORK_PER_BYTE.

### 12. P11-2: eviction replay (group D)
- **Fix:** never evict the sub-page on screen, and allow at most one restore per sub-page per allowance interval.
- **Test:** repeated four-record eviction cycles cost work bounded by the bytes received.

### 13. P11-3: NAPLPS repaints (group D)
- **Fix:** a repaint budget per sub-page, charged with compose_work() and carried across rebuilds as in item 11. When over budget, merge the damage into a later repaint.
- **Test:** a NAPLPS form of repaints_are_held_to_the_budget_and_the_last_scene_is_shown.

### 14. P08-1: upload bodies (group E)
- **Fix:** take the tab's place when a body is announced, or bound the upload bytes held per tab and per process, refusing with Busy or TooLarge. Give the web client role a kernel memory limit.
- **Test:** 33 unfinished uploads on one tab are refused past the bound.

### 15. P13-1: pick records (group G)
- **Fix:** in check_pick, refuse any run whose drawing is neither 0 nor one of the origins. Truncate the targets in send_picture_targets to MAX_PICK_ORIGINS.
- **Test:** read_from_decoder refuses one origin with 2,000 distinct-drawing runs.

### 16. P03-4: terminal (group A)
- **Fix:** give the helpers and the core standard error as a pipe the broker relays, as on Windows, or /dev/null.
- **Test:** a confined probe finds that descriptor 2 is not a terminal (isatty is false).

### 17. P03-5: named sockets (group A)
- **Fix:** pivot the interface and sound helper into an empty tmpfs root holding bind mounts of only their permitted paths and sockets. Correct sandboxing-security.md:39.
- **Test:** a probe connects to a socket made in $HOME outside the allowed paths and expects ENOENT or EACCES.

### 18. P04-2: macOS interface reads
- **Fix:** narrow the reads to the measured plists, or to user-preference-read for those domains, and narrow /Library to the fonts, keyboard layouts and input methods.
- **Test (by hand on the Mac, check C2):** a probe confined as the interface fails to cat a third-party application's plist.

### 19. P04-3: Windows interface job (group C)
- **Fix:** add JOB_OBJECT_UILIMIT_HANDLES for the interface, then measure the IME, drag and drop, and dialog ownership.
- **Test (check C3):** EnumWindows with GetWindowTextW, run from a probe confined as the interface, fails.

### 20. P01-1: core dependency tree
- **Fix:** move broker_rules, arguments, and the web::local and web::policy parts they use into a crate with no network dependency, and drop neoteletext-fetcher from core/Cargo.toml. Add a deny list for network crates to check_dependency_trees, and update security-analysis.md section 5.8.
- **Test:** check_dependency_trees fails today. It must also fail if hyper is added back.

## Low

### 21. P05-2: script reads
- **Fix:** pass the grant's identity into read_script and refuse a mismatch. Allow only the script names the granted page declared, or document the exception in security-analysis.md section 5.8.
- **Test:** replace the granted folder with a new folder at the same path and expect the script read to be refused.

### 22. P08-3: mixed content (group F)
- **Fix:** give Outgoing the declared space, and refuse in Pool::send once the peer is known and before send_request, in the same order the WebSocket path uses.
- **Test:** an https partition fetching http to a public address with targetAddressSpace local sends no bytes.

### 23. P09-2: *.localhost (group F; neoteletext-browser and neoteletext-renderer-teletext)
- **Fix:** take the page space from the address the response actually came from, or refuse any non-loopback resolver answer for localhost or *.localhost.
- **Test:** with the flag on, evil.localhost resolving to a public address is refused, or is not given the loopback space.

### 24. P08-2: TLS resumption (group F)
- **Fix:** rebuild the ClientConfigs on ForgetJar, and keep a separate store for requests without credentials, or turn resumption off for them.
- **Test:** after ForgetJar, a TLS handshake to a local test server is not resumed.

### 25. P06-2: TUF rollback record (group B)
- **Fix:** start the chain from the stored root.json when it verifies and its version is at least the floor's and the built-in root's.
- **Test:** rotate the timestamp key, check twice, then serve the first post-rotation timestamp. The check must refuse it.

### 26. P06-3: copy before signature (group B)
- **Fix:** check manifest.sig before copying on Linux and Windows, bound the total of the lengths on macOS, and remove a failed copy at once.
- **Test:** a staged folder with a bad signature and large sparse files copies no file.

### 27. P09-3: script time budget
- **Fix:** add the time spent opening and closing a context to the second window.
- **Test:** a script spinning 0.9 s at its top level and then navigating within its channel is stopped within the budget.

### 28. P03-6: descriptors (group A, with P07-2)
- **Fix:** call close_range(3, ~0, CLOSE_RANGE_CLOEXEC) in hold_only on Linux, keeping the one descriptor that must be inherited.
- **Test:** run a_descriptor_left_inheritable_does_not_reach_a_helper on Linux.

### 29. P05-1: single-instance pipe (group C)
- **Fix:** in connect, check that the server process's token user, found with GetNamedPipeServerProcessId, is the current user, and create the pipe with an access list.
- **Test:** on the Windows virtual machine, a pipe pre-created by another account is refused.

### 30. P04-4: mitigation policy (group C)
- **Fix:** set the CET shadow-stack and strict-CFG bits for every role except the interface and sound helper, then measure, choosing the variants under decision 58.
- **Test:** GetProcessMitigationPolicy on a fetcher reports shadow stacks on.

### 31. P02-2: LaunchServices (group H)
- **Fix:** run the TODO-1435 probe and an appleevent-send probe. If LaunchServices opens addresses, deny or broker that path.
- **Test:** the probe itself, by hand on the Mac.

### 32. P02-3: rate limits (group F)
- **Fix:** add partition-wide and browser-wide counters, or record the per-tab design as accepted and close TODO-7273.
- **Test:** the same script in 4 tabs is held to the partition rate.

### 33. P13-2: core harness (group G)
- **Fix:** add a hostile-helper round that feeds Core::decoded, Core::fetched and the sound and keyboard handlers values the readers accept, and add the four P15-1 targets to native/fuzz.
- **Test:** the round finds P13-1 on the current code.

### 34. P07-1: dock menu
- **Fix:** take the window handle and read ns_view inside the function, or make it unsafe fn with a # Safety section.
- **Test:** none needed; the signature change is checked at compile time.

### 35. P02-4: QuickJS watch (group I)
- **Fix:** list quickjs-ng, wasi-libc and the polyfill in licensing.md, and add a dated gate step or a to-do that checks them against upstream security releases.
- **Test:** the gate step fails when the recorded check date is stale.

### 36. P14-1: git+file sources (group I)
- **Fix:** release scripts refuse a lockfile containing `source = "git+file:`. Push the pins and move them to the github.com/neoteletext sources, then correct installation-and-updates.md:367 and the header of build-linux.sh. Do P14-3's --locked and font SHA256SUMS at the same time.
- **Test:** the release scripts refuse today's lockfile.

### 37. P01-2: threat documents (group H)
- **Fix:** add the script host and the general web client to security-analysis.md sections 1, 4 and 5. Correct sections 5.1, 5.8 (as P05-3 asks) and 17 item 6, and architecture.md sections 6.1 and 6.5. Correct P04-5's comments and docs, add P01-3's rows to neoteletext-renderer-teletext THREAT-MODEL.md, and revise DEC-7502 item 11.
- **Test:** documentation only, so none.
