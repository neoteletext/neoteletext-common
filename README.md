# neoteletext-common

What the neoteletext repositories share:

- [`DEVELOPMENT.md`](DEVELOPMENT.md): how we work, the one document for every NeoTeletext repository, with rdm as the record of all work; every repository's `CLAUDE.md` imports it.
- [`PROTOCOL.html`](PROTOCOL.html): the protocol document, the one definition of NeoTeletext's protocol and the documentation of the whole system (the engine, the browser, the server, the kits and the component library, in informative parts after the protocol's; DEC-2252), generated from rdm's documentation items.
- `gates/`: the gate machinery every repository shares (`DEVELOPMENT.md` section 9).
- [`docs/`](docs): the scripting interface's specification (`docs/script-api.md`) and the other specifications, with `docs/audio/` and `docs/quick-reference/`.
- `api/`: the scripting interface's JSON schemas, the TypeScript declarations generated from them, and the example scripts.
- [`guides/`](guides): teaching, which points to the protocol document for the rules.
- `docs-build/`: the documentation build, which makes all of the above one set of HTML pages (below).

Each repository's own `CLAUDE.md` says what is particular to it and points here for the rest.

## The protocol document

`PROTOCOL.html` is generated: nobody edits it. Its items have anchors, and `DOC-n` anywhere in these repositories names the item at `PROTOCOL.html#DOC-n`. To change the protocol's text, revise the item in rdm, and then make the byte examples from the engine and generate the document again, naming today's date:

```sh
cd ~/devel/neoteletext-renderer-teletext && cargo xtask spec-examples "$TMPDIR/spec-examples.json"
cd ~/devel/neoteletext-common && rdm spec -examples "$TMPDIR/spec-examples.json" -o PROTOCOL.html -version "$(date +%F)"
```

`rdm spec -check` with the same `-examples` lists the document's faults, which do not stop generation.

## The documentation as HTML

All of NeoTeletext's documentation is published as HTML (rdm DEC-8010): the Markdown of `docs/`, `docs/audio/`, `docs/quick-reference/` and `guides/`, a reference for each area of the script API `nt` generated from `api/`'s declarations, limits cards and sound tables, and `PROTOCOL.html`, as one linked set of pages with an index (DEC-8012). The Markdown files are its sources, not the published form. Build it, from this folder:

```sh
(cd docs-build && cargo build --locked) && docs-build/target/debug/neoteletext-docs-build build dist/docs
```

and open `dist/docs/index.html`. `neoteletext-docs-build check` runs the checks alone; the commit gate runs them, and the push gate builds the pages and runs every example of `api/examples/` in `neoteletext-script-run` (`scripts/run-examples.sh`, with `--bless` to keep what each run makes as its expected result). The runner is built in the browser's repository and named by `NEOTELETEXT_SCRIPT_RUN`; it runs the examples confined, so on chunko it must be a build under the browser's main checkout's `native/target/` (`DEVELOPMENT.md` section 13.2). A disagreement already known is listed in `docs-build/known-drift.txt`: the check fails on any other, and on a line there that is no longer found, so the list only shrinks. Correct the document and remove its line; write the list again only with `neoteletext-docs-build report`, and read what it adds.

## The script API conformance suite

Script pages that exercise every member of the script API `nt` a script can reach, check their own results and log each check, in `api/conformance/` (rdm REQ-8058, DEC-8060 as amended by DEC-8112). Run them all, from this folder, with the browser's standalone runner named by `NEOTELETEXT_SCRIPT_RUN`:

```sh
scripts/run-conformance.sh
```

It builds the suite as a channel folder, runs each page for the ticks its `// Ticks: N` line gives, and fails on any check that failed and is not listed with its rdm to-do in `api/conformance/expected-failures.txt`, on a page that did not finish, and on any declared member no page exercises; it ends with a table of passes, failures and coverage by area. `scripts/run-conformance.sh 590 591` runs and checks those pages alone. The declared members are what `neoteletext-docs-build members` lists (`--json` adds what the generator reads), the same reading of the declarations the reference pages are made from; `node api/tools/conformance.mts generate` writes the generated pages again after the declarations change. The commit gate checks the generated pages and type-checks every page; the push gate runs the suite.

## The gates

`scripts/check.sh commit | push | full`, run by the hooks once the checkout has `git config core.hooksPath gates`. It needs Node 24 or later, the tools `scripts/tools.sh` installs into the ignored `tools/`, and Rust through rustup, which installs the release `docs-build/rust-toolchain.toml` pins. After any change to `gates/`, run `gates/test`, commit, then `gates/sync` (`DEVELOPMENT.md` section 9.3).
