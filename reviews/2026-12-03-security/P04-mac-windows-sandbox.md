# P04: macOS and Windows confinement

Browser `reqresp` at 70c0025c (frozen clone). Reviewer package P04.

## Scope and method

**Read:** `native/confine/src/{lib,role,spawn,environment,macos,unix,windows}.rs`, `confine/src/windows/{attributes,container,job,acl,handles,process,foreign_window}.rs`, `confine/src/unix/{memory,descriptors}.rs` (`hold_only`), `confine/src/broker/server.rs` (`start_helper`), `core/src/broker.rs` (chooser, `updater_grant`, `viewer_keys_key`), `chooser/src/main.rs` (argument parsing), `launcher/src/{windows,start}.rs`, `launcher/src/macos/translocation.rs`, `os-install/src/{lib,windows}.rs` (`restrict_dll_search`), `installer/build.rs`, `launcher/build.rs`, `stub/build.rs`, `launcher/src/trial.rs` (`copy_and_accept`), `update/src/accept.rs` (`copy_release`), `secret-store/src/lib.rs`. Also `docs/sandboxing.md`, `docs/sandboxing-security.md`, the macOS and Windows rows of `docs/security-analysis.md`, the October review (A3 H4, M6, F-52), and rdm TODO-7292.

**Ran:** nothing. Every claim that needs macOS or Windows to settle has a by-hand check below.

**Not covered:** Linux confinement (another package). The broker's request protocol beyond `start_helper`. The update chain (P06). The contents of Apple's `system.sb` on the owner's Mac: it was not read, so what it allows every role is unverified (check C5).

## October findings

- **H4 (Windows: the interface has the network): fixed.** The interface now starts in its own AppContainer, `NeoTeletext.Interface`, with no capabilities (`confine/src/windows.rs:111-116` `spawn`, `windows/container.rs:71` `container`, `windows.rs:163` gives an empty capability list to every role). The regression test is `the_interface_reaches_no_network_and_no_user_file` (`confine/src/spawn/tests.rs:121`). Not regressed.
- **M6 (installer DLL planting): fixed.** `/DEPENDENTLOADFLAG:0x800` is set for the installer, the launcher and the stub (`installer/build.rs:45`, `launcher/build.rs:20`, `stub/build.rs:20`). `SetDefaultDllDirectories(LOAD_LIBRARY_SEARCH_SYSTEM32)` is the first statement of `main` in the installer and the launcher (`installer/src/main.rs:41`, `launcher/src/main.rs:28`, implemented in `os-install/src/windows.rs:35-41` `restrict_dll_search`). `scripts/updates-e2e.ps1:328` checks that the flag is present. Not regressed.

## Findings

### P04-1 (high, by reading): on Windows, helpers of the same role share one AppContainer, so a compromised helper can likely open the process of another channel's or site's helper

- **Where:**
  - `confine/src/windows/container.rs:63-73` `container`: there is one fixed profile per role: `NeoTeletext.Decoder`, `.Script`, `.Fetcher`, `.Interface` and so on.
  - `confine/src/windows/attributes.rs:283-295` `start`: `CreateProcessW` is called with null `lpProcessAttributes` and `lpThreadAttributes` (lines 287-288).
- **What happens:**
  - Every decoder, every fetcher (one per channel or partition) and every script host (one per tab and channel) runs under the same package SID as the others of its role.
  - With no security descriptor given, the new process and thread objects get their DACL from the default DACL of the new process's AppContainer token. That default DACL grants `GENERIC_ALL` to the package SID itself (the container needs it to open its own objects).
  - Both processes run at low integrity, so the mandatory label does not stop one opening the other.
  - The result: any process in `NeoTeletext.Fetcher` can probably `OpenProcess(PROCESS_ALL_ACCESS)` on every other fetcher, and likewise for decoders and script hosts. Process IDs can be guessed by stepping through multiples of 4. Win32k and the job's UI limits do not cover `OpenProcess`.
  - The containers also share each profile's writable `AC` folder and registry hive under `%LOCALAPPDATA%\Packages\<name>`. Those persist across runs and are shared by every instance of the role.
