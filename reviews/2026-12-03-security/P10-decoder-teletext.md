# P10 — Decoder and the teletext engine (security review, 3 December 2026)

Targets: neoteletext-browser `reqresp` at 70c0025c (`native/decoder`), neoteletext-renderer-teletext at 4badd6dc (the crates the decoder links).

## What was read

- `native/decoder/src`: `process.rs` (the channel loop, the bookmark, picture, font and snapshot modes), `engine.rs`, `engine/feed.rs`, `page_cache.rs`, `parts.rs`, `links.rs`, `picture.rs`, the ancestor walks in `rules/host.rs` and `engine/script.rs`, `animation/frames.rs`, and the object handling in `naplps.rs` and `regis.rs`.
- Engine crates core, formats, rules, input, audio, opus, audio-mix, audio-instruments, picture and image:
  - the crate-root lint attributes;
  - every `#[allow]` of a panicking lint outside tests;
  - every standard-library call that can panic and that the clippy lints do not catch (`copy_from_slice`, `split_at`, `split_off`, `rotate_*`, `chunks`, `step_by`, `clamp`, `copy_within`), checked one by one where the argument is not a constant;
  - every allocation sized from input;
  - every recursive function. A brace-matching scan found them, and each depth bound was checked: the rules evaluator's `node_holds` has `MAX_CONDITION_DEPTH`, `table/checks.rs` `nest` has `MAX_GROUP_DEPTH` and refuses rings, and opus `quant_partition` is bounded by the frame size.
- `neoteletext-picture/src/decode.rs`, with the `image` 0.25.10 limits as configured.
- The confinement memory limit (`confine/src/linux.rs:45-50`, `confine/src/role.rs`).
- The October review (A4 section 2), for the earlier findings.

## What was run

All runs used one probe crate (`work/P10/probe`) that links `neoteletext-decoder` at 70c0025c as a library. It drives `Engine::feed` and `Engine::feed_whole` the way `process::run` does and counts the bytes on the heap with a counting global allocator. The release build went to `target/shared/P10`. Each measurement was run once.

## What was not covered

- The signal processing inside opus and the synthesizers was not reviewed line by line. Those crates were checked only through the lint, allow, panicking-call and allocation scans above.
- The rule-table evaluator's run-time work bounds (RULE-120 `MAX_RUN_COMMANDS`) were not traced beyond the depth checks.
- The `image` decoders' internals were not reviewed. Only the limits the decoder sets were checked, and only a viewer's own picture reaches them (`--picture` mode).
- How the interface and the core handle decoder messages (frame areas, titles and sounds) is left to the protocol and interface packages. On the decoder side, every variable-size message is bounded by the protocol writer, and the core charges sound sizes (`core/src/hearing.rs:145`).

## Lints and release arithmetic: confirmed

- **Panic lints at the crate roots.** Every input-reading crate in scope denies `indexing_slicing`, `string_slice`, `unwrap_used`, `expect_used`, `panic`, `arithmetic_side_effects`, `unreachable`, `todo` and `unimplemented` at its root. That covers core, formats, rules, input, audio, opus, audio-mix, audio-instruments, picture, image and web, and the decoder's `lib.rs:14-24`. Opus and audio-instruments also deny float arithmetic.
- **No runtime allows in the decoder.** The decoder has no `#[allow]` of a panicking lint outside tests.
- **Engine allows reach only local input.** Outside tests, the engine's allows of panicking lints are constants checked at compile time, plus about twenty in `neoteletext-picture`, which converts only a picture the viewer chose (`--picture` mode).
- **Release overflow behaviour.** The browser's release profile keeps overflow checks off and panic set to unwind, because the engine's `panic = "abort"` profile does not apply to the browser's workspace. Unchecked arithmetic is denied wherever input is read, so this has no reachable effect.
- **Standard-library panicking calls.** None of those checked can panic on input. For example, `split_off(1)` in `naplps.rs:1206` and `regis.rs:898` always has at least one part.

## Findings

### P10-1 (medium): NAPLPS object records make the decoder's picture-source cache take quadratic time

- **Where:** neoteletext-browser `native/decoder/src/page_cache.rs`, 70c0025c.
  - `PictureSources::record` (`:197-231`): the `Held::Objects` arm at `:215-220` pushes every record. Only a `Scope::Whole` record clears the list.
  - `PictureSources::settle` (`:247`) runs after every record, then `Source::count` (`:141-145`) re-sums every record the source holds.

**Attacker.** Any channel the viewer opens: a live push connection, or a static channel's fetched sub-page files (`read_fetched_records`).

**What happens.** A `NAPLPS_OBJECTS` record with `Scope::One` redefines one object.

