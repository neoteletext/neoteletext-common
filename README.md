# neoteletext-common

What the neoteletext repositories share:

- [`DEVELOPMENT.md`](DEVELOPMENT.md): how we work, the one document for every NeoTeletext repository, with rdm as the record of all work; every repository's `CLAUDE.md` imports it.
- [`PROTOCOL.html`](PROTOCOL.html): the protocol document, the one definition of NeoTeletext's protocol and the documentation of the whole system (the engine, the browser, the server, the kits and the component library, in informative parts after the protocol's; DEC-2252), generated from rdm's documentation items.
- `gates/`: the gate machinery every repository shares (`DEVELOPMENT.md` section 9).
- [`guides/`](guides): teaching, which points to the protocol document for the rules.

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

and open `dist/docs/index.html`. `neoteletext-docs-build check` runs the checks alone; the commit gate runs them, and the push gate builds the pages and runs every example of `api/examples/` in `neoteletext-script-run` (`scripts/run-examples.sh`). A disagreement already known is listed in `docs-build/known-drift.txt`: the check fails on any other, and on a line there that is no longer found.