- **Attacker and effect:** a hostile channel gains code execution in its own fetcher or decoder through a parser bug, or a hostile site's script escapes the interpreter into its script host. It then reads or writes the memory of another channel's fetcher, decoder or script host: that channel's page content, its requests, its partition token, and what it sends back to the core. This is one channel affecting another's data. It breaks the private-window separation (REQ-3919) and gives a compromised helper more than its pipe.
- **macOS:** does not have this problem. Every profile denies `process-info*` except for the process itself (`macos.rs:127-129`), and `(deny default)` covers `mach-priv-task-port` and signals.
- **Fix:** pass `lpProcessAttributes` and `lpThreadAttributes` with an explicit security descriptor whose DACL grants only the broker's user SID and SYSTEM, not the package SID. A process in a container cannot satisfy the AppContainer access check through its user SID alone. Then measure that the helpers still run: a process uses its pseudo-handle `GetCurrentProcess()` without any access check. If something needs a process to open itself by its ID, use a profile per instance instead (a name with a random suffix, deleted when the helper ends). Add a regression test: start two probes in one role, have one call `OpenProcess(PROCESS_VM_READ, …, pid_of_other)`, and expect `ERROR_ACCESS_DENIED`.
- **By-hand check C1 (Windows virtual machine, desktop session):**
  1. Open two channels, so that two `neoteletext-fetcher.exe` processes run. Note their process IDs as A and B.
  2. In PowerShell: `Install-Module NtObjectManager -Scope CurrentUser`.
  3. Run `$sd = (Get-NtProcess -ProcessId B -Access ReadControl).SecurityDescriptor; Format-NtSecurityDescriptor $sd`. The finding holds if the DACL has an `S-1-15-2-…` entry (the package SID) with full access.
  4. To confirm it from A's side, run `Get-NtGrantedAccess -SecurityDescriptor $sd -Token (Get-NtToken -Primary -ProcessId A) -Type (Get-NtType Process)`. A result containing `VmRead` or `VmWrite` confirms the finding.
  5. Repeat for two decoders and for two script hosts.
  6. Process Explorer (Properties, then Security, then Permissions) shows the same DACL without installing anything.

### P04-2 (medium, by reading): the macOS interface reads every application's preference files in `~/Library/Preferences`

- **Where:**
  - `confine/src/macos.rs:224-229`: `INTERFACE_HOME` includes `("PREFERENCES", "Library/Preferences")`.
  - `macos.rs:163-168` grants it as `(allow file-read* (subpath …))`.
  - `macos.rs:80` `system_reads` also gives the interface and the sound helper the whole of `/Library` and `/private/var/db`.
- **What happens:**
  - The rule lets the interface read every plist in the user's `~/Library/Preferences` and `ByHost`, for every application. That includes other browsers' and apps' settings, recent-item lists, server names, account identifiers, and the tokens or licence keys that some apps keep in their preferences.
  - The Linux interface gets only fonts, `fontconfig`, `.Xauthority` and `gtk-3.0` (`linux/paths.rs:80`).
  - `docs/sandboxing-security.md:7` sanctions "fonts and preferences". This rule grants every application's preferences, which is more than the interface's own and the global ones.
  - AppKit's own reads go through `cfprefsd`, which reads the files itself on the client's behalf. The direct file read is probably unnecessary, or necessary only for `.GlobalPreferences.plist` and a few `com.apple.*` domains.
