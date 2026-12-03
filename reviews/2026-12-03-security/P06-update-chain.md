# P06: launcher, installer, updater and The Update Framework

Security review of 3 December 2026. Target: neoteletext-browser, branch `reqresp` at `70c0025c`.

## Coverage

**Read:**
- `native/launcher/src/`: `launcher.rs`, `trial.rs`, `tidy.rs`, `state.rs`, `start.rs`, `command.rs`, `launcher_release.rs`, `macos.rs`, `windows.rs`, `unix/linux.rs` and the uninstall check in `unix.rs`.
- `native/update/src/`: `accept.rs`, `files.rs`, `manifest.rs`, `layout.rs`, and the platform file list in `platform.rs`.
- `native/tuf/updater/src/`: `client.rs`, `staging.rs`, `helper.rs`, and the bounds and TLS set-up in `transport.rs`.
- `native/release-identity/` (`build.rs`, `lib.rs`).
- `native/installer/` (`main.rs`, `build.rs`), `native/stub/`, and `native/os-install/src/lib.rs`, plus the outline of `windows.rs`.
- In `native/tuf/release/src/`: `keys.rs`, `test_identity.rs`, and the parts of `package.rs` that check and sign.
- The identity guards in `scripts/release/*.sh`.
- The updater's Linux Landlock and seccomp rules (`native/confine/src/linux/landlock.rs`, `seccomp.rs`) and its macOS profile (`native/confine/src/macos.rs`).
- The broker's updater grant (`native/core/src/broker.rs`).
- `docs/installation-and-updates-security.md`.
- The root-loading and timestamp code of `tough` 0.24.0 (`src/lib.rs`), the version the lock file pins.

**October findings re-checked:**

| October finding | What I found |
|---|---|
| H-2, B1, H2 | Fixed. The launcher copies every staged version through `copy_release` into a folder only it writes, checks the copy, and refuses a staged root that is a link. |
| B2 (M-5) | Fixed. A refused folder is deleted, not marked bad, and one start examines at most `MAX_CANDIDATES_PER_START` folders. |
| M-3 | Fixed, by the floor in `staging/metadata/root-version`. P06-2 covers a related gap in `tough`. |
| M5 | Guarded by the launcher's identity mark and the scripts' `--test` checks. |
| M6 | Fixed. The installer, stub and launcher link with `/DEPENDENTLOADFLAG:0x800`, and the installer and launcher call `SetDefaultDllDirectories` first in `main`. |
| F-07 | Fixed. The Windows `manifest.sig` is checked before Authenticode. |

Mix-and-match is covered:
- Linux and Windows: by the signed manifest.
- macOS: by `codesign` and the version mark.

Rollback is refused: candidates must be newer than `current` and not marked bad.

**Ran one thing:** a probe, which settled P06-1. It is a scratch crate depending on `native/update` by path and calls `update::accept::copy_release` on a staged folder whose `manifest` is a FIFO. Its folder is `/tmp/claude-1000/-Users-andrewstuart-devel/034341a0-4678-4e0a-8809-958777e26769/scratchpad/security/work/P06/fifo/`.

**Not covered:**
- Nothing was run on Windows or macOS. The macOS sandbox's FIFO creation and every Windows path were judged by reading only.
- `transport.rs` was surveyed, not read line by line. The October fixes F-81 and F-87 were not re-tested.
- The publication and signing flows of `tuf/release/src/repo.rs` were not reviewed beyond their expiry periods.
- `os-install/src/windows.rs`'s `WinVerifyTrust` use was not re-reviewed. October's A3 found it sound.

## Findings

### P06-1. High: a FIFO left by a compromised updater stops every start of the browser, for good

**Where:**
- neoteletext-browser `native/update/src/files.rs:119-147`, `read_regular`: opens with `O_NOFOLLOW` only, so the open blocks on a FIFO.
- Reached from `native/update/src/accept.rs:123-125` (`copy_release`, reading the staged `manifest`) and `:141` and `:145` (`manifest.sig` and each file).
- Called from `native/launcher/src/trial.rs:193-195` (`Launcher::copy_and_accept`), from `:136-163` (`Launcher::accept`), from `:75-76` (`Launcher::prepare`).

**Attacker:** the confined updater, compromised through the metadata or files it parses (threat 4 of the design).

**What happens:**
1. The updater may create a FIFO in its staging folder.
   - Linux: `confine/src/linux/landlock.rs:44-52` grants the writable folder `AccessFs::from_all`, which includes `MakeFifo`, and `seccomp.rs` does not deny `mknod` or `mknodat`.
   - macOS: the profile allows `file-write*` under the folder.
2. It makes `staging/99.0.0/` holding a FIFO named `manifest`.
3. At the next start, `prepare` holds the installation's lock exclusively, lists `99.0.0` as a candidate, and calls `copy_release`. That opens the FIFO for reading without `O_NONBLOCK`, so `open` blocks until a writer appears, which never happens.
4. This happens before `tidy`, so nothing removes the FIFO.
5. Every later start blocks the same way. A second launcher waits on the lock in `lock_shared`.

