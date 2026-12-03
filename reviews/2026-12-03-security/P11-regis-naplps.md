# P11 — ReGIS and NAPLPS renderers as compiled into the browser

Review of 3 December 2026. Frozen target: browser `reqresp` at 70c0025c, the ReGIS renderer at 5cab7d7, the NAPLPS renderer at 60e8816. Line numbers are at those commits.

## Coverage

**Read:**
- ReGIS renderer: `crates/regis/src/limits.rs`, `work.rs` (work allowance and `RepaintBudget`), `terminal.rs` (construction, feeding, held bytes), the lint header of `lib.rs`, and the depth bounds in `terminal/source.rs`, `machine/syntax.rs`, `scene/commit.rs` and `scene/paint.rs`.
- The ReGIS solved security issues: 008 and 013 read in full; the titles of 001 to 015 checked against the code.
- NAPLPS renderer: `crates/naplps/src/limits.rs`, the lint header of `lib.rs`, `Terminal::set_title` and `is_plain_text`, the macro depth bound in `terminal.rs`, and `tests/work.rs`.
- Browser decoder: `decoder/src/regis.rs` (`RegisPages::read`, `read_sheet`, `take`, `owed_us`, `Page::new`), `decoder/src/naplps.rs` (`NaplpsPages::read`, `take`, `Page::new`), `decoder/src/page_cache.rs` (`PictureSources::record`, `restore`, `settle`), `engine/render.rs` `take_pictures`, `engine/animation.rs` `apply_held_kept`, and the paint loop in `process.rs`.
- Script host: how `script/src/host/regis.rs` and `host/regis/painter.rs` quote labels, shading characters and macrograph bodies.
- The trusted core's cleaning of a decoder's picture title (`core/src/session/channel.rs` `picture_titled`).
- The browser's `docs/security-analysis.md` on animation, painting and renderer parity. The October review mentions neither renderer.

**Ran:** two small release-build programs against the two renderer crates, kept in `work/P11/restart` and `work/P11/compose`, to measure what one stream restart costs and what one NAPLPS compose costs. Nothing else was run.

**Not covered:**
- The engine's picture text encoder, which the script host's `text` call uses.
- The regis-minify crate. It is compiled into the decoder through `neoteletext-picture`, but it reads only ReGIS the converter wrote itself.
- The rasteriser internals of either renderer. The deny lints cover them (see the last section).
- Whether the decoder sets `recognise_eight_bit_controls` or `allow_macrograph_reports` (solved issues 004, 010 and 011). A grep for them was stopped when the scratch volume's disk quota filled during the review. The decoder feeds streams with `feed_regis` and drops every reply event (`decoder/src/regis.rs:207-235`, `after_feed`), so no reply reaches a channel either way.

## Findings

### P11-1 (medium): restarting a stream gives a fresh work allowance and a fresh repaint budget each time

**Where:**
- browser `native/decoder/src/regis.rs:618` (`RegisPages::read`, the `fresh` test) and `:637` (`Page::new`, called there).
- `:158-205` (`Page::new`): `Terminal::new()` and `budget: RepaintBudget::new()`.
- `:657-659`: the sheet is fed again into each new terminal.
- browser `native/decoder/src/naplps.rs:741` (`NaplpsPages::read`) and `:237-256` (`Page::new`, which feeds the sheet again).
- ReGIS `crates/regis/src/work.rs:25` (`Work::new`: `left: WORK_CAP`) and `:127` (`RepaintBudget::new`: full allowance).

**Attacker:** any channel whose ReGIS or NAPLPS page the viewer has open.

**What happens:** a record at offset 0 is treated as a fresh stream when it carries a new generation, or the same generation once `page.next != 0`. Each fresh stream drops the sub-page's `Page` and builds a new one. The new page holds:
- a new renderer terminal with its whole starting allowance: ReGIS `WORK_CAP`, 16,000,000 units; NAPLPS `WORK_CAP`, 28,262,400 units;
- for ReGIS, a full `RepaintBudget` of 200,000,000 units;
- the sub-page's kept sheet (up to `MAX_SHEET_BYTES`, 65,536), fed again into the new terminal.