- **Attacker and effect:** a fault in the interface (it parses draw lists, text and clipboard input from the core and from other apps) gives code execution there. The attacker reads other applications' preference files and sends them out through the address field: the interface asks the core to open `https://attacker/?d=…` and the fetcher sends it. This discloses user data of other applications from a helper that has no business with it.
- **Fix:** replace the `subpath` with `literal` reads of the plists the interface was measured to need (`.GlobalPreferences.plist`, `com.apple.HIToolbox.plist` and similar), or with `(allow user-preference-read (preference-domain …))` for those domains. Measure with the bisection method in `security-analysis.md` section 13. Narrow `/Library` to `/Library/Fonts`, `/Library/Keyboard Layouts` and `/Library/Input Methods`, and drop `/private/var/db` unless a measurement keeps it.
- **By-hand check C2 (Mac):**
  1. Build the probe command for `Role::Interface` (`confine::probe_command`, the `escape_macos.rs` test harness).
  2. Run `/bin/cat ~/Library/Preferences/com.apple.Safari.plist` under it, or any third-party app's plist. That `cat` succeeds confirms the finding.
  3. Then remove the `PREFERENCES` entry and check that the window draws, an input method composes and the keyboard layout follows the system.

### P04-3 (medium, by reading; needs Windows to settle the effect): the Windows interface's job leaves `JOB_OBJECT_UILIMIT_HANDLES` off, so it may read other applications' window titles, and possibly the screen

- **Where:** `confine/src/windows/job.rs:56-60` `job`. Only the roles other than the interface get `UILIMIT_DESKTOP | UILIMIT_HANDLES | UILIMIT_READCLIPBOARD | UILIMIT_WRITECLIPBOARD`.
- **What happens:**
  - Low integrity and UIPI stop the interface from sending messages to, or hooking, the user's medium-integrity windows.
  - They do not stop `EnumWindows` plus `GetWindowTextW` on another process's top-level window. That call reads the cached caption without sending `WM_GETTEXT`.
  - Whether `BitBlt` from `GetDC(NULL)` returns other applications' pixels inside an AppContainer is not established here.
  - `UILIMIT_HANDLES` is the job limit that refuses USER handles the job does not own. The interface needs foreign handles only for the chooser dialog's owner, and there it is the chooser that uses the interface's handle, not the reverse.
- **Attacker and effect:** a compromised interface lists the titles of every window on the desktop: mail subjects, document names, other browsers' page titles. If capture works, it also screenshots the desktop. It sends either out through the address field, as in P04-2.
- **Fix:** add `JOB_OBJECT_UILIMIT_HANDLES` for the interface and measure the window, the IME, drag and drop and the file dialog's ownership (TODO-2200's list). If something breaks, record the residual in `sandboxing-security.md`.
- **By-hand check C3 (Windows virtual machine, desktop session):** start the confine test program as `Role::Interface`, the way `the_interface_reaches_no_network_and_no_user_file` does, with a mode that:
  - runs `EnumWindows` and prints `GetWindowTextW` for each top-level window that is not its own. Titles of Notepad or Edge printed confirm the finding.
  - runs `BitBlt` from `GetDC(NULL)` into a memory DC and checks whether the pixels are non-zero over another application's window.

  Then repeat both with `UILIMIT_HANDLES` added.

### P04-4 (low, by reading): the Windows mitigation policy leaves the second 64-bit word at zero

- **Where:** `confine/src/windows/attributes.rs:236` `start`: `let policy = [policy, 0_u64];`.
- **What it leaves off:** for the helpers that parse remote input (fetcher, decoder, script host), the second word would add:
  - user-mode CET shadow stacks (`USER_SHADOW_STACK_ALWAYS_ON`), which defeat return-oriented chains on hardware that has CET;
  - strict-mode CFG and export suppression;
  - `RESTRICT_INDIRECT_BRANCH_PREDICTION`.

  The first word also leaves `IMAGE_LOAD_PREFER_SYSTEM32` off.
- **Attacker and effect:** none directly. These are defence in depth behind a memory-safety fault in a dependency of the fetcher or decoder. Most of the code is Rust, but TLS, compression and the interpreter are the likely places for such a fault.
- **Fix:** set the CET and strict-CFG bits for every role except the interface and the sound helper, where third-party IME and audio DLLs may not be CET-compatible, and measure. Decision 58 already makes a start fail when a bit is refused, so an unsupported machine would refuse to start rather than run weaker. That may argue for the "if available" variants on older Windows, which is the owner's choice.

### P04-5 (info): the comments and docs still describe Windows confinement as it was before decision 90 and DEC-7502