**Effect:**
- The browser never starts again, and no update can be applied, until the user finds and deletes the folder by hand.
- This breaks the design's claim that a compromised updater "can stage files but not get them run". The updater cannot run code, but it gains a persistent denial of the whole installation, beyond its pipe and its folder.
- The same holds for the core's settings folder only if an unconfined process opens files there. Outside this package.

**Evidence (run):** the probe prints
`copy_release still blocked after 5 s on .../staging/0.3.0/manifest`.
Reproduce:
```
cd /tmp/claude-1000/-Users-andrewstuart-devel/034341a0-4678-4e0a-8809-958777e26769/scratchpad/security/work/P06/fifo
CARGO_TARGET_DIR=/tmp/claude-1000/-Users-andrewstuart-devel/034341a0-4678-4e0a-8809-958777e26769/scratchpad/security/target/shared cargo run --offline -q
```

**Fix:**
1. In `read_regular`, on Unix, open with `O_NOFOLLOW | O_NONBLOCK`, then `fstat`. The existing "not a plain file" refusal then fires for a FIFO, socket or device. `O_NONBLOCK` does not change reads of a regular file.
2. Defence in depth:
   - give the updater's and the core's writable folders `AccessFs::from_all` minus `MakeFifo`, `MakeSock`, `MakeChar` and `MakeBlock`;
   - add `mknod` and `mknodat` to the seccomp deny-list.
3. Regression test: `launcher/tests/launcher.rs` stages a FIFO `manifest` and asserts that `prepare` returns and the folder is removed. It hangs on today's code.

### P06-2. Low: after a timestamp or snapshot key rotation, every check discards the updater's rollback record

**Where:**
- neoteletext-browser `native/tuf/updater/src/client.rs:137-163`, `Config::load`: `RepositoryLoader::new(&self.root, …)` with the built-in `TUF_ROOT` on every check.
- `tough` 0.24.0 `src/lib.rs`, `load_root`:
  - lines 713-724 keep the *starting* root's timestamp and snapshot keys;
  - lines 840-850 delete the datastore's `timestamp.json` and `snapshot.json` whenever the final root's keys differ from those.

**Attacker:** the update host, or anyone who can serve it under TLS. Needs no key.

**What happens:**
- The chain always starts at the root built into the program, never at the newest root stored in `staging/metadata/root.json`.
- So once the owner rotates the timestamp or snapshot key, any build made before the rotation deletes its stored timestamp and snapshot at *every* check, not once.
- The TUF specification's step 5.3.11 is meant to run once, on the rotation. Here it runs every time.
- With nothing stored, `tough`'s version checks against the stored timestamp and snapshot (lines 930-968) never run. The host can then serve any older timestamp, with its snapshot and targets, that is validly signed and not yet expired.

**Effect:**
- Rollback and freeze are bounded by the timestamp's 7-day expiry (`tuf/release/src/repo.rs:31-32`), so a newer release can be withheld for up to a week. The design already accepts that from the online timestamp key.
- The launcher still refuses anything not newer than `current`.
- The gap: for every build older than a rotation, the protection that the design and requirement 13.8 describe (versions never go back) is silently replaced by expiry alone. This happens exactly after the event that rotation answers, a compromised timestamp or snapshot key.
- The root-version floor (decision 91) does not cover it.

**Evidence (read):** the cited lines.

**Fix:**
1. Start the chain from the stored `root.json` when it parses, verifies against itself, and has a version at least the floor's and the built-in root's. Fall back to the built-in root otherwise.
2. Test: rotate the timestamp key in the test repository, check twice, then serve the first post-rotation timestamp again. The second check must refuse it.

### P06-3. Low: the launcher copies up to the manifest's claimed lengths before checking any signature

**Where:** neoteletext-browser `native/update/src/accept.rs:123-148` (`copy_release`) and `:173-178` (`accept`), called from `native/launcher/src/trial.rs:193-201` (`copy_and_accept`) for up to 3 candidates per start (`trial.rs:28`, `:75`).

**Attacker:** a compromised updater.

**What happens:**
1. The manifest is unsigned at the time the launcher copies. It may name every file on the platform's list (up to 48 on Linux, `platform.rs:118`) at the 64 MiB maximum (`manifest.rs:28`).
2. The updater stages sparse files of those lengths.
3. The launcher reads each and writes and syncs a full, non-sparse copy: up to 3 GiB for each candidate and about 9 GiB per start. Only then does `accept` find the manifest's signature wrong.
4. A failed copy stays in `versions/<v>.copying` until `tidy`.
5. If that fills the disk, `write_state` at `trial.rs:94-96` fails and `prepare` returns an error before `tidy` runs, so the start fails. The next start cleans up.

**Effect:** the updater can repeat this at each check while it stays compromised: slow starts, transient disk exhaustion, and a failed start. It recovers by itself.

**Evidence (read).**

**Fix:**
1. On Linux and Windows (`Platform::signs_manifest`), check `manifest.sig` against the pinned release key on the manifest bytes `copy_release` has already read, before any file is copied. It is the same bytes, so there is no race.
2. On macOS, bound the total of the manifest's lengths by a named release-size constant.
3. On any failure, remove the copy (`files::remove_tree(copy)`) at once.