- The NAPLPS renderer replaces that object by its number (`naplps.rs:898-905`), so its state stays bounded.
- The tab's picture-source cache (PAR-34) appends every such record to `source.objects`. After each one, it recounts the whole list.
- The list grows until the 32 MiB `MAX_KEPT_PICTURE_SOURCE_BYTES` budget is reached, which is about 220 000 records. The cost of each record grows with the list, so the total work is quadratic.
- When the budget is passed, the source is dropped and the cycle can start again.
- The decoder's loop is single-threaded, so the tab stops responding while one CPU core is held.

**Evidence (run).** The probe built one `Scope::One` record of object 1 on page 300 (84 bytes, 2 packets) and pushed it repeatedly with `feed_whole(true, true, …)` in batches of 1000.

| Records | Fed | Time for the last 20 000 | Total |
|---|---|---|---|
| 20 000 | 1.6 MiB | 0.75 s | 0.7 s |
| 100 000 | 8.0 MiB | 12.7 s | 29 s |
| 200 000 | 16.0 MiB | 36.4 s | 167.5 s |

The control run sent the same object as a `Scope::Whole` record, which clears the list. 60 000 records took 0.1 s in total, against 7.8 s for `Scope::One`.

**Reproduce:**

```
work/P10/probe$ CARGO_TARGET_DIR=…/target/shared/P10 cargo build --release
…/p10-probe objects 200000 0
…/p10-probe objects 60000 1
```

The first command runs `Scope::One`; the second is the control.

**Fix.** Keep at most one record per object number in a source, matching the renderer:

- a `Scope::One` record replaces the held record of the same number, or the matching object inside a held `Whole` record;
- so a source holds at most `MAX_OBJECTS` records.

Also keep `bytes` up to date as each record changes, so that recording costs constant time per record.

### P10-2 (medium): Per-sub-page side tables in the decoder grow without bound; the decoder process has no memory limit

- **Where:** neoteletext-browser `native/decoder/src`, 70c0025c.
  - `engine/feed.rs:468-481` `PageLines::read` and `:241-256` `settle_links`: `receiver_rows.insert`.
  - `engine.rs:408-411` `take_changed`: `started_pages.extend`.
  - `engine.rs:431-438` `take_store_full`: the set's only reader, which needs only its length up to `store_pages`.
  - `confine/src/linux.rs:45-50`: the memory limit is applied to `Role::Script` alone.

**Attacker.** Any channel the viewer opens, by sending page files, or headers, with many distinct (page, sub-code) pairs.

**What happens.** The engine's page store is bounded by `store_pages`. Two side tables are not:

- **`receiver_rows`** holds the row 24 drawn from `LN` lines of every sub-page ever read. An entry is removed only when the same sub-page comes again without such lines. Nothing removes it when the store forgets that sub-page.
- **`started_pages`** keeps every (page, sub-code) whose reception started, even after `take_store_full` has reported.

There are up to 2048 page numbers and 16 256 sub-codes (0 to 3F7F), so either table can reach millions of entries. The decoder runs without an operating-system memory limit, so this memory comes out of the viewer's machine.

**Evidence (run).**

| Probe | Fed | Heap held | Growth |
|---|---|---|---|
| `receiver_rows`: 1 600 000 fetched TTI sub-pages with four `LN` lines each, 98 pages × 16 256 sub-codes | 133 MiB | 157 MiB | linear; maximum RSS 168 MiB |
| `started_pages`: 3 000 000 raw packet-0 headers with distinct (page, sub-code) | 120 MiB | 16 MiB | linear |

Across the whole address space, these rates give about 3 GB for `receiver_rows` and about 180 MB for `started_pages`.

**Reproduce:**

```
…/p10-probe ln 1600000 0
…/p10-probe headers 3000000
```

**Fix.**

- Keep a sub-page's receiver row with its stored page, or drop the row when the store evicts the sub-page. Either way, the table is bounded by `store_pages`.
- Stop adding to `started_pages` once `full_told` is set, or replace it with a count bounded by `store_pages`.
- As defence in depth, give `Role::Decoder` an operating-system memory limit, as the script host already has.

## Noted, not findings

- **Link lines do not accumulate.** By reading, the decoder's `links::Lines` table (`links.rs:62-180`) has the same shape as `receiver_rows`. The probe nevertheless saw no growth: 8000 to 32 000 sub-pages, each with eight `LT` lines of 100 to 400 bytes, held under 1 MiB. So it is not reported.
- **`fonts.rs:122` `split_at(10)`** is in a test.
- **The `--picture` decoder** limits the input to 64 MiB, each side to 32 768 and decoder allocation to 512 MiB (`neoteletext-picture/src/decode.rs:16-58`). Only the viewer's own file reaches it.
