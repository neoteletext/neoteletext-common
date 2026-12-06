# P14: dependencies, build scripts and checked-in binaries

Targets: neoteletext-browser `reqresp` at 70c0025c; neoteletext-renderer-teletext at 4badd6dc; neoteletext-renderer-regis at 5cab7d7; neoteletext-renderer-naplps at 60e8816 (frozen clones).

## What was read

- `native/deny.toml`, `native/tuf/deny.toml`, `rust-toolchain.toml` in all four repositories, `scripts/tools.sh`, the script-engine and public-suffix steps of `scripts/check.sh`.
- Every first-party build script: `native/{release-identity,installer,core,interface,launcher,stub}/build.rs`. None exists in the engine or the two renderers, and none of the four repositories defines a proc-macro crate.
- The third-party build scripts and proc-macros on the normal and build edges of both shipped workspaces (from `cargo metadata --frozen`): 56 build scripts and 23 proc-macros in `native`, 30 and 17 in `native/tuf`. All come from crates.io and are listed in the next section.
- The git dependencies in `native/Cargo.toml`, `native/tuf/Cargo.toml`, `native/fuzz/Cargo.toml` and the engine's `Cargo.toml`, and their lockfile sources.
- Every checked-in non-text file in the four repositories, and every `include_bytes!` or `include_str!` outside tests.
- `scripts/release/*` and `native/tuf/release/src/package.rs` (`launcher_identity`, `refuse_file_key_for_production`, `check`), plus `native/update/src/mark.rs`, for the test-identity guard.
- October's A3 part 2 (supply chain and build), to compare.

## What was run

- The pinned `cargo-deny` 0.20.2 (`tools/bin` of the live checkout), offline (`--frozen`), with `check advisories bans sources` on `native`, `native/tuf/updater` and `native/tuf/release`. The local advisory database is dated 2026-11-22 (d1fe6ac). Result: **advisories ok, bans ok, sources ok** for all three. There are no vulnerabilities, unmaintained, unsound or yanked crates, and `ignore = []`, so October's ignore of the ttf-parser advisory is gone. The only warnings are duplicate versions, plus three `unmatched-source` warnings: none of the `https://github.com/neoteletext/...` sources is used (see P14-1).
- `native/script/qjs/build.sh --check`, with the three hash-pinned input archives copied into the scratch folder. The rebuild from quickjs-ng 0.18.0, wasi-sdk 34.0 and wasi-libc `wasi-sdk-34` gives exactly the committed `nt-quickjs.wasm`: SHA-256 `301056fa…4a4e`, 1,109,379 bytes, in 22 seconds. The module reproduces.
- `git branch -r --contains` (read-only) on the three local renderer repositories, to see whether the pinned commits are on a remote.

## What was not covered

- Advisories published after 2026-11-22: the database was not fetched.
- The two fuzz workspaces' lockfiles, which ship nothing.
- Whether the pinned commits exist on GitHub. Only the local remote-tracking refs were read, and GitHub was not contacted.
- No release build was made, as the brief says.

## Clean areas

- **Build scripts.** None runs a program or touches the network. `release-identity/build.rs` writes paths with `{:?}`, so October's I6 is fixed (F-89). The host is limited to `[A-Za-z0-9.-]` and the keys to 64 lower-case hex digits. An empty `NEOTELETEXT_RELEASE_IDENTITY` now counts as unset (`release-identity/build.rs:53`), which fixes October's M5 part about the empty variable. `installer/build.rs` writes paths with `{:?}` too.
- **Third-party build scripts and macros.** All come from crates.io under lockfile checksums. They are the usual probes (libc, rustix, proc-macro2, serde, thiserror and others), `ring` and `aws-lc-sys` (cc and cmake), `yeslogic-fontconfig-sys`, and the windows_* import libraries. The proc-macros are serde_derive, thiserror-impl, zerocopy-derive, tokio-macros, the windows implement and interface macros, and the yoke, zerovec and zerofrom derives, plus async-trait, snafu-derive and asn1-rs in `tuf`. The jni and wasm-bindgen crates appear only on Android and wasm targets. The updater's rustls has one provider, aws-lc-rs, selected explicitly (`tuf/updater/src/transport.rs:129`). `ring` reaches it only through `update`'s own signature check.
- **Checked-in binaries that ship.**
  - `nt-quickjs.wasm` is rebuilt and compared by the full gate, and it reproduces (above).
  - `public_suffix_list.dat` and the streams polyfill are checked against a `SHA256SUMS` file by the commit gate.
  - `neoteletext-icon.png` is the one source of every icon.
  - The fonts are covered under P14-3.
  - The fetcher's and the engine's `localhost-key.der` and `localhost-certificate.der` are included only in `#[cfg(test)]` code (`fetcher/src/process.rs:1717` lies inside the `mod tests` that starts at line 1250).
  - The only secret-looking string, `native/core/src/broker.rs:1042`, is a test fixture.
  - No other key or credential is tracked.
