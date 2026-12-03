# P07: every unsafe block

Frozen targets: neoteletext-browser `reqresp` at 70c0025c, neoteletext-renderer-teletext at 4badd6dc, ReGIS renderer at 5cab7d7, NAPLPS renderer at 60e8816. Paths are relative to the repository root.

## What was read

- **Inventory.** A grep for `unsafe {`, `unsafe impl`, `unsafe fn` and `unsafe extern`, plus `no_mangle`, `export_name`, `link_section`, `static mut` and `transmute`, across all four repositories.
  - The browser has 380 sites, all under `native/`: confine 180, sound-output 58, dialog 35, dock-menu 29, os-install 27, secret-store 25, presenter 24, web-opener 2.
  - The teletext engine, the ReGIS renderer and the NAPLPS renderer have none. Every engine crate's `lib.rs` has `forbid(unsafe_code)` (REQ-SEC-015), and every remaining `unsafe` hit is a comment or a string.
  - The browser's fetcher, installer, script, sound, protocol and tuf workspaces have no unsafe code. Their hits are comments, or `CORS-unsafe` and `unsafe-url`. The workspace and `tuf/` forbid `unsafe_code`. The eight crates listed above deny it in their own `[lints]`, allow it per module with a reason, and set `clippy::undocumented_unsafe_blocks`. The module-wide `allow(undocumented_unsafe_blocks)` from October I9 is gone.
  - The only `transmute`s are the two `IMP` casts in `native/dock-menu/src/mac.rs:407,473`.
- **Every block was read in full, with its SAFETY comment checked against the call it covers.**
  - `confine`: `unix/{descriptors,termination,hang_up,opening,time,usage,limits,memory,own_time}.rs`, `linux/{processes,namespace,runtime,scheduling,probe}.rs`, `macos/probe.rs`, `windows.rs` and `windows/{handles,attributes,process,job,container,acl,instance,connector,time,foreign_window}.rs`. `windows/tests.rs` was only skimmed, because it is compiled for tests only.
  - `sound-output/src/{alsa,macos,windows}.rs`, which hold the audio threads and callbacks.
  - `presenter/src/{shared_memory,wayland,x11,macos,windows}.rs`.
  - `dialog/src/{windows,macos}.rs`, `dock-menu/src/mac.rs`, `secret-store/src/{macos,windows}.rs`, `os-install/src/windows.rs` (the diff since October) and `web-opener/src/windows.rs`.
- **Checked specifically:**
  - Buffer lifetimes passed to the system: the attribute-list values live until `CreateProcessW`; the `CGDataProvider` copy; the WASAPI and Core Audio buffers; the `SetDIBitsToDevice` rows.
  - COM and Objective-C reference counts: the `IFileDialog` and `IShellItem` vtable layouts, checked against `shobjidl_core.h` order; the `Retained` and `autorelease_return` calls; the Create and Copy rule in the keychain code.
  - Handle ownership and `forget` in `spawn_in`, and that the handle list and STARTUPINFO standard handles agree.
  - `SCM_RIGHTS` receive bounds. October L1 (alignment) and L2 (`cmsg_len` clamp) are fixed as F-56 and F-57.
  - Wayland and X11 shared memory: sealed `SHRINK` for the compositor, and `ShmAttachFd` read-only for the X server.
  - Signal safety: the `pre_exec` closures only call `fcntl`; the termination handler only calls `write` and saves errno.
  - The single-thread precondition of `fork` in `linux/processes.rs`. It is guarded in practice: `unshare(CLONE_NEWUSER)` fails in a process with more than one thread and runs first.
  - Lengths returned by the system or a peer: `CFDataGetLength`, `CredentialBlobSize`, `GetDisplayName`, `GetFinalPathNameByHandleW`, `ConvertSidToStringSidW` and `F_GETPATH` are all bounded.
  - October L3 is fixed: the empty Windows environment block now ends in two zeros.

## What was run

Nothing. Every block that might have been worth exercising makes foreign calls that Miri cannot run (`recvmsg`, COM, Core Audio, ALSA), and no block raised a doubt that a run would settle.

## Not covered

- Windows and macOS code was reviewed by reading only, on Linux. The Windows connector (`confine/src/windows/connector.rs`) is itself marked "not yet run on Windows".
- The safety of third-party crates' internals: objc2, windows, windows-sys, wayland-backend, x11rb and rustix.
- Policy gaps of the sandboxes. These are memory-safety questions only; policy belongs to other packages.

## Findings

