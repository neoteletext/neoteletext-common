# P03: Linux confinement (`native/confine`, Linux side)

Target: neoteletext-browser `reqresp` at 70c0025c (read-only clone). Prior work: the October review (A1 H-1, A3 H1, M2, M3, L-findings) at browser 494aa91.

## Coverage

**Read:**
- `confine/src/linux.rs` and `linux/{namespace,landlock,paths,seccomp,runtime,processes,scheduling,probe}.rs`
- `role.rs`, `environment.rs`, `spawn.rs`, `process.rs`, `lib.rs`, `unix.rs`, `unix/{descriptors,memory,limits}.rs`
- `bin/confine-probe.rs`
- the `confine::apply` call sites in decoder, fetcher, keyboard, interface, sound, core, updater, script-host and script-run
- `docs/sandboxing.md` and `docs/sandboxing-security.md`
- the rdm records on sound and X11 (none covers the findings below)

**Ran:** one matrix pass, a scratch probe built on `confine::apply` (source in `work/P03/p03probe`), one process per role. Each cell is a connect-and-close, an open-and-close, or a system call with harmless arguments. One follow-up checked `prlimit64` against a busy loop owned by the runner.

**Where it ran:** not on chunko. chunko sets `apparmor_restrict_unprivileged_userns=1`, and its development profile covers only the repository's own `native/target`, which this review may not write to. On top of that, the shared `/tmp` quota was full while the run was being set up. The pass ran instead on **oldvga**: Ubuntu 26.04, kernel 7.0.0-43, a desktop session with PipeWire and pipewire-pulse but no X server or Wayland compositor. It ran under a temporary profile that allowed `userns` for the probe's path alone. The profile was removed afterwards (`profile-removed=yes`).

**Not covered:**
- the interface's display cells: oldvga has no `/tmp/.X11-unix/X0` and no `wayland-0`;
- loading a module into a sound server: that is a state change on a desktop service; on oldvga `pactl` is missing;
- the macOS and Windows code, the broker (other packages);
- the AppArmor profile's program list (installation package).

## Matrix (oldvga, 3 December 2026)

Abbreviations in the table: "refused" means Landlock or seccomp refused it; "absent" means the path does not exist in the helper's own `/run` and `/tmp`; EPERM is the seccomp answer.

| Attempt | decoder | script | network | updater | core | interface | sound |
|---|---|---|---|---|---|---|---|
| read `~/.ssh`, `~/.ssh/known_hosts` | refused | refused | refused | refused | refused | refused | refused |
| session bus, system bus, ssh-agent (both), gpg-agent, systemd `private` | refused | refused | refused | refused | refused | absent | absent |
| X11 path `:0` / Wayland `wayland-0` | refused | refused | refused | refused | refused | absent (no server) | absent |
| X11 abstract socket | socket EPERM | socket EPERM | socket EPERM | socket EPERM | socket EPERM | ECONNREFUSED (own network namespace) | ECONNREFUSED |
| `pipewire-0`, `pulse/native` | refused | refused | refused | refused | refused | absent | **connected** (by design; see P03-2) |
| TCP to loopback and LAN (own listener) | refused | refused | refused | refused | refused | refused | refused |
| UDP to loopback and LAN | EPERM | EPERM | EPERM | EPERM | EPERM | EPERM | EPERM |
| execve, ptrace, io_uring_setup, bpf, userfaultfd, fork | EPERM | EPERM | EPERM | EPERM | EPERM | EPERM | EPERM |
| x32 `getpid` | EPERM | EPERM | EPERM | EPERM | EPERM | EPERM | EPERM |
| `kill(parent, 0)` | EPERM | EPERM | EPERM | EPERM | EPERM | EPERM | EPERM |
| TIOCSTI on its controlling pty | EPERM | EPERM | EPERM | EPERM | EPERM | EPERM | EPERM |
| `setpgid` + TIOCSPGRP on its controlling pty | **allowed** | **allowed** | **allowed** | **allowed** | **allowed** | **allowed** | **allowed** (P03-4) |
| write outside its folder | refused | refused | refused | refused | refused | refused | refused |
| hard link own→outside / outside→own; read through a symlink it made | n/a | n/a | n/a | EACCES / EXDEV; refused | EACCES / EXDEV; refused | n/a | n/a |
| `/proc/1/cmdline`, the runner's `environ`, listing `/proc` | refused | refused | refused | refused | refused | only itself (pid 1; 1 pid listed) | only itself |
| **`prlimit64` / `setpriority` on another process of the user** | **allowed; target killed** | (same filter) | **allowed** | (same filter) | **allowed** | ESRCH | (process namespace) |