- **Toolchain.** `channel = "1.99.0"` in all four repositories. The fuzz nightly is pinned by date. `scripts/tools.sh` now checks each tool's crate against a recorded SHA-256 before `cargo install --locked` (F-72), which improves on October's L19.
- **Test-identity guard.** Every release script refuses a set `NEOTELETEXT_RELEASE_IDENTITY` without `--test`. `package::check` refuses a launcher whose identity mark is not `production` unless `--test-identity` is given, and refuses a `file:` key for a production launcher. The production identity names only the host and port, so a production build trusts no key yet.

## Findings

### P14-1 (low): a release cannot be rebuilt from public sources at these pins, and nothing in the release path refuses local `file://` sources (regression of October's L20 part)

- **Where:**
  - neoteletext-browser `native/Cargo.toml:63-127`, `native/tuf/Cargo.toml:48,51` and `native/fuzz/Cargo.toml:33-43`: every engine, ReGIS and NAPLPS dependency is `git = "file:///Users/andrewstuart/devel/..."`. `native/Cargo.lock` holds 47 such sources.
  - `scripts/release/build-linux.sh:45-61` (the container step).
  - `scripts/release/build-macos.sh`, `build-windows.ps1` and `publish.sh`, none of which checks sources.
  - `docs/installation-and-updates.md:367` and the header of `build-linux.sh:6-8` say that the engine is "fetched from its published repository".
- **What:** cargo-deny confirms that none of the three `https://github.com/neoteletext/...` sources allowed in `deny.toml` is used. The local refs show the engine's pinned commit 4badd6dc on no remote-tracking branch. ReGIS 5cab7d7 and NAPLPS 60e8816 are on `origin/livedevelopment`, but they are still taken from the local paths.
- **Effect:**
  1. A release cut now would be built from commits that exist only on the owner's disk, so nobody else can rebuild or audit the code it ships.
  2. `build-linux.sh` cannot run as written, because the AlmaLinux container mounts only the browser tree and `~/.cargo/registry`, not `/Users/andrewstuart/devel/neoteletext-renderer-*`.
  3. The documents state the opposite.
  October's L20 was addressed under F-73 by moving to the published repository on 28 October. The workspaces have since returned to local sources (docs/architecture.md:91 records this as "while unpublished"), and no release gate catches it.
- **Attacker and impact:** this gives no remote attack. It is a provenance gap. Whoever can write to those local repositories, which means the same user, decides the shipped engine code without any public trace. It also leaves the release's sources unverifiable by third parties.
- **Fix:**
  - Have every `scripts/release/build-*` and `publish.sh` refuse a lockfile with a `git+file://` source (`grep -q 'source = "git+file:' native/Cargo.lock native/tuf/Cargo.lock` is enough).
  - Move the pins to the `https://github.com/neoteletext/...` sources once the commits are pushed.
  - Correct `installation-and-updates.md:367`.
- **Evidence (run):** `cargo-deny --frozen check sources` on `native` gave `warning[unmatched-source]` for `deny.toml:57,59,61`. `grep '^source = "git' native/Cargo.lock` gave 37 teletext, 6 regis and 4 naplps sources, all `git+file:///Users/andrewstuart/devel/...`. `git -C ~/devel/neoteletext-renderer-teletext branch -r --contains 4badd6dc` printed nothing.

### P14-2 (info): the release tool reads the identity mark from the launcher alone

- **Where:** neoteletext-browser `native/tuf/release/src/package.rs:326-331` (`launcher_identity`) and `352-366` (`check`). The identity mark is placed only in `native/launcher/src/main.rs:25`. The updater (`tuf/updater/src/helper.rs:40-44`: TLS root and TUF root), the core (`core/src/trusted_core/updates.rs:124`) and the installer (`installer/src/main.rs:86`) embed `release_identity` constants without a mark.
- **What:** a version folder that pairs a production launcher with an updater built against a test identity passes `check`. Such an updater trusts the test TLS root and the test TUF root, so anyone holding the test keys could serve it updates.
- **Why it is only info:** every release script builds both workspaces in one invocation with one environment, and `rerun-if-env-changed` rebuilds on a change of identity, so the mismatch needs a hand-assembled folder.
- **Fix:** put `IDENTITY_MARK` in the updater and the core too (as the launcher does with `black_box`), and have `check` require the same mark in every program of the version.
- **Evidence (read):** as cited.

### P14-3 (info): smaller pins

- `scripts/release/build-macos.sh:35` builds the release tool, which signs and checks, without `--locked`. Every other release `cargo build` uses it.
- `native/draw-raster/fonts/{Roboto,OpenSans}.ttf`, compiled into the interface, have no recorded upstream version or SHA-256, unlike the public suffix list and the streams polyfill. They are trusted assets parsed by trusted code. The gap is provenance only: there is no way to tell that they are the published fonts. Current SHA-256 values: Roboto `d7598e12…a134`, OpenSans `36643644…b878`.
- **Fix:** add `--locked`, and add `native/draw-raster/fonts/SHA256SUMS` with the upstream release named, checked by the commit gate as the public suffix list is.