### P07-1 (low): `dock_menu::pointer_in_view` is a safe function that dereferences any address it is given

- **Location:** neoteletext-browser `native/dock-menu/src/mac.rs:487-497`, `pointer_in_view(view: usize)`.
- **Defect:** the function is a safe `pub fn`. It casts an arbitrary `usize` to `*const NSView`, turns it into a `&NSView` and sends it messages.
  - Its SAFETY comment ("the caller gives the address of a view its window holds alive") puts a precondition on the caller that the type system does not enforce. A safe caller that passes a stale or wrong value causes undefined behaviour on the main thread, with no `unsafe` at the call site.
  - Requirement 10.12 asks that unsafe code be encapsulated soundly, so this is a soundness defect of the API.
- **Today's caller:** the only caller (`native/interface/src/app/files.rs:60`) passes `view.ns_view.as_ptr() as usize` from the live window's handle. No exploitable path exists today.
- **Attacker:** none directly. The risk is that a later caller in the interface (a sandboxed but compromisable process) passes a value that a page or a peer can steer, and the type system gives no warning.
- **Evidence (read):**

  ```rust
  pub fn pointer_in_view(view: usize) -> Option<(f64, f64)> {
      MainThreadMarker::new()?;
      let view: &NSView = unsafe { (view as *const NSView).as_ref() }?;
  ```

- **Fix:** take the window handle itself, for example `&impl HasWindowHandle`, or `AppKitWindowHandle` borrowed from it, and read `ns_view` inside the function. Alternatively, mark the function `unsafe fn` and give it a `# Safety` section.

### P07-2 (info): a helper's inheritable pipe ends can be inherited by the file chooser the broker starts on another thread (Windows), and by any child started during the close-on-exec window (macOS)

- **Location:** neoteletext-browser `native/confine/src/windows/handles.rs` `pipe()` (both ends created with `bInheritHandle = 1`), and `native/confine/src/windows.rs` `spawn_in`.
  - The helper's ends stay inheritable from creation, through container creation, the ACL grant, job creation and `CreateProcessW`, until they are dropped.
  - Meanwhile `native/core/src/broker.rs:434` (`Chooser::start`) and `:558` (`ask_chooser`) start the chooser with `std::process::Command` on a thread of its own.
- **Defect:** on Windows, the standard library's `Command::spawn` calls `CreateProcessW` with `bInheritHandles = TRUE` and no handle list, so it inherits every inheritable handle in the broker at that moment.
  - `spawn_in` restricts its own child with `PROC_THREAD_ATTRIBUTE_HANDLE_LIST`, but nothing stops a concurrent standard-library spawn from inheriting the same handles.
  - A chooser started during that window holds copies of a helper's stdin and stdout pipe ends, and of its channel or connector pipe ends. The same applies, for a few microseconds, to the broker's own ends before `keep_ours` runs.
  - On macOS, `hold_only` closes the equivalent race for helpers only. The chooser's `Command` does not use it.
- **Effect:** the chooser is the browser's own unconfined program, so no boundary is crossed. The handles give it nothing a user-level process lacks.
  - The visible effect is robustness: while the dialog is open, the broker does not see end-of-file on that helper's output after the helper dies, because the chooser still holds the write end.
- **Fix, if wanted:** create each pipe non-inheritable and make only the helper's end inheritable just before `CreateProcessW`, under a lock that the broker's other spawns also take. Alternatively, start the chooser through `confine`'s own spawn path with an explicit handle list.
- **Evidence:** read only; not run on Windows.

## Sound, not repeated as findings

- `descriptors::receive` refuses truncated or foreign control messages and clamps `cmsg_len` to what the kernel wrote.
  - On `MSG_CTRUNC` (Linux) it returns before wrapping the descriptors that did fit, so those stay open in the receiver. The sender is always the trusted broker, which sends at most two descriptors, so this has no security effect.
- The Core Audio render callback is null-checked, alignment-checked and length-clamped to `mDataByteSize`. The callbacks are freed only after the unit is disposed of and the listener removed. WASAPI's `GetBuffer` and `ReleaseBuffer` are balanced on every path, and the event handle is closed after the client is released.
- The ALSA PCM handle is used by one thread. `snd_pcm_writei` is passed whole frames, and its return value is clamped.
- The shared-memory `Mapping` is unmapped once; `grow` maps the new region before it unmaps the old one.
- The keychain and Credential Manager code bounds the secret before copying it, wipes the blob, and frees it once with `CredFree`.