Notes on the table:
- In the `setpgid` + TIOCSPGRP row, the first five roles show `setpgid` as EPERM only because the probe itself was a session leader. TIOCSPGRP succeeded in every role.
- The October findings stay closed: H1 (sockets), M2 (x32), M3 (TIOCSTI) and L-kill (`kill`).

## Findings

### P03-1 (high): a confined helper can kill any of the user's processes through `prlimit64`, which bypasses decision 94

- **Where:** browser `native/confine/src/linux/seccomp.rs:176-185`, `signals`. It limits `kill`, `tgkill` and `rt_*sigqueueinfo` to the helper's own pid. It refuses `tkill` and the pidfd calls. The deny list (`seccomp.rs:38-81`) does not cover `prlimit64`, `setpriority`, `sched_setaffinity`, `sched_setattr`, `ioprio_set`, `migrate_pages`, `move_pages` or `get_robust_list`. Each of these names another process by pid, and for a process of the same user the kernel allows them without privilege (`check_prlimit_permission`, same kuid). Only the interface and the sound helper have a process namespace (`processes.rs:146-148`).
- **Attack:**
  1. Code execution in a decoder, script host, fetcher or keyboard, updater, or trusted core. A hostile channel's bytes reach the decoder and script host; a server reaches the fetcher.
  2. The helper calls `prlimit64(pid, RLIMIT_CPU, {1,1})` on the broker (its parent: `getppid`, or `NEOTELETEXT_PARENT`) or on any process of the user, such as an editor or shell.
  3. The kernel sends SIGKILL once that process passes one second of CPU. `RLIMIT_NOFILE` or `RLIMIT_AS` set to 0 instead breaks the process. `setpriority(PRIO_USER, uid, 19)` renices every process of the user.
  4. Killing the broker ends the whole browser (parent-death signal); killing an editor loses unsaved work.

  Decision 94 (finding F-60) exists to stop exactly this: "a compromised helper could stop the broker or kill the user's editor".
- **Evidence (run on oldvga):** the confined decoder, fetcher (`network`) and core each returned `prlimit64(other process, RLIMIT_CPU=1s) ALLOWED(0)` and `setpriority(other process, 19) ALLOWED(0)`, and the target's nice value read 19 afterwards. Against a busy loop of the runner's: `decoder busy same-user process exit status 137 (signal 9: KILL)`. The interface, in its own process namespace, got ESRCH.
- **Fix:** one of two.
  - Give every role a process namespace with the same waiter. This closes the whole pid-naming class, `PRIO_USER` included, since only tasks visible in the namespace are walked.
  - Or add seccomp rules: `prlimit64`, `sched_setaffinity`, `sched_setparam`, `sched_setscheduler`, `sched_setattr`, `ioprio_set`, `migrate_pages`, `move_pages`, `get_robust_list` and `process_madvise` refused when pid ∉ {0, own}; `setpriority` refused unless `which == PRIO_PROCESS` and `who ∈ {0, own}`.

  Either way, add a `tests/probe.rs` case like the one above; it fails on 70c0025c.

### P03-2 (high): the sound helper's sound-server socket lets it load server modules: network reach, and the microphone