- `confine/src/lib.rs:7-10` says the interface runs "with a restricted token at low integrity".
- `confine/src/windows.rs:17-19` and `docs/sandboxing.md:48` say the fetcher and keyboard get the internet client capability (and the private network one).
- The code gives every role no capabilities (`windows.rs:159-163`), and the interface runs in a container.
- A reviewer or the owner reasoning from the docs would get the network exposure wrong. Correct the three places.

### P04-6 (info): the macOS script host's memory limit is still unverified

- `confine/src/unix/memory.rs:15-16, 30` sets `RLIMIT_DATA` and `RLIMIT_AS` on macOS. TODO-7292 is marked done but says "Whether macOS holds a process's mappings to either limit is not known".
- XNU is generally not known to enforce either limit on `mmap`. The 64 MiB WebAssembly bound still holds the script itself, so this matters only behind an interpreter fault, as unbounded memory.
- **By-hand check C4 (Mac):** run the confine probe as `Role::Script` with an allocation of 256 MiB that it touches page by page. Process termination or `ENOMEM` means the limit holds; success means macOS needs another bound, for example the broker watching `proc_pid_rusage` and killing the helper.

## Checked and clean

- **macOS:**
  - The profiles start from `(deny default)`.
  - Every path goes in as a `-D` parameter (F-51 holds; `macos.rs:41-44`, `265-275`).
  - `process-exec` is allowed only for the program itself.
  - Every role except the interface and the sound helper has `(deny network*)`, and those two have no network rule at all.
  - The core and the updater each write only their one folder.
  - Descriptors other than the kept channel are closed on exec (`unix/descriptors.rs:77-115` `hold_only`).
  - The environment is cleared and rebuilt per role (`unix.rs:69-73`).
  - Arguments come after the program, so `sandbox-exec` does not parse them.
- **Windows:**
  - `ACTIVE_PROCESS` 1 and kill-on-close.
  - The child-process policy restricts new processes.
  - Handles are passed by `PROC_THREAD_ATTRIBUTE_HANDLE_LIST` only.
  - `DETACHED_PROCESS`.
  - Win32k is off for every role without a window.
  - LPAC (the opt-out of `ALL APPLICATION PACKAGES`) for the decoder, the script host and the core.
  - The script host's job memory limit (`job.rs:38-41`).
  - Profiles are made under a lock.
  - The updater's staging grant is fixed by the broker, not by the core (`core/src/broker.rs:734-746` `updater_grant`).
  - Staged files reach `versions\` only by a manifest-driven copy, which drops the container's ACE and low label (`launcher/src/trial.rs:192-201`).
  - The chooser parses its parent window strictly (`chooser/src/main.rs:93`).
  - The viewer-key store is linked by the broker alone.
- **Handle inheritance:** the broker's own `std::process::Command` starts (the chooser) inherit all inheritable handles. For a moment during a confined start, those include the helper's pipe ends. That affects only robustness (end-of-file detection while a dialog is open). An attacker gains nothing from it.

## Further by-hand checks for the owner

- **C5 (Mac):** run `grep -n 'global-name\|allow' /System/Library/Sandbox/Profiles/system.sb`. Confirm it does not allow `com.apple.SecurityServer` or `com.apple.securityd`. If it does, every role could ask the login keychain for the broker's sealing-key item. The keychain's ACL would then prompt the user, naming a NeoTeletext helper, and a user who allowed it would disclose the viewer keys.
- **C6 (Windows):** confirm that a compromised core or updater cannot widen its grant through a junction:
  1. In `NeoTeletext.Core`'s settings folder, from a probe in that container, try `CreateDirectory` plus `FSCTL_SET_REPARSE_POINT` (mount point) aimed at `%USERPROFILE%\Documents`.
  2. Restart the browser, so that `acl::grant` (`windows/acl.rs:20-66` `grant_to`, `SetNamedSecurityInfoW` with inheritance) runs again.
  3. Check that `Documents` did not gain the container's ACE.

  Windows' rule for sandboxed mount points should refuse step 1. This check makes sure.