The decoder therefore never holds what the renderers promise: work in proportion to the bytes received (`work.rs` module comment, solved issue 008), and ReGIS repaints held to `REPAINT_WORK_HELD + t × REPAINT_WORK_PER_SECOND` (REQ-6368, REQ-6380, solved issue 013). A channel sends one sheet that spends the whole allowance, then repeats one-byte REGIS or NAPLPS records at offset 0. Each record buys one full allowance, plus for ReGIS one repaint of up to `MAX_REBUILD_WORK`, about 140 ms. `docs/security-analysis.md` states that each tick a ReGIS repaint is bounded by the repaint budget. That statement does not hold.

**Evidence (run):** `work/P11/restart` builds a fresh terminal the way `Page::new` does and feeds it, ten times.

| Renderer | Bytes fed to each fresh terminal | Time each (release, this host) | Work units each |
|---|---|---|---|
| NAPLPS | a 65,536-byte sheet (a macro of fills, then calls) and a 2-byte record | 514 to 542 ms | 28,262,196 (the whole `WORK_CAP`) |
| ReGIS | a 233-byte stream of doubling macrographs of shaded vectors | 94 ms | 15,999,950 (the whole `WORK_CAP`) |

Without restarts, those few bytes would earn 32 units (NAPLPS, 2 × 16) or about 60,000 units (ReGIS, 233 × 256). The decoder-level path is from reading the code above. A record of a few bytes per paint point keeps the channel's decoder busy on one core without end.

**Fix:**
- Keep the work allowance and the `RepaintBudget` in `RegisPages` and `NaplpsPages`, keyed by sub-page, so that they live on when a `Page` is rebuilt.
- Charge a rebuild, including the sheet fed again, to that carried allowance. The alternative is to give a restarted terminal only the allowance it had left, by starting it from a carried `Work` state.
- Add a regression test: N offset-0 records of one byte cost no more than one allowance plus N × `WORK_PER_BYTE`.

### P11-2 (medium): evicting the sub-page on screen makes the decoder replay its whole kept source at once, for a few bytes

**Where:**
- browser `native/decoder/src/regis.rs:628-633` (eviction in `RegisPages::read`); the same at `naplps.rs:751-755`.
- `native/decoder/src/engine/render.rs:132-145` (`take_pictures`, which restores from the kept source).
- `native/decoder/src/page_cache.rs:270-290` (`restore`) and `:150-165` (`Source::extend`, which joins the stream into one record of up to `MAX_KEPT_PICTURE_SOURCE_BYTES`, 33,554,432).
- `engine/animation.rs:146-167` (`apply_held_kept`, which feeds it in one call).

**Attacker:** the channel whose picture page is on screen.

**What happens:**
1. The live stores hold `MAX_REGIS_PAGES`, 4 sub-pages. A new sub-page evicts the one fed longest ago, even when that is the sub-page on screen.
2. At the next paint point, `take_pictures` finds the shown sub-page not held and replays its kept source: the sheet, then the whole stream as one record at offset 0. The replay builds a new `Page`, so the allowance and budget are fresh as in P11-1, and the stream is fed at once.
3. A stream of S bytes costs the receiver up to `WORK_CAP + 256 × S` units again (ReGIS), or `WORK_CAP + 16 × S` units (NAPLPS). Restoring also puts the sub-page back as the newest-fed page.
4. Four one-byte records, to four other sub-pages at offset 0, evict it again, so the cycle repeats every paint point.

With a 1 MiB ReGIS stream, the cost per cycle is about 284,000,000 units. At the 94 ms per 16,000,000 units measured above, that is about 1.7 s of decoder time for four tiny records. The kept stream may be up to 32 MiB. It stays valid for `CACHED_PAGE_LIFETIME_US`, 24 hours (`page_cache.rs:14`). The original stream was paid for once, in proportion to its bytes. Every replay after that is free to the channel.

**Evidence (read):** the code path above. The cost per unit is measured in P11-1.

**Fix:**
- Never evict the sub-page on screen to make room for another: evict the oldest of the others, or refuse the new sub-page.
- Make a restore from kept source pay for itself, for example by allowing at most one restore of a sub-page per allowance interval.
- Add a test that the decoder's work for repeated evictions of the shown sub-page is bounded by the bytes received.