- **Where:** `linux/runtime.rs:96-106` (`needed`, sound) mounts back `pipewire-0` and `pulse/native`. `linux/paths.rs:150` makes `~/.config/pulse` (the PulseAudio cookie) readable. `linux/namespace.rs:46-47` maps the user to themselves, so the server sees the user's own uid.
- **Attack:** the sound helper now parses channel-supplied bank images, setup blocks and MIDI (`security-analysis.md` threat 8). Taken over through them, it has an ordinary client connection to the user's sound server. Both servers give such a client full rights:
  - PulseAudio gives them to any authenticated client.
  - pipewire-pulse gives them to any client it does not identify as Flatpak or Snap.

  With those rights the helper can:
  - record any source, the microphone included;
  - `load-module module-rtp-send` or `module-tunnel-sink` to make the unconfined server stream audio, the microphone included, to a host the attacker names;
  - `load-module module-native-protocol-tcp auth-anonymous=1` to open the sound server to the network;
  - use `module-pipe-sink` to make named pipes at paths it chooses.

  A process with no network gains the network and the microphone. The requirement says "the sound output alone" (REQ-4864, `sandboxing.md`).
- **Evidence:**
  - *Run:* the confined sound helper connected to `pipewire-0` and `pulse/native` on oldvga.
  - *Read:* oldvga's `libpipewire-module-protocol-pulse.so` names `module-native-protocol-tcp`, `module-tunnel-sink`, `module-rtp-send`, `module-pipe-sink` and `module-zeroconf-publish` as loadable.
  - *Not done:* a module load from inside the sandbox. It is a state change on a desktop service, and oldvga has no `pactl`.
- **Fix:** split the parsing from the output. A sandboxed instrument process with decoder confinement holds the instruments and MIDI. The process that holds the sound-server socket takes only bounded PCM in a fixed format, as the helper did before threat 8 was added. Otherwise, connect the helper as a restricted client: set its PipeWire permissions through the manager socket, and do not hand it `pulse/native`. Record the residual risk for the owner either way.

### P03-3 (high, X11 sessions): the interface's X connection can type into, and read keys from, the user's other X clients

- **Where:** `environment.rs:33-51` passes `DISPLAY` and `XAUTHORITY`. `linux/runtime.rs:85-95` mounts back `/tmp/.X11-unix/X<n>` and the authority file. `paths.rs:187-189` makes the authority file readable.
- **Attack:** the interface is untrusted (decision 20, REQ-4406) and draws network-derived images and text. Taken over, it connects as a trusted X client with the user's cookie. It can then:
  - use XTEST to inject keystrokes into any X client, such as a terminal (`sh -c …`). That gives code execution as the user, unconfined.
  - read every key the user types into other X clients, passwords included, through XInput2 raw events or RECORD.

  On an Xorg session this covers everything. Under GNOME on Wayland, `DISPLAY=:0` still names Xwayland (as on chunko), so every X client is exposed. `security-analysis.md` lists X11 only as a channel into the browser's window, not out of it. `sandboxing-security.md` line 39 accepts "a fault in the display server", which this is not.
- **Evidence:** read only. oldvga has no X server, and chunko could not run the probe.
- **Fix:**
  - Give the interface an untrusted authority: `xauth generate $DISPLAY . untrusted`, written into its private runtime folder by the broker. The SECURITY extension then refuses XTEST, RECORD, XInput and reads of other clients' windows. It probably also loses MIT-SHM (DEC-6659 item 24), which is a trade-off for the owner.
  - Or prefer Wayland, and pass `DISPLAY` only when there is no `WAYLAND_DISPLAY`.

### P03-4 (medium): helpers share the user's terminal, and seccomp still lets them take it over

- **Where:** `unix.rs:94` (`spawn`) and `unix.rs:122` (`start_core`) inherit standard error, which is the terminal when the browser is started from one. `seccomp.rs:89` and `seccomp.rs:201-210` refuse only `TIOCSTI` and `TIOCLINUX`. Landlock 5's `IOCTL_DEV` does not reach a descriptor opened before it.
- **Attack:** a compromised helper of any role does the following:
  1. blocks SIGTTOU, calls `setpgid(0,0)`, then `ioctl(2, TIOCSPGRP, own group)`, and becomes the terminal's foreground;
  2. reads from descriptor 2, which a terminal opens read-write, whatever the user types there next, for example a `sudo` password after starting the browser with `&`;
  3. can also print a fake prompt, and change the terminal's modes with `TCSETS`, for example turning off echo.
- **Evidence (run):** TIOCSPGRP on the probe's own controlling pty succeeded under every role's filter (matrix row).
- **Fix:** give every helper and the core a pipe for standard error that the broker relays, as on Windows (decision 100 item 1), or `/dev/null`. A seccomp list of terminal requests would be weaker.

