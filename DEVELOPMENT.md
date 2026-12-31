# How NeoTeletext is developed

**The one document of how we work**, for every NeoTeletext repository (the owner's instruction of 3 November 2026: "we need a SINGLE document that unifies how we work, and rdm is the baseline"). **rdm is the baseline:** every requirement, decision, checklist, term, source, documentation item and piece of work owed is an rdm record, and nothing else tracks work (section 3). Each repository's `CLAUDE.md` imports this document and adds only what is particular to that repository.

The repositories, each in `~/devel/`:
- **The three renderers:**
  - **`neoteletext-renderer-teletext`**: the teletext engine, its libraries and the `neottx` program;
  - **`neoteletext-renderer-regis`**: the ReGIS renderer;
  - **`neoteletext-renderer-naplps`**: the NAPLPS renderer;
- **`neoteletext-browser`**: NeoTeletext, the browser, built on the renderers at pinned commits, with the script host that runs channels' JavaScript and the standalone script runner `neoteletext-script-run`;
- **`neoteletext-common`**: this document, the gate machinery every repository shares (section 9), the protocol document generated from rdm, the scripting interface's specification and schemas, and the guides for channel authors (`guides/`);
- **`neoteletext-ui-components`**: the component library for pages written on the scripting interface;
- **`neoteletext-backend-python`** and **`neoteletext-backend-node`**: the two generic web servers a channel's back end is written on, with no knowledge of teletext (DEC-7644);
- **the channels**, each a folder of static files built from its repository (`npm run build` writes `dist/<short name>/`), some with a back end: **`neoteletext-channel-audiodemo`**, **`neoteletext-channel-demosite`**, **`neoteletext-channel-hackaday`**, **`neoteletext-channel-home`**, **`neoteletext-channel-musicplayer`**, **`neoteletext-channel-naplpsdemo`**, **`neoteletext-channel-oldhackaday`**, **`neoteletext-channel-regisdemo`**, **`neoteletext-channel-scriptdemo`** and **`neoteletext-channel-uicomponentsdemo`**. neoteletext-channel-home's `deploy/` assembles them into one site (DEC-7691). Since 13 December 2026 that site is what `https://app.neottx.com/` serves: the two back ends run in the `neoteletext` container on the IONOS host, behind the host's Caddy, `caddyrouter`, which ends TLS and routes each channel's path (DEC-8031). The files that deploy it there are still in the browser's ignored `tmp/ionos-cutover-2026-12-13/`, until TODO-8030 moves them into neoteletext-channel-home's `deploy/ionos/`.

Retired by DEC-7644: **`neoteletext-app-server`**, the Rust server, with its program protocol and push protocol; the TypeScript kits **`neoteletext-server-ts-protocol`** and **`neoteletext-server-ts-ui-components`**; and the server-era channels, **`neoteletext-server-channels`** (with the Python kit) and every **`neoteletext-server-channel-*`**. The channels moved to the back ends on 13 December 2026, and the Rust server was stopped and disabled the same day (DEC-8031); the repositories are kept until their removal, and nothing new is built on them. **Never run neoteletext-app-server's `deploy/ionos/deploy.sh` again:** it rewrites caddyrouter's NeoTeletext block with the Rust server's routes, which would undo the move. `~/devel/neoteletext-engine` is not a repository, only empty leftover folders; the engine is `neoteletext-renderer-teletext`.

It replaces the two shorter documents on the gates and on working with rdm, folded in here on 3 November 2026 (sections 3 and 9). This document was first written on 21 October 2026 by merging the owner's global instructions (`~/.claude/CLAUDE.md`), the engine's `CLAUDE.md`, `README.md`, `IMPLEMENTATION-LOG.md`, `TECH-DEBT.md`, `LICENSING.md`, `docs/spec/` and gate scripts, and the browser's `docs/requirements.md`, `docs/architecture.md`, `docs/licensing.md` and gate scripts. Where they disagreed, the rule chosen and its reason are in appendix A; appendix B lists what each repository still has to change to follow this document.

---

## 1. Authority

1. **The owner's global instructions** (`~/.claude/CLAUDE.md`) apply to every repository. This document adds to them; it departs from them only where it says so, with the owner's decision cited.
2. **This document** is the development process, and the only one: no other file describes how we work. A repository's `CLAUDE.md` imports it (`@~/devel/neoteletext-common/DEVELOPMENT.md`) and says only what is particular to that repository; where a repository's own text and this document disagree, this document holds until the repository's text is corrected.
3. **The standard, datasheet or specification is the source of truth** for behaviour. Read it before writing code against it and cite the clause in comments (`// EN 300 706 clause 9.3.1: ...`). A datasheet wins over a web snippet. Read PDFs with page ranges, not through a text extractor that mangles tables. Standards and datasheets live in `~/devel/teletext-reference/`, and the synthesizer emulators' documents and provenance evidence in `~/devel/synthesizer-reference/` (DEC-7020), never in a code repository.
4. **rdm is the baseline.** Each repository's requirements are its only normative text, and they are kept in rdm (since 30 October 2026, rdm decision DEC-1389), with the decisions, the checklists, the terms, the sources, the protocol's documentation items and the work owed. rdm is reached through its MCP tools; no repository keeps a file of requirements, decisions, design or to-dos, and a hook refuses edits to the files that used to. Decisions record choices, their reasons and their evidence; neither a decision nor a document overrides a requirement. Every record is fully detailed (section 3.5), and every interaction with rdm puts the relevant links in place (section 3.6).
5. **Security overrides every other requirement** in every repository (the engine's area SEC and decision E.32; the browser's decision 4 and requirement 1.2). A conflict is recorded as a decision and the other requirement is amended. No option may switch security off.
6. **Each fact has one home.** Link rather than restate. Process lives here; behaviour lives in the requirements; choices, their reasons and their evidence in the decisions; the protocol in its documentation items (DEC-2022); where code lives in the engine's `ARCHITECTURE.md` and the browser's `docs/architecture.md`. A design that grows in a document while it is being shaped is carried into rdm and the document deleted, as the engine's language design was on 3 November 2026.

## 2. How work proceeds

### 2.1 Working rules

- **Stay on the task as given.** Do not change approach, introduce an architecture or add a library without asking; a library is an architectural choice. At a wall, give the options and their trade-offs and wait. Fixing, debugging and finishing the approach in hand needs no permission.
- **Do the obvious follow-ons** that are mechanical, inside the work in flight and cleanly reversible. Ask at real forks: schema, naming, scope, anything destructive.
- **A request with several parts becomes a numbered checklist**, shown, then closed item by item. Anything not done is listed as NOT DONE with the reason. Nothing is dropped silently.
- **Find root causes.** Test the cheap hypothesis first.
- **Measure, don't reason.** Performance claims carry before and after numbers from an instrument shown to exercise the changed code.
- **Don't overengineer.** No compatibility shims or feature flags unless asked; delete what is replaced in the same change.
- **No documents or files nobody asked for.** Offer them.
- **Long-running tests run whole.** Start them, wait for the result, don't poke at them meanwhile.

### 2.2 Two modes: rapid iteration, then integration

The owner shapes behaviour by asking for changes and looking at the result (the owner's instruction of 13 October 2026). Work runs in two modes, in every repository.

**Rapid iteration** is the default while behaviour is being shaped.
- Make the change, rebuild with the fast profile and show the result: in the engine `cargo build --profile iterate -p neoteletext-cli`, then `target/iterate/neottx`; in the browser `scripts/try.sh` (Clippy on every save) or `scripts/try.sh <crate> [filter]`, and the program itself. Check the output, then tell the owner it is ready to look at.
- Do not write tests, user-guide text, requirement prose or log rows yet. Run the existing tests of the code touched when that is quick.
- Commit whenever a step compiles: the commit gate checks only that (section 9.1). Never bypass a hook.
- **Everything owed is an rdm to-do** as it arises (`create_record`, type `todo`, linked to the requirement or decision it concerns): tests, requirements and decisions to record, documents to update, verification to run, shortcuts taken, loose ends. Nothing deferred may exist only in a reply.

**Integration** starts when the owner says the feature works as they expect. Work through its open to-dos, in this order:
1. record the decision and the requirements in rdm (sections 4 and 5);
2. write the tests, each failing on the old code and naming the requirement it verifies (section 8);
3. update the user guide, the architecture document and the other documents;
4. add the implementation log row, if the work met a question without the owner (section 3.3);
5. set each requirement's implementation status in rdm, on the commit that meets it;
6. commit through the gates in small commits that name the rdm records they serve (section 10), and mark each to-do done in rdm, naming the commit, as it is done.

Behaviour may be tried before it is recorded, but none is committed without its decision and requirements.

### 2.3 A feature's life

A feature large enough to need design goes through these steps; the engine and the browser have done so (the browser's hyperlinks and interaction work, the engine's areas AUD and INT).
1. **A proposal** (in rdm, as a decision, or a document while it is shaped) and, for anything that reads outside input or adds an input or output, **its own security analysis**, whose findings are applied to the proposal.
2. **An adoption decision**, which adds the requirements. It is the owner's only when the proposal raises a high-importance question (section 5); otherwise it is taken and recorded as decided under DEC-7854.
3. **The build.**
4. **"What building changed"**: a section of the proposal listing every departure from it, and a decision recording the build that names the departures. Under the owner's standing rule DEC-7854 (6 December 2026: "only ask me high importance questions - you know the criteria for making decisions"; it supersedes DEC-7824) such a decision, and a clean-room record of an emulator's or effect's writer, is created as decided, naming that rule, and is not put to the owner unless a departure raises a high-importance question (section 5); the owner may still read and overrule it.
5. **A confirming decision**, recorded in every repository whose decisions the departures touched.

### 2.4 Decisions while the owner is away

Whether or not the owner is present, decisions are taken and recorded in rdm under DEC-7854 (section 5): a high-importance question is created with `needs_confirmation`, which lists it for the owner, and only the owner's own words confirm it; every other decision is created as decided, naming DEC-7854, and reported to the owner in one line. An implementation log row records each question met.

## 3. Tracking work: rdm

### 3.1 rdm is the one record of work

Work is tracked in rdm and nowhere else (the owner, 3 November 2026: "rdm is the baseline"). GitHub issues are not used: no new issue is opened, and a commit does not reference one.
- **Work starts from a record.** Before substantive work, `search` rdm for the requirements and decisions that apply, and follow them. Work that has no record gets a to-do first.
- **Log what you find.** A bug, a gap, a loose end or a decision for the owner becomes an rdm record (a to-do, or a decision with `needs_confirmation`), never just a mention in a reply.
- **What waits on the owner** is listed by rdm: decisions with `needs_confirmation`, and to-dos created with `for_user` (`waiting_on_user`, and the summary at the start of each session). A task only the owner can do says so in its title.
- **Commits name their records** (`REQ-n`, `DEC-n`, `TODO-n`) in the subject or body, and rdm links each commit to the records it names (section 10.1).
- **Work that concerns another repository** is recorded in that repository, with a link from the record that found it.
- **Keep the record true.** A to-do is marked done with the commit that did it, or cancelled with the reason, never deleted; rdm lists to-dos whose requirement was implemented since, to be checked and closed.

### 3.2 Work owed

Each item is an rdm to-do. A to-do names the decision and requirements it serves; says what exists today and where (files, functions, behaviour); explains each step to be done in sentences, with the file or component it changes and why; gives the order and what it depends on or blocks; says how the work will be checked; and says what "done" means. Nothing deferred may exist only in a reply.

### 3.3 The implementation log

`IMPLEMENTATION-LOG.md` records the questions met while implementing without the owner and the answer taken, as rows: number, question, decision, reason. A row is amended in place ("*Amended 11 October 2026:*") or superseded by a later row that says so. Behaviour the standard leaves open is a decision (section 5), not a log row. A round of unattended work ends with a status section: what was done and how it was verified, a NOT DONE table with reasons, and what is for the owner to review.

### 3.4 Reporting

Lead with the result. Report a failure as a failure, with its output; never claim a check passed that was not run. Name uncertainty as a fact about the evidence ("untested on hardware").

### 3.5 Every record is fully detailed

The owner, 30 October 2026: "ensure todos and REQUIREMENTS are DETAILED NEVER ABBREVIATED NEVER TOO CONCISE, must FULLY EXPLAIN WHAT NEEDS TO BE DONE". A record is read later by someone, or by a session, that never saw the conversation it came from, so it must stand alone:
- **Full narrative sentences**, every term spelled out the first time it is used. No terse fragments, no abbreviations, no "as above", no "see the chat", and no pointer to a file for what the record itself should say.
- **A requirement** states the behaviour in full (what must happen, in which part, under which conditions, with every bound named and its source cited), why it is required (the owner's words where they are the reason), where it comes from (the decision that made it), how it will be verified, and its state (section 4).
- **A to-do** is as section 3.2 says.
- **A decision** says who decided and when, what was chosen in numbered items, why, the alternatives considered, what it withdraws or changes, and when to reconsider (section 5).
- **A revision** is a complete new version, never a patch that only makes sense beside the old one, with its reason.
- **A record that comes from the owner's words** quotes them (`origin_quote`).

### 3.6 rdm is a graph: every change is followed by its links

The owner, 30 October 2026: "always treat every interaction with RDM as a GRAPH database, be careful to put in place RELEVANT LINKS with EVERY interaction", and "AFTER CLAUDE HAS MADE ONE CHANGE OR A GROUP OF CHANGES, IT MUST - THIS IS REQUIRED - THEN DO A SECOND PHASE WHICH IS TO ESTABLISH LINKS OF THE CHANGED AND NEW INFORMATION … WE DO NOT EVER WANT LINKS THAT DO NOT ADD MEANINGFUL RELATIONSHIPS".
1. **The change:** create, revise or change the status of the records.
2. **The linking phase, always:** for every record just created or changed, establish its links, then report them. Making no link is the right choice when none would add meaning; say so rather than add a link for its own sake.

In the linking phase:
- **Search first** for the records the new one concerns, in its repository and in every other (`search` with `repository: "all"`), and link them.
- **The right kind of link:** `decides` from a decision to each requirement it makes or amends; `depends_on` from a record to what must exist or be done first, and from a requirement to the source it rests on (with the clause, table and page in the link's reason); `supersedes` from a new record to the one it replaces, whose status is set to superseded; `documents` from a documentation item to the requirement it states; `related` for everything else a reader of one should know about the other.
- **Every to-do links** to the decision and requirements it implements, and to the to-dos that must come before it. **Every requirement** is linked from the decision that made it and to what it builds on. **Every decision** links to the decisions it amends, supersedes or relies on, and decides its requirements.
- **A revision checks its links:** what the new version cites is linked, and links the change makes wrong are removed or replaced. Records a revision marks as needing a recheck are reviewed: revised to match, or reported as still holding.
- **Across repositories:** a record that concerns another repository's record is linked to it.
- **Tags:** a record created or revised is given the tags of its subjects, and a revision checks they still fit (section 3.8).

A `PostToolUse` hook in `~/.claude/settings.json` (`~/.claude/hooks/rdm-link-reminder.sh`) reminds the session of the linking phase after every rdm write.

### 3.7 Sources and the protocol's documentation items

- **A standard or other document that records rest on** is an rdm source (`create_record` type `source`): its publisher's address, its SHA-256, size and pages, pinned so the exact file can be fetched and checked. rdm holds its facts, clause numbers and positions only; the file itself stays in `~/devel/teletext-reference/` (or `~/devel/synthesizer-reference/` for the synthesizers), never in a code repository.
- **The protocol is defined only by rdm's documentation items** (DEC-2022), from which `PROTOCOL.html` is generated (`README.md`); guides teach and point to the items. `DOC-n` anywhere names the item at `PROTOCOL.html#DOC-n`.

### 3.8 Tags

The owner, 3 November 2026: "I also now want RDM entries to have tags wherever it makes sense" (DEC-2168). A tag is a short subject label, written like a hashtag, that gathers every record about one subject across repositories and record types. It complements the rest of a record: its type, lifecycle and repository are fields, and its relationships to other records are links.
- **One set of tags for the whole project.** In rdm a project, or topic, is all the repositories in one access scope; NeoTeletext's is every repository rdm lists for it, from the engine to the channels. A tag belongs to the project and is unique within it, so `#charactersets` is one tag whether it marks an engine requirement, a browser decision or a kit's to-do. Tags are a table and a relation in rdm, separated by project under the same Postgres row-level security as records, so NeoTeletext's tags are never seen from another project. Building them is rdm's own work, in rdm's project; a NeoTeletext session uses them and does not change rdm.
- **Simple hashtags, made freely, kept high level.** A tag is a lower-case hashtag of 1 to 50 letters, digits and hyphens, such as `#charactersets` or `#fonts` (rdm drops a leading `#` and lowers capitals); it has no description and no definition step, and a session may create one whenever a record needs it (the owner's answers of 3 November 2026, to rdm's maintainers). The owner wants tags high level: broad subjects, not fine detail. A tag names a subject: never a status, a type, a repository or a date, which rdm already holds.
- **Query before tagging.** `find_tags` returns the identical and similar tags with their record counts; ask it first, and use an existing tag where one fits, so that one subject keeps one tag. `tag_record` adds, removes or replaces a record's tags and names similar tags when it creates one; `edit_tag` creates, renames or deletes one. Broad subjects that recur include `#languages` and `#charactersets` for every record on languages and character sets (with a language or script tag such as `#arabic`, `#japanese` or `#vietnamese` where a record deals with that one specifically, and `#noto` for the font pipeline), `#fonts`, `#protocol`, `#security`, `#gates`, `#development-process` and `#documentation`.
- **Where they go.** On records only, never commits. A record carries a few tags, its broad subjects (rdm allows up to 30). Every requirement, decision and to-do is tagged; terms, sources and documentation items where a reader would look for them by subject. Tagging is part of the linking phase (section 3.6). A tag change is logged by rdm but makes no new version of the record.
- **The engine's area codes become tags:** a record whose title starts with one (`[CHR]`, `[FNT]`, `[SEC]` …) is given that area's tag, and new titles stop carrying the code.
- **rdm has tags since 3 November 2026** (rdm commit `382ca43`): `get_record` shows a record's tags, and `list_records` and `search` filter by one. TODO-2169 tags the existing records. Nothing imitates tags in titles or bodies.

## 4. Requirements

Requirements are rdm records (section 3). Each repository's numbering stays valid, since numbers are cited everywhere: the engine's `REQ-<AREA>-<NNN>`, the browser's and the server's "Requirement <section>.<n>" resolve in rdm as the records' original IDs. A new requirement takes rdm's ID (`REQ-n`); in the engine its title starts with its area code (`[INP] …`), in the browser and the server with its section.

- **Numbers are permanent.** They are never reused; a requirement is never deleted.
- **Modal verbs.** "Shall" or "must" is mandatory; "should" is expected unless a recorded reason says otherwise; "may" is an option.
- **Every requirement is written in full** (section 3.5) and **has a reason and a verification.** Verification is a test (automated), a check (automated, in the check script), an inspection or a review (recorded by a person), or a demonstration.
- **Source and state.** A requirement links to the decision that made it (`decides`). Whether it is met is rdm's implementation status, per branch, set on the commit that meets it; tests that name the requirement are linked to it, with their results (the engine's REQ-DOC-003).
- **Phases.** In the engine a Phase 2 requirement says so in its body and is listed in decision F.0.1; Phase 1 must not depend on Phase 2, and a Phase 2 feature's tests come with it.
- **Writing.** Full narrative sentences; terms spelled out (the engine's glossary is `docs/spec/glossary.md`, the browser's `docs/architecture.md` section 17); the standard cited by clause or table.
- **References resolve.** Every requirement identifier cited anywhere must name one that exists in rdm.
- **The engine's state machine tables are normative** (area FSM): if a table and prose disagree, revise both.

### 4.1 Changing a requirement

- **Amended:** `revise_record` writes the complete new version, with the reason (naming the decision whenever there is one); rdm keeps every earlier version.
- **Withdrawn:** `set_status` lifecycle `cancelled`, with the date's reason; or `superseded`, naming the requirement that replaces it.
- **Moved:** a requirement that moves to another repository is created there and the old one superseded by it.

## 5. Decisions

Decisions are rdm records (section 3). Each repository's series stays valid as original IDs, since both are cited across the code and the documents: the engine's **E.n**, the browser's and the server's **Decision n**. A decision of one repository cited in another names its repository: "the engine's decision E.95", "NeoTeletext's decision 46". A new decision takes rdm's ID (`DEC-n`). Feature documents may number their own decisions ("`hyperlinks.md` decision 7"); implementation log rows are "rows", not decisions.

- **Record before committing behaviour.** Behaviour the standard or the design leaves open is recorded in rdm, or the decision revised, before the change is committed (the engine's REQ-DOC-004). During iteration it is an rdm to-do, decided at integration.
- **A decision says who decided and when**, what was chosen, in numbered items where there are several, its reason, the alternatives considered, what it withdraws or changes, and when to reconsider (section 3.5). rdm records who made each version and the conversation it came from.
- **Only high-importance questions wait for the owner**, under the owner's standing rule DEC-7854 of 6 December 2026, which supersedes DEC-7824: "only ask me high importance questions - you know the criteria for making decisions". They are: adding any library or changing the architecture; weakening the security posture, or removing a security or safety bound without one at least as strong in its place; anything outward-facing (deploys, pushes, publishing, anything sent to an outside service); anything destructive or irreversible; money, signing, keys and licences; and a real matter of taste in what users see or hear that the owner's recorded requirements, decisions and preferences do not settle. Such a decision is created with `needs_confirmation`, and only the owner's words confirm it (`set_status` confirmation `confirmed`, quoting them).
- **Every other decision is taken without the owner**, from the owner's recorded rules (the global instructions, this document and the rdm records): written in full as any decision, created as decided naming DEC-7854 and quoting the owner's words, and reported to the owner in one line so the owner can still overrule it. This includes what DEC-7824 allowed (a build's departures, readings and choices, and clean-room records) and design proposals that raise no high-importance question. The owner's standing limits are unchanged: no production deploy, merge to `main`, push, signed release or Cloudflare change without the owner's own word.
- **A dependency of a microcontroller crate** of the engine needs a decision (section 7).
- **Decisions keep their history.** They are never deleted or renumbered.

### 5.1 Changing a decision

| Change | In rdm |
|---|---|
| Amended | `revise_record`: a complete new version, with the reason |
| Superseded | `set_status` lifecycle `superseded`, naming the decision that replaces it |
| Withdrawn | `set_status` lifecycle `cancelled`, with the reason |
| Moved to another repository | created there; the old one superseded by it |
| Confirmed by the owner | `set_status` confirmation `confirmed`, quoting the owner's words |
| Still unconfirmed | confirmation `needs_confirmation` |

## 6. Code

- **Strictest settings, warnings as errors.** Never silence a whole category. A suppression is narrow, at its site, with its reason written (`#[allow(..., reason = "...")]`); the gates make warnings errors. When strictness breaks the build, the warnings are the work.
- **Lints, in both workspaces**: `unsafe_code = "forbid"`; `missing_docs`; `unused_qualifications`; Clippy `pedantic`, with each workspace-wide exception listed and justified in `Cargo.toml`; `allow_attributes_without_reason`, `dbg_macro`, `todo` and `unimplemented`.
- **No panics where input comes from outside.** Every crate root that reads input from outside its process denies `indexing_slicing`, `string_slice`, `unwrap_used`, `expect_used`, `panic`, `arithmetic_side_effects`, `unreachable`, `todo` and `unimplemented`, with one list kept identical across those roots by each repository's check script. Tests may use them.
- **Unsafe code** only where the platform offers no safe interface, in a crate of its own that denies it everywhere else, with each unsafe block saying why it is sound (`undocumented_unsafe_blocks`). Today that is the browser's `dock-menu` and `web-opener`; the engine has none (a future FFI crate would be the place).
- **No magic numbers.** Every literal is named, derived in the code, or cites its source or measurement. **Each constant is defined once**; where two places must agree, assert it. Every teletext constant lives in the engine core's `consts` (REQ-GEN-014, checked by `cargo xtask check-constants`); every limit the browser uses is an engine constant used by name (browser requirement 2.4).
- **Use the vendor's symbols** for registers and bitfields.
- **Descriptive names** over abbreviations, except loop indices and names that mirror a standard exactly.
- **All input is untrusted.** Bound every allocation and every length before using it.
- **Comments say why**, never what, and cite the clause they follow.
- **The engine's libraries have no operating-system access**: no files, network, processes, environment, threads or clock (checked by `cargo xtask check-io`), and stop at the row renderer.
- **The engine's `no_std` rules** (REQ-GEN-006, REQ-GEN-016): no floating point, no atomics, no division or 64-bit arithmetic on hot paths, no `core::fmt` on hot paths, no deep recursion or large stack buffers, explicit byte order.
- **Waiting.** A program waits on what it needs (a channel, a socket's reader, a timer's deadline), never by sleeping a fixed interval and looking again (the engine's decision E.97, the browser's decision 46). A serial or console read returns as soon as the expected data arrives; a timeout is a ceiling, not a wait.
- **Formatting:** `cargo fmt` with the workspace's `rustfmt.toml` (the engine 120 columns, the browser 160; appendix A item 15).
- **TypeScript**, in the browser's prototypes: TypeScript only, function components and hooks, no global state, events between components, native CSS, linted with zero warnings.

## 7. Dependencies and licences

- **Every library needs the owner's approval by name**, whatever its licence and whichever crate uses it, before it is added. Record the approval in a decision. A system library is recorded in the repository's licensing document before it is used.
- **The engine's microcontroller crates** take a dependency only by a decision in rdm, and only one that builds `no_std` without allocation for `thumbv6m`, `riscv32imc` and Xtensa, uses no compare-and-swap or floating point, has no build script or native code, has its flash cost measured and passes the symbol check (REQ-GEN-017). `cargo xtask check-deps` compares each crate's dependencies with its permitted list.
- **Licences.** The projects are MIT, and nothing linked may change that: MIT, Apache-2.0 (with or without the LLVM exception), BSD-2-Clause, BSD-3-Clause, Zlib, ISC and CC0 are accepted; OFL for fonts; LGPL only as a system library linked dynamically and not shipped. Never GPL or AGPL; MPL or EPL only by the owner's decision. An exception in `deny.toml` names one crate and one licence, with its reason. The engine's `LICENSING.md` is the full rule; the browser's `docs/licensing.md` applies it.
- **Cryptography: aws-lc-rs, in its measured size-minimal configuration** (the owner's DEC-7820 of 6 December 2026, after the NSA's post-quantum advisory of 1 December 2026; the move is TODO-7821, the research and measurements neoteletext-browser `tmp/aws-lc-rs-2026-12/FINDINGS.md`). aws-lc-rs replaces ring for TLS, signatures and key agreement, so that post-quantum algorithms (X25519MLKEM768 key exchange, ML-DSA signatures) are available everywhere; rustls has deprecated its ring provider, which has none. In every workspace:
  - `rustls` with `default-features = false` and only `std` and `aws_lc_rs` (no `tls12` unless a program must reach a TLS 1.2-only server: +187 KB; no `logging`: +92 KB), at 0.23.48 or later, which always prefers X25519MLKEM768; on an older rustls, an own `CryptoProvider` with X25519MLKEM768 first. Without either, rustls 0.23.46 was measured negotiating plain X25519.
  - `aws-lc-rs` with `default-features = false` and `non-fips` (a guard that makes any `fips` feature elsewhere a compile error); no `bindgen`, `fips`, `unstable` or ring-compatibility features. ML-DSA-87 is stable API.
  - `default-features = false` on every crate that wraps rustls (tokio-rustls, hyper-rustls, quinn-proto with `rustls-aws-lc-rs`), so that ring is not compiled in beside it; a gate step fails when `cargo tree -i ring` finds ring.
  - A test asserts the negotiated key exchange group is X25519MLKEM768.
  - Clients take the size build (section 13.1); a server that does many handshakes does not.
  - **Signatures that must be trusted for years** (the browser's update signatures and The Update Framework's roles) are a pair, Ed25519 and ML-DSA-87 over the same bytes, both required, from the first key ceremony (the browser's DEC-7823). Short-lived signatures use ML-DSA-87 alone. Key agreement that protects data beyond the moment mixes an ML-KEM secret into its keys beside the classical exchange, as qrkeyboard's PIN pairing does. The inventory of every use and what it moves to is the browser's `docs/post-quantum.md`, with its security analysis.
- **No GPL code**, ever: vbit2 and QTeletextMaker may run as separate programs or test oracles only; never copy their code or test files.
- **Versions.** `Cargo.lock` is committed in every workspace, including fuzzing's, and its changes are reviewed. Application crates (the browser's, and the engine's `neoteletext-app`, `neoteletext-cli` and `neoteletext-qrkeyboard`) pin their own dependencies' exact versions (`=x.y.z`), each with a comment giving its licence and reason. The engine's library crates use ordinary version requirements, so that a program depending on them can resolve; their lockfile is the pin for the engine's own builds.
- **When a lockfile must change, change only what has to.** `cargo update` without arguments upgrades every dependency; to move one source, let Cargo re-resolve (`cargo metadata`) or name the package (`cargo update -p <name>`), then check that the lockfile's diff touches nothing else.
- **No unused dependencies** (`cargo machete`). Advisories are checked by `cargo deny`; an advisory is ignored only with its reason and the owner's decision.
- **Credits.** A solution taken from another project is credited in `CREDITS.md`, naming the project, licence, version and the problem it solved; outside reference projects are not named in source code. Bundled third-party material keeps its licence and provenance beside it.
- **No copyrighted standards, datasheets, broadcast recordings or captures** in either repository. The engine's corpus is downloaded at test time and pinned by checksum, local files read from `$NEOTELETEXT_CORPUS`; the browser's sites built from recordings stay in ignored folders.
- **Fonts.** The engine compiles in one font, Noto Teletext, converted from Noto; a user may load another at run time. The one other font the engine keeps is the public-domain X11 misc-fixed 6x10 font in `third_party/misc-fixed/`, loaded at run time only (the engine's REQ-2223, at the owner's request of 3 November 2026); no other font and no ROM glyph is added (the engine's DEC-1761).

## 8. Tests

- **A regression test fails on the old code.** Confirm it by running it there, and say so in the commit message. A fault is fixed in its own commit, with its test.
- **Assertions say exactly what they claim**: check the expected set, not a count.
- **Golden files carry a format version.** A change to pixels raises it and regenerates the golden files in the same commit, with the reason; check that only the expected pages changed.
- **Timed tests hold a budget** and print their numbers (the browser's latency test; the engine's typing test, REQ-INT-008). A timed test builds the programs it times.
- **Fuzzing.** Every reader of outside input has a fuzz target. Every input that ever found a fault is kept as a regression and replayed first.
- **Oracles** run as separate programs (`tests/oracles/`).
- **The engine** also keeps line coverage of its core at 90 % or more, size and symbol budgets for the microcontroller builds (`cargo xtask size`), and each crate's build with no optional area and with each area alone (`cargo xtask features`, decision E.61).
- **Platform behaviour** that cannot run unattended is an ignored test run by hand, and its result is recorded with the date.
- **A test that cannot run says so** (section 9.2). What it needs and does not have, such as the corpus or a running relay, makes it an ignored test whose reason names what would make it run, never an early return that reports `ok`; asked for without it, it fails.

## 9. Gates and the work branch

There is no continuous integration; the gates are local (the owner's instruction). Every repository works this way (the owner's instruction of 29 October 2026: every process "as fast as possible", and "I need to know when I am committing to a long integration step").

### 9.1 Day to day, nothing long starts

1. Work on `livedevelopment`.
2. Build and run as often as you like: building or running a program runs no gate.
3. Commit whenever a step compiles: the commit gate checks only that.
4. Push `livedevelopment` whenever the work should be on GitHub: the push gate runs the tests, and nothing already passed on the same code.
5. Push to `main` only to integrate, when the owner says: that is the one long step. It prints its last measured time before it starts, so Ctrl-C stops it if now is not the time.

### 9.2 The tiers

`scripts/check.sh commit | push | full`; the git hooks run them once a checkout has `git config core.hooksPath .githooks` (neoteletext-common itself: `git config core.hooksPath gates`). Never bypass a hook (`--no-verify`).

| Tier | Hook | What it adds |
|---|---|---|
| `commit` | `pre-commit`, every commit, and `pre-merge-commit`, every merge that makes a commit | The code compiles clean: formatting, Clippy or the type check, the cheap text checks. It checks what is staged and refuses while a part it reads has unstaged or untracked changes. A commit that stages nothing the gates read runs only the check for deleted documents (section 9.3). |
| `push` | `pre-push` of any branch but `main` | The remaining feature shapes and the tests, on a clean tree at the commit pushed, which must be `HEAD`. |
| `full` | `pre-push` to `main` | Everything else: release and feature-off tests, fuzzing, licences, unused dependencies, then the Linux host's steps. It fails if running it changed a committed file. |

The Linux host is `foundintelquiet4060` unless the repository's variable names another (the browser's `NEOTELETEXT_LINUX_HOST`, the engine's `NEOTELETEXT_REMOTE`). Set to `local`, on a Linux machine, the Linux steps run on the gating machine itself, without ssh: the same commands, in the same copy under the home folder, after the rest of the gate (DEC-8048, TODO-8434). That is how the full gates run on `foundintelquiet4060`, which is their Linux host (section 12), and how they run on chunko, which builds again since 22 December 2026: there set the variable to `local`. A Linux step that would only repeat a local step of the same gate, on the same tree and machine, is then not run (DEC-8450): the engine's workspace tests, and the whole of the browser's Linux half, whose Clippy, tests and script engine rebuild the local steps have run. The engine's cross-target builds, qemu tests, size check, coverage and fuzzing always run.

The `pre-push` hook checks only commits the remote does not already hold on one of its branches, and a branch deletion runs nothing. A repository's `scripts/check.sh` may also take modes of its own, which run steps directly and record no pass: the channels, the component library and the back ends have `stage` (every check that needs no built channel) and `build`, and some channels `verify`, `channel`, `audio` or `streams`; their READMEs say which.

- **Each gate says its cost first:** its last pass's time and its three slowest steps, then each step's time as it ends.
- **Nothing runs twice on the same code:** a pass records what it passed on, keyed on the paths the gates read, and a higher tier skips a lower one already passed there; a change to a document alone runs no gate again.
- **A push or full gate is resumable, ordered, exclusive and pre-checked** (TODO-8434, DEC-8437), after three setup faults and a loaded machine cost three reruns of four hours each on 18 December 2026:
  1. **Pre-check.** Before anything long, the gate looks (about a minute) for every sibling checkout, reference file and environment variable the repository declares (`REQUIRED_CHECKOUTS`, `REQUIRED_FILES`, `REQUIRED_ENV`, `REQUIRED_HOST_PATHS`, `REQUIRED_HOST_TOOLS`, `precheck_more`), for the Linux host's reachability where the gate will reach it (a full gate, or a push whose quick steps run there, which the repository says with `PUSH_USES_HOST=true`) and for free disk against the floor (`disk_floor_gb`, 15 GB unless the repository names its own; `NEOTELETEXT_DISK_FLOOR_GB` overrides). It lists every gap at once and stops. The Linux half is given `NEOTELETEXT_COMMON` and the variables `HOST_ENV` names, explicitly, so that no link made by hand on a host is needed.
  2. **Quick steps first.** `quick_steps` (advisories, licences and sources, unused dependencies, and the replay of every fuzz target's committed regressions, which builds the targets) run before the commit steps, the builds and the tests, so that a fault they find costs minutes. The 20 seconds of fuzzing a target (DEC-2384) stays in the full gate.
  3. **Steps with dependencies.** A repository declares each step as `run_step ID AFTER FUNCTION`, AFTER being the IDs it needs to have passed. A failing step does not stop the steps that do not need it; the gate reports every failure at the end and each dependent step as not run, with the reason, and then fails. The commit steps are the step `commit`, which the builds and tests need.
  4. **Resume.** Each step that passes records its pass in the repository's git folder, keyed on the hash of the inputs the gates read, as a tier's pass is, and not on the commit, so a reworded or rebased commit of the same inputs keeps them. A rerun on the same tree skips those steps and starts at the first that did not pass; a changed tree is another key and forgets every pass. Only `run_step` writes a pass. The pre-push hook for `main` still requires the full gate to have passed on the tree, which needs every step passed, so the bound is the same.
  5. **Fuzz only what is committed.** A target is fuzzed from its committed regressions and seeds and an empty working corpus (`fuzz_work_corpus`), never from an ignored corpus folder an earlier run left, whose inputs are not part of the code under test.
  6. **One gate at a time, halves in sequence.** A push or full gate takes a machine-wide lock (`~/.neoteletext-gate.lock`, `NEOTELETEXT_GATE_LOCK` names another) and a second is refused while the first runs, naming it; a gate the holder starts, such as the engine's inside the browser's, is let in. The Linux half runs after the local half, not alongside it, so that a timed test never competes with fuzzing for the processor and the disk (TODO-8433).
- **Nothing is skipped silently:** a step that cannot run fails the gate and says what it lacks and how to get it, through `need_tool`, `need_host` and `need_host_tool` in `gate.sh`; a step never asks whether its tool is there and goes on without it. A tool a repository pins is installed by its `scripts/tools.sh` into its ignored `tools/`, and the full gate refuses a missing one, or another version, before anything long starts. The commit gate fails a check script that can report a step skipped.
- **A test that cannot run says so:** it is marked ignored with a reason naming what it needs, so that a run counts it as ignored and not as passed, and asked for without what it needs it fails. It never returns early and reports `ok`. A gate prints the ignored tests with their reasons, because a pass says nothing of them.
- **Measured costs.** The engine's commit gate: 3 seconds warm (29 October 2026; over ten minutes before the tiers), 9 seconds on 3 November 2026. The full gates: about an hour each before the tiers; the engine's took 146 minutes in December 2026, 122 of them the Linux host's steps (engine commit `14b088bd`). Each gate prints its own last measured time.

### 9.3 Where the gates live

- **One copy of the machinery,** in neoteletext-common's `gates/`: `gate.sh` (timing, records, tiers, the Linux host after the rest) and the three hooks, `pre-commit`, `pre-merge-commit` and `pre-push`. Change it there, commit, and run `gates/sync`, which writes `scripts/gate.sh`, naming neoteletext-common's commit on its second line, and `.githooks/` into every repository `gates/repositories` names, or into those named as its arguments (`gates/sync neoteletext-channel-home`). Each repository's commit gate fails if its copy differs from neoteletext-common's at the commit the copy names.
- **No file names a deleted document.** The commit and push gates of every repository fail when a tracked file names a document that was deleted because rdm now holds it: the protocol documents DEC-2022 deleted, and the gate and rdm documents folded into this document on 3 November 2026. Such a mention cites the rdm record, the `DOC-n` item of `PROTOCOL.html`, or a section of this document instead. A file that must keep one as history, such as a dated review, is named alone in `DELETED_DOCUMENT_HISTORY` in that repository's `scripts/check.sh`.
- **neoteletext-common has a gate too:** its `scripts/check.sh` runs the original machinery, with `git config core.hooksPath gates`. Its commit tier runs `gates/test`, the script API's checks (`api/`: the declarations regenerated and compared, the examples type-checked, the seeded faults refused; Node 24 and the tools `scripts/tools.sh` pins), the documentation's check against the declarations (`docs-build`, below), and the script API conformance suite's generated pages compared and its pages type-checked (`api/conformance/`, REQ-8058). Its push and full tiers add the documentation build's formatting, Clippy and tests, the HTML written to `dist/docs`, every example of `api/examples/` run in the browser's `neoteletext-script-run`, which `NEOTELETEXT_SCRIPT_RUN` names, by default the installed release's in the browser's `native/target/release` (`scripts/run-examples.sh`), and every conformance page run there with its coverage check (`scripts/run-conformance.sh`). Run `gates/test` after any change to the machinery.
- **The documentation build** (`docs-build/`, DEC-8010, DEC-8012) is a Rust workspace of its own, pinned to the same Rust release, whose one library is pulldown-cmark. It turns the Markdown of `docs/`, `docs/audio/`, `docs/quick-reference/` and `guides/` and a reference generated from `api/` into one linked set of HTML pages with `PROTOCOL.html`: HTML is the published form of every document, the Markdown its source. `neoteletext-docs-build check` fails on a disagreement with the declarations or a broken link that `docs-build/known-drift.txt` does not list, and on a line there that is no longer found, so the list only shrinks: correct the document and remove its line, and rewrite the list only with `neoteletext-docs-build report`, reading what it adds. neoteletext-common's `README.md` gives the commands.
- **Each repository's own steps,** in its `scripts/check.sh`: `CHECKED_PATHS`, `commit_steps`, `push_steps`, `full_steps` and `linux_steps`, then `gate_main`; and, where it has them, `quick_steps` and the pre-check's declarations (section 9.2).
- **The copy to the Linux host compares content** (`rsync --no-times --checksum`): with the development machine's times kept, a file edited there before the host's last build looks older than that build, and Cargo reuses the stale crate.

## 10. Commits, branches and pushing

### 10.1 Commits

- **Commit when asked**, or when the request clearly includes it.
- **One concept per commit.** A fix, a refactor and a document change are separate commits.
- **The subject** is an imperative sentence, sentence case, no full stop, naming the decision where there is one: "Stop drawing the Level 3.5 font styles; underline stays (E.96)".
- **The body** says why, then what changed, with measured numbers, the rdm records it serves (`REQ-n`, `DEC-n`, `TODO-n`, or a record's original ID), regenerated golden files and their raised format versions, and that the new test fails on the old code. rdm links the commit to every record it names. It references no GitHub issue (section 3.1).
- **Never credit an AI** in a commit, a pull request, a comment or a document: no `Co-Authored-By` trailer, no "Generated with" line, no session link. Write as the human author.
- **Never commit secrets** (they live in `~/devel/credentials/*.env`), `.env` files, captures or scratch files.

### 10.2 Branches and pushing

- **Every repository works on `livedevelopment`** (the owner's name, 29 October 2026; the engine's was `implementation`), pushed through the push gate. `main` moves only by the full gate, when the owner says to merge. Feature branches merge into `livedevelopment` once their work is committed. A backup branch is made before a destructive change (`backup-before-drcs-removal`).
- **Push when the owner says.**
- **Moving a branch:** `git branch <new> <sha>`, and `git reset --soft` if needed; never `reset --hard`, `clean -fd`, `checkout -- <path>` or `filter-repo` on a dirty tree. Run `git status` first and stash everything, including files that seem not to be yours.
- **Another session may be working in the same repository.** If HEAD or files change unexpectedly, stop and report; don't fight it.
- **A `--force` flag means a safety check refused.** Read why first.

## 11. The browser and its renderers together

The browser builds on three renderer repositories: the engine (`neoteletext-renderer-teletext`), the ReGIS renderer (`neoteletext-renderer-regis`) and the NAPLPS renderer (`neoteletext-renderer-naplps`). The engine itself depends on the two picture renderers.

- **Where code belongs.** The engine is the teletext engine only (its decision E.76): no browser code there. All teletext recognition, decoding, rendering and web-protocol reading is the engine's; the browser does not implement a second one (browser requirement 2.1). A limit or policy the browser needs is added to the engine, not to the browser. ReGIS and NAPLPS drawing, likewise, is the renderers' own.
- **The pins.** The browser depends on each renderer repository at one commit, through a `git` source with a full `rev`, never a copy and never a local patch (browser requirement 2.5, decision 36): every engine crate (`neoteletext-*`) at the engine's one commit, `regis` and `regis-fonts` at the ReGIS renderer's, and `naplps` and `naplps-fonts` at the NAPLPS renderer's. The engine pins the same two renderer commits, so one copy of each is built. While a commit is unpublished its source is the local repository (`file:///Users/andrewstuart/devel/neoteletext-renderer-teletext`, and likewise for the other two); once it is published the source is the GitHub address at the same commit (`https://github.com/neoteletext/neoteletext-renderer-teletext`, and likewise). The combined integration of 13 December 2026 moved all three to their GitHub addresses (the browser's commit `c4d92896`: the engine at `14b088bd`, then `4af82652`, then `12628747` in commit `cf7421c3`, whose full gate can run with a local Linux host, then `09fc712f` in commit `4a364c12`, whose tests pass on every target the engine's full gate emulates, the ReGIS renderer at `c651172`, the NAPLPS renderer at `10b4dda`). On 15 December 2026 the engine moved its own renderer pins first (its commit `8b246553`, TODO-8233), and the browser then moved all three in one commit, `6a2dd0d7`: the engine at `8b246553`, the ReGIS renderer at `49a3de0`, the NAPLPS renderer at `390e71d` (TODO-8096). Later that day the engine named every audio device by its own lower-case name, with no byte it makes changed (its commit `251bfd4b`, DEC-8236, TODO-8237), and the browser moved its engine pin there in the commit that names its own uses of the devices the same way. The browser's commit gate (`check_engine_pin` in `scripts/check.sh`) refuses any other form, a git source that is none of the three repositories, a path outside the browser's tree, and more than one commit of a repository; `native/deny.toml` allows the three repositories' local and GitHub addresses and no other git source.
- **Moving a pin** is a commit of its own in the browser:
  1. Change the `rev` (and, on publishing, the address) in every workspace that names it: `native/Cargo.toml`, `native/fuzz/Cargo.toml`, and, for the engine's `neoteletext-web`, `native/tuf/Cargo.toml`.
  2. Re-resolve each workspace without upgrading anything else (`cargo metadata --format-version 1`, with `--manifest-path` for `native/fuzz`, `native/tuf` and `native/tuf/fuzz`), and check that the lockfiles' diffs touch only the moved repository's entries.
  3. When the engine's sound tables changed, compile the script host's prelude again and make its snapshot again (the browser's `CLAUDE.md`, "Commands"): the prelude embeds those tables, and the tests `the_prelude_bytecode_is_the_prelude_compiled_now` and `the_committed_snapshot_is_the_one_the_build_made` fail until it is.
  4. Lint and test the whole workspace, then commit, naming what the new commit changes for the browser.
  5. Update `docs/architecture.md` section 5's pinned commits, one paragraph for the engine and one for each picture renderer.
- **The browser's full gate runs the engine's full gate** at the pinned commit (browser requirement 2.3), in a clone under `native/target/engine-check`, with the engine checkout's pinned `tools/` (`NEOTELETEXT_ENGINE` names another checkout). It does not run it again when the engine checkout's git folder records that the engine's own full gate passed, on this machine, on exactly that commit's tree, its gate steps among it (`gate-full-passes`, which only a full gate writes; DEC-8450). So run the engine's full gate first when its pin has moved.
- **A change a renderer needs** is made in that renderer, by its process, and recorded in its decisions; the browser then moves its pin. A decision affecting both is recorded in both, each citing the other's number.
- **Moving or renaming a repository's directory:** update every `file://` source, `deny.toml`'s allowed git sources, the documents and the Claude memory folder (`~/.claude/projects/<path with dashes>`); repair worktrees (`git worktree repair`); then clear the build cache (`cargo clean`), since tests carry the old absolute paths compiled in (`CARGO_BIN_EXE_*`, `CARGO_TARGET_TMPDIR`) and Cargo does not rebuild them.
- **Toolchains agree.** The engine, both picture renderers, the browser and neoteletext-common's `docs-build/` pin the same Rust release in `rust-toolchain.toml` (1.99.0 on 13 December 2026), so all are checked by the same compiler and Clippy.

## 12. Hosts and platforms

| Host | Use |
|---|---|
| `chunko` (Ubuntu Linux, x86_64, 20 threads, 61 GB of memory) | Development since late November 2026: every repository's checkout and worktrees, git, ssh and rdm. It holds rdm's database. Builds and gates run here, as they did before 13 December 2026: DEC-8443 of 22 December 2026 replaced DEC-8047's rule that nothing compiles here, when chunko gained a disk for build output. The checkouts are on its 458 GB NVMe disk; every Rust build folder is on the 1.8 TB `/mnt/sda1`, which holds nothing else and nothing that cannot be built again (section 13.2). A gate's Linux steps run here too, with the Linux host set to `local` (section 9.2). Ubuntu restricts user namespaces, so the browser's confined tests need the development AppArmor profile and run only from the main checkout (section 13.2). |
| The Mac (`ssh mac` from chunko; macOS, Apple silicon) | The macOS build and test host: the browser's macOS build, tests and gates in a worktree of its own (DEC-8039), the macOS release, and the engine's `x86_64-apple-darwin` tests under Rosetta, which the engine's full gate adds on macOS. Keep its toolchains and checkouts working. Never install qemu here. |
| `foundintelquiet4060` (Linux, x86_64, 20 threads) | Every build and gate from 13 to 22 December 2026 (DEC-8047, replaced by DEC-8443 when builds returned to chunko): each gate whole in a clean checkout of the exact commit under `/mnt/usb/linux/`, moved there by `git bundle`, launched detached (`setsid nohup`) under `nice`, one at a time, with `/` and `/mnt/usb` kept above 15 GB free; a full gate there sets its Linux host to `local` (section 9.2). Its system Node is 22, so neoteletext-common's gates there use a copy of Node 24.21.0 in that checkout's ignored `tools/` (`/mnt/usb/linux/common-gate/tools/node-v24.21.0-linux-x64/`, DEC-8048), first on the path for the gate alone. Both full gates' Linux stage, run after the local half: the engine's tests, every target (`scripts/build-targets.sh`, qemu-user tests), size and symbols, coverage and fuzzing in `~/neoteletext-check`, a link to `/mnt/usb/linux/neoteletext-check`; the browser's Linux build, tests and the script engine's module rebuilt in `~/neoteletext-browser-check`, a link to `/mnt/usb/linux/neoteletext-browser-check`. The engine's host is `NEOTELETEXT_REMOTE`, the browser's `NEOTELETEXT_LINUX_HOST`. It keeps copies of the three renderer repositories at `/Users/andrewstuart/devel/` for pins that are still `file://` sources (section 13.2). Its disk `/mnt/usb` (220 GB) holds the Linux builds and the Windows virtual machine; the owner has authorised clearing build output under `/mnt/usb/linux/` only. The Linux release is built here (the browser's `scripts/release/build-linux.sh`). |
| Windows 11 virtual machine on `foundintelquiet4060` | The browser's Windows build and tests, run by hand (no gate yet, DEC-2358). See section 12.1. |
| `oldvga` (Linux, 4 threads) | The owner's Linux test box, on which anything may be done: qemu system emulation, builds and test runs too long or too large for chunko (the integration builds of December 2026 in `~/integrate-final-build`), and the browser run headless under its own Wayland display (section 12.3, `~/ionos-cutover-check`). |

### 12.1 Running the browser on Windows

The virtual machine builds offline from a copy in its shared folder. The build writes nothing on `foundintelquiet4060` outside `/mnt/usb/windows/shared/neoteletext-browser/` (the owner's authorisation of 13 December 2026, DEC-8039), and inside the virtual machine only under `C:\build`.
1. Export the commit: `git archive HEAD | tar -x -C <scratch>`, with `<scratch>` in the browser's ignored `tmp/` on chunko.
2. Vendor its crates: in `<scratch>/native`, `cargo vendor --locked ../vendor`, and write `native/.cargo/config.toml` replacing crates.io and each of the three renderers' `git` sources (a `[source."git+<address>?rev=<rev>"]` table with its `git`, `rev` and `replace-with`, for the engine, the ReGIS renderer and the NAPLPS renderer) by `../vendor`. Check it resolves with `cargo metadata --offline --locked`.
3. Add the renderers' fonts: `regis-fonts` and `naplps-fonts` include `../../../fonts/` from outside their packages, which `cargo vendor` drops, so write `fonts/vt340.regisfont` and `fonts/neoteletext.strokes` from the pinned commits (`git -C ~/devel/neoteletext-renderer-regis show <rev>:fonts/vt340.regisfont`, and likewise for the NAPLPS renderer) into `<scratch>/fonts/`, and say so in a note at the export's root (TODO-7005, which moves the fonts into the crates and makes this step unnecessary).
4. Copy it: `rsync -a --delete --checksum <scratch>/ foundintelquiet4060:/mnt/usb/windows/shared/neoteletext-browser/`. With `--checksum`: `cargo vendor` stamps every file with one date, so a re-vendored crate of the same size looks unchanged to rsync's size-and-time check, and to `robocopy`'s in the virtual machine, whose `C:\build\neoteletext-browser\vendor` must be removed before the copy.
5. Build and test: the virtual machine is the `windows` container on `foundintelquiet4060`, started if it is not running, and reached from there by `ssh -i ~/.ssh/winvm_ed25519 -p 2222 Docker@127.0.0.1 "powershell -NoProfile -ExecutionPolicy Bypass -File \\host.lan\Data\<script>.ps1"`. In it: remove `C:\build\neoteletext-browser\vendor`, `robocopy \\host.lan\Data\neoteletext-browser C:\build\neoteletext-browser /MIR`, grant `ALL APPLICATION PACKAGES` read on `native\target` (`icacls target /grant "*S-1-15-2-1:(OI)(CI)RX"`, as an installed browser's folder grants it, because tests start confined processes from there), then in `native\` `cargo build --release --locked --offline` and `cargo test --release --locked --offline --workspace --no-fail-fast`. The share's own `build-windows.ps1` and `confine-build.ps1` do these steps but also copy the programs into `windows-release` beside the copy, outside the authorised folder, so the platform run of 13 December 2026 ran the same commands from a script that writes only under `C:\build` (DEC-8039); `test-windows.ps1` (with optional areas compiled in and out) and `latency-windows.ps1` are also on the share. The Windows build needs the browser's commit `46ae5751`, which runs the script engine's build script on an 8 MiB thread: on Windows's 1 MiB main stack it overflowed (`STATUS_STACK_OVERFLOW`).
6. Record the result in the requirement's State line, with the date.
7. Anything with a window or sound runs in the logged-in desktop session, not the `ssh` session (session 0, which has no window station: a confined interface dies there at `CoInitialize`). `desktop-run.ps1` on the share runs a script there through a one-off interactive scheduled task (`schtasks /create /it /rl limited /sc once`, then `/run`) and prints its output; `confine-windows.ps1` runs the confined browser that way with its standard error captured.

### 12.2 Targets

The engine's targets are its REQ-GEN-015: Arm Cortex-M0 to M33 and Arm Linux; RISC-V bare metal and Linux; Xtensa (ESP32, ESP32-S3; Espressif's toolchain through `espup`, version 1.93, since 1.94 and 1.95 fail release builds); x86_64 Linux, Windows and macOS; WebAssembly. The browser's are macOS, Windows and Linux (its requirement 15.1), and on Linux only a Wayland session (DEC-7604); its interface core is `no_std`, for the microcontroller build of requirement 15.3, not yet made.

### 12.3 Running the browser on Linux without a desktop

The browser runs only under Wayland: with no Wayland display it says that X11 is not supported and starts nothing (DEC-7604), so an X server such as Xvfb does not work. To run it headless, for a check or a screenshot, give it a private Wayland compositor and its own runtime folder, and never the owner's session:
1. Make a folder for the run and point `HOME`, `XDG_CONFIG_HOME`, `XDG_DATA_HOME`, `XDG_STATE_HOME`, `XDG_CACHE_HOME`, `TMPDIR` and `XDG_RUNTIME_DIR` (mode 700) into it; unset `DISPLAY`, `WAYLAND_DISPLAY`, `DBUS_SESSION_BUS_ADDRESS`, `PULSE_SERVER`, `PIPEWIRE_REMOTE` and `SWAYSOCK`.
2. Start a private PipeWire and WirePlumber for sound, then sway headless: `WLR_BACKENDS=headless WLR_LIBINPUT_NO_DEVICES=1 WLR_RENDERER=pixman sway -c sway.conf`, the configuration `output HEADLESS-1 resolution 1280x800` and `default_border none`. It makes `wayland-1` in the runtime folder.
3. Run the browser with `WAYLAND_DISPLAY=wayland-1`, a debug build with `--no-keychain`, and `--input-trace` and `NEOTELETEXT_AUDIO_TRACE=1` as needed. Take screenshots with `grim` and send keys with `wtype`, each with the same `WAYLAND_DISPLAY`.

On oldvga, `~/ionos-cutover-check/` holds these scripts (`env.sh`, `start-session.sh`, `sway.conf`, `run-browser.sh`, `shot.sh`, `key.sh`), used for the check of the live channels after the move of 13 December 2026. On chunko the browser's build must run from the main checkout's build folder for its confinement (section 13.2).

## 13. Toolchain and tools

- **Pinned.** `rust-toolchain.toml` pins the compiler release, components and targets in every Rust workspace (section 11); the minimum supported Rust version is at most three stable releases old. The TypeScript repositories (the channels and the component library) name the least Node release their check accepts (22.18) and install their tools from `package-lock.json` with `npm ci --ignore-scripts`; the back ends pin their Python linters' versions in `scripts/check.sh` and run them with `uvx`.
- **Tools are installed per repository, at exact versions,** into the ignored `tools/` folder by `scripts/tools.sh`, and the check script refuses other versions; the nightly compiler used for fuzzing is pinned by date. Nothing is installed for the whole machine.
- **Programs a channel's build needs from the Rust repositories** are named by environment variables, never found on the path by chance: `NEOTTX` the engine's `neottx`, `NEOTELETEXT_SCRIPT_RUN` (in some channels `SCRIPT_RUN`) the browser's standalone script runner `neoteletext-script-run`, `REGIS_RENDER` the ReGIS renderer's `regis-render`, and `BACKEND_PYTHON`, `NEOTELETEXT_BACKEND_PYTHON` or `NEOTELETEXT_BACKEND` the Python back end's checkout; each README says which. The runner runs scripts confined, as the browser does, so on chunko it must sit under the browser's main checkout's build folder (section 13.2); neoteletext-common's scripts take the one in the browser's `native/target/release`, which each release replaces, unless the variable names another.
- **Don't install reflexively.** Check what the machine already has; a "not found" is often a broken path, not a missing tool. Python tools run with `uvx`, never a permanent install.

### 13.1 Native C code in the build: aws-lc-sys

aws-lc-rs builds AWS-LC, a C and assembly library, through its crate `aws-lc-sys` (DEC-7820). What each build needs, measured on 6 December 2026 with aws-lc-rs 1.19.0 and aws-lc-sys 0.47.0:

| Target | Needs | Notes |
|---|---|---|
| x86_64 and aarch64 Linux | A C compiler | No CMake, Go, NASM or libclang: the cc builder and the crate's pregenerated bindings. |
| armv7, aarch64 and riscv64 Linux, cross-compiled | A cross gcc and the target's C library headers | Install `libc6-dev-armhf-cross`, `libc6-dev-arm64-cross` and `libc6-dev-riscv64-cross`; without them ring fails the same way (`bits/libc-header-start.h` missing). A GCC that rejects AWS-LC's code under `-Werror` (as armv7 once did, aws-lc-rs#632) is answered with `AWS_LC_SYS_CFLAGS_<triple>=-Wno-...`, never by turning warnings off for our own code. |
| aarch64 macOS | Xcode's command-line clang | Build on the Mac: a `cargo check` for an Apple target from Linux fails, because build scripts compile C even under `cargo check` (ring too). |
| x86_64 Windows (MSVC) | MSVC (or clang-cl with the Windows SDK), and NASM | Without NASM the crate's prebuilt objects are used (measured +1.5 KB); with neither the build stops ("NASM command not found"). Put NASM on the build machine so the size definitions reach the assembly. |
| aarch64 Windows | clang-cl | aws-lc-sys finds it itself. |

**Size.** At its defaults aws-lc-rs adds about 2.2 MB over ring to an x86_64 Linux program; with AWS-LC's size build it adds about 0.44 MB. The size build (`OPENSSL_SMALL`, no AVX-512) removes the precomputed curve tables and the AVX-512 code paths, 1.25 MB, the two AVX-512 AES-GCM routines alone 680 KB. It turns on by itself when aws-lc-sys is compiled at opt-level `s` or `z`, so a client workspace's release profile names that crate alone:

```toml
[profile.release.package.aws-lc-sys]
opt-level = "z"
```

which compiles AWS-LC for size while every other crate keeps opt-level 3 (better by 207 KB than `AWS_LC_SYS_SMALL=1`). Also set `AWS_LC_SYS_NO_JITTER_ENTROPY=1` under `[env]` in the workspace's `.cargo/config.toml` (-20 KB; AWS-LC then seeds from the operating system). The size build costs about 0.4 ms of P-256 work per TLS handshake, nothing beside a network round trip; a server doing the server side of every handshake keeps opt-level 3 and no size build. Section garbage collection is already on (turning it off cost 255 KB); cross-language LTO saved 31 KB and is too fragile across three systems to use.

**Versions.** aws-lc-rs and aws-lc-sys are pinned exactly, and the cross builds stay in the full gate: minor updates have broken armv7 and Windows builds before. Each aws-lc-sys version carries its own symbol prefix, so two versions in one dependency graph link two copies of AWS-LC; `cargo tree -d` must not show two. rustls 0.24 moves its provider to the crate `rustls-aws-lc-rs`, which turns on `prebuilt-nasm`; plan the feature names when it comes.

### 13.2 Build issues met, and what to do

Each was met in the full gates of 5 and 6 December 2026, unless it gives another date.

- **Build output goes on chunko's `/mnt/sda1`** (since 22 December 2026, DEC-8443). A Rust build folder (`target/`, `fuzz/target/`) is a link to a folder of the same path under `/mnt/sda1/rust-target/`, its path below the home folder kept (`/mnt/sda1/rust-target/neoteletext-renderer-teletext-worktrees/<name>/target`), and the link is listed in the repository's `.git/info/exclude`, as `target/` in `.gitignore` matches a folder but not a link. The browser's main checkout is the exception, as its confined tests must run from its own path (below): its `native/target` is a bind mount of `/mnt/sda1/rust-target/neoteletext-browser/native-target` (in `/etc/fstab`), and each of its worktrees builds in that folder's `worktrees/<name>`. The disk is a spinning one, so a build from nothing takes longer there than on the NVMe disk; everything on it can be built again, so a full disk is answered by deleting idle build folders whole. It is mounted with `barrier=0` (in `/etc/fstab`): tests that sync files in the build folder's `tmp/` waited on the disk's cache flush at every sync, and the launcher's test of an update killed at every step took 93 to 295 seconds there against 14 to 16 seconds without barriers (22 December 2026; 19 seconds on the NVMe disk). Without barriers a power cut can lose the disk's last writes or need a `fsck`, which costs nothing that cannot be built again; the mount's `nofail` keeps such a disk from stopping a boot. A build folder's `tmp/` stays inside it: the browser's timed tests hard-link the built programs into it, which fails across file systems, and its confined tests run programs from it, which AppArmor allows only under the build folder's own path.
- **Build output fills the disks.** Before 22 December 2026 every checkout, worktree and build on chunko shared one disk (458 GB, about 22 GB free on 13 December 2026), and it filled more than once in December 2026, failing builds and gates with "No space left on device" and a linker's bus error. Measured needs: a browser debug build folder is about 25 to 37 GB; the engine's about 20 to 30 GB. One browser full gate wrote about 150 GB on 5 and 6 December 2026, when the engine check's feature builds ran four at a time; on 13 December 2026 those four reached 46 GB alone, so `cargo xtask features` now runs one build at a time (`PARALLEL_BUILDS` 1, engine commit `14b088bd`), which costs the gate no time because the Linux host's steps take longer, and the engine's check script deletes `target/features` as soon as that step ends. The Linux host's `/mnt/usb` filled from about 75 GB free to under 10 in one gate; its incremental build folders alone held 23 GB. Before a full gate, see that each machine has the room; start one large build at a time on chunko. What helps: `CARGO_INCREMENTAL=0` for a build that will not be edited and rebuilt (a gate, a release, an integration build), since incremental data is a large share of a debug build folder; deleting the test executables of a build folder nothing is building in (`target/debug/deps/` holds every test binary; they are rebuilt on demand); and deleting idle worktrees' build folders whole. **Never delete inside a build folder a gate is using**, and **never prune build output by age**: Cargo keeps the old timestamps of crates that did not change, so an age cut removed test programs a running gate still needed (gate 18 failed so). Delete a build folder whole, and only when nothing builds in it: between gates, or a step's own folder once that step has finished (the engine check's `target/features` once its step is past). On the Linux host, clearing the build folders' stale outputs between gates is the safe moment.
- **A pin and neoteletext-common move together.** The browser's full gate runs the engine's full gate at the pinned commit against the live neoteletext-common checkout, whose wire vectors must match the engine's copy. A merge into neoteletext-common's `main` that adds wire-vector rows (a new codec or family) makes every engine branch without them fail its commit gate, and a browser gate at an older pin fail. Merge the engine's and neoteletext-common's halves of such a change one straight after the other, and move the browser's pin with them; hold such merges while a browser full gate runs.
- **The Linux host needs the pinned renderer commits.** The host's Cargo fetches each renderer from the source `native/Cargo.toml` names. A published pin it fetches from GitHub. A `file://` pin it reads from its own copy at the same path (`/Users/andrewstuart/devel/neoteletext-renderer-teletext`, `-regis` and `-naplps` there), so an unpublished commit must reach that copy first, as a branch `browser-pin-<sha>`: by `git push` to that copy when the commit's push gate has passed, or as a `git bundle` copied and fetched there (the full gate then checks the commit itself). Publishing the pins (section 11) ends this step.
- **Timing tests under emulation.** The full gate runs the Arm and RISC-V Linux targets' tests under qemu-user, where wall time measures the emulator: a test that times a release build against a deadline is ignored on Linux targets other than x86-64, with that reason (`#[cfg_attr(any(debug_assertions, all(target_os = "linux", not(target_arch = "x86_64"))), ignore = "...")]`), and still runs natively.
- **Feature shapes.** The full gate builds each crate with no optional area and each area alone (`cargo xtask features`, decision E.61) under `-D warnings`, one build at a time in `target/features`, which the step deletes when it ends; the push gate builds only the default shape. A test helper used only by feature-gated tests carries the same `#[cfg(feature = ...)]`, or the full gate fails on dead code the push gate never saw.
- **Timed tests under load.** A test that times real processes against a budget measures the scheduler's delay when other builds run on the machine. Such tests run with no other test beside them (`threads-required = "num-test-threads"` in `.config/nextest.toml`) and are tried again twice (`retries = 2`): a path that really grew slower fails all three times. Each such setting says the measurement that led to it.
- **Leaks in fuzz targets.** A fuzz target that runs a component meant to run once per process (the decoder's snapshot mode) must not leak per input: the gate runs fuzzing with leak detection and `-rss_limit_mb=2048`, so a per-input leak fails it either way. Make the component give its storage back, never switch the leak check off.
- **Confined tests on chunko** (13 December 2026). Ubuntu restricts unprivileged user namespaces, and the development AppArmor profile that the browser's `scripts/apparmor-development.sh` installs allows them only to programs under the main checkout's build folders, `~/devel/neoteletext-browser/native/target` and `native/fuzz/target`, and those of `~/devel/neoteletext-browser/.claude/worktrees/*`. Built elsewhere (a worktree's own folder, or a link to `/mnt/sda1`, which AppArmor sees by the link's target), the browser's confined-process tests, the sandbox probes and the script runner fail with "setgroups: Permission denied" (the push gate of 22 December 2026 failed so). So the main checkout's `native/target` is a bind mount of the build disk, which AppArmor sees by the mount's path, and a worktree under `~/devel/neoteletext-browser-worktrees/<name>` links its `native/target` to `~/devel/neoteletext-browser/native/target/worktrees/<name>`; do not widen the profile. The Linux host and oldvga do not restrict user namespaces.
- **The script host's committed bytes** (DEC-7693: wasmtime with QuickJS compiled ahead of time). Three files are committed and checked against what the build makes: the QuickJS module `native/script/qjs/nt-quickjs.wasm`, the prelude's bytecode `native/script/qjs/nt-prelude.bytecode` and `nt-prelude-local.bytecode`, and the snapshot `native/script-snapshot/nt-prelude.snapshot`. After a change to the prelude's sources (`native/script/src/prelude.js`, `native/script/src/host/naplps/prelude.js` and the scripts they bring in), to the operations it is given, or to the engine's sound tables it embeds, write the bytecode and then the snapshot again, in that order, as the browser's `CLAUDE.md` gives the commands (its crates' examples `prelude-bytecode` and `snapshot`). Only a change to the module's own sources (`shim.c`, `mem.c` or the pinned QuickJS) needs `native/script/qjs/build.sh --record`, which downloads the pinned wasi-sdk and needs `cmake` and `ninja`; the commit gate checks the committed module's SHA-256 (`--committed`) and the full gate rebuilds it on the Linux host (`--check`).
- **Fuzzing the script host under AddressSanitizer** (13 December 2026). wasmtime refuses a precompiled image whose AddressSanitizer setting differs from its own, and the fuzz build instruments the program but not its build scripts, so every fuzz target that runs a script panicked at its first input ("Module was compiled without AddressSanitizer stack-switching support"). Since the browser's commit `86f08027`, `native/script-code/build.rs` sets wasmtime's `asan_compatible_code` from `CARGO_CFG_SANITIZE`, so the image matches in every build; a target that panics so is running a build from before that commit.

## 14. Security process

- **Every input is untrusted** and every reader of one is bounded and fuzzed.
- **No executable content**, ever, unless the engine's REQ-SEC-004 is first changed by an explicit, recorded owner decision; in the browser, no executable content but the decoder's bounded rule table and a channel's JavaScript, run in the confined script host by wasmtime from QuickJS compiled ahead of time when the browser is built (DEC-7693; its requirement 1.3, REQ-661), and no web engine, script engine or interpreter in the trusted core (REQ-668).
- **A feature that adds an input or output** gets a security analysis before adoption (section 2.3); the engine's `THREAT-MODEL.md` and the browser's `docs/security-analysis.md` are updated, and the review is recorded with its date.
- **A security review** closes each engine milestone and is recorded (REQ-SEC-023); every security fault gets a regression test that fails on the faulty code.
- **Reporting.** The engine's `SECURITY.md` is the procedure for a reported vulnerability, for both repositories: acknowledge within seven days, reproduce with a failing test, release the fix and the test together, credit the reporter, update the threat model.
- **Release gate:** every security requirement passing, no open advisories, fuzzing clean for a stated time.

## 15. Safety, backups and secrets

- **Before anything destructive, name the way back.** If there is none, make one first: `cp -a <path> <path>.bak-$(date +%Y-%m-%d-%H%M%S)`, or a backup branch.
- **Production:** confirm the deploy took a backup, or record the version to roll back to, before deploying.
- **Servers you don't own are read-only** unless the owner has authorised them (`foundintelquiet4060` and its Windows virtual machine are). Beware commands that install things as a side effect.
- **Secrets** live in `~/devel/credentials/*.env`. Never print, echo or commit them.
- **Scratch files** go in the session's scratchpad or the repository's ignored `tmp/`, never `/tmp`.
- **Don't take the owner's desktop**: no stolen focus, no windows brought forward; a browser driven for tests uses its own debugging port and profile and is launched in the background.

## 16. Documents each repository keeps

| Document | Engine | Browser |
|---|---|---|
| Repository guidance, importing this document | `CLAUDE.md` | `CLAUDE.md` |
| Requirements, decisions, checklists, owed work, sources, state and traceability | rdm | rdm |
| Where code lives | `ARCHITECTURE.md` | `docs/architecture.md` |
| Design and explanation | rdm's decisions; `docs/spec/design/` for what is not yet carried in | rdm's decisions; feature documents in `docs/` |
| Questions met without the owner | `IMPLEMENTATION-LOG.md` | `IMPLEMENTATION-LOG.md` |
| Security | `SECURITY.md`, `THREAT-MODEL.md`, area SEC | `docs/security-analysis.md`, per-feature analyses |
| Licences and credits | `LICENSING.md`, `CREDITS.md` | `docs/licensing.md`, `CREDITS.md` |
| User guide | `docs/user-guide.md` | (none yet) |

Every other repository keeps a `CLAUDE.md` importing this document, rdm for its records, and the `README.md`, `BUILD.md` and `DEPLOYMENT.md` its users need. Every public function, type and constant is documented (REQ-DOC-001; `missing_docs`).

---

## Appendix A. Choices made in merging

*Note of 3 November 2026:* item 8's GitHub issues are withdrawn: rdm is the one record of work (section 3.1), and appendix B's issue steps no longer apply.

*Note of 30 October 2026:* appendices A and B are the record of 21 October 2026. Where they name `TECH-DEBT.md`, requirement or decision files, or traceability, those are now rdm (section 1, rdm decision DEC-1389).

Where the sources disagreed, this document chose as follows. Each is open to the owner's change.

| # | Disagreement | Chosen | Why |
|---|---|---|---|
| 1 | Global rule: `pre-push` runs the full gate. Browser: it does. Engine: `pre-push` runs the fast gate, by the owner's decision of 11 October 2026 (log row 4). | The full gate runs before anything reaches `main` on GitHub. The browser, which works on `main`, runs it on every push; the engine runs it on a push to `main`, and the commit gate on pushes of `implementation`. | Keeps the owner's later, specific decision for the engine, and the global rule's purpose: nothing reaches `main` unchecked. |
| 2 | Engine's fast gate checks the whole tree; browser's commit gate checks what is staged and refuses unstaged changes. | The browser's. | Otherwise what passed is not what was committed. |
| 3 | Engine reports missing tools as SKIPPED, and its remote stages are left out silently when `NEOTELETEXT_REMOTE` is unset; browser fails. | Nothing is skipped. | A gate that can pass without running is not a gate (the engine's own log row 18 says "never silently passed"). |
| 4 | Engine records tool versions in prose and uses an unpinned nightly; browser installs exact versions into `tools/` and refuses others. | The browser's. | The global rule: pin tools. |
| 5 | Linux host: the global rules and engine documents say `oldvga`; the scripts and the engine's `TECH-DEBT.md` say `foundintelquiet4060`. | `foundintelquiet4060` for the gates; `oldvga` remains the owner's test box. | It is what the gates use, and `oldvga` was unreachable on 21 October 2026. |
| 6 | Decisions: E.n in text (engine) against Decision n in a table (browser). | Both kept; one set of forms for changes (section 5.1). | Renumbering would break every citation, in both repositories. |
| 7 | Requirements: `REQ-AREA-NNN` with traceability (engine) against numbered sections with State lines (browser). | Both kept; one set of forms for amendments and withdrawals (section 4.1); "Withdrawn:" titles everywhere. | The same reason; the forms are what differed without need. The engine's tool recognises only "Withdrawn" titles. |
| 8 | Issues: required in the engine, unused in the browser. Engine rule says `Closes #n`; its commits say `Refs #n`. | Issues in both; `Refs` for progress, `Closes` on completion. | Work found should not live only in replies; both forms were in use. |
| 9 | Deferred work: `TECH-DEBT.md` and the implementation log in the engine only. | Both repositories keep both. | The same rule: nothing deferred exists only in a reply. |
| 10 | CI: the global rules say none; the engine's requirements still say "continuous integration". | No CI; the engine's requirements are to be reworded to "the full gate". | The owner's instruction, which log row 4 already said overrides the wording. |
| 11 | Library approval: global and browser ask for every library; the engine's REQ-GEN-017 only for microcontroller crates. | Every library, by name. | The global rule, and the engine's own E.93 libraries were approved that way. |
| 12 | Exact version pins in the browser, ordinary requirements in the engine. | Exact in applications, ordinary in libraries, lockfiles everywhere. | Exact pins in a library would stop programs that use it from resolving. |
| 13 | Lints: the browser warns on allows without reasons, `dbg_macro`, `todo` and `unimplemented`; the engine does not. | Both do. | The global rule: a suppression carries its reason. |
| 14 | The engine says OS access is enforced by Clippy's disallowed lists; it is enforced by `cargo xtask check-io`. | `check-io`. | It is what runs. |
| 15 | Formatting width: engine 120, browser 160. | Each keeps its own. | Changing either reformats every file for no gain; it is not process. |
| 16 | Credits: the browser's entries name the problem solved; the engine's are an inventory. | Both: the inventory, and for each borrowed solution the problem it solved. | The global rule asks for the latter; the inventory serves licensing. |
| 17 | The engine's reference check writes `/tmp/refs` and `/tmp/defs`. | The scratchpad or `tmp/`. | The global rule. |
| 18 | Timings in the engine: "over ten minutes" (`CLAUDE.md`), "a minute or two" (`pre-push`), "about 40 minutes" (`README.md`). | Measured on 21 October 2026: the commit gate over ten minutes, the full gate about an hour. | Measure, don't reason. |

## Appendix B. Adopting this process

What each repository had to change to follow this process; each is a change of its own.

**Engine**: every item is done. The last, the lint `allow_attributes_without_reason` with a reason on every `allow`, is engine commit `4bea64f` (4 November 2026).

**Browser**
1. `CLAUDE.md`, pointing here. *Done.*
2. `TECH-DEBT.md` and `IMPLEMENTATION-LOG.md`. *Done:* `IMPLEMENTATION-LOG.md` exists; owed work is in rdm, not `TECH-DEBT.md` (section 3).
3. *Withdrawn 3 November 2026:* GitHub issues are not used; rdm is the one record of work (section 3.1).
4. `scripts/check.sh`: check that every `neoteletext-*` dependency names the same `rev` (requirement 2.5 asks for it). *Done:* `check_engine_pin` holds every workspace to one commit of each renderer repository (section 11).
5. Requirement forms: one amendment form (section 4.1); "Withdrawn:" titles.
6. A Windows step in the full gate, or a recorded decision that Windows stays a by-hand check. *Decided:* Windows stays a check by hand until the first release (DEC-2358); the stage is TODO-1266.