### P11-3 (medium): NAPLPS repaints caused by stream records are held to no budget

**Where:**
- browser `native/decoder/src/naplps.rs:1169-1196` (`NaplpsPages::take`). Only a repaint the animation state asked for is held to `MAX_ANIMATION_PIXELS_PER_TICK`: "the stream's own drawing is shown as it arrives". Every record sets `page.changed = true` (`:805`).
- `native/decoder/src/process.rs` `draw_regis`, which runs at every paint point.

**Attacker:** a channel whose NAPLPS page is on screen.

**What happens:** a NAPLPS sub-page may hold `MAX_OBJECTS`, 64, objects, each a macro of whole-screen fills (from the stream, its sheet and a NAPLPS_OBJECTS record). Each compose may then spend `MAX_COMPOSE_WORK`, 3,532,800 units. Each compose redraws every object whose area meets the damage, even when the damage is a few dots. `MAX_COMPOSE_WORK` bounds one compose, but nothing bounds how many are bought. This is the NAPLPS form of ReGIS solved issue 013, which was fixed for ReGIS alone (`RepaintBudget`, REQ-6380).

**Evidence (run):** `work/P11/compose` sets up 64 objects of fills, as `tests/work.rs` does. It then feeds an 8-byte record that draws a few dots, and composes, 20 times. Each compose took 50.5 ms and stopped at the bound (`compose_work` = 3,532,758, stopped). At one small record per paint point, at up to 60 a second, the decoder would need about 3 s of work per second, so the channel keeps one core busy without end for about 0.5 KB a second.

**Fix:**
- Hold NAPLPS repaints to a budget by time, as ReGIS does: a `RepaintBudget`-style meter for each sub-page, charged with `compose_work()` and carried as in P11-1.
- When over budget, merge the damage into a later repaint.
- Add a test like `repaints_are_held_to_the_budget_and_the_last_scene_is_shown` for NAPLPS.

## Checked and sound

- **Release builds with overflow checks off.** Both renderer crates deny `arithmetic_side_effects`, `indexing_slicing`, `unwrap_used`, `expect_used`, `panic` and `unreachable` crate-wide (regis `lib.rs:19-29`, naplps `lib.rs:43-53`), and every arithmetic exception is narrow and given a reason (naplps `palette.rs:300, 317, 328`). Solved issue 005 holds in the browser's release profile, which leaves `overflow-checks` off and `panic` at unwind.
- **Work allowance within one stream.** It is credited per byte (`work.rs` `earn`) and capped. Solved issues 001, 002, 007, 008 and 009 hold for a single stream. P11-1 is the exception across streams.
- **Recursion.** Macrographs and macros use explicit frame stacks bounded at depth 16 (regis `terminal/source.rs:176`, naplps `terminal.rs:545`). Parenthesis nesting is bounded at 32 (`machine/syntax.rs:46`). Drawing nesting is bounded at 16, and commit cost is computed once per drawing (`scene/commit.rs:76-84, 172`).
- **Replies toward a channel.** The decoder drops `Event::Reply` and `LocatorRequest` (`decoder/src/regis.rs` `after_feed`). The script host reads only `Committed` and `CommitFailed` (`host/regis.rs:1767-1781`). No ReGIS reply reaches a channel.
- **Control characters reaching text output.**
  - NAPLPS titles are refused when they hold a control character (naplps `lib.rs:109`, `Terminal::set_title`), and the trusted core cleans them again (`core/src/session/channel.rs:378`).
  - The script host writes labels only as ISO 8859-1 printable bytes with quotes doubled (`host/regis.rs:1087-1105`).
  - The script host writes shading characters with the quote doubled (`painter.rs:772-774`).
  - The script host refuses a macrograph body that holds `@;` (`painter.rs:809-814`).
  - Labels are not yet sent out of the decoder.
- **Memory.** It is bounded per decoder: 4 ReGIS and 4 NAPLPS sub-pages, each under its renderer's `MAX_HELD_BYTES`, plus 4 sheets of 64 KiB each per language and 32 MiB of kept source per tab.