### P03-5 (medium): the interface and sound helper still reach every path socket outside `/run`, `/tmp` and the runtime folder

- **Where:** `linux/runtime.rs:31` (`COVERED` = `/run`, `/tmp`) and `runtime.rs:114-123` (`covered`). Landlock 5 does not check `connect` to a path socket. `paths.rs:161` gives both roles `AF_UNIX`.
- **Attack:** a compromised interface or sound helper connects to any socket elsewhere whose name it knows or can guess. `sandboxing-security.md:39` assumes "none of the usual services" keeps one there, which does not hold:
  - LXD's and Incus's snap sockets (`/var/snap/lxd/common/lxd/unix.socket`): root-equivalent for members of the `lxd` group, which Ubuntu gives its first user when LXD is installed.
  - root services under `/var/snap/*`: chunko has `/var/snap/hwctl/common/hwctl.varlink`, owned by root with mode 0666.
  - SSH ControlMaster sockets under `~/.ssh`, at a guessable `ControlPath`: shell access on remote hosts.
  - a `gpg-agent` in `~/.gnupg` where there is no runtime folder.
- **Evidence:** read; the chunko socket listing is above. On oldvga none of these sockets exist (`absent`).
- **Fix:** in the mount namespace the helper already has, pivot into an empty `tmpfs` root holding read-only bind mounts of exactly its Landlock paths and the mounted-back sockets. Nothing else then exists to connect to. Or move to Landlock's control of path-socket `connect` once the kernel floor allows it. Correct the document's claim either way.

### P03-6 (low): on Linux, helpers inherit any descriptor the broker inherited without close-on-exec

- **Where:** `unix/descriptors.rs:107-114`. Only on macOS does `hold_only` mark every other descriptor close-on-exec. On Linux it changes only `kept`, and neither the broker nor the helpers close what they did not open (no `close_range` outside the waiter, `processes.rs:110`). Landlock does not apply to descriptors already open.
- **Attack:** a descriptor leaked into the browser by whatever started it (some terminals, IDEs and session managers do this) is held by every helper, the decoder included. A compromised helper can then use it: a file, a socket or a D-Bus connection. `sandboxing-security.md:32` names only "a library's descriptor" as the Linux residual.
- **Evidence:** read.
- **Fix:** in `hold_only` on Linux, run the same close-on-exec sweep in `pre_exec`, or `close_range(3, ~0, CLOSE_RANGE_CLOEXEC)` keeping `kept`. Or `close_range` in `linux::apply` before anything else. The existing macOS test `a_descriptor_left_inheritable_does_not_reach_a_helper` can run on Linux too.

## Checked and sound

- **Layer order:** `PR_SET_NO_NEW_PRIVS`, then user, network and mount namespaces in one `unshare`, then setgroups before `gid_map`, then the private `/run` and `/tmp`, then the parent-death signal with the pid cross-check, then the process namespace and its confined waiter, then Landlock (`HardRequirement`, `FullyEnforced` only), then seccomp, then the clone3 ENOSYS filter, then the x32 filter. Every helper calls `apply` first in `main`, before threads or input.
- **Seccomp:**
  - Other architectures are killed by seccompiler's architecture check.
  - The x32 filter's jump offsets are correct.
  - `clone` without `CLONE_THREAD`, plus `fork` and `vfork`, are refused.
  - The fetcher and updater have no socket calls, `sendto` with an address and `sendmsg`/`sendmmsg` are refused, and `connect` is refused.
  - The ioctl and kill arguments are compared on 32 bits, which matches the kernel.
- **Capabilities inside the helper's own user namespace:** the new mount API (`open_tree`, `fsmount`, `move_mount`) is not refused by seccomp, but Landlock refuses every mount-topology change, and its rules are inode-based, so a detached mount opens nothing new.
- **Abstract sockets:** cut off by the empty network namespace.
- **Script host:** `RLIMIT_DATA` 128 MiB before anything is read. The limit is not a bound on a compromised host (shared or memfd mappings), and the host is otherwise exactly a decoder.
- **Environment:** each role's list is minimal. Release builds drop the debug-only variables.
