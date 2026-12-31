# The script API `nt`, version 3: specification and build plan

**Version 3, 6 December 2026: the standard-compliant picture APIs, the graphics functions and the audio API.** One version number carries three pieces of work, written at the same time on branches of neoteletext-common and merged together:

- **The picture APIs** (branch `picture-api`, TODO-7733), by the owner's ruling recorded as REQ-7784 (three separate APIs, each "extremely well matched to the PROTOCOL/STANDARD", with sensible commonality only), the owner's rule REQ-7791 (each API complies with its standard unless the owner approves a departure), DEC-7732 version 5 (the design), DEC-7818 (ReGIS's own text as a second first-class form of drawing contents) and DEC-7800 (no DRCS in teletext or ReGIS; NAPLPS keeps DEF DRCS and INCREMENTAL POINT). `nt.teletext` is rebuilt on EN 300 706's three planes (the Level 1 page, the local enhancement data as triplets, objects), `nt.regis` on the VT330/VT340 manual's commands in numbered drawings and on the base, and `nt.naplps` on ANSI X3.110's instructions in the unit screen. The sections it changes are 1 (principles 2, 4 and 7), 3.1, 3.3, 3.4, 3.7 to 3.11, 4, 5, 6, 7, 10.2, 10.4, 10.6, 11.4 and 17. The declarations a script is checked against are generated from JSON schemas in neoteletext-common `api/` and checked by the gate (section 3.11). Its own choices are DEC-7834; the work is TODO-7733.
- **The graphics functions of DEC-7699 item 10** (TODO-7705), which that decision already numbered version 3: G0, the incremental triplet count behind the teletext cost report (section 5.3); G1, cell programs (section 5.9); G2, mosaic surfaces (section 5.10); G3, the text tools (section 3.10). G4, the ReGIS vector series, is not offered: DEC-7732 superseded it, a series being one ReGIS command in the new API.
- **The audio API** (branch `audio-api`, TODO-7831; revised on branch `audio-model`, TODO-7907). Version 3's sound (DEC-7830, as the owner's DEC-7904 of 6 December 2026 revises it around one central model of audio programming) gives a page's JavaScript every instrument and effect of the audio profile as a device in its own words: the mixer's four channels with their gains, fades and ducking; each kind its own interface (synth6581 by its voices and registers, synth7 by its operators and parts, synth303 and synth808 by their steps, patterns and accents, synth80 by its after touch, ribbon and preset tones, and so on), sharing only capabilities the devices really share; every control a named setting that describes itself; patches both ways; time in milliseconds with `at` on every message and a clock that never drifts; the effects tapeecho, hallreverb and bandvocoder routed by audio channel; and the values a page's rules read, which a script watches. It replaces version 1's synthesizer namespace (`synth` on `nt`) and version 2's `play` and `stop` on `nt.sound` with no compatibility path (DEC-7748), and keeps version 2's sound files and streams. The sections it changes are 2.1 (items 7 and 8), 2.3, 3.5 (rewritten), 3.7, 10.2, 10.3, 10.5, 10.6, 11.2, 11.4, 12.8, 14, 15, 16, 17 and 18. Section 3.5.14 says where the audio API and the picture APIs meet.

There is no backward compatibility (DEC-7748): version 3 replaces versions 1 and 2's picture APIs (the painters, the teletext overlay, the NAPLPS backdrop and cast, the shared painter verbs), a host of version 3 gives every script version 3's API whatever version its manifest names (section 3.1), and every script is upgraded in the same work (TODO-7741). The version 1 and version 2 paragraphs below say what those versions added; where they and the sections disagree, the sections hold.

**Version 3, amended 15 December 2026: playback rate, an equaliser, band levels, stream peaks and the audio limits card** (the owner's accepted rulings DEC-8300 items 5 to 7; the build's choices DEC-8301; TODO-8289, TODO-8291, TODO-8293). `SoundStream` gains `playbackRate` (0.5 to 2.0, pitch kept) and `peaks`, with the events `ratechange` and `progress` (3.5.9); the audio profile gains a ten-band graphic equaliser effect, `graphicequaliser`, code 25, beside tapeecho, hallreverb and bandvocoder (3.5.6, 3.5.7, `audio/graphicequaliser.md`); an audio channel's `watch("bands")` gives its ten octave band levels (3.5.8); `nt.sound.limits` publishes the audio limits card (3.5.15); section 2.4 gives the security reasoning. The sections it changes are 2.4 (new), 3.5.5 to 3.5.9, 3.5.12, 3.5.15 (new), 10.2, 10.3, 10.6, 11.4 and 12.8. The version number stays 3 (DEC-7748: no compatibility path is needed, since nothing is withdrawn).

**Version 2, 3 December 2026: sound for JavaScript pages.** Version 2 adds what DEC-7649 designed, so that a JavaScript page with no page file can play sampled sound of its own and stream long sound: sound files a script loads by name (`nt.sound.load`, `SoundFile`), streamed sound files it plays, pauses and seeks (`nt.sound.stream`, `SoundStream`), and the loop and after-current flags of version 2's `play` on `nt.sound` (in version 3 `nt.sound.channels[n].play`, section 3.5). The sections it changes are 2.2 (the security reasoning), 3.1 (the manifest members `sounds` and `stream`), 3.5, 3.7, 4.2, 9.4 (departure D28), 10.2, 10.3, 10.5, 10.6, 11.2, 11.4, 12.2, 12.5, 12.7, the new 12.8 (what sound files and stream files hold, and seeking by arithmetic), 14, 15, 17 and 18. Everything of version 1 stands unchanged, and a script whose manifest names `api: 1` sees exactly version 1 (DEC-7208 item 3). DEC-7649's five choices that section 18 lists were decided under DEC-7854 on 6 December 2026, confirmed as proposed, and are specified here in that form. The design report it rests on, with the file paths of every finding, is `neoteletext-browser/tmp/script-sound-2026-12/design.md`; the work is TODO-7650.

**Version 2 also adds, 4 December 2026: the raw escape** (REQ-7711; the owner: a developer never has to write ReGIS strings or NAPLPS opcodes by hand, but should be able to "if they want to"). `RegisPainter.raw(text)` and `NaplpsPainter.raw(bytes)` write a fragment of the format itself, checked by the renderer's own reader before it is accepted and framed by the host so that it cannot end, open or corrupt the drawing it is written into or reach another. The sections it changes are 1 (principle 4), 6.3, 6.4, 7.3, 7.4, 7.6, 10.2, 11.4 and 17. Its choices are DEC-7713, decided under DEC-7854 on 6 December 2026; the work is TODO-7712.

**Version 1,** 22 November 2026. The design document for the build the owner started that day ("THE DESIGN IS AGREED TO AND ADOPTED", rdm DEC-7262). It is the precise form of what these decisions adopted, written for the code sessions that build it: DEC-7246 (request/response; pages are loaded files; QuickJS compiled to WebAssembly), DEC-7247 (each renderer's programming model and the shared core), DEC-7245 (teletext's sixel bitmap), DEC-7266 (scripts in a separate confined process; no zygote), DEC-7264 (isolation by channel identity), DEC-7250 (standard cookies), DEC-7252 (exactly the web's fetch), DEC-7253 (no libcurl), DEC-7254 (the channel file names scripts), DEC-7255 (a page file names its script), DEC-7260 version 2 with DEC-7256 and DEC-7261 (how the web APIs and web client are built), DEC-7191 and DEC-7205 (one API per renderer on one model; one component vocabulary implemented per renderer) and DEC-7208 item 3 (integer versions).

DEVELOPMENT.md section 1 item 6 allows a design document while a design is shaped; this one is carried into rdm as requirements and documentation items at integration and then deleted. Until then, where this document and a decision disagree, the decision holds and this document is corrected. Choices this document makes that no decision made are listed in section 17 and recorded in rdm as one decision, DEC-7287, since decided.

**Sources and their short names**

| Short | Source |
|---|---|
| RPT | The report "How each of the three renderers is made programmable", `/data/neoteletext-tmp/renderer-models/renderer-programming-models.md` |
| SPIKE | The browser's branch `spike-qjs`, worktree `~/devel/neoteletext-browser-worktrees/spike-qjs`, crate `native/script` |
| R2 | `neoteletext-renderer-regis/docs/regis-v2.md`; RL its `crates/regis/src/limits.rs`; RREF its `docs/reference.html` |
| NREF | `neoteletext-renderer-naplps/docs/reference.html`; NL its `crates/naplps/src/limits.rs`; RAS `neoteletext-common/docs/naplps-raster.md` |
| AN | `neoteletext-common/docs/animation.md` (requirements ANIM-n) |
| PR | `neoteletext-common/docs/page-rules.md` (requirements RULE-n) |
| TC | `neoteletext-renderer-teletext/crates/neoteletext-core/src/` |
| EN | ETSI EN 300 706 V1.2.1, by clause and table |
| VT | The VT330/VT340 Programmer Reference Manual, Volume 2: Graphics Programming, by chapter, section and table |
| X3.110 | ANSI X3.110-1983, identical to CSA T500-1983, by clause, table and figure |
| API | neoteletext-common `api/`: the schemas, the declarations generated from them, the limits cards, the examples, the seeded faults and the concept inventories (section 3.11) |
| FETCH, HTML, URL, STREAMS, DOM, WS, ENC, FILEAPI, XHR | The WHATWG standards Fetch, HTML, URL, Streams, DOM, WebSockets, Encoding; the W3C File API; WHATWG XMLHttpRequest (for FormData) |
| COOKIES | RFC 6265 as revised by the IETF draft draft-ietf-httpbis-rfc6265bis ("6265bis") |

**Conventions.** "MUST", "MUST NOT", "SHOULD" and "MAY" are DEVELOPMENT.md section 4's modal verbs. An *int* is a whole number in the signed 32-bit range. Every bound has a name in `SMALL_CAPITALS`; section 10.6 gives each its value and source, and a bound that is a renderer's or the engine's constant is used by that name, never restated as a literal. A call that would pass a bound throws a `RangeError` whose message begins with the bound's name, and changes nothing. A call with a wrong type or a stale handle throws a `TypeError` and changes nothing. TypeScript-like notation describes signatures; it is notation, and the API is JavaScript.

---

## 1. Principles

1. **Security first** (DEVELOPMENT.md section 1 item 5). A script is exactly as untrusted as the channel that served it. Five boundaries stand around it, from the inside out: the flat host call (section 10); the WebAssembly container (the QuickJS module, compiled to machine code when the browser is built and run by wasmtime's runtime: DEC-7256, DEC-7693 version 2, DEC-7699); the script-host process's confinement (DEC-7266); the typed, bounded messages to the decoder and the fetcher (section 11); and the trusted core's gate on what input a page is given and what leaves.
2. **Each renderer has its own API, matched to its standard** (REQ-7784; DEC-7191, DEC-7247; DEC-7732 version 5 item 1). `nt.teletext`, `nt.regis` and `nt.naplps` are three separate APIs, each shaped by its standard and by nothing else: teletext's Level 1 page plane, its local enhancement data as the triplets of EN 300 706 Tables 27 to 29, its objects (clause 13), side panels and Colour Map; ReGIS's commands (P, V, C, T, W, F, S and @, VT chapters 2 to 11) in numbered drawings and on the base, with the output map and macrographs; NAPLPS's presentation-level instructions of X3.110 (the picture description instructions, DOMAIN, TEXT, the colour map, macros, DRCS, textures, BLINK and WAIT) in the unit screen. No layer equalises them: there is no shared scene model, node vocabulary, style vocabulary, colour form, coordinate convention or set of drawing methods. What is common is only what lies outside the formats or what they genuinely share (section 3.9): the event loop and the clock, events, errors, budgets, the naming style, one vocabulary for NeoTeletext's own layer, the timing of host-run animation and the operations of the ANIMATE record; above the renderers, sound, the web APIs and the components `nt.ui`.
3. **As standard as it can be; every departure explained** (DEC-7250, DEC-7252). Where a web standard covers a thing, the script sees that standard's API: `fetch`, `EventSource`, `WebSocket`, `URL`, `EventTarget` and `Event`, `AbortController`, `setTimeout`, `TextEncoder`, `crypto.getRandomValues`, streams. Each difference is a numbered departure with its reason (section 9.4). A thing no web standard covers (a teletext row, a ReGIS drawing) is NeoTeletext's own and is specified here.
4. **Typed calls in the standard's terms are the ordinary path; ReGIS text and raw fragments are checked alternatives** (DEC-7247 item 6; REQ-7711; DEC-7818). A script gives each renderer its standard's own commands, instructions or triplets as typed data, which the host checks at the call, encodes and frames, owning every piece of hidden state. ReGIS has a second first-class form, its own text written in the tagged template ``regis`...` `` (DEC-7818): it is read by the renderer's own reader, produces the same commands as the typed form, and may be mixed with it in one drawing, so that a static picture is written in the manual's notation (section 6.5). A developer who wants exact control of a format writes a raw fragment: `codes` on teletext's page plane (5.1), a `raw` command in ReGIS contents (6.12), a `raw` instruction of NAPLPS bytes (7.12). A raw fragment is read by the renderer's own reader (`regis::Reader`; `naplps::Validator::feed_reading`), refused whole with a `TypeError` naming the command, or a `RangeError` naming the bound, when it breaks a rule, framed by the host so that the receiver reads it exactly as the check did, and counted against every bound a typed call counts against. It is therefore no less safe than the same format served as a page file, which the same renderers read. Version 1 had no raw escape: RPT section 10.2 finding 6 showed it needs a framing check neither renderer then offered.
5. **Fail open** (the owner's event model of 22 November 2026). An event has a default action that happens with no script at all. A script's handler may let it through, cancel it or replace it. A script that throws, is stopped, is slowed or slow, or is absent leaves every default in force, so a page degrades to the plain page and the viewer can always leave.
6. **One library, two programs.** The script host is one Rust library, `neoteletext-script`. The browser's script-host program and the standalone runner (section 16) both link it and nothing else implements the API, so behaviour cannot differ between them.
7. **Each API complies with its standard** (REQ-7791). An API uses its standard's own coordinates, units, axis directions, names and spelling, forms, defaults and behaviour: ReGIS pixels with y down in the manual's screen addressing; the NAPLPS unit screen with y up, operands as binary fractions truncated to DOMAIN's step; teletext rows then columns, colours as Table 30's entries. The documentation of every call names the commands, instructions or triplets it writes (REQ-7747) and the chapter, clause or table it implements. A departure needs a very strong reason, a decision naming the clause and the owner's approval; the departures that stand are listed beside the calls they touch (sections 5.12, 6.14 and 7.13). Nothing beyond what a format can carry is offered without the owner's approval (REQ-7747).

---

## 2. The isolation policy (one named place)

The owner accepted DEC-7264 on 22 November 2026: **the unit of isolation for scripts is the channel identity**, not the web origin, because NeoTeletext isolates channels (the browser's REQ-712, neoteletext-common's REQ-1883, the engine's REQ-515) and many channels share one origin (`https://app.neottx.com/home/` and `/demosite/`; every channel of one GitHub Pages user).

The whole policy is implemented in one Rust type, `ChannelPolicy`, in one module of the fetcher's library, constructed only from values the trusted core gives (the channel identity as REQ-2874 compares it, the window's jar, and whether the page came from disk) and never from anything a script sends. No other code decides any of the following; each calls `ChannelPolicy`.

| # | Rule | Method of `ChannelPolicy` |
|---|---|---|
| P1 | A request's *relation* to the requesting channel is one of `InChannel`, `SameOriginOutside` (same origin, not in the channel) or `CrossOrigin`. `InChannel` is decided by the engine's one rule for "inside a channel", `neoteletext_web::channel::is_inside` (the engine's REQ-3518), on the address as the `url` crate parsed it: same scheme, host and port, and a path under the channel's folder; an address whose path holds an encoded slash or backslash (`%2F`, `%5C`), an encoded dot segment (`%2E`), a `;` path parameter, or a `.` or `..` segment is never `InChannel`. No other code tests "same channel": the fetcher, the script host's address resolution (operation 40) and script loading all call this. | `relation(url) -> Relation` |
| P2 | `InChannel` is "same origin" for FETCH. `SameOriginOutside` and `CrossOrigin` are both "cross-origin" for FETCH: CORS mode, preflight, the answer readable only as `Access-Control-Allow-Origin` allows, credentials only under `credentials: "include"` with `Access-Control-Allow-Credentials: true`. The same holds for `EventSource` and `WebSocket`. | `is_same_origin(url) -> bool` |
| P3 | One cookie jar for each pair (window jar, channel identity), where a window jar is the ordinary windows together or one private window. Every request a channel's context causes reads and writes only that jar, whatever address it goes to. Inside a jar COOKIES applies unchanged. | `jar() -> JarKey` |
| P4 | The HTTP cache, the script and bytecode cache, and any state kept for an event stream or a later storage API are keyed by the same `JarKey` first. | `partition() -> JarKey` |
| P5 | A script named by a channel file or a page file is loaded only when its address is `InChannel`. | `may_load_script(url) -> bool` |
| P9 | A sound file or a stream file (section 12.8) is loaded or streamed only when its address is `InChannel`, and, as for a script, from the channel's own folder and no folder inside it (version 2). | `may_load_sound(url) -> bool` |
| P6 | A page opened from disk runs its script at once and has the network its manifest claims, with the origin `null`, a jar of its own, and the public address space for local-network access (section 12.7; DEC-7315; DEC-7392 item 8). | `network_allowed() -> bool` |
| P8 | A channel served over plain `http:` is not a secure context: its scripts' requests, event streams and sockets reach only addresses that are `InChannel` (the web's secure-context idea, DEC-7282 item 3, proposed by the security review; pending the owner, section 18 question 7). | `network_reach() -> Reach` |
| P7 | A request to a loopback, link-local or private address from a channel that is not itself on such an address is refused, on every resolved address and every redirect (DEC-7260 item 6). | `may_connect(resolved_address) -> bool` |

**One process for each partition** (DEC-7268, the security review's finding, accepted by the owner on 22 November 2026; it is the browser's existing REQ-678). A *partition* is a `JarKey`: one window jar and one channel identity. The web client that serves a partition's requests is a confined process that holds only that partition's cookie jar, connections, HTTP cache and preflight cache; it may be the channel's existing fetcher process, which already has exactly one channel identity and one jar. No process ever holds two partitions' cookies or connections. The process is told its partition once, at its start, by the trusted core; a message that names any other partition ends the process (section 11.3). At most `MAX_WEB_CLIENTS` such processes live browser-wide; when one more is needed the least recently used one whose tabs are all asleep is ended, its jar saved first, and if none can be ended the new partition's scripts get no network and the developer log says why. Cookies kept between runs are held by the trusted core, sealed and written for each partition, handed to the process at its start and taken back as they change (at most `MAX_JAR_BYTES`).

P2, P3, P4 and P5 are departures from the standards; section 9.4 lists them (D1 to D4) with REQ-712 as their reason. `ChannelPolicy::relation` has a fuzz target of its own asserting that no address outside the folder is ever judged `InChannel` (TODO-7265's check).

### 2.1 The security review's rules for the open points (DEC-7282, accepted by the owner on 22 November 2026 with an exception for local files and the local network)

The independent review proposed a rule for each point DEC-7262 left open. Each is specified here as DEC-7282 proposed it, which the owner accepted on 22 November 2026, except that local file opening and local network access are allowed as Chrome allows them (the owner's words in that ruling); where this document had drafted something else, the difference is stated. The places that exception touches (P6, P8, departures D6 and D27, and section 18 questions 1, 4 and 7) still read as before the ruling: reconciling them to it changes security rules, a high-importance question under DEC-7854, so they await the owner.

| DEC-7282 item | The rule as proposed | In this document |
|---|---|---|
| 1. Files not from their channel | A file opened from disk runs no script by default; the strip says it has a script and offers to run it once; run so, it has an opaque origin, no network, no cookies, no stored state, and may load only a script carried inside the file itself | **Replaced** by the owner's DEC-7315: the script it names is read from the same folder and runs at once, with the network its manifest claims, the origin `null`, and the public address space for local-network access (section 12.7); `ChannelPolicy` P6 holds the rule in one place |
| 2. References stay inside the channel | A script reference must lie inside the channel's folder by REQ-3518's rule | The same and stricter: a script name is a file name in the folder (12.2, P5) |
| 3. Plain HTTP | On an `http:` channel scripts may request only inside their own channel | Adopted as P8 and departure D27, pending the ruling |
| 4. Keys declared, never computed | Declared before any code runs, "in its channel file or page file"; no "any key"; never-claimable keys never reach the script process; Escape only with the hold notice; no default send-everything table | The same rule, **in a different place:** the manifest at the head of the script file (3.1), read before any code runs, because a script named by a page file has no channel file entry to hold it |
| 5. Input that can leave is shown | While a script page holds any key or the pointer the strip shows "Keys go to host"; a text claim shows a typing indication; REQ-6523's report gate cannot hold for script pages and is revised | **Revised by the owner's DEC-8064** (13 December 2026): a key or text claim shows "Page takes keys", naming the host the keys can be sent to only when a script has the network; a claim of only the pointer or the wheel shows nothing of keys; "Not secure" only for a script with the network on plain `http:` (4.6). REQ-6523's report gate still cannot hold for script pages |
| 6. The viewer sees and controls a script | The strip shows that a page's script is running and when it was stopped; a never-claimable browser key stops a page's script, after which the last frame stays and no callback runs | Adopted (3.1, work package F5). The running indication is **revised by the owner's DEC-8064:** a small "Page program" mark, with the key that stops it named only while the program runs long (4.6) |
| 7. Sound needs the viewer | No sound and no synthesizer until the viewer has pressed a key or the pointer in that tab | **Withdrawn by the owner's DEC-7746 item 1:** sound needs no press; the viewer keeps control through the tab's speaker indication and its mute (3.5.2). the `allowed` member of `nt.sound` and the `allowed` event are gone |
| 8. Budgets across tabs | Browser-wide maximums of script processes, their total memory, and requests and connections a second; a hidden tab's ticks slowed and its sound stopped; a page over a browser-wide budget stopped, oldest first | Adopted as `MAX_SCRIPT_HOSTS`, `MAX_SCRIPT_MEMORY_BYTES` and the web client's rates; the browser has built `MAX_SCRIPT_HOSTS` and the rates, and holds each script host to `SCRIPT_PROCESS_MEMORY_BYTES` in place of a total (section 10.6). **Hidden tabs, by the owner's DEC-7746 item 2:** a hidden tab behaves as Chrome's does, its scripts running with throttled timers and its sound and streams playing on (3.5.2). Section 3.1's pause of a hidden tab's scripts is corrected by TODO-7759 |
| 9. One realm only for one channel's scripts | The channel's and its pages' scripts may share one context because all come from the channel's folder | **Stricter:** two realms in one runtime (3.1), sharing only `nt.shared` |
| 10. No scripts on push | A page delivered by a live push connection runs no script | Adopted: a channel whose `channel.ttx` has `push` runs no script, and its `scripts` member is ignored and logged (12.1) |
| 11. Time stays coarse | Ticks are the only clock; no threads, no shared memory, no `Atomics` | The same (D12 to D14); `SharedArrayBuffer` and `Atomics` are removed from the global object by the prelude and absent from the build |

### 2.2 Sound files and stream files, in this section's terms (version 2, DEC-7649)

Version 2 adds two inputs, a sound file and a stream file (section 12.8), and one output, sound a script loaded or streamed. Each rule below says which boundary of principle 1 holds it and where it is decided.

1. **Names, not addresses.** A sound file or a stream file is named by a bare file name of section 12.2's form, with no folder, query or fragment. Only the fetcher turns a name into an address, through one function, `sounds::sound_url(folder, name)` in the engine's `neoteletext-web` (work package E1), and `ChannelPolicy::may_load_sound` (P9) judges that address `InChannel` before any request. The script host, the decoder and the trusted core carry the name and never an address, so the browser's REQ-2948 (the fetcher takes no address from the trusted core) still holds. A name has no folder, so a sound file of a channel inside this one's folder, which is another channel (DEC-594 item 1), is never reached. A stream's position travels as a number of bytes the decoder computed from the file's own first record (section 12.8), never as anything the script wrote.
2. **One receiver, and no sample from a script.** Every byte of a sound file or a stream file reaches the sound output only through the engine's bounded readers, `ttau::records` and `record::parse` (the engine's REQ-2838 and REQ-4842), and the decoder's one audio receiver, the same `Receiver` that reads every page file's and `index.t42`'s sound. Script code never supplies a sample, a block or a record: it names a file, a handle, a voice and a gain. No runtime path from samples a script computed to the sound output exists (DEC-7649 item 3).
   - The decoder validates a whole sound file before anything changes (section 12.8), then rewrites each handle and generation and re-frames each record with the engine's own record writer, with a new CRC-32, and pushes the result. The rewrite happens after parsing, on values the parser checked; no byte of the file is pushed unparsed.
   - Handles 192 to 255 are the scripts' (`SCRIPT_SOUND_HANDLES` and `SCRIPT_STREAM_HANDLE`). A small engine addition, `Receiver::reserve(range)` with `push_reserved_record` (work package E2), makes the receiver refuse and count a record on any other carriage (a page file, `index.t42`) that names a reserved handle, so that only the decoder's own loads and its stream feeder can write them, and a channel's page files cannot replace a sound a script loaded.
   - The sound helper receives only today's `Audio` messages, under today's bounds, including the per-sound bound `MAX_SOUND_SAMPLES`; version 2 adds no message to it.
3. **Rates and bounds before work, at every stage.** Every load, release, stream open and stream control is counted before it does anything (section 10.1 rule 6): by the script host, so the author is told at the call; again by the decoder, which is the authority on sound; and again by the fetcher, which is the authority on requests (section 10.5). Memory is bounded at each stage: the compressed bytes of one file (`MAX_SOUND_FILE_BYTES`) and the number of files (`MAX_SOUND_FILES`); the decoded length of every loaded sampled sound together (`MAX_LOADED_SOUND_SECONDS`, a container's bound), which bounds the growth of about 48 to 1 from 16 kilobits a second of Opus to 16-bit samples at 48 kilohertz in the sound helper; and for a stream, the decoder's buffer (`STREAM_BUFFER_BYTES`), the receiver's ring of a live sound (`LIVE_RING_BLOCKS`) and the sound helper's ring (the mixer's `STREAM_RING_MS`).
4. **The fetcher holds the stream's network rules.** A stream's ranged requests are the web client's, with `ChannelPolicy` applied to each: the refusal of local-network addresses (P7) and a plain `http:` channel reaching only itself (P8). Responses are never stored in the HTTP cache, and nothing is read beyond the credit the decoder granted (section 12.8).
5. **Unchanged.** Isolation by channel identity: one jar and one cache partition for each channel (P3, P4) apply to sound files as to scripts. A subverted script process can still only name files of its own channel's folder and send the typed operations of section 10.2; a subverted decoder, which already reads every sound a channel sends, gains nothing new.
6. **Fuzz targets** (section 11.4): the decoder's sound-file loader with its rewrite, the stream feeder, the new messages in both directions, and the fetcher's handling of `Range`, `206` and `Content-Range`.

### 2.3 Instruments, patches and effects, in this section's terms (version 3, DEC-7830)

Version 3 adds one kind of input from a script to the sound path: the messages it sends a device it started, among them a setup block, patches, system exclusive messages whose bytes the script supplies, and each message's time offset. Each rule below names the boundary of principle 1 that holds it. The owner's DEC-7884 sets the measure: security must not restrict the music, so every bound here is the real resource's, measured, and none is a count of musical things.

1. **Messages, never sample streams.** No runtime path leads from a buffer of samples a script computed to the sound output, and no record or block a script wrote reaches a receiver. A script sends MIDI 1.0 channel voice messages (key and channel pressure among them, DEC-7904 item 8), one family's own system exclusive messages and ASID register writes, the same messages a channel's program sends through the server and a page's rules send by `LOCAL_MIDI`, to an instrument the browser made, which reads every one with the bounded readers it reads blocks with (MIDI-21, MIDI-63; the instruments are integer-only and allocation-free, REQ-6412 item 7). **Amended by DEC-7904 item 5:** register writes to synth6581's volume register at a sample rate, each at its own `at`, play samples as the music written for the chip synth6581 models does (the "digi"); they are register writes like any other, each one a sound command counted against `SOUND_COMMAND_BUDGET`, read by the same bounded reader, so the rule's purpose (no bulk path for computed audio) holds. The broadcast's own bound on register messages (S6581-42) is unchanged.
2. **Checked three times.** The script host refuses at the call a message the family does not take (the family's `interface::accepts`) and a patch its own patch check refuses; the decoder checks both again, as the authority on sound, before anything leaves it; the instrument process reads them as it reads any block. A setup block is encoded by the host from typed values and is at most `MOST_BLOCK_BYTES`; a system exclusive message is at most the largest its own family's interface defines (`MOST_MESSAGE_BYTES`: synth7's 32-voice dump of 4,104 bytes, DEC-7904 item 13), read by the same fuzzed reader and counted in bytes; a time offset is at most `SCHEDULE_HORIZON_MS`.
3. **Bounded by the real resources** (DEC-7888, adopted by DEC-7904 items 7 and 14). Sound commands are held to the trusted core's `SOUND_COMMAND_BUDGET` a tick; the audio thread's time to `LOCAL_RENDER_SHARE` of each buffer, measured, with the degradation ladder at the view at fault and RULE-62's overrun stop and the instrument link's deadline behind it (3.5.2), in place of `MOST_LOCAL_SOUNDS`; effects' memory to `MOST_EFFECT_BYTES`; and scheduled messages to `MOST_SCHEDULED_BYTES`, in place of `MAX_QUEUED_MIDI`. A hostile page is held by the same bounds as a hostile rule table (`page-rules.md` section 12.4), and the ladder degrades only the view at fault, so a script can cost another tab's sound no more than a page's rules can.
4. **Watching reveals nothing new.** A watched value is one a page's rules read today (RULE-27, RULE-28), metered before the master volume and the mute and only for the page's own view (RULE-32, RULE-33), so a script learns nothing of the viewer's settings or of other tabs.
5. **Effects hear only their own page's channels.** An effect reads the taps of its own view's lower channels (EFX-2), in the instrument process of its own channel identity (EFX-14, DEC-7773 item 2), so a script's effect cannot hear another tab's sound.
6. **Fuzz targets** (section 11.4): the host's sound operations with arbitrary arguments and payloads, and the decoder's reading of the batch's version 3 sound section.

### 2.4 Playback rate, the equaliser, band levels and stream peaks, in this section's terms (DEC-8300 items 5 to 7, DEC-8301)

The owner's ruling DEC-8300 adds a stream's playback rate (3.5.9), an equaliser effect (3.5.6, 3.5.7), a channel's band levels (3.5.8) and a stream's decoded peaks (3.5.9). Two of them give a page something new to read of the sound, so this section says what a page learns and why it is no more than it can already learn. **A page learns only derived levels of its own channel's sound.**

1. **Band levels are a level by frequency, metered where the level is.** `"bands"` is metered by the engine's mixer at the very point `"level"` is (RULE-32): on the page's own audio channels, in its own view, after the channel's gain and before the viewer's master volume and mute, and only while the page watches it (RULE-33). It is ten peaks a tick on the 8-bit scale of `"level"`: a page learns how loud its own sound is in ten octaves, nothing of the viewer's settings, another tab, another view or the summed output, and nothing at a finer grain in time than `"level"` already gives. Rule 4 of section 2.3 holds for it unchanged.
2. **Stream peaks are of a file the page could fetch.** A stream's peaks are computed by the decoder from the stream file the page itself named, of its own channel's folder (P9), which the page's scripts may read whole through `fetch` (an `InChannel` request, P1 and P2). They are maxima over spans of at least `STREAM_PEAK_MS` on the same 8-bit scale: no sample and nothing from which the sound could be rebuilt reaches the script, so section 2.2 rule 2 (no sample from or to a script) holds.
3. **No input device is reachable.** The API has no capture of any microphone, line input or other tab's sound, and gains none: every metered value is of sound the page itself made play.
4. **The equaliser is an effect like the others.** It hears only its own view's lower channels, in the instrument process of its own channel identity (EFX-2, EFX-14; rule 5 of section 2.3), and its settings are bounded controllers read by the family's bounded reader (rule 2 of section 2.3).
5. **The time stretcher reads only what the decoder decoded.** It runs in the decoder, on samples the decoder's own receiver decoded from the stream's checked blocks, before they go to the sound helper as today's `StreamSamples`; no script supplies a sample to it, and its rate is a bounded number of hundredths checked by the script host and again by the decoder.
6. **Bounds before work.** The rate is checked at the call (`MIN_STREAM_RATE`, `MAX_STREAM_RATE`) and counts as a sound command; a peaks query answers at most `MAX_STREAM_PEAKS` values from what the prelude holds, at most `STREAM_PEAK_SPANS` a stream, in the script's own memory; peaks arrive at most `STREAM_PEAKS_PER_REPORT` a report, one report every `STREAM_REPORT_TICKS`; a `"bands"` watch is one of the `MAX_WATCHED` metered watches (section 10.6).
7. **Fuzz targets** (section 11.4): the decoder's reading of operation 39's rate, the script host's reading of event 26, and the sound helper's watch list with its band slots.

---

## 3. The shared core

### 3.1 Scripts, contexts and the container

- **A script** is one UTF-8 text file of JavaScript, served as `text/javascript`, at most `MAX_SCRIPT_BYTES`. It is a classic script, not a module: version 1 has no `import`, static or dynamic (a module graph is a second loader; a channel bundles what it needs into one file). It is evaluated in strict mode.
- **The manifest** is a declaration that is read, never run (RPT section 9.2 item 14). It is the first thing in the file: a block comment that opens with exactly `/*! nt` and holds one JSON object, at most `MAX_MANIFEST_BYTES` from the file's start to the closing `*/`. The decoder reads it with a strict, bounded JSON reader before any code runs; an unknown member, a duplicate member, a wrong type or a value out of range refuses the script whole. A file with no manifest is refused. Its members:

| Member | Type and bound | Meaning | Default |
|---|---|---|---|
| `api` | int, `FIRST_API` (1) to the script host's highest, 3 | The API version the script was written for (DEC-7208 item 3). Required. The decoder refuses a value below `FIRST_API` (`native/decoder/src/scripts/limits.rs`) and one above the highest version the script host says it has in its READY message (`api_max`, the script library's `API_VERSION`, 3; section 11.2). A script whose manifest names 1 or 2 is run, and sees version 3's `nt`: version 3 replaced versions 1 and 2 without compatibility (DEC-7748), so there is no older API to give it. Write 3; every script was upgraded with version 3 (TODO-7741). | none |
| `renderer` | `"teletext"`, `"regis"` or `"naplps"` | For a JavaScript page, the renderer it draws on. For a script attached to a page file it MUST equal the page file's renderer or be absent. A channel-level script omits it. | the page's |
| `keys` | array of at most `MAX_KEY_ASKS` key names, each at most `MAX_KEY_NAME_BYTES` | The keys the script claims (section 4.6). No "any key" entry exists. | `[]` |
| `text` | boolean | Claims committed text (typing, paste, input methods). | `false` |
| `pointer` | `"none"`, `"press"` or `"move"` | `"press"`: press, release, enter, leave and cancel events. `"move"`: also move events. | `"none"` |
| `wheel` | boolean | Wheel events over things that declare `wheel` (section 4.3). | `false` |
| `tick` | int 0 to `MAX_TICK_DIVISOR` | 0: no tick events. n: one tick event every n ticks. | 0 |
| `language` | a language tag at most 16 bytes, from the engine's list (section 5.8) | The language text is encoded for. | the page's |
| `network` | boolean | The script uses `fetch`, `EventSource` or `WebSocket`. When false, no fetcher link is given and the network's globals of section 9.1 are absent from the script's realm. | `false` |
| `sounds` | array of at most `MAX_SOUND_FILES` sound-file names (section 12.2), none twice; version 2 | The only sound files `nt.sound.load` may load (section 3.5). The decoder asks the fetcher for each as the context opens, before any code runs (section 12.5), so that a load usually finds its bytes already fetched. A name that breaks section 12.2, or a name given twice, refuses the script. | `[]` |
| `stream` | boolean; version 2 | The script may call `nt.sound.stream` (section 3.5). A stream file's name is not declared, because a channel may hold thousands (the Hackaday podcast has 6,223); any name of section 12.2's form in the channel's folder may be streamed. When false, `nt.sound.stream` throws `TypeError`. | `false` |

A manifest naming 0, or a version above the script host's highest, is refused, and the page's log says that the script was not run and why (the decoder's `refuse`, `native/decoder/src/scripts.rs`). A manifest naming 1, 2 or 3 is run with version 3's API; the number is carried to the script host in CONTEXT_OPEN (section 11.2) and changes nothing a script sees, and `nt.version` is 3 in every case (DEC-7748).

- **A context** is one JavaScript realm (a QuickJS context) with its own global object, its own `nt`, its own prelude and its own handlers and timers. There are two levels (DEC-7254):
  - the **channel context** runs the channel-level script. It starts when a tab opens the channel and ends when the tab leaves the channel or closes;
  - the **page context** runs the script of the page or sub-page shown. It starts when that page opens and ends when it is left. A sub-page is exactly a page (DEC-6599): changing sub-page ends one page context and starts another, with nothing carried across.
- **A container** is one WebAssembly instance holding one QuickJS runtime with at most those two contexts, in one script-host process. There is one container for each (tab, channel), started with the first script that needs it. Two contexts in one runtime share nothing a script can reach: no object of one realm is ever given to the other. They share state only through `nt.shared` (section 3.6).
- **Lifetimes.**

| Moment | Channel context | Page context |
|---|---|---|
| The tab opens the channel (its first page) | Created; top level runs, bounded as any entry is; while the scripts are slowed the opening waits with its source and its top level runs at the first step with room (section 3.2 rule 3) | Created after the channel context's top level returns, if the page has a script |
| The page or sub-page changes inside the channel | Lives on; receives `pagehide` then `pageshow` | Receives `close`; one handling, skipped with a log line while the scripts are slowed (section 3.2 rule 3); then every handle, listener, timer, request and socket of it is dropped and the realm freed. The new page's context is created |
| The tab leaves the channel or closes | Receives `close`; one handling; the container and process end | as above |
| The tab is hidden | Both paused: no tick, no timer; held notes released; `visibilitychange` delivered before the pause and after the resume | same |
| A handler throws | The error is logged (section 3.8). Changes made before the throw stand, as on the web. `MAX_CONSECUTIVE_FAILURES` failures in a row stop that context | same |
| The scripts use more than their share of processor time over a second | The container's scripts, both contexts together, are slowed, never stopped: nothing of theirs starts until their use over the window falls back under the share (section 3.2 rule 3) | same |
| A callback or a top level runs past `INTERRUPT_TIME_LIMIT` | QuickJS interrupts it with an error no `catch` or `finally` can hold: that callback or top level alone is abandoned, the promise jobs and rejections it left are dropped, the page's log has an error-level line beginning `INTERRUPT_TIME_LIMIT`, and the context and the other context go on. It counts as a failure towards `MAX_CONSECUTIVE_FAILURES` (section 3.2 rule 4) | same |
| An entry runs past `RUNAWAY_TIME_LIMIT`: one the interrupt did not end in time, such as a single builtin call over tens of mebibytes, or the handling of `close`, which is never interrupted | The engine ends the entry as a trap, and the whole container is stopped for good, as in the next row (section 3.2 rule 4) | same |
| A memory or stack limit is passed, the container traps, or the viewer chooses to stop the page | The whole container is stopped for good and its process ended; it is never entered again and is not restarted until the viewer reloads | same |
| A context is stopped | Every default action stays in force (principle 5). The last committed picture stays. The trusted strip shows that the page's program stopped, with reload (the indication is the trusted core's; section 4.6 and the browser's REQ-8065) | same |

- **What a page with no script of its own gets.** The channel context still runs and still receives the page's events (section 4.5).
- **What the channel context may draw.** Renderer state belongs to the page. The channel context is given the renderer API of the page shown (`nt.page.renderer` names it) restricted to the overlay layer: teletext sprites and controls in layer 3 and the objects they show; ReGIS drawings in layer 3 and the macrographs they call; NAPLPS objects and regions in layer 3 and the macros they use. A call outside that throws a `TypeError`, and so does a cell program (section 5.9), which writes the page plane. The text tools (section 3.10) are allowed in either context. Everything it drew is dropped with the page; it redraws on `pageshow`. It holds no reserved share of any renderer table: the page and its channel script belong to one channel and share one budget, so a page has the whole of each table when the channel script draws nothing (DEC-8009 item 4; REQ-7743, since a share protects no one else). *Amended on 13 December 2026 for DEC-8009:* the channel context held reserved shares (`CHANNEL_SHARE_SPRITES` 4, `CHANNEL_SHARE_DRAWINGS` 64, `CHANNEL_SHARE_OBJECTS` 8, `CHANNEL_SHARE_MACROS` 16), starred guesses never measured.

### 3.2 The event loop and the clock

- **One thread, run to completion.** The host enters a context for one callback at a time; a callback is never re-entered or interleaved. After each callback the host runs that context's microtasks (promise jobs) to exhaustion, counted with the callback against the same runaway bound (rule 4 below).
- **A step** is the unit of work and of messages: the decoder sends one STEP for a presentation tick or for input that arrived between ticks (*amended on 6 December 2026 by DEC-7939, decided under DEC-7854:* and at the next tick after a web answer reached the script host, section 11.3), and the host runs, in order: (1) the input events of the step, each to the page context then the channel context (section 4.5); (2) network events that arrived (response heads, body chunks, socket messages), at most `MAX_NETWORK_EVENTS_PER_STEP`; (3) timers that are due, in order of due tick then of creation; (4) the `tick` event if this step is a tick the manifest asked for.
- **The atomic frame.** Everything the callbacks of one step changed leaves as one BATCH and appears together: teletext between FRAME begin and end records (AN ANIM-2), ReGIS as one `D(C)` commit, NAPLPS as one append with its object record and animation operations. There is no draw callback.
- **The clock** is the presentation clock of 60 ticks a second (AN ANIM-1). A context's tick 0 is its first step. A script that falls behind is not sent the ticks it missed; the `tick` event says how many were missed. While paused the tick count does not advance, so a script never sees a jump.
- **Time is a real budget, counted on the scripts' clock, and host time is the script's time.** The security review overran the spike's limits three ways (TODO-7267): a 50 ms limit ran 3.03 s under a loop of 40 MiB `copyWithin` calls, because the clock was read only when a fuel slice ran out and bulk memory operations cost almost no fuel; time inside host calls was not charged; and 31 timers of 19 ms each ran 590 ms every tick without the page ever being stopped. Scripts that use too much processor time are **slowed, never stopped** for it (REQ-7744; DEC-7745 item 2; built as DEC-8021 records): slowed scripts get no more processor time than their share, which bounds a script holding the viewer's processor as strongly as stopping it did, and each channel's scripts run in their own confined process for each tab, so a long callback delays only its own page. The one time bound that stops anything is the runaway bound (rule 4), which is what ends an infinite loop. The rules, each bound named as `native/script/src/limits.rs` defines it:
  1. **The measures.** All are counted on the scripts' clock from entry to exit, so that time spent inside a host call is charged like any other. In the script host that clock is the processor time of its own process, so that a machine with no processor free stops no script for time it never had (DEC-7357 as revised on 23 November 2026, DEC-7450 item 1): nothing a script can call sleeps or waits, so whatever it does is counted. The standalone runner counts on the monotonic wall clock.
     - `STEP_TIME_BUDGET`, 12 ms, for *everything* a step runs in both contexts: every callback, every microtask and every host call. Its derivation is written beside it: a tick, `TICK_TIME` (1,000 ms / `TICKS_PER_SECOND` = 16.7 ms), less the decoder's share of a tick, `DECODER_TICK_ALLOWANCE` (4.7 ms, the difference, asserted), so that a step at its budget and the decoder's work on its batch fit one tick together. The decoder's share has not been measured; it is to be measured on oldvga in the final pass of DEC-8009 and the budget fixed from it.
     - `SECOND_TIME_BUDGET`, 500 ms, for the processor time of the container's scripts, both contexts together, over any `TICKS_PER_SECOND` consecutive ticks (the window `SECOND_WINDOW`, one second): half of one processor. The page and its channel script are one channel's and share this one budget (REQ-7743).
     - `INTERRUPT_TIME_LIMIT`, 400 ms, for any one callback (with its microtasks) or top level that runs without returning, past which QuickJS interrupts it and the context goes on (rule 4): `RUNAWAY_TIME_LIMIT` less `INTERRUPT_MARGIN`, 100 ms, the time QuickJS is given to reach its next check and free what the abandoned callback left. The library asserts it below the runaway bound, at least the 300 ms first render REQ-7744's verification asks to complete, and the margin at least ten times `TIME_CHECK_MARGIN`.
     - `RUNAWAY_TIME_LIMIT`, 500 ms, for any one entry into the module that runs without returning: a context's top level, one callback with its microtasks, or the handling of `close`, past which the container is stopped (rule 4). It is the backstop behind the interrupt.
     - `CALLBACK_TIME_LIMIT`, 50 ms, is a figure only: the budget report measures the longest callback against it (`callbackPercent`, section 3.7), and it stops nothing (REQ-7744 item 2). A callback that runs longer is charged in full to its step and to the second's window.
  2. **The step budget stops starting work, never work started.** When a step has used `STEP_TIME_BUDGET`, no further callback of that step starts: remaining timers stay due and remaining events stay queued for the next step (lost releases are never held back by the step budget). A `tick` event that cannot start is counted in the next one's `missed`. A callback, or a top level, that runs longer than the step budget or longer than a tick is allowed to continue; only rule 4 ends it. So the budget decides only how queued work is spread over ticks.
  3. **A budget over a second slows the scripts; it never stops them.** While the window of the last `TICKS_PER_SECOND` ticks holds `SECOND_TIME_BUDGET`, the scripts are **slowed**: a step runs nothing of theirs, in either context.
     - Input, timers, network answers, the ends of host-run animations and changes of visibility wait in their queues, in their order and within the queues' bounds (section 4.7). Lost releases wait too, at the front of the queue, and are the first thing delivered when the scripts run again, so a key is never left held. A tick that could not start is counted in the next one's `missed`.
     - Each step that ran nothing for this reason is counted in the budget report's `slowedSteps`, and `secondPercent` may pass 100 (section 3.7). The page's log says so once each time the scripts become slowed, in a line beginning `SECOND_TIME_BUDGET`.
     - An opening waits: the context's source is kept, at most one opening waits for each context, a context whose opening waits counts as open, and its top level runs at the first step with room.
     - The handling of `close` is skipped while the scripts are slowed, and the log says that the close handler was not run (a line beginning `SECOND_TIME_BUDGET`): a close cannot wait, and running it would let a channel that opens and closes pages get past its share. The context is still closed and freed.
     - A top level and a close's handling run outside any step, and their time joins the window at the next step's tick, so that opening one page after another counts as a step's work does (finding P09-3 of the security review of 3 December 2026, TODO-7595). Each step's time is counted at the tick it ended at, the tick it was asked at plus the whole ticks its own time covered, so that one long entry holds the scripts back for the ticks it took.
     - What the scripts used is carried from one container of a script host to the next (`Container::share` and `Container::carry_share`, used by the script host's serving loop and by the runner's link): a channel with page scripts alone closes its last context at every change of page, and closing every context restores no budget.
     - The page stays alive and its last committed picture stays shown; host-run animations (section 3.9), which run no script, go on. This is what holds a page whose every callback is short but which runs all the time.
  4. **A runaway callback is interrupted; the runaway bound is the backstop.** A callback (with its microtasks) or a top level that has run for more than `INTERRUPT_TIME_LIMIT` without returning, as an infinite loop does, is interrupted inside QuickJS. The module's shim installs QuickJS's interrupt handler, which asks the host through the module's `interrupt` import whether the entry has passed its interrupt time; QuickJS asks once in 10,000 function calls and backward jumps and inside a regular expression's search, and the shim asks again after every host call. On a yes QuickJS throws its "interrupted" error, which no `catch` or `finally` holds; that callback or top level alone is abandoned, and the promise jobs and rejections it left are dropped and never run, since run later they would run in another callback's time. The page's log has the error-level line "INTERRUPT_TIME_LIMIT: the script ran past its time limit without returning and was interrupted; that callback or top level was abandoned and the page goes on", with where the script stood. The module never trapped, so its state is whole: the context goes on with its next callback, and the other context is untouched. The interrupt counts as a failure, so `MAX_CONSECUTIVE_FAILURES` interrupts in a row stop that context (section 3.1). The handling of `close` and the prelude's own run are never interrupted.

     An entry still running at `RUNAWAY_TIME_LIMIT`, `INTERRUPT_MARGIN` after its interrupt time (one QuickJS did not stop in time, such as a single builtin call that copies or fills tens of mebibytes without reaching QuickJS's check) or a close's handling, is ended by the engine's epoch deadline (rule 5) as a trap. A module's state after a trap is not trusted, so the container is stopped for good (section 3.1) and the decoder is told with FAILED's reason time (section 11.2); the log says "the script ran past its time limit without returning (RUNAWAY_TIME_LIMIT) and was stopped". `RUNAWAY_TIME_LIMIT` replaced `START_TIME_LIMIT` (1 s, a top level) and `CLOSE_TIME_LIMIT` (50 ms, a close's handling) as stopping rules. **Its derivation**, written beside it and computed there from the other constants: it is the longest entry for which slowing still holds the scripts to their share, B / W, of the processor, where B is `SECOND_TIME_BUDGET` and W is `SECOND_WINDOW`. The most the scripts can use is just under B in short callbacks, then one entry of R that starts with the window just under B, then nothing until that entry has left the window: B + R of processor time in at least B + R + W of time. That is within the share when (B + R) / (B + R + W) ≤ B / W, that is when R ≤ B² / (W − B), 500 ms with today's figures. With R at that bound the worst case is exactly half the processor; one long entry alone gives a third. The library asserts that the bound is at least ten times `CALLBACK_TIME_LIMIT` and that B is less than W. REQ-7744 item 3 had suggested 1 s, which would let a channel take 60 per cent of a processor against a 50 per cent share, so the derived figure was taken (DEC-8021 item 1); it is to be measured on oldvga, with B, in the final pass. The interrupt is DEC-8035's, built on the browser's branch `slowdown` (REQ-7744 item 3); its margin is chosen, not measured, and is to be measured on oldvga with the others (TODO-8024). The viewer's question for a page that is stopped or held this way (DEC-7450 item 3, Chrome's unresponsive-page prompt) is not built either (TODO-7460).
  5. **The clock check cannot be starved.** Two mechanisms, both required (DEC-7699 item 6 as DEC-8021 item 1 amends it; DEC-7822 items 4 to 6).
     - (a) Inside the container. Every entry into the module has a deadline on the scripts' clock, `RUNAWAY_TIME_LIMIT` after it starts (DEC-8021 withdrew DEC-7699 item 6's cutting of a deadline to what was left of the second's budget, a stop for passing the budget, which REQ-7744 forbids). The module's machine code checks wasmtime's epoch at every loop head and every function entry. At the entry's deadline the watchdog advances the epoch; the entry's store then ends the entry as time if its own deadline has passed, and otherwise lets it run to the next advance (the epoch belongs to the process's one engine, which every container in a process shares, so one container's deadline must not stop another). A check between instructions is enough only if no single instruction does unbounded work, so the module holds no WebAssembly bulk-memory instruction: `memory.copy` and `memory.fill` become loops, each iteration passing a loop head, and those memory functions also read the clock through the module's `check` import for every `HOST_COPY_CHECK_BYTES` they copy or fill. Compiling QuickJS and the shim with `-mno-bulk-memory` is not enough: wasi-sdk's prebuilt C library is built with bulk memory, so its `memcpy` and `memset` still hold those instructions; the build therefore rebuilds the C library without them and supplies its own `memcpy`, `memmove` and `memset` (`qjs/mem.c`), and the reproducible build scans the final module's code section and refuses one that contains any bulk-memory instruction. The engine is configured with bulk memory off, so a module holding one is refused when it is compiled at build time.
     - (b) Outside it. A watchdog thread in the script-host process, which holds no lock the module's thread can hold while that thread is inside the module, advances the epoch at each entry's deadline and ends the process when an entry is still running `WATCHDOG_GRACE` after its deadline: such an entry is in the host's own code, where no epoch check reaches. The decoder waits `STEP_DEADLINE` for a step's answer and then goes on without it, ending no script host for that alone (DEC-7450 item 2). The trusted core ends a script host that can no longer answer: one that owes an answer and has said nothing for `STEP_HUNG_AFTER` (10 s), or `START_HUNG_AFTER` (30 s) from an opening, or that is `MAX_STEPS_UNANSWERED` steps behind (a second's ticks), all in `native/protocol/src/script/relay.rs`. The script host asserts that these backstops hold against the runaway bound: `STEP_HUNG_AFTER` and `START_HUNG_AFTER` are at least ten times `RUNAWAY_TIME_LIMIT`, and `STEP_TIME_BUDGET` plus `WATCHDOG_GRACE` fits within `STEP_DEADLINE` (DEC-8021 item 11). None depends on the module returning.
  6. **Host calls check too:** the clock is read before and after every host call and at least once for every `HOST_COPY_CHECK_BYTES` a host call copies or processes. The interrupt handler's `interrupt` import reads the clock as every import does.
- *Amended on 13 December 2026 for REQ-7744 and the owner's DEC-8009, as built on the browser's branch `slowdown` (DEC-8021):* passing `SECOND_TIME_BUDGET` stopped the container for good, and three more limits stopped it: `CALLBACK_TIME_LIMIT` (50 ms a callback) and `START_TIME_LIMIT` (1 s a top level), both carried over unmeasured from the V8 spike (DEC-7256 item 6), and `CLOSE_TIME_LIMIT` (50 ms a close's handling). In the channel conversion of December 2026 the callback limit stopped 21 of 27 Hackaday page kinds on their first render. The start and close limits are withdrawn, the callback limit is kept as a figure of the budget report, and `RUNAWAY_TIME_LIMIT` is the one bound that stops the container. The same day QuickJS's interrupt at `INTERRUPT_TIME_LIMIT` was built in front of it, ending a runaway callback and not its context (DEC-8035, TODO-8036).

### 3.3 `nt`: identity, time and the page

`nt` is a frozen object on the global object of each context. It is an `EventTarget` (DOM): `addEventListener(type, listener, options)` with the options `once` and `signal`, `removeEventListener(type, listener)` and `dispatchEvent(event)`. There is no capture phase. A script cannot forge a host event: `nt.dispatchEvent` throws a `TypeError` for an event whose type is one of the host's (every type of section 4.2 the host raises on `nt` or on a thing), and an `InvalidStateError` `DOMException` for an event already being dispatched; an event of any other type is dispatched to the target's own listeners and outwards when it bubbles, and the call returns false when a listener cancelled it, as DOM says. The global object has the same three methods, for `error`, `unhandledrejection` and a script's own types (departure D26).

| Member | Type | Meaning and bounds |
|---|---|---|
| `nt.version` | int | 3, the version the host implements (the script library's `API_VERSION`; DEC-7208 item 3; DEC-7748), whatever version the manifest names (section 3.1). |
| `nt.level` | `"channel"` or `"page"` | Which context this is. |
| `nt.now()` | int | The context's tick count. |
| `nt.hidden` | boolean | Whether the tab is hidden (true only inside `visibilitychange` handlers before a pause). |
| `nt.channel` | frozen `{ url: string, title: string }` | The channel's address (its folder, ending in `/`) and the title its channel file gives. |
| `nt.page` | `{ number: string, subpage: string or null, url: string, query: string, renderer: string, title: string }` | The page shown: its number as three hexadecimal digits (`"1A0"`), its sub-page as four digits or null, the address of its file, the query of the address it was opened at, its renderer. `query` is that address's query without its `?`, as written (percent-encoded), or `""` when it had none: `899?language=ru` gives `"language=ru"`, which `new URLSearchParams(nt.page.query)` reads (TODO-7851). The browser gives it with the page when the address names the page (and, if it names a sub-page, when that sub-page is shown), or when it is the channel's own address with a query, which goes with the page it arrives at; it is part of `url` as well. A static web server never sees it: the page's file is fetched without it, and one page file serves every query. A page opened again with another query is given the new one when its context opens again. `title` is writable by the page context, at most `MAX_TITLE_BYTES` of UTF-8 with no control character; it names the page to the strip and the screen reader (ReGIS: `D(T'…')`; NAPLPS: the object record's title). In the channel context `nt.page` describes the page shown now and is null before the first `pageshow`. |
| `nt.navigate(target)` | `(string) => void` | Asks the browser to go to another page: `"100"`, `"100/0002"`, or an address. It raises a `navigate` event first (section 4.2). To a page of the same channel it is allowed at any time, at most `MAX_NAVIGATIONS_PER_SECOND`. To another channel it is allowed only while a `keydown`, `pointerup` or component activation of this step is being handled (the web's user activation, HTML section 6.4), and shows the trusted core's usual indication of leaving a channel. Throws `TypeError` for an address that is not `http:` or `https:`. |
| `nt.scope(fn)` | `(fn: () => void) => Scope` | Runs `fn`; every thing, listener, timer and component created during it belongs to the scope. `scope.end()` removes them all. Scopes nest to any depth: there is no count of scopes and no bound on their depth, each scope being charged its bytes against `MAX_HOST_STATE_BYTES` (REQ-7743 item 2; `Host::scope` in `native/script/src/host.rs`), and a scope made during another's `fn` is one of its things, so ending the outer scope ends every scope inside it first, the deepest first, with everything of theirs (TODO-7833). Ending an inner scope early leaves the outer running. *Amended on 6 December 2026 by DEC-7959:* a ReGIS drawing made in the scope is removed at its end as `remove` removes it (section 6.4), by `D(K n)`, with its children of that moment, and that is done first in the scope's end, since it is the one part that can be refused (the step's room for the commands); the listeners of everything the scope removes are dropped before it goes, as `remove` drops them (section 3.9). |
| `nt.budget()` | `() => Budget` | Section 3.7. |
| `nt.text` | `NtText` | The text tools: runs, measures and line breaks in the renderer's own units (section 3.10). |
| `nt.teletext`, `nt.regis`, `nt.naplps` | the renderer APIs | The API of the page's renderer (sections 5, 6 and 7); using another renderer's throws `TypeError`. |
| `nt.log(...values)` | | Same as `console.log`. |

**Standard globals for time and chance** (HTML, W3C High Resolution Time, W3C Web Cryptography): `setTimeout`, `setInterval`, `clearTimeout`, `clearInterval`, `queueMicrotask`, `performance.now()`, `Date`, `Math.random`, `crypto.getRandomValues`, `crypto.randomUUID`, `console` (`log`, `info`, `warn`, `error`, `debug`), `structuredClone` (JSON-representable values and typed arrays only, departure D17), `atob`, `btoa`. There is no count of timers: each is charged its size against `MAX_HOST_STATE_BYTES` (REQ-7743 item 2), and a context may hold as many as that room allows. A delay is HTML's: the timeout is a Web IDL `long` of milliseconds converted by `ToInt32`, a negative one is 0, and it is taken up to whole ticks, at least one, so it is 1 to `MAX_TIMER_TICKS` ticks (128,849,019, HTML's longest timeout of 2³¹ − 1 ms in ticks; REQ-7743 item 4). Departures D12 to D16 (section 9.4) cover their resolution: all time is given to one tick.

### 3.4 Keys and the pointer as state

| Member | Meaning |
|---|---|
| `nt.keys.down(name): boolean` | Whether a claimed key is held now. At most `MAX_KEYS_DOWN` keys are followed. |
| `nt.keys.pressed(name): boolean` | Whether it went down during this step. |
| `nt.pointer` | `{ x: number, y: number, buttons: int, inside: boolean, target }` (`NtPointerState`): the pointer as of this step, read fresh each time, when the manifest's `pointer` is not `"none"`; otherwise `inside` is false, the numbers zero and `target` null. `x` and `y` are in the renderer's own coordinates as section 4.4 gives them for a pointer event: teletext's column and row, ReGIS's pixels, and on a NAPLPS page the unit screen's point, y up (the browser's branch `audit-fixes`, commit c6daf27d, TODO-8025; before it a NAPLPS page gave the host's raster dot, y down). A pointer the host has no place for stays all zero. `target` is the thing under the pointer as the prelude holds it: a component the script made (section 8), or the object that stands for a renderer's thing while that thing lives, the same object a listener on `nt` receives as the event's `target`; null when nothing detectable is under it. The script host cannot ask what lies under any other point, since the pick records are the decoder's (section 4.4); the renderers' `hits(id, target)` (sections 5.7, 6.13 and 7.10) is a test of which things overlap a thing, not a point query. |

Only claimed keys are visible; an unclaimed key is never down.

### 3.5 Sound: one central model, each device in its own words, sound files and streams (version 3)

**Version 3, revised 6 December 2026 around the central model** (DEC-7830 as the owner's DEC-7904 revises it; the work is TODO-7831 and TODO-7907). This section is the whole of the sound API. It replaces version 1's synthesizer namespace (`synth` on `nt`) and version 2's `play` and `stop` on `nt.sound`, which are deleted with no compatibility path (DEC-7748), and keeps version 2's sound files and streams with the changes of 3.5.9. It is the same for every renderer. Its TypeScript declarations are `api/declarations/nt-audio.d.ts`, one interface a kind, written by hand over the settings types `api/generated/nt-audio-settings.d.ts` generates from the instruments' tables (3.5.14 item 5); the examples are `api/examples/a01` to `a21` (`*.audio.ts`, listed in 3.5.12); the commit gate type-checks every example against the declarations with `api/examples/tsconfig.json`.

**The measure is the owner's DEC-7880:**
- one consistent central model of audio programming ties the devices together (3.5.1 to 3.5.4);
- commonality where the devices really are alike, and only there;
- each device's surface brings out all of its functionality, in its own vocabulary (3.5.7);
- no abstraction makes the devices equivalent: there is no shared `MidiInstrument`, no generic voice, no lowest common denominator.

The rule that decides what is shared, in the review's words (SYNTHESIS.md of the audio API review, section 2.1): **if two devices have a thing, it has one name and one shape; if one device has it, it has that device's word.** The devices themselves (the family documents in `docs/audio/` and the instruments, in the engine, neoteletext-renderer-teletext, DEC-7940) are below this section and unchanged by it except where 3.5.13 says.

**What version 3 replaces.**

| Version 2 | Version 3 |
|---|---|
| `play(sound, { voice, gain, loop, after })` on `nt.sound` | `nt.sound.channels[n].play(sound, { gain, loop, after, fade, duck, at })`, which also gives the device a sound file's local sound is |
| `stop(voice)` on `nt.sound` | `nt.sound.channels[n].stop({ fade, at })` |
| version 1's `synth.start(part, family, { variant, gain })` on `nt`, with version 1's seven family names | `nt.sound.channels[n].start(kind, options)` with the program protocol's kind names (3.5.6), giving that kind's own device |
| version 1's `note`, `noteOn`, `noteOff`, `control`, `program`, `bend` on a part of `synth`, always MIDI channel 1 | each device's own verbs (3.5.7); its settings by name (3.5.4); the MIDI channel only under `raw` |
| version 1's `synth.stop(part)` | the device's `stop()`, or the channel's |
| `nt.sound.stream(voice, …)` | `nt.sound.stream(channel, …)`, otherwise unchanged |
| events `cue` and `ended` with `voice` | the same events with `channel` |

#### 3.5.1 The central model

Seven concepts, the same for every device (DEC-7904, adopting the review's section 2):

1. **A device** is one live instance of one kind, made by `start` on an audio channel (or by `play` of a sound file's local sound). Instruments, the chip synth6581 and the effects are all devices; they differ only in which capabilities and verbs they have, and the vocoder, routed like an effect and played like an instrument, shows that one model covers both. A device's type is its kind's own interface (`synth303`, `synth808`, `synth80`, `synth6581`, …), never a shared one.
2. **Capabilities** are small interfaces a device has only if the real device has them: `Keys` (with velocity only where velocity acts), `Bend`, `Programs` (in the device's own numbering), `Hears` (routing, for effects), and parts (on synth7 and synth8 alone). The type checker then refuses what the device refuses: `drums.bend(…)` and `synth106.noteOn(…, { velocity })` do not compile.
3. **Settings.** Every control of every device is a named setting, with one name everywhere it appears: the page rules' readable field (`page-rules.md` appendix A), `set`, `watch`, `describe`, start options, patches, and the program protocol's named parameters (`docs/audio/server.md` SRV-22). Values are in the device's own scale; switches and selectors are set by the names of their positions; each setting describes itself (3.5.4).
4. **Patches, programs and presets.** A *patch* is all of a device's settings at once, as the family's own bytes or as named settings, and converts both ways. A *program* is a patch in a bank, chosen by the device's own address. A *preset* is a patch the device itself holds: only synth80's 22 preset tones qualify (`docs/audio/synth80.md` S80-42).
5. **Time.** One unit, milliseconds, with fractions, carried to the wire's 0.1 millisecond (`docs/audio/midi-architecture.md` MIDI-5, MIDI-17). Every member that sends takes `at`, when after "now" its message takes effect. A *clock* turns tempo, steps and swing, or a fixed period, into `at` values, each step computed from the clock's start so that it never drifts (3.5.3).
6. **The port.** The model is written against one small interface through which a device's messages leave, the port, and the port is the only thing that differs between the places a page runs: the browser's script host, and the browser's page runner rendering a page offline (3.5.11). The browser's build already has this shape: its device layer is one JavaScript module over a port object (DEC-7894 item 10, `native/script/src/sound.js`).
7. **What is NeoTeletext's**, beside the model: the four audio channels of the mixer, sound files, streams, the rules' watched values and the mixer's ducking (3.5.5, 3.5.8, 3.5.9). The model itself (devices, capabilities, settings, patches, time and the clock) is the devices' own, and its tables come from the devices' core in the engine (DEC-7940).

A short page shows the shape. Two devices speak their own words over one clock; the knob is set by its name:

```ts
const clock = nt.sound.clock({ tempo: 125 });
const bass = nt.sound.channels[0].start("synth303", { settings: { cutoff: 40, resonance: 100 } });
const drums = nt.sound.channels[0].start("synth808");
bass.sequence(bass.pattern({ notes: "A1 . A2 A1", accent: "x...", slide: "..x." }), clock);
drums.sequence(drums.pattern({ bass_drum: "x...x...", hand_clap: "....x...", accent: "x......." }), clock);
clock.start();
```

#### 3.5.2 What every sound call shares

- **Errors.** A value outside its range is a `RangeError` naming the bound. A wrong type, an unknown kind or setting name, a position a setting does not have, a message the family does not take (its document's list, checked with the family's `interface::accepts`), a patch that fails the family's own patch check (MIDI-63), and any call on a device that is no longer `live` are a `TypeError`. A refused call changes nothing and is not counted.
- **Rate: one bound, the trusted core's.** Every message a call sends is one sound command. A step's sound commands from both contexts together are at most `SOUND_COMMAND_BUDGET`, the trusted core's own bound on sound commands a tick from one view (RULE-52 item 5), counted at the call before any work; the call that would pass it throws `RangeError SOUND_COMMAND_BUDGET` and sends nothing. A call that sends several messages counts each: a `set` that is a 14-bit pair (synthd) counts two, a synth53 parameter number four, a `step` with a slide two. `nt.sound.budget` reads how many are used and left in this step, so a page spends the budget deliberately (DEC-7904's adopted choices). The budget is 30,720 messages a second, against about 1,000 on a MIDI cable and 1,250 for a full synth6581 frame at 50 a second, so it limits no music (DEC-7884); version 1's three counts are withdrawn (REQ-7743).
- **Sound plays at once, and in a hidden tab** (the owner's DEC-7746 items 1 and 2). A page's sound starts when the page asks, with no press of the viewer's first; the viewer keeps control through the tab's speaker indication and its mute (REQ-6931). A hidden tab's scripts keep running, with their timers throttled as Chrome throttles a background page's, and its devices, sound files and streams keep sounding; the clock looks ahead by the whole horizon while the tab is hidden, so a sequence rides the throttled callbacks (3.5.3). Version 3's first draft held sound until the viewer's first press (an `allowed` member of `nt.sound` and an `allowed` event) and silenced hidden tabs; both are withdrawn, and event 22 with them (section 10.3). TODO-7757 builds it in the browser; section 3.1's row for a hidden tab is corrected by TODO-7759.
- **The end.** A context's end ends every device it started, drops every message it scheduled, stops every channel it played on, stops its streams and releases its loads.
- **No count of devices.** A page starts as many devices as its music needs. The browser bounds the real resource, the sound helper's audio thread's time, by measurement (DEC-7888, adopted by DEC-7904 item 7): the time the thread waits on local sounds, summed over every view, is held to `LOCAL_RENDER_SHARE` of each buffer; instrument processes render in parallel; and the view furthest over its fair share degrades one step at a time (the most voices of its costliest sound halved, then its sounds rendered one 128-sample step ahead, then its newest sound stopped), returning after a second under budget. *Amended on 6 December 2026 by DEC-7960 item 2, decided under DEC-7854:* the first step reaches the instrument process as a flag of each request for the sound's next block, set from the request the ladder stepped down on until the view is restored; while it is set the instrument process holds the family's most voices (`set_most_voices`) to half its polyphony, at least one, and when it clears gives the whole polyphony back. Lowering it releases the notes past it, chosen by the family's own stealing rule, and they die away by their own release (the engine's `Instrument::set_most_voices`), so the cut is heard as notes released, not cut off. Each step is told to the page by the `degraded` event (3.5.10). RULE-62's stop after eight buffers over, on the thread's total, and the instrument link's failure after eight misses (DEC-7614) stay behind it. `MOST_LOCAL_SOUNDS` (2) is withdrawn. A port with no clock, such as a microcontroller receiver, refuses a start that would pass its own published capacity instead.
- **Several devices on one channel** (DEC-7904 item 6). A channel holds any number of devices, summed into its strip; the channel's gain, fade and ducking act on their sum, and an effect hears the channel as one source. A page's rules (RULE-21) reach only the first device started on a shared channel until the rule record gains a device slot. Strips or buses with no count are the destination.
- **The end of the parts' "channel".** *Channel* means the audio channel and nothing else. What a MIDI channel addresses inside a device is the device's *part*: `upper` and `lower` on synth8, `part(1)` to `part(16)` on synth7, nothing on a one-part device. The MIDI channel number appears only under `raw` (3.5.4).

#### 3.5.3 Time and the clock

- **Milliseconds.** Every time an author writes is in milliseconds, a number that may have a fraction: `at`, a note's `length`, a fade, a `seek`, the tape echo's `time`. A time offset is carried to the nearest tenth of a millisecond, the wire's own resolution (MIDI-5, MIDI-17).
- **`at`.** Every member that sends a message takes `{ at }`: when, after now, the message takes effect, from 0 to `SCHEDULE_HORIZON_MS`, a `RangeError` past it. *Now* is the audio time of the step whose callback is running; in the page runner, the render position of that step (3.5.11). A clock's `Step` may be passed as `at` as it is. With no `at` a message takes effect at the step, as version 3's first draft had every message do.
- **Two ordering rules,** which the web's experience with scheduled audio says must be written down (the review's web research, A.4 and A.9):
  1. a message with no `at` takes effect at the step and does not cancel messages scheduled later;
  2. at the same `at`, settings take effect before notes, and otherwise messages keep the order they were sent in.
- **The horizon and what clears it.** A message may be scheduled at most `SCHEDULE_HORIZON_MS` ahead, one second (DEC-7904 item 14), so that it outlasts the script's worst stall and a hidden tab's throttled timers ("A tale of two clocks", the review's web research A.4). Scheduled messages are memory, and are bounded by the bytes they hold (`MOST_SCHEDULED_BYTES`), never by a count. A device's `clear()` drops its messages scheduled and not yet due; `stop`, a channel's `stop`, the end of the context and leaving the page drop them too, so nothing sounds after a stop. A note's off that falls beyond the horizon is held by the script host, keyed by device, part and key, and sent when it comes within it; a new note on the same key replaces it, so there can never be more held than the started devices have keys, and their bytes are charged against `MAX_HOST_STATE_BYTES` (TODO-7754).
- **The clock.** `nt.sound.clock(options)` gives a `Clock`, the model's own code, not the host's: arithmetic over the step's time, which reads no audio clock and adds no timer finer than the tick. Options: `tempo` in beats a minute, or `period`, a fixed step in milliseconds (20 is a PAL frame, 50 a second, synth6581's own pace); `stepsPerBeat` (default 4, sixteenths); `beatsPerBar` (default 4); `swing`, the share of a step each odd step is delayed (default 0); `lookahead`, how far ahead it hands out steps while the tab is shown (default 100 milliseconds; while hidden, the whole horizon). On each step of the page it raises a `step` event for every one of its steps that falls before the step after the look-ahead, each a `Step` with `index` (since the start), `position` (within the bar), `beat`, `bar`, `at` and `length` (swing included). Each step's time is the clock's start plus its index times the step's length, plus swing: computed, never summed, so it never drifts. `set(options)` takes effect from the next step; `beat` is a beat's length in milliseconds, for times given in beats (an echo's dotted eighth is `clock.beat * 0.75`). The clock has no limit of its own on tempo, steps, swing or pattern length: speedcore, 32nd-note triplets and polymeter are all music (DEC-7884), and a step's callback is bounded by the script's own time budgets (section 3.2).
- **Why.** At 120 beats a minute a sixteenth is 125 milliseconds, 7.5 ticks of the 60-tick clock, and a PAL tune's 50 frames a second cannot fall on a 60-tick grid; version 3's first draft could keep an even groove only at 900 ÷ n beats a minute (its example a08 ran at 112.5 for that reason). With `at`, every tempo and every frame lands exactly.

#### 3.5.4 Settings, patches, programs and presets

- **`set`, `watch` and `describe` by name, on every device.** `set(name, value, { at })` and `set({ name: value, … }, { at })` move controls; `watch(name)` watches one (3.5.8); `describe(name)` gives its `Setting`. The names are the family tables' (`page-rules.md` appendix A; the instruments' `PARAMETERS`), and once published a name never changes: a rename is a new API version (CLAP's stable parameter identity, the review's web research A.3). Under `set`, the host sends the one message the family document names for that setting, which the instruments' core builds from pieces the families publish (the engine's tested `set_field`, promoted into the devices' core, gap M3): a control change; a 14-bit pair (synthd, SD-18); a four-message parameter number (the synth53 family, S53-22 and S53-23); a parameter change (synth7, S7-43); a register write (synth6581); an effect's controller or the tape echo's `time` pair (EFX-3, TE-3). So `set` and `watch` agree by construction, and a family's own switch threshold (64 on most, 65 on synth80, S80-14) is never the author's concern.
- **Values in the device's own scale.** 0 to 99 on synth7, 0 to 16,383 on synthd's 14-bit knobs, 0 to 127 on synth808's knobs, milliseconds on the echo's `time`. Nothing is normalised to 0 to 1, which would lose synth7's hundred steps and the fourteen bits of synthd's adopted map and make every manual's numbers useless (DEC-7830 choice 6 kept the field's own scale). A switch or selector is set by the name of its position (`waveform: "square"`, `chorus: "both"`, synth8's `assign_mode: "poly_2"`); a two-position switch whose positions are `false` and `true` also takes a boolean, and a position named by a number (the vocoder's band counts, `bands: "20"`; synth8's arpeggio ranges, `arpeggio_range: "2"`) also takes that number (`bands: 20`, `arpeggio_range: 2`). A selector whose positions are named by numbers takes no other number: a number that is none of its names, its places among them, is refused with the same `RangeError` (`FIELD_RANGE`) as a number outside a setting's range, so that `set("bands", 5)` is an error and never the sixth count. A selector whose positions are named by words also takes a number within its `least` and `greatest` as the place of a position, from 0, as `watch` reads it; the declared types leave the place out, so that a script names the position. `watch` reads every selector as the place of its position, whatever its names, and `describe(name).positions[place]` gives the name. Every selector is named so: those a family reads in bands of a controller's values (synthd's RANGE footages and waveforms; synth80's FEET, SUB OSCILLATOR FUNCTION and GLIDE MODE; synth8's waveforms, VCO-1 RANGE, VCO MODULATOR, PULSE WIDTH MOD source, VCA LFO MOD, VCF SLOPE, VCF envelope, ENV-1 POLARITY, assign and key modes and arpeggio; the vocoder's band count and waveform), whose every position the host sends as the value its family document gives it, its band's canonical value, and whose every value in a band it reads as that band's position, so neither the bands nor their values are ever the author's concern; and those whose numbers code a choice (synth7's curves, oscillator modes, LFO WAVE, MONO/POLY and PORTAMENTO MODE; synth53's FILTER KEYBOARD TRACK and key priority), whose place is the number. synth8's VCO-2 RANGE, 37 positions a semitone apart, is its semitones above 16′, 0 to 36, sent as the lowest value of its band (S8-30) (DEC-8007, TODO-8006).
- **The description.** `describe(name)` gives a `Setting`, and `nt.sound.kinds[kind].settings` all of a kind's in table order. Every field has a written value, none absent (MIDI Property Exchange's missing default is the cautionary tale, the review's web research A.2):

| Field | Meaning |
|---|---|
| `name` | the setting's name |
| `least`, `greatest` | its range, in its own scale |
| `positions` | a switch's or selector's positions by name, in order; empty for a number |
| `start` | its value when the device starts with no patch: the family's default patch (MIDI-61) |
| `settable` | false where only the start can set it (tapeecho's `tape_length`, TE-3) |
| `inert` | why it changes nothing, or null: hallreverb's `size`, "accepted and changes nothing: the size is fixed at 0.80" (HR-5) |
| `group` | the panel's own section, in the device's words: `"TONE CONTROL SECTION"`, `"OPERATOR 3"`, `"BASS DRUM"` |
| `priority` | the device's own ranking of its main controls, 1 first, for a page that shows the most important controls only |
| `unit` | what one step measures: `"position"` (a knob's travel, the law deciding what it does), `"panel number"` (the number the real device shows), `"choice"`, `"switch"`, `"semitones"`, `"cents"`, `"octaves"`, `"milliseconds"`, `"seconds"`, `"hertz"`, `"percent"`, `"decibels"`, `"MIDI key"`, `"count"`, `"register byte"` or `"bits"`, as the devices' `midi::field::Unit` names them |
| `law` | the law from value to quantity as the family document states it (`"0.1 Hz × 50^(v ÷ 127)"`, TE-3), or null |
| `toUnit(value)`, `fromUnit(quantity)` | present only where the instruments' core publishes the law: `echo.set("wow_rate", echo.describe("wow_rate").fromUnit!(0.9))` for 0.9 hertz. The host keeps no law of its own |

- **Patches both ways.** `patch(bytes | settings, { at })` sets the whole panel: the family's own bytes (85 for synth80, S80-33; 22 for synth808; 8 for synth303; a synth7 voice), or named settings, those left out standing at the default patch. `nt.sound.patch.pack(kind, settings)` gives the bytes and `nt.sound.patch.unpack(kind, bytes)` reads them back to settings, through the families' own packers and checks (the instruments' `interface` feature, which the server uses; operations 26 and 27). Patches go both ways because a librarian page needs it (Dexed against Ctrlr's one-way editing, the review's web research A.10).
- **Programs** exist only on a device whose family has program change, addressed as the device's panel addresses them, never as MIDI bank bytes: synth7's memories (`{ memory: "internal" | "cartridge", number: 1 to 32 }`, S7-50's 0 to 31 and 32 to 63); synth106's `"A-11"` to `"B-88"` (S106-11); synth53's group, bank and program (the 2020 instrument's address, `synth53-synth52-synth51.md` section 3, with bank select on controller 32, S53-13); synth80 through Deckard's Dream's three banks (S80-35, S80-36); program numbers 0 to 127 on synthd, synth8, synth303 and synth808. A device started bare has no bank, and a program then gives the default patch (MIDI-59, MIDI-61); a sound file's local sound is played with the banks its OBJECT names. A page may also send a synth7 32-voice dump it built or fetched (`synth7.bank(bytes)`, DEC-7904 item 13). No manufacturer's factory bank is shipped: authors bring their own (DEC-7904 item 4).
- **Presets** are synth80's 22 preset tones alone, by name, for either tone of a voice (S80-42): `synth80.tones[0].preset("BRASS 1")`, or the start option `tones: ["BRASS 1", "BRASS 2"]`.
- **`raw`, the escape hatch,** one step from the named surface, so that numbers are a choice and not the default (DEC-7904 item 1). It sends exactly the adopted interface's messages, checked by the family's own check as every message is: `raw.message(status, data1, data2)` (any channel voice message the family takes, pressure included; *amended on 6 December 2026 by DEC-7960 item 1:* and, on synth8 and synth60, the timing clock `0xF8`, start `0xFA`, continue `0xFB` and stop `0xFC` with both data bytes 0, operation 33), `raw.control(controller, value, { midiChannel })`, `raw.systemExclusive(bytes)` (any message the family's interface defines, up to its largest, `MOST_MESSAGE_BYTES`), and on synth6581 `raw.write(registers)` by ASID register identifier (S6581-11). `raw` is complete, so a captured MIDI or ASID stream plays as it is.
- **`silence()`** is controller 120, all sound off, on every device, one name (MIDI-86, EFX-3); `clear()` means only "drop what is scheduled".

#### 3.5.5 The mixer: `nt.sound.channels`

`nt.sound.channels` is a frozen array of the four `AudioChannel`s.

| Member | What it does | What it sends |
|---|---|---|
| `number` | 0 to `AUDIO_CHANNELS` − 1 | |
| `play(sound, { gain = MAX_GAIN, fade = MIN_FADE_MS, duck = 0, loop = false, after = false, at })` | Plays a sound by handle: one the channel announced in the page's file or `index.t42` (1 to `MAX_SOUND_NUMBER`), or one of a `SoundFile` this context loaded (3.5.9). A stored sound gives null. A local sound (a sound file's instrument or effect, started with the banks it names) gives its device, typed by its kind. A handle in `SCRIPT_SOUND_HANDLES` that this context does not hold, and `SCRIPT_STREAM_HANDLE`, are a `TypeError`. A page's own announced local sound gives null, since the script host does not know its kind (DEC-7894 item 12) | A `CONTROL` play: gain 0 to `MAX_GAIN`; `fade` the ramp in milliseconds, `MIN_FADE_MS` to `MAX_FADE_MS`; `duck` the step of EN 300 708 Table 19 (the engine's `DUCK_PERCENT`), 0 to 6, by which the other channels are lowered while it plays; `loop` and `after` its flags `FLAG_LOOP` and `FLAG_AFTER_CURRENT` |
| `start(kind, options) => the kind's device` | Starts a device of `kind` with no bank, on its family's default patch (MIDI-61) unless `patch` gives one. Options for every kind: `gain`, `fade` and `duck` as for `play`; `patch` (bytes or settings) and `settings` (applied after it), both put in the setup block of RULE-60, at most `MOST_BLOCK_BYTES` encoded, anything beyond sent as ordinary messages at `at: 0`; and `at`. Each kind's own options are in 3.5.7. An effect's memory is bounded by `MOST_EFFECT_BYTES`, and a start the instrument process refuses for it leaves the device silent and its sources dry (EFX-10), told by the `refused` event | The local start, with the family's code, its variant, its option (synth8's key mode, the chip's clock), the split key, the gain, the ramp, the ducking and the setup block |
| `gain(gain, { fade = MIN_FADE_MS, at })` | Ramps the channel's gain to 0 to `MAX_GAIN`. A ramp longer than `MAX_FADE_MS` is a chain of ramps at successive `at` | A `CONTROL` gain |
| `stop({ fade = MIN_FADE_MS, at })` | Fades the channel out and ends what plays on it; every device on it ends and is no longer `live`. On the channel of a playing stream it pauses the stream, which keeps its place (a `pause` event follows) | A `CONTROL` stop |
| `watch(value) => Watched` | Watches one of RULE-27's values of the channel: `"playing"`, `"level"` (the channel's peak over the last tick, 0 to 255, metered by the sound helper, RULE-32), `"handle"`, `"gain"` or `"local"` (3.5.8); or, *DEC-8300 item 7*, `"bands"`, the channel's ten octave band levels, which gives a `WatchedBands` (3.5.8) | Nothing; a metered value joins the page's watch list |

The master volume and the mute are the viewer's and are never readable or settable by a page, as RULE-32 keeps them from the rules: a channel's level is measured before them. The channel's gain (0 to `MAX_GAIN`, the mixer), a device's own volume setting (controller 7, MIDI-82's square law) and the meter's level (0 to 255, read only) are three stages and keep three scales.

**Routing is by numbering** (EFX-2): an effect hears the channels below its own. A chain is made by placing effects one above another: an echo on channel 1 that hears channel 0, and a hall on channel 2 that hears channels 0 and 1 (example a13).

#### 3.5.6 The kinds and their capabilities

A kind is named as the program protocol names its sound kinds (`docs/audio/server.md` SRV-3; DEC-6461's names); a variant is its own kind. `nt.sound.kinds` is a frozen record of every kind the host can start, each `{ kind, code, variant, document, settings, parts, pressure, presets, drums }`: the family's codec code (the engine's `Codec::code`), the variant, the family document's name, every `Setting` in table order (3.5.4), the part names (`[]` on a one-part device), which pressure the device acts on (`"none"`, `"channel"` or `"key and channel"`), synth80's preset tone names (`[]` elsewhere) and synth808's drum names (`[]` elsewhere). It is generated from the instruments' tables, as the declarations are (gap M3). A demonstration page draws its controls from `settings`, grouped by `group` and ordered by `priority`.

| Kind | Code, variant | Interface | Capabilities | Its own words (3.5.7) | Programmed through |
|---|---|---|---|---|---|
| `synth6581`, `synth8580` | 12, 0 and 1 | `synth6581` | none: no keys, no bend, no programs (S6581-52) | `voice[1]` to `voice[3]`, `filter`, `poke`, `volume` | ASID: [`audio/synth6581-synth8580.md`](audio/synth6581-synth8580.md) |
| `synth7` | 13, 0 | `synth7` | parts 1 to 16, each `Keys` with velocity, `Bend`, `Programs` | `operator(n)`, `functions`, `operators`, `afterTouch`, `breath`, `foot`, `voiceName`, `bank` | [`audio/synth7.md`](audio/synth7.md) |
| `synth106` | 14, 0 | `synth106` | `Keys` without velocity, `Bend`, `Programs` (`"A-11"` to `"B-88"`) | `hold`, `modulation`, `portamento` | [`audio/synth106-synth60.md`](audio/synth106-synth60.md) |
| `synth60` | 14, 1 | `synth60` | `Keys` without velocity, `Bend`, `Programs` | `hold`, `modulation`, `arpeggio` | as synth106 |
| `synthd` | 15, 0 | `synthd` | `Keys` without velocity, `Bend`, `Programs` | `glide`, `modulation` | [`audio/synthd.md`](audio/synthd.md) |
| `synth53`, `synth52`, `synth51` | 16, 0 to 2 | `synth53` | `Keys` without velocity, `Bend`, `Programs` (group, bank, program) | `revision`, `polyMod`, `unison`, `modulation` | [`audio/synth53-synth52-synth51.md`](audio/synth53-synth52-synth51.md) |
| `synth8` | 17, 0 | `synth8` | parts `upper` and `lower`, each `Keys` without velocity, `Bend`, `Programs` | `keyMode`, `portamento`, `balance`, `arpeggio`, `assign` | [`audio/synth8.md`](audio/synth8.md) |
| `synth80` | 18, 0 | `synth80` | `Keys` with velocity, `Bend`, `Programs` (Deckard's Dream's banks) | `afterTouch` per key and for all keys, `ribbon`, `tones` and `preset`, `sustain`, `glide`, `tune`, `memory` | [`audio/synth80.md`](audio/synth80.md) |
| `synth303` | 20, 0 | `synth303` | `Bend`, `Programs` | `step`, `rest`, `noteOn` with `accent`, `slideSwitch`, `pattern`, `sequence` | [`audio/synth303.md`](audio/synth303.md) |
| `synth808` | 21, 0 | `synth808` | `Programs` | `hit` with `accent`, `pattern` with its accent row, `sequence` | [`audio/synth808.md`](audio/synth808.md) |
| `tapeecho` | 22, 0 | `tapeecho` | `Hears` | `heads` | [`audio/tapeecho.md`](audio/tapeecho.md), with [`audio/effects.md`](audio/effects.md) |
| `hallreverb` | 23, 0 | `hallreverb` | `Hears` | `freeze` | [`audio/hallreverb.md`](audio/hallreverb.md) |
| `bandvocoder` | 24, 0 | `bandvocoder` | `Hears`, `Keys` with velocity, `Bend` | `modulator`, `carrier`, `hold`, `freeze` | [`audio/bandvocoder.md`](audio/bandvocoder.md) |
| `graphicequaliser` | 25, 0 | `graphicequaliser` | `Hears` | `bands`, `flat` | [`audio/graphicequaliser.md`](audio/graphicequaliser.md) (DEC-8300 item 6, DEC-8301) |

**The shared capabilities,** the same name and shape on every device that has them:

| Capability | Members | Sends |
|---|---|---|
| Every device | `set`, `watch`, `describe`, `patch`, `silence`, `clear`, `stop`, `raw`, `kind`, `channel`, `live` | 3.5.4 |
| `Keys<V>` | `noteOn(key or keys, { velocity, at })`, `noteOff(key or keys, { at })`, `note(key or keys, { velocity, length, at })`, `allNotesOff({ at })` | note on `0x9n`, note off `0x8n`; controller 123 (MIDI-85). A key is a MIDI key number or a name, `"C4"` being key 60 (MIDI's middle C) and `"A4"` key 69. `velocity` exists only where the device acts on it (`V` is `never` elsewhere): on synth7 (the operators' velocity sensitivity), synth80 (INITIAL BRILLIANCE and LEVEL) and the vocoder's carrier; synth106, synth60, synthd, the synth53 kinds and synth8 take none (S106-3, SD-3, S53-4, S8-3), and the host sends 64. `length` is in milliseconds, default 250, at most `MOST_NOTE_LENGTH_MS` |
| `Bend` | `bend(amount, { at })`, `bendRange(semitones, cents)` | pitch bend `0xEn`, `amount` −1 to 1 of the range, 0 at rest (the 14-bit number 8,192, MIDI-91; the number itself is under `raw`); registered parameter number 0 (MIDI-90) |
| `Programs<Address>` | `program(address, { at })` | bank select where the family has it, then program change (MIDI-64), by the device's own address (3.5.4) |
| `Hears` | `input(from, level, { at })`, `take(channels, { at })` | controller 20 + `from`, 0 to 127 (EFX-3); controller 24, the lower channels whose direct sound it takes, `[]` making it a send (EFX-4) |

Velocity is the one place the review found the devices most unlike: it means initial brilliance and level on synth80, operator output by sensitivity on synth7, two accent bands on synth303 and synth808, and nothing on synth106. So synth303 and synth808 have `accent: boolean` and no velocity anywhere, and version 3's first draft's default velocity of 100, which was exactly their accent threshold (S303-3, S808-4) and accented every plain note, is gone.

#### 3.5.7 Each device's own surface

Each device below has the shared core and the capabilities of 3.5.6, and these words of its own. Every one cites the family clause it rests on; a member marked **gap** needs the work of 3.5.13 first.

**synth6581 and synth8580: `synth6581`.** A whole synthesizer in 25 registers, written once a video frame or more, with three voices, a multimode filter whose character differs between the chips, and the players' tricks between frames. Its surface is the chip's own vocabulary, which DEC-7904 item 9 allows by amending S6581-52: named bit fields, and frequency in hertz on the chip's clock. Note-to-register helpers (`pitch(key)`, `hardRestart()`) are a player's, not the chip's, and stay in the author's code.

| Member | Sends |
|---|---|
| `clock`, `clockHz` | the start option `clock`: `"pal"`, 985,248 Hz, or `"ntsc"`, 1,022,727 Hz (S6581-39); default `"pal"`. The same registers sound higher on the NTSC clock (S6581-28) |
| `poke(address, value, { at })`, `poke([[address, value], …], { at })` | the chip's own map, addresses 0x00 to 0x18 (0xD400 to 0xD418 where the chip sat in its home computer), mapped by the host to ASID register writes; a list keeps its order, which the test-bit and hard-restart tricks need |
| `set(name, value)`, `watch(name)` | by the page rules' register names (`page-rules.md` appendix A.1, the server's named fields), including the `_second` control writes of S6581-11 |
| `voice[1]` to `voice[3]` | the chip's voices, numbered as the chip's documents and every tracker number them: `frequency(hertz)`, written as hertz × 16,777,216 ÷ `clockHz` (440 Hz on PAL is 7,492); `pulseWidth(0 to 4,095)`; `waveform({ triangle, sawtooth, pulse, noise })`, several at once for the combined waveforms; `gate(open)`; `sync(on)` and `ring(on)`, with the voice before it; `test(on)`, the test bit; `envelope({ attack, decay, sustain, release })`, the chip's 4-bit indices; `filtered(on)`, this voice's routing bit. Each a register write, `{ at }` on every one |
| `filter` | `cutoff(0 to 2,047)`, `resonance(0 to 15)`, `mode({ low, band, high, voice3Off })` |
| `volume(0 to 15, { at })` | the low four bits of address 0x18. Written at a sample rate with `at`, it plays samples through the volume register, the digi of the chip's own music (DEC-7904 item 5; rule 2.3.1); an 8 kHz digi is about 133 commands a tick of the 512 |
| `raw.write(registers)` | ASID's register data by register identifier, 0 to `REGISTER_IDS` − 1 (S6581-10, S6581-11), so an ASID stream plays as it is; the chip takes no MIDI, so this is its whole `raw` |

Several of these share one register (a voice's waveform, gate, sync, ring and test bits are its control register; the routing bits share address 0x17 with the resonance, and the filter mode shares 0x18 with the volume), so each member writes its register keeping the bits the other members last wrote there, from the model's own copy of the registers. ASID's other commands are left out, each for its family document's reason (S6581-18 to S6581-24). A tune at 50 frames a second is a clock with `period: 20`, each frame's writes at its step's `at` (example a18); the broadcast's own limit of 20 register messages a 20-millisecond block (S6581-42) is unchanged and does not apply to a script's local chip.

**synth7: `synth7`.** Six operators in 32 algorithms, velocity-sensitive operators, after touch, breath and foot as performance routes, live editing, and named voices in 32-voice banks.

| Member | Sends |
|---|---|
| `part(1)` to `part(16)` | each a whole synth7 sharing the sixteen notes (S7-1, S7-3); the device itself acts as part 1, so a one-part page never writes `part` |
| `set`, `watch`, `describe` on a part | the voice and function parameters by name (appendix A.2), sent as synth7's own parameter change (S7-43) |
| `operator(1 to 6)` | one operator's 21 settings without the `op<k>_` prefix: `synth7.operator(2).set({ output_level: 88, velocity_sensitivity: 6 })` |
| `functions` | the fourteen function parameters (S7-33): `mono_poly` (`"poly"`, `"mono"`), portamento (`portamento_mode`: `"retain_or_fingered"`, `"follow_or_full_time"`, S7-27), the wheel, foot, breath and after touch ranges and assignments; the coded voice parameters are set by name too (`left_curve: "minus_exponential"`, `oscillator_mode: "fixed"`, `lfo_wave: "sample_and_hold"`, S7-31) |
| `operators([on × 6])` | the operator switch, voice parameter 155 (S7-30) |
| `afterTouch(amount, { at })` | channel pressure `0xDn`, 0 to 127, acting through AFTER TOUCH RANGE and ASSIGN (S7-22); **gap M1** |
| `breath(amount)`, `foot(amount)`, `modulation(amount)` | controllers 2, 4 and 1 (S7-10) |
| `program({ memory, number })` | program change, internal 1 to 32 or cartridge 1 to 32 (S7-50) |
| `voiceName` | the present voice's ten characters (S7-32) |
| `bank(bytes)` | a 32-voice dump the page built or fetched, its 4,104 bytes from `0xF0` to `0xF7` as a file holds it (S7-41), as the bank its programs choose among (DEC-7904 item 13); **gap M7** |

**synth106 and synth60: `synth106`, `synth60`.** One slider a function, the sub-oscillator and four-position high-pass filter, the chorus, synth60's arpeggiator, synth106's addresses A-11 to B-88, and no velocity. The two kinds have different setting types: `chorus: "both"`, `pwm: "envelope"` and `sub_switch` exist only on synth60 (appendix A.3, A.4), and the type says so. Switches are set by name (S106-24's value bands are the host's concern, not the author's).

| Member | Sends |
|---|---|
| `hold(down, { at })` | controller 64, synth106's own name for it (S106-9) |
| `modulation(amount)` | controller 1 (S106-8) |
| `program("A-11")` to `program("B-88")` | program change by synth106's own names (S106-11); synth60's patches are A-11 to A-78 |
| `portamento(time or false)` (synth106) | synth106's portamento (DEC-7904 item 11): `time` in milliseconds an octave, 0 to 3,000, sent by the instrument's own curve, S106-41 (T = 3 s × (v ÷ 127)² an octave, so v is the setting's greatest value × √(time ÷ 3,000)); `false` turns it off; a time outside 0 to 3,000 is a `RangeError` naming `FIELD_RANGE` and S106-41 (the browser's branch `audit-fixes`, commit d45f4e0f; TODO-8025 item 3); **gap M5** |
| `arpeggio({ mode: "up" | "down" | "up_and_down", range: 1 to 3, clock } or false)` (synth60), the modes being the names of the instrument's `arpeggio_mode` setting (TODO-8025 item 4) | synth60's arpeggiator and its hold, built in the instrument following the page's clock (DEC-7904 item 11); **gap M5** |

**synthd: `synthd`.** Three oscillators into the ladder filter, oscillator 3 as a modulation source, the output fed back for growl, lowest-note priority with single triggering, and glide.

| Member | Sends |
|---|---|
| `set` | a 14-bit knob from one value, 0 to 16,383, as its coarse and fine pair in the right order (SD-18); a WAVEFORM selector by its position's name (`oscillator_3_waveform: "reverse_sawtooth"`), sent as the lowest value of its band (SD-20 item 5), and a RANGE footage by name (`oscillator_1_range_octave: "feet_16"`, its LO/HI switch apart, SD-20 items 1 to 3) |
| `glide(rate or false, { at })` | the GLIDE switch (controller 65) and the GLIDE knob (controllers 5 and 37) together (SD-16, SD-17); a rate of 0 is a `RangeError`, since a glide switched on at rate 0 does not glide (SD-21) |
| `modulation(amount)` | the modulation wheel, controllers 1 and 33 (SD-9) |

**synth53, synth52 and synth51: `synth53`.** Poly-Mod, the tearing sync lead, unison, the revisions' different chips, and programs addressed as the panel addresses them.

| Member | Sends |
|---|---|
| `revision` | 3, 2 or 1, read only; `describe` says where two revisions sound alike (synth51 and synth52 are one model today, `synthesizers.md`) |
| `set` | the parameter-number sequence, four control changes (S53-22, S53-23); `filter_keyboard_track` (`"off"`, `"half"`, `"full"`) and `retrigger_and_unison` (`"low_note"`, `"low_note_retrigger"`, `"last_note"`, `"last_note_retrigger"`) by name |
| `polyMod` | the Poly-Mod section as named settings: `set({ filter_envelope, oscillator_b, to_frequency_a, to_pulse_width_a, to_filter })`, over the fields `poly_mod_filt_env_amount`, `poly_mod_osc_b_amount`, `poly_mod_freq_a`, `poly_mod_pw` and `poly_mod_filter` (appendix A.6) |
| `unison({ on, voices, detune }, { at })` | the unison fields (S53-42) |
| `program({ group, bank, program })` | bank select on controller 32 (S53-13), then program change, as the panel's group, bank and program address it |
| `modulation(amount)` | controller 1 (S53-9) |

The synth53 family takes no pressure: the revisions modelled had none (`synth53-synth52-synth51.md` section 13.1).

**synth8: `synth8`.** Two oscillators a voice with cross modulation and sync, whole, dual and split modes switched live, four assign modes a half, portamento, and the arpeggiator. The panel's UPPER ONLY position of the portamento switch has no MIDI message in the engine (`synth8::interface::PORTAMENTO_SWITCH`, controller 118, reads on at 64 and above), so a script has off and on alone (TODO-8025 item 2).

| Member | Sends |
|---|---|
| `upper`, `lower` | the two halves (MIDI channels 1 and 2, S8-2), each with its own settings, `Keys`, `Bend`, `Programs` and `assign("poly-1" | "poly-2" | "solo" | "unison")` (S8-19), which sets the field `assign_mode` to the position of that name (`"poly_1"`, `"poly_2"`, `"solo"`, `"unison"`); the selectors are set by name too (`vco2_waveform: "noise"`, `vco1_range: "feet_4"`, `vco_modulator: "both"`, `vcf_slope: "24_db"`, `vca_lfo_mod: 2`), each sent at its canonical value (S8-21 items 4 and 5), and `vco2_range` in semitones above 16′, 0 to 36 (S8-30) |
| `keyMode(mode, { split, at })` | whole, dual or split, live: the setting `key_mode` by that name, controller 111 at its canonical value, and `split_point` (S8-18); **gap M5** |
| `portamento({ rate, mode: "off" | "on" })` | controllers 118 (0 for off, 127 for on) and 5 (S8-15); `"upper"` is a `TypeError` until the engine gains a message for UPPER ONLY (the browser's branch `audit-fixes`, commit d45f4e0f) |
| `balance(amount)` | controller 8 (S8-10) |
| `arpeggio({ mode, range, clock } or false)` | synth8's arpeggiator, following the page's clock (DEC-7904 item 11): the settings `arpeggio_mode` (`"up"`, `"down"`, `"up_and_down"`, `"random"`), `arpeggio_range` (`"1"` to `"4"` octaves, or the number) and `arpeggio_clock` by name, each sent at its canonical value (S8-32); **gap M5** |

Start options `keyMode` and `split` stay, carried by the local start as the OBJECT's tag 7 carries them.

**synth80: `synth80`.** Per-key pressure moving each note's brilliance, level and vibrato, the ribbon, two complete tones a voice, the ring modulator, 22 preset tones, and SUSTAIN I and II.

| Member | Sends |
|---|---|
| `afterTouch(key, amount, { at })` | polyphonic key pressure `0xAn` (S80-5): that key's pressure, 0 to 127, through the AFTER levers; **gap M1** |
| `afterTouch(amount, { at })` | channel pressure `0xDn` (S80-6), every held key; **gap M1** |
| `ribbon(movement, { at })` | the ribbon, the finger's movement from where it first touched, −1 to 1 of the ribbon's length, 0 at rest: the whole length rightwards an octave up, leftwards down towards a sub-audio pitch, linear in frequency (the CS-80 owner's manual, page 14, item [19]), with its behaviour under SUSTAIN I and II (S80-48, restored beside the bend by DEC-7904 item 2); **gap M5** |
| `tones[0]`, `tones[1]` | the two tone channels, each its 26 settings without the `channel_n_` prefix and `preset(name, { at })` from the 22 (S80-42) |
| `sustain("I" or "II")` | the SUSTAIN mode (S80-32) |
| `glide("portamento" or "glissando" or "off", speed)` | `glide_mode` by that name, sent as the lowest value of its band (S80-27), and `glide_speed`; FEET I and II and SUB OSCILLATOR FUNCTION are set by name too (`feet_1: "feet_5_1_3"`, `sub_oscillator_function: "noise"`, S80-15) |
| `tune(coarse, fine)` | controllers 93 and 94 (S80-47) |
| `program({ bank: "user 1" or "user 2" or "factory", program })` | Deckard's Dream's banks (S80-35, S80-36) |
| `memory(tones, master)` | a patch built from two tones (preset names or settings) and a master section, as synth80's four memories are (S80-43) |

The start option `tones: [name, name]` fills both tones from preset tones. `bend` stays for MIDI's sake and is not the ribbon: their laws and reaches differ.

**synth303: `synth303`.** One voice whose character is in what each step of its own sequencer carries: a pitch, an accent and a slide. Successive accents push the filter higher by an amount that depends on the time between them (`tb-303/specification.md` section 7), so timing changes its timbre.

| Member | Sends |
|---|---|
| `step(key, { accent, slide, gate, at })` | the sequencer's step: a note on at velocity 127 for an accent or 64 for none (S303-3); a slide holds the gate into the next step, whose key is struck before this one is released, so the instrument glides by legato with its 22-millisecond lag (S303-13); `gate` is the share of the step the gate is held when not slid, default 0.5. The step's length comes from the `Step` passed as `at`, or `length` |
| `rest({ at })` | a step with no note: ends a held slide |
| `noteOn(key, { accent, at })`, `noteOff(key, { at })` | a key with an accent and no velocity |
| `slideSwitch(on)` | controller 65, the portamento switch (S303-14) |
| `pattern({ notes, accent, slide })` | the step sequencer's pattern in the one row form synth808 shares (DEC-7904 item 10): `notes` a row of keys or `.` for a rest, one a step separated by spaces; `accent` and `slide` rows of `x` and `.`; no cap on the step count |
| `sequence(pattern, clock, { fill, every })` | plays a pattern on a clock from its next step, sending each step with that step's `at`; a `Sequence` with `step`, `replace(pattern)` and `stop()` |

Its eight knobs are settings by name, `accent_level` being the ACCENT knob, renamed from `accent` so that it does not collide with a step's `accent` flag (DEC-7904 item 1).

**synth808: `synth808`.** Eleven struck circuits with their own knobs, switched pairs (tom or conga, rim shot or claves, clap or maracas), the closed hi-hat cutting the open, an accent with its level, and a step sequencer whose accent row accents every drum on its step. It has no keyboard, no bend and no note length: a hit sounds until its circuit dies away (S808-5), and the instrument has no bender (S808-6).

| Member | Sends |
|---|---|
| `hit(drum or drums, { accent, at })` | a note on for each drum, by name, at velocity 127 for an accent or 64 for none (S808-4); a drum of a switched pair sets its circuit's switch for the hit (S808-3); a General MIDI percussion key is also taken |
| `pattern({ bass_drum: "x...", …, accent: "x..." })` | the one row form (DEC-7904 item 10): a row a drum and the `accent` row, which accents every drum struck on its step, as synth808's own accent row does (DEC-7904 item 3); no cap on the step count |
| `sequence(pattern, clock, { fill, every })` | as on synth303; `fill` takes the last half bar of every `every`th bar |

The drums are named in snake case (DEC-7904 item 1): `bass_drum`, `snare_drum`, `low_tom`, `mid_tom`, `high_tom`, `low_conga`, `mid_conga`, `high_conga`, `rim_shot`, `claves`, `hand_clap`, `maracas`, `cowbell`, `cymbal`, `open_hi_hat`, `closed_hi_hat`, published in `nt.sound.kinds.synth808.drums`. The accent is per step on this surface and per note on the wire, as S808-4 has it, so a page can still accent one drum of a step alone, a harmless superset of the machine. Its 22 knobs are settings by name, `accent_level` being ACCENT LEVEL (S808-12), renamed from `accent` (DEC-7904 item 1).

**tapeecho: `tapeecho`.** A tape echo of several heads: head combinations, the repeat rate turned while sounding so the repeats bend in pitch, intensity past unity into self-oscillation, the spring beside it, and stopping a runaway loop.

| Member | Sends |
|---|---|
| `set("time", milliseconds)` | the pair 27 and 59 (TE-3); turning it while it plays bends the repeats as a tape's speed change does, through `inertia` |
| `heads({ 1, 2, 3, 4 })` | `head_1` to `head_4`, each head's level |
| `clear()` | drops scheduled messages; `silence()` erases the loop (controller 120, EFX-3) |

`feedback` runs to 120 per cent (TE-3); `tape_length` is settable at the start only (`settable` false).

**hallreverb: `hallreverb`.** Long smooth tails, pre-delay, damping and bass multiply, and freeze.

| Member | Sends |
|---|---|
| `freeze(on, { at })` | `decay` at 127 (HR-3), and back to the decay it had, as a verb of its own because it is a different act |

`size` is accepted and changes nothing (HR-5); its description says so (`inert`), and no page should offer it as a working knob.

**bandvocoder: `bandvocoder`.** A band vocoder: speech imposed on a chord, the band count as its character, sibilance passed through, its own ensemble carrier played from the keys, and freeze.

| Member | Sends |
|---|---|
| `modulator(from, { level, keep })` | sets the modulator's channel (`modulator`, controller 102), its input level (controller 20 + `from`) and takes it out of the mix unless `keep` (controller 24), at once: the three that had to agree in version 3's first draft |
| `carrier("own" or a channel)` | `carrier`, controller 103 |
| `set("bands", 8 | 12 | 16 | 20 | 24 | 32)` | the band count, a selector whose six positions are named by the counts it has, set by that name (`"20"`) or by the count as a number (`20`), as a position named by a number is (3.5.4); any other number, 0 to 5 included, is refused (`FIELD_RANGE`). The host sends each as the first value of its range of controller 104 (BV-3: 0, 22, 43, 64, 85, 106); `describe("bands")` gives the six names as its `positions` and `"20"` as its start, and `watch("bands")` reads the place of the count, 0 for 8 bands to 5 for 32 (appendix A.13 of `page-rules.md`) |
| `set("waveform", "sawtooth" | "pulse")` | the own carrier's waveform, controller 112, sent as the first value of its range, 0 or 64 (BV-3); `watch("waveform")` reads 0 for the sawtooth and 1 for the pulse |
| `hold(down)` | controller 64, its carrier's sustain (BV-2) |
| `freeze(on)` | `release` at 127, the bands' levels held (BV-3, BV-5) |

Its start options `modulator` and `carrier` set the roles at the start.

**graphicequaliser: `graphicequaliser`** (DEC-8300 item 6; DEC-8301 item 2). Ten octave bands at the ISO 266 centres, 31.5 hertz to 16 kilohertz, each lifted or cut by whole decibels, each band one of the engine's own state-variable sections as Zavalishin's band-shelving filter (`graphicequaliser.md` GEQ-4). It is routed as every effect is (EFX-2 to EFX-5): placed on a channel above the one it equalises, hearing it (`input`) and taking its direct sound (`take`), it is an insert; an equaliser on channel 1 that hears and takes channel 0 equalises a stream there (example a20).

| Member | Sends |
|---|---|
| `set("band_31_5", decibels)` to `set("band_16000", decibels)` | the ten bands by their ISO 266 nominal centres in hertz (`band_31_5`, `band_63`, `band_125`, `band_250`, `band_500`, `band_1000`, `band_2000`, `band_4000`, `band_8000`, `band_16000`), each a whole number of decibels from −`EQUALISER_MOST_DECIBELS` to +`EQUALISER_MOST_DECIBELS` (−12 to +12), 0 at the start, sent on controllers 102 to 111 as 64 plus the decibels (GEQ-3); a value outside the range is a `RangeError` naming `FIELD_RANGE`. The setting's unit is decibels, so `describe("band_1000")` gives `least` −12, `greatest` 12 and `unit` `"decibels"` |
| `bands(gains, { at })` | all ten at once: an array of `EQUALISER_BANDS` (10) decibels, lowest band first, or a record of band names to decibels, the bands left out unchanged; ten settings, ten sound commands |
| `flat({ at })` | every band to 0 decibels, the equaliser passing its input unchanged (GEQ-5) |

A band's gain moves to its setting one decibel every 128-sample block (2.67 milliseconds), so a change never clicks (GEQ-3). With one band at +12 decibels the next bands' centres rise about 2.5 decibels, the ordinary overlap of a graphic equaliser's octave bands (GEQ-5). `watch("band_1000")` reads the decibels as last set (tracked). It has no keys, no bend and no programs.

#### 3.5.8 Watching what the rules read

`watch` on a channel or a device gives a `Watched`, `{ value, remove() }`. Its `value` is the signed integer the page's rules would read (RULE-27, RULE-28), refreshed by the browser before every step, the same for every callback of that step; 0 until it is first refreshed and whenever it cannot be read. A watched value is also read on demand by operation 24's read form (DEC-7894 item 8).

| Asked | Read as | Where it comes from |
|---|---|---|
| channel `"playing"`, `"handle"`, `"gain"`, `"local"` | RULE-27 | the decoder's own state of the channel: *tracked* |
| channel `"level"` | RULE-27, RULE-32 | the sound helper: *metered* |
| channel `"bands"` (DEC-8300 item 7) | the script API's own, ten values (below) | the sound helper, through the engine mixer's octave band meter: *metered* |
| a device's setting by name | RULE-28 class 4 | the decoder's tracker of every message it sent the device (RULE-30): *tracked*, exact |
| `"program"`, `"notes"`, `"bend"`, `{ value: "note" or "velocity", key }` | RULE-28 classes 0 to 3, 8 and 9 | *tracked* |
| `"envelopeStage"`, `"envelopeLevel"`, `"voices"` (on synth6581, `voice[n].watch("envelopeLevel")` and `"envelopeStage"`, and `"voices"` on the chip) | RULE-28 classes 5 to 7 (RULE-31) | *metered* |

**A channel's band levels** (`"bands"`, DEC-8300 item 7; DEC-8301 item 3). `watch("bands")` on an audio channel gives a `WatchedBands`, `{ value, remove() }`, whose `value` is a frozen array of `SPECTRUM_BANDS` (10) integers, lowest band first: the channel's level in each octave band at the ISO 266 centres the equaliser uses (31.5 hertz to 16 kilohertz), each 0 to 255 on RULE-32's scale (`min(255, peak ÷ 128)`, 128 being half of full scale), the largest magnitude over the last tick of the channel's sound through that band's filter, a fourth-order band-pass with its half-power points one octave apart. It is metered by the engine's mixer at the point `"level"` is (after the channel's gain, ramp and ducking, before the master volume and the mute), refreshed before every step with `"level"`, and every value is 0 until it is first refreshed and while nothing plays. A sine at a band's centre lights that band and leaves each neighbour at most a quarter of it. The rules cannot read it: it is the script API's value, not one of RULE-27's, carried in the watch list as a slot of its own (section 10.2, operation 24). **It is one watch against `MAX_WATCHED`**, though it carries ten values, as the ruling says: the bound counts the sound helper's metering of one channel. Its read form (operation 24) answers the ten values.

**Only metered values count against `MAX_WATCHED`** (DEC-7904 item 14), the rule table's own bound on the page's one watch list to the sound helper (RULE-33), because only they cost the sound helper anything: the list carries the rule table's metered values and the scripts' together, held to that bound whole. Tracked values are the decoder's own record of what it sent, cost the sound helper nothing, and are bounded by the script's memory, so a page can watch every one of synth808's 22 knobs. A metered value is up to one device buffer and one tick old (RULE-33); a tracked one is exact as of the messages sent, scheduled messages counting from their `at`. `remove()` frees its place; a context's end removes all of its.

#### 3.5.9 Sound files and streams

As version 2 made them (DEC-7649), with these changes: `SoundFile.sounds` entries gain `kind` and `local`; `nt.sound.stream`'s first argument is the audio channel, named `channel`; a sound file may hold synth303 and synth808 sounds (codecs 20 and 21) and the effects' local sounds (22 to 25) as well (section 12.8 item 2); and, by the owner's DEC-7746, nothing waits for the viewer's first press and a hidden tab's streams play on. Loads and every stream control count as sound commands (3.5.2).

| Member | Meaning and bounds |
|---|---|
| `nt.sound.load(name) => Promise<SoundFile>` | **Version 2.** Loads a sound file the manifest's `sounds` names, from the channel's own folder, through the fetcher (section 12.5); its records go to the decoder's receiver, rewritten into the scripts' handles (section 12.8). The promise resolves when every sound in the file is complete in the receiver. It rejects with `TypeError` for a name the manifest does not declare or that breaks section 12.2, and for a file that failed to arrive or was refused (the reason goes to the developer log only, never to the script, as for `fetch`, section 9.2); with `RangeError` naming the bound when a bound of section 10.6 would be passed (`MAX_SOUND_FILES`, `SCRIPT_SOUND_HANDLES`, `MAX_LOADED_SOUND_SECONDS`, `MAX_SOUND_LOADS_IN_FLIGHT`, `MAX_SOUND_LOADS_PER_SECOND`); and with `AbortError` when the context ends first. A second load of a name this context holds returns the same `SoundFile`; a load after `release()` loads again. |
| `SoundFile` | **Version 2.** A frozen object. `name`, the file's name. `sounds`, a frozen array, in file order, of `{ handle, label, duration, kind, local }` for every sound the file holds that a script may play (stored sampled sounds, synthesizer event sounds, local instruments and effects; a bank is not listed, because it is never played by itself): `handle` the int to give an `AudioChannel`'s `play`, `label` the sound's label (unique in its file), `duration` its length in whole milliseconds, 0 for a local sound, which plays until stopped; **version 3:** `kind`, `"opus"` for a sampled sound and otherwise the synthesizer's or effect's kind (3.5.6), from its OBJECT's codec and variant; and `local`, whether it is a local sound, which `play` starts and answers with its device. `handle(label) => int or undefined`. `release()` stops every one of its sounds that is playing, frees its handles and its share of `MAX_LOADED_SOUND_SECONDS`, and makes its handles stale; it is also done for every load of a context when the context ends. |
| `nt.sound.stream(channel, name, { from = 0, gain = MAX_GAIN, paused = false, playbackRate = 1 }) => SoundStream` | **Version 2;** `playbackRate` by DEC-8300 item 5, as the member below, so that a stream opened at a speed plays its first lead at it. Needs the manifest's `stream: true` (otherwise `TypeError`). Opens the stream file `name` (section 12.2's form, `TypeError` otherwise) of the channel's folder and plays it on audio channel `channel` from `from` milliseconds, unless `paused`. At most `MAX_STREAMS` streams a container are open at once (`RangeError MAX_STREAMS`). In a page context the stream belongs to the page and ends with it; in the channel context it lasts across pages until the tab leaves the channel, so that a radio or a player can play on while the viewer reads. |
| `SoundStream` | **Version 2,** with DEC-8300's two members: an `EventTarget` with `name`, `label`, `duration`, `currentTime`, `paused`, `ended`, `buffered`, `gain`, **`playbackRate`**; `play()`, `pause()`, `seek(milliseconds)`, `stop()`, **`peaks(from, to, count)`**; the events `loadedmetadata`, `playing`, `waiting`, `pause`, `seeked`, `timeupdate` (every `STREAM_REPORT_TICKS` ticks while playing), **`ratechange`**, **`progress`**, `ended` and `error`, HTMLMediaElement's names where the meaning is the same (departure D28). After `stop()` or an `error`, `play`, `pause`, `seek` and setting `playbackRate` throw `InvalidStateError`; `peaks` still answers what was decoded. |
| `SoundStream.playbackRate` | **DEC-8300 item 5; DEC-8301 item 1.** The speed the stream plays at, **its pitch kept**: a number from `MIN_STREAM_RATE` ÷ `STREAM_RATE_UNIT` (0.5) to `MAX_STREAM_RATE` ÷ `STREAM_RATE_UNIT` (2.0), 1 at the open unless the open's `playbackRate` gives another. It is held and carried as a whole number of hundredths, so that no fraction crosses the host boundary: a value set is rounded to the nearest hundredth and reads back so (`1.234` reads `1.23`); a value outside the bounds after rounding is a `RangeError` naming `MIN_STREAM_RATE` or `MAX_STREAM_RATE`, and a value that is not a finite number a `TypeError`. A change is operation 39's rate (one sound command) and fires `ratechange` at the next step. **The pitch is kept** by the engine's time stretcher, a waveform-similarity overlap-add of the project's own (`neoteletext-audio-mix`; DEC-8301 item 1.5), run in the decoder on the decoded samples before they go to the sound helper; at exactly 1 it passes the samples bit for bit. HTMLMediaElement's `preservesPitch` is not offered: the pitch is always kept. **When it takes effect:** the samples already handed to the sound helper play at the rate they were made at, so a change is heard within the stream's lead, at most `STREAM_LEAD_MAX_MS` of played time. **Time stays the stream's own:** `currentTime`, `duration`, `buffered`, `seek` and every event's position are milliseconds of the file at every rate; `timeupdate` still comes every `STREAM_REPORT_TICKS` of the page's ticks, so at 2.0 `currentTime` advances 200 milliseconds between two of them. **The feeder** (section 12.8) holds its lead in played time, so at a rate r it decodes and fetches r times as fast; its byte buffer (`STREAM_BUFFER_BYTES`) is unchanged and so holds 1 ÷ r of the seconds; a stream whose bytes do not arrive fast enough for its rate is `waiting` and plays on when they come, as at any rate. A pause, a seek and a stall keep the rate. |
| `SoundStream.peaks(from, to, count) => Int16Array` | **DEC-8300 item 7; DEC-8301 item 4.** The loudness of what the decoder has decoded of the stream, for a waveform drawn as it plays: `count` values, 1 to `MAX_STREAM_PEAKS` (4,096), for the span from `from` to `to` milliseconds of the stream, whole numbers with 0 ≤ `from` < `to` ≤ `duration` (a `RangeError` naming `MAX_STREAM_PEAKS` or the span otherwise, and an `InvalidStateError` before `loadedmetadata`). Each value is the highest decoded peak within its equal share of the span, 0 to 255 on RULE-32's scale (`min(255, peak ÷ 128)`), or −1 where nothing of that share has been decoded. The decoder takes each span of `STREAM_PEAK_MS` (40 milliseconds) of decoded sound, before any time stretching, as one peak, or for a stream longer than `STREAM_PEAK_SPANS` (16,384) spans of that, the least whole number of the engine's 20-millisecond frames that keeps it within them; the peaks come to the script host with the stream's reports, at most `STREAM_PEAKS_PER_REPORT` spans a report (event 26), the last spans' with the report of the stream's end, and the prelude keeps them for the stream's life in the script's own memory, at most `STREAM_PEAK_SPANS` of them, bounded by the WebAssembly memory as every value a script holds (one stream a context, `MAX_STREAMS`). A share narrower than a span reads its span's peak. The call is answered from what the prelude holds, at once, with no host operation. A seek starts decoding from its place, so the peaks fill in where the stream has played and where its lead has reached. |
| `progress` event | **DEC-8300 item 7.** New peaks arrived (event 26), at most once every `STREAM_REPORT_TICKS`: a waveform redraws then. HTMLMediaElement's name for data arriving. |
| Rules for streams | **A hidden tab** plays its streams on, as a radio or a podcast player in a web browser does (DEC-7746 item 2, which answers DEC-7649 choice (c) and section 18 question 11). **A context's end:** every stream of the context stops and every load of the context is released. **A network stall:** while the decoder has no blocks for the stream it is `waiting`, and it plays on from where it stalled when they come (section 12.8). |

#### 3.5.10 Events on `nt.sound`

| Event | Fields | When |
|---|---|---|
| `cue` | `{ channel, cue }` | a cue point of a playing sound was heard (RULE-109) |
| `ended` | `{ channel }` | what played on the channel ended by itself |
| `refused` | `{ channel, device, reason }` | `"start"`: the instrument process refused a device's start (`MOST_EFFECT_BYTES` for an effect, or a clockless port's capacity), which is then no longer `live`; `"queue"`: the sound helper dropped scheduled messages past `MOST_SCHEDULED_BYTES`; `"budget"`: the trusted core dropped commands past `SOUND_COMMAND_BUDGET` (event 25) |
| `degraded` | `{ channel, device, step }` | the render budget's ladder acted on this view (DEC-7888, 3.5.2): `step` `"voices"` (the most voices of its costliest device halved), `"ahead"` (its devices rendered one 128-sample step ahead, 2.67 milliseconds later), `"stopped"` (its newest device stopped, which is then no longer `live`), or `"restored"` (back to full after a second under budget) (event 25) |

Version 3's first draft had an `allowed` event; it is withdrawn with the first-press rule (DEC-7746 item 1). A device's `live` reflects what the script itself did, a refused start and the ladder's stop; a device ended another way by the decoder (another rule's play on its channel, for example) is found not live at the next call, and a message sent to it meanwhile is dropped (DEC-7894 items 3 and 11).

#### 3.5.11 A page rendered offline by the page runner

Outside the browser's window, a page is rendered by the browser's page runner, `neoteletext-script-run` (section 16; DEC-7891 version 2): the same script host, decoder, mixer and instruments, run from a channel folder or a channel's address, with no window and no sound card, saving everything the page plays to an audio file, faster than real time and identically every run. There is no separate sound tool and no second form of this API: a page is the score, and the same page plays in the browser and renders to a file. What differs for a page rendered so:
- **No viewer.** Input comes from the runner's keys (`--keys`) or input file (`--input`), the tab is never hidden, and nothing is shown unless pictures are kept (section 16.1).
- **Its own clock.** *Now* is the render position of the step, the steps are stepped as fast as they render, for as long as `render`'s stopping rule says (section 16.1), and `at` becomes a sample offset in the render; nothing waits on a wall clock, so a scheduled sequence renders exactly as it would play.
- **A budget only where a device has one.** The render budget of DEC-7888 (3.5.2) bounds an audio thread that must keep up with a sound card; the runner has none, renders every device at its full polyphony, and never degrades. What still binds is what binds the devices themselves: a family's polyphony, synth6581's three voices, `MOST_EFFECT_BYTES`. The script's own time and memory bounds (section 3.2) and `SOUND_COMMAND_BUDGET` are the script host's and apply as in the browser, so a page that renders is a page that plays.

#### 3.5.12 The examples

Each is a file of `api/examples/`, a module of its own, type-checked by the commit gate against `nt-audio.d.ts` and the generated `nt-common.d.ts` (section 3.11). A label looked up may be missing, and a played sound is narrowed by its `kind` before its own members are used, as TypeScript requires.

| File | Shows |
|---|---|
| `a01-synth6581.audio.ts` | synth6581 by its voices: a 440 Hz sawtooth on voice 1 gated by Space, its envelope level watched |
| `a02-synth7.audio.ts` | synth7 from a loaded bank: two parts, a voice by its memory number, an operator brightened by name, after touch |
| `a03-synth106.audio.ts` | synth106 and synth60: the filter swept by its name, the chorus by its position, no velocity, synth60's own positions on its own type |
| `a04-synthd.audio.ts` | synthd played legato with glide that glides (switch and knob together), the bend at two octaves |
| `a05-synth53.audio.ts` | a synth53 program by group, bank and program; Poly-Mod by name |
| `a06-synth8.audio.ts` | synth8 split, its lower half's filter set through `lower`, not a MIDI channel |
| `a07-synth80.audio.ts` | synth80 from two preset tones, a chord, a setting watched by name |
| `a08-synth303.audio.ts` | a sixteen-step line on a clock at 125 beats a minute, accents and slides only where marked |
| `a09-synth808.audio.ts` | drums by name on a clock at 118, accents, BD DECAY by its name |
| `a10-tapeecho.audio.ts` | the tape echo on synth7, a dotted eighth from the clock, the heads, the spring |
| `a11-hallreverb.audio.ts` | the hall as an insert on a loaded sound, freeze |
| `a12-bandvocoder.audio.ts` | the vocoder with a stream as modulator in one call, its own carrier from the keys |
| `a13-chain-and-mixer.audio.ts` | a chain by numbering, ducking, a metered level, two devices on one channel |
| `a14-sound-files-and-streams.audio.ts` | a jingle from a loaded file, then a stream from the clock's place |
| `a15-synth303-pattern.audio.ts` | synth303's own pattern: notes, accent and slide rows, a fill, the cutoff turned by hand over it |
| `a16-synth808-accent-row.audio.ts` | synth808's pattern with its accent row and a fill every fourth bar |
| `a17-synth80-after-touch-and-ribbon.audio.ts` | synth80's per-key after touch swelling the top note, then the ribbon's fall |
| `a18-synth6581-50-frames.audio.ts` | a synth6581 tune at exactly 50 frames a second on the PAL clock, a pulse-width sweep every frame, the player's hard restart in the author's code |
| `a19-synth7-bank.audio.ts` | a synth7 32-voice bank the page fetched, sent with `bank`, its voice names listed, then a voice edited by operator |
| `a20-graphicequaliser.audio.ts` | the graphic equaliser as an insert on a stream: channel 1 hears and takes channel 0, a bass lift and a voice preset by `bands`, then `flat` (DEC-8300 item 6) |
| `a21-speed-spectrum-peaks.audio.ts` | a stream's speed from the keys within `nt.sound.limits`, its ten band levels watched and drawn as bars, and its decoded peaks read for a waveform at each `progress` (DEC-8300 items 5 and 7) |

#### 3.5.13 What version 3's sound needs that does not exist yet

**The first draft's gaps, N1 to N7.** Each is a work package of TODO-7831. On 6 December 2026 the engine built its part of N1 to N4 and N6 on its branch `audio-api-engine`, and the browser's build (`audio-api-v3`) built the rest of N1 to N6; the devices' core, which lived in ttxaudio for a day (DEC-7891 version 2), is the engine's again (DEC-7940).

| # | What was lacking | State | Needed for |
|---|---|---|---|
| N1 | **A local sound of the synth6581 family** (REQ-7837) | Built in the engine (commits bd2d2ffe, 9f1a4dfd) and in the browser's build (TODO-7831 step 4) | `synth6581` |
| N2 | **System exclusive to a local sound** (REQ-7838) | Built in the engine (71d73722): `Local::system_exclusive` and `watch::accepts`; the browser's `LocalSystemExclusive` (RULE-63) built (TODO-7831 step 2) | `raw.systemExclusive`, patches of synth7 and the synth106 and synth53 families, synth6581's register writes |
| N3 | **The local start with setup, key mode, split, fade and ducking** (REQ-7858) | Built in the engine (0e9d4051, `inline::patch_messages`) and the browser's decoder | start options |
| N4 | **An effect's settings by name** (REQ-7842) | Built in the engine (3cf91858, `effects::interface::set_messages`) and used by the browser's script host | effects' `set` |
| N5 | **Tracked values of a script's local sounds** | Built in the browser's decoder (TODO-7831 step 4) | 3.5.8 |
| N6 | **The kind of a loaded sound** (REQ-7843) | Built in the engine (26bf176a) and the browser's SOUND_LOADED | `SoundFile.sounds[i].kind`, `play`'s device |
| N7 | **The effects and the two newest families in the browser's build** | Built on the browser's branch `audio-api-v3`; TODO-7155, TODO-7785 and TODO-7796 keep their remaining work | `synth808`, every effect |

**The model's gaps, M1 to M9** (DEC-7904; the review's build plan, steps 2 to 4). The specification is written to the model now; each member that needs one says so in 3.5.7.

| # | What is lacking | Where | Needed for |
|---|---|---|---|
| M1 | **Pressure end to end.** RULE-21, operation 33, the browser's `MIDI_STATUS_KINDS` and the core's `midi::state::rule_message` take only five statuses; key pressure `0xAn` and channel pressure `0xDn` are added at all four (DEC-7904 item 8; RULE-21 amended on 6 December 2026). The instruments already act on both (S80-5, S80-6, S7-22) | the devices' core and the engine's record reader, the browser's protocol and script host | `afterTouch` on synth80 and synth7 |
| M2 | **The time offset.** Local messages carry an offset in tenths of a millisecond; the sound helper anchors each step's batch to its own audio time and places each message at its offset inside its 128-sample pull; the queue is bounded in bytes (`MOST_SCHEDULED_BYTES`, replacing `MAX_QUEUED_MIDI`); the cost of a time-ordered queue on the real-time path is measured on oldvga before the horizon is fixed. *Filled on 12 December 2026 under DEC-7854, by DEC-7974 (decided under DEC-7854) and TODO-7831 version 8, on the engine's branch `audio-gaps`, built and tested once by the integrator:* a message is placed at its sample: the instruments crate's `placed` module gives `AT_UNITS_PER_SECOND` and `MOST_AT` (10,000 each, `at` in tenths of a millisecond up to the one-second horizon), `samples_of_at` and `place`, which renders a pull in segments up to each message's sample and gives the message between them, and `Local::render_placed` and `render_effect_placed` use it; the browser's sound helper keeps its own schedule and anchor (DEC-7974 item 1) | the engine's local message, the browser's protocol, decoder and sound helper | `at` everywhere, the clock |
| M3 | **Settings and descriptions from one table.** The engine's tested `set_field` (`tests/rules_support.rs`) promoted into the devices' core without allocation; every setting's start value, settable, inert, group, priority, unit and law published; the model's JavaScript, `nt.sound.kinds` and `nt-audio.d.ts` generated from the same tables (TODO-7908). *Filled on 12 December 2026 under DEC-7854, by DEC-7974 (decided under DEC-7854) and TODO-7831 version 8, on the engine's branch `audio-gaps`, built and tested once by the integrator:* an inert setting says why: `PatchField::inert` holds the family document's words for why the setting changes nothing (the hall reverb's `size`: "accepted and changes nothing: the size is fixed at 0.80", HR-5), which `describe` reports in place of a yes or no; and a watch slot names its device (`WatchSlot::device`, 0 the channel's own), so the table's slots and the scripts' meter each device (DEC-7974 items 2 and 3). *The generated declarations, 13 December 2026 (TODO-7908):* the browser's prelude writes `nt.sound.kinds` from the engine's `watch::settings`, and its script library exports the same tables to `api/schemas/nt-audio.tables.json`, from which this repository generates `api/generated/nt-audio-settings.d.ts` and `api/generated/nt-audio-kinds.json` (3.5.14 item 5); the commit gate fails while either differs from the tables | the engine's devices, then the browser's prelude and this repository | `set` on instruments, `describe`, the generated declarations |
| M4 | **Packers both ways and synth80's preset tones** through the instruments' `interface` feature | the engine's devices, the browser's script host (operations 26 and 27, operation 23 form 4) | `nt.sound.patch`, `patch(settings)`, `tones[n].preset` |
| M5 | **The devices' missing controls:** synth80's ribbon as its own controller (S80-48); synth8's key mode as a live message; synth60's and synth8's arpeggiators following a clock; synth106's portamento (DEC-7904 items 2 and 11). Each family document defines its message when it is built; on 6 December 2026 they did (`synth80.md` S80-48; `synth8.md` S8-18, S8-32 and S8-33; `synth106-synth60.md` S106-41 and S106-42; DEC-7910), and what remains of the gap is these calls | the engine's instruments and their family documents | `ribbon`, `keyMode`, `arpeggio`, `portamento` |
| M6 | **The render budget and several devices a channel** (DEC-7888, DEC-7904 items 6 and 7): the sound helper's measured budget and ladder, requests sent before waiting, a "most voices" setting in each polyphonic family, the clockless port's capacity in `ReceiverLimits`, the charge table replacing `MOST_LOCAL_SOUNDS`, and several devices summed into one channel's strip. *Filled on 12 December 2026 under DEC-7854, by DEC-7974 (decided under DEC-7854) and TODO-7831 version 8, on the engine's branch `audio-gaps`, built and tested once by the integrator:* several devices share a channel by device number in the engine's own receiver: device 0 is the channel's own, and further devices numbered from 1 are started, replaced and ended by number (`Receiver::start_device`, `end_device`, `devices`), belong to the open page, count toward a clockless port's capacity, and are held in a table the port lends sized from its memory, published as `ReceiverLimits::local_devices` (DEC-7974 item 4) | the engine's devices, receiver and mixer, the browser's sound helper | 3.5.2 |
| M7 | **Messages up to the family's largest.** Each message bounded by the largest its family's interface defines (`MOST_MESSAGE_BYTES`), through the same fuzzed reader, counted in bytes; synth7 takes a 32-voice dump given to a local sound as the bank its programs choose among (S7-37 to be amended; DEC-7904 item 13) | the engine's devices, the browser's protocol and instrument link | `synth7.bank` |
| M8 | **The other measured bounds** (DEC-7904 item 14): `MOST_EFFECT_BYTES` enforced in the instrument process as a sum of each effect's storage (the browser's build enforces it at an effect's making); the two-minute caps dropped; Opus streams and held samples sized from the machine's memory. *Filled on 12 December 2026 under DEC-7854, by DEC-7974 (decided under DEC-7854) and TODO-7831 version 8, on the engine's branch `audio-gaps`, built and tested once by the integrator:* limits are sized from memory: Opus decoders beyond the receiver's own two (`MIN_OPUS_DECODERS`) are lent by the port, sized from its memory and published as `ReceiverLimits::opus_decoders`; effect memory is admitted as a sum against `most_effect_bytes(memory)` (`EffectMemory`); a stored sound is bounded by the receiver's store, its blocks to 65,535 (`u16::MAX`), the two-minute and 960,000-byte caps dropped (`midi-architecture.md` MIDI-40, MIDI-41, MIDI-104). The held samples (`MAX_HELD_SAMPLES`, `MAX_TOTAL_HELD_SAMPLES`, `MAX_SOUND_SAMPLES`) are the browser's to size (DEC-7974 items 5 to 7) | the engine, the browser | section 10.6 |
| M9 | **No press, and hidden tabs that sound** (DEC-7746 items 1 and 2): the first-press rule and the hidden-tab pause removed | the browser (TODO-7757) | 3.5.2, 3.5.9 |

#### 3.5.14 Where the sound sections meet the picture sections

Version 3 also carries DEC-7699 item 10's graphics functions (TODO-7705) and the picture APIs of DEC-7732 (REQ-7784), written in their own sections by their own work. They meet the sound in these places, and nowhere else:
1. **One version number,** 3, in `api` and `nt.version`, and one rule for what the host does with a manifest naming 1 or 2: with DEC-7748 there is no old-version path, and every caller moves to 3 in the same work.
2. **The worked examples of sections 5.8, 6.4 and 7.6** use version 1's sound and are converted with the picture sections to the model: `nt.sound.channels[0].start("synth7")` with `note("C2", { length: 500 })` for 5.8; `nt.sound.channels[0].play(1)`; `nt.sound.channels[0].start("synth106")`; `nt.sound.channels[0].start("synth8")`.
3. **The host boundary:** sound takes operations 22 to 28 and event 25 (event 22 is withdrawn and not reused), beside the shared core's and below the renderers' ranges (10.2, 10.3); the fuzz targets 29 and 30 (11.4) follow version 2's.
4. **The budget report** (3.7) and the bounds table (10.6) are shared tables in which the sound rows alone are this section's.
5. **The declarations:** `api/declarations/nt-audio.d.ts` adds `sound` to the generated `nt-common.d.ts`'s `interface Nt` by declaration merging and changes no picture file. What the instruments' tables say is generated from them (gap M3, TODO-7908): the browser's script library writes the tables as `nt.sound.kinds` carries them, read from the engine's `watch::settings` by the same code that writes its prelude, to `api/schemas/nt-audio.tables.json`, naming the engine commit it read; `node api/tools/generate.mts` (through `api/tools/sound.mts`) writes from it `api/generated/nt-audio-settings.d.ts` (`SoundKind`, `SettingUnit`, and each kind's settings, preset tones and drums: `SoundSettings`, `SoundPresets`, `SoundDrums`) and `api/generated/nt-audio-kinds.json` (the data of `nt.sound.kinds`), and its `--check` fails while either differs. The device interfaces, each device's verbs, stay written by hand and use the generated types; the browser's test `sound_tables` fails while its prelude's `nt.sound.kinds` differs from the generated data or the checked-in tables differ from its engine's. The examples `api/examples/a01` to `a19` (`*.audio.ts`) are type-checked with the picture examples (section 3.11).

#### 3.5.15 The audio limits card, `nt.sound.limits` (DEC-8301 item 6)

`nt.sound.limits` is the audio API's limits card (`SoundLimits`), as each picture API has one (section 3.11): a frozen record of the bounds a page draws its controls from, each with its value and the Rust constant it is read from, in `api/limits/nt-audio.limits.json`, so that a speed control's ends, an equaliser's sliders and a spectrum's bars come from the host's figures and no page writes the numbers itself. Its entries: `audioChannels` (`AUDIO_CHANNELS`, 4), `maxGain` (`MAX_GAIN`, 100), `maxWatched` (`MAX_WATCHED`, 32), `minStreamRate` and `maxStreamRate` (`MIN_STREAM_RATE` 50 and `MAX_STREAM_RATE` 200 hundredths), `streamRateUnit` (`STREAM_RATE_UNIT`, 100), `equaliserBands` (`EQUALISER_BANDS`, 10), `equaliserMostDecibels` (`EQUALISER_MOST_DECIBELS`, 12), `spectrumBands` (`SPECTRUM_BANDS`, 10), `maxStreamPeaks` (`MAX_STREAM_PEAKS`, 4,096), `streamPeakMs` (`STREAM_PEAK_MS`, 40), `streamPeakSpans` (`STREAM_PEAK_SPANS`, 16,384) and `streamPeaksPerReport` (`STREAM_PEAKS_PER_REPORT`, 512). `node api/tools/generate.mts` writes its declaration into `api/generated/nt-audio-settings.d.ts` with the sound tables', and `--limits` reads its values again from the constants (section 10.6); the generated conformance page `5E0-declared-sound-limits` checks each against the card.

### 3.6 State shared by the two levels

`nt.shared` is a small store the host keeps for the container, reachable from both contexts. It lives as long as the channel context, is never written to disk and is never sent anywhere.

| Member | Meaning and bounds |
|---|---|
| `nt.shared.get(key)` | The value, or `undefined`. Each call returns a fresh copy. |
| `nt.shared.set(key, value)` | `key`: a string. `value`: anything `JSON.stringify` accepts; a value it does not (a function, `undefined`) is a `TypeError`. There is no count of keys and no bound of the store's own on a key or a value; a set is one host call, so its key and its value as JSON together are at most `MAX_HOST_BYTES` (262,144 bytes of UTF-8; sections 10.1 and 10.2, operation 15), and a longer set throws a `RangeError` naming that bound. The key, its value as JSON and the notice of the change to the other context are charged at their size against `MAX_HOST_STATE_BYTES`, the one bound on what the host holds for the container (64 MiB; REQ-7743 item 2; `Host::shared` in `native/script/src/host.rs`), and a set that would pass it throws a `RangeError` naming it and changes nothing. A set that replaces a value is charged only what it adds. |
| `nt.shared.delete(key)`, `nt.shared.keys()` | Delete tells the other context as a set does; `keys()` returns the keys in the order they were first set. |
| event `sharedchange` on `nt` | `{ key }`, delivered to the *other* context in the same step, after the current callback. |

Values cross as JSON text through the host, so no object is shared between realms. Durable state is the server's: a script keeps it with `fetch` and the channel's cookies.

### 3.7 The budget report

`nt.budget()` returns a plain object (`Budget`), built fresh each call from the JSON text operation 6 returns (section 10.2). Every entry is a `BudgetEntry`, `{ used, limit, unit, source }` (DEC-7732 version 5 item 2):

- `used` is a whole number in the stated `unit`: what is used now, or for a maximum or a count the most or the total so far.
- `limit` is the bound in the same unit, the value of the named constant (section 10.6) or what the other context leaves of it, or **null** when the figure has no bound of its own: timers and listeners, which are charged their size against `MAX_HOST_STATE_BYTES` and not counted (REQ-7743 item 2); `slowedSteps`, a count; `renderShare` until the sound helper has told the view its fair share; and the entries of a bound the renderer withdrew.
- `unit` is one of `"bytes"`, `"triplets"`, `"entries"`, `"codes"`, `"cells"`, `"drawings"`, `"macrographs"`, `"objects"`, `"sprites"`, `"controls"`, `"work units"`, `"per cent"`, `"seconds"`, `"ticks"`, `"steps"`, `"handles"`, `"files"`, `"streams"`, `"timers"`, `"listeners"`, `"requests"`, `"sockets"`, `"operations"` or `"failures"` (`NtBudgetUnit`).
- `source` is `{ kind, reference }`, which tells a limit of the standard from one of NeoTeletext's:

| `source.kind` | The limit is | Example `reference`, as the code writes it |
|---|---|---|
| `"standard"` | what the format itself can carry | `"EN 300 706 clause 12.3"` for the 208 triplets of 16 packets X/26; `"ANSI X3.110 clause 5.5"` for 96 definable codes |
| `"record"` | a field of a NeoTeletext record | `"ANIM-7"` for the SPRITES record's places |
| `"receiver"` | a bound of the renderer that reads the output | `"regis::limits::MAX_DRAWING_CONTENT_BYTES"`; for a withdrawn bound the reason, `"none: MAX_ANIMATED_DRAWINGS was withdrawn"` |
| `"host"` | the script host's own memory or rate bound (section 10.6) | `"MAX_HOST_STATE_BYTES"`, `"MAX_SCRIPT_BYTES"` |

An entry's name is the bound's or the standard's name in lower camel case. The report's members come in this order: the top level's entries as the first table below lists them, then the groups `sound`, `renderer` and `components`, each always present, `renderer` holding the entries of the page's renderer alone (empty before it has any). The entries, their units, limits and sources are the browser's (`native/script/src/host/budget.rs` and the renderers' `budget` functions, on the browser's branch `audit-fixes`, TODO-8025 item 5, with `slowedSteps` from branch `slowdown` and `objectStateBytes` from branch `caps-decoder`):

**At the top level** (every source of kind `"host"`):

| Entry | Unit | Limit and reference | What it measures |
|---|---|---|---|
| `scriptBytes` | bytes | `MAX_SCRIPT_BYTES` (1,048,576) | the context's script |
| `heapBytes` | bytes | `QUICKJS_HEAP_BYTES` (48 MiB) | QuickJS's heap in the container |
| `timers` | timers | null; reference `"MAX_HOST_STATE_BYTES"` | the context's timers |
| `listeners` | listeners | null; reference `"MAX_HOST_STATE_BYTES"` | the context's listeners the host is told of |
| `requests` | requests | `MAX_REQUESTS_IN_FLIGHT` and `MAX_REQUESTS_QUEUED` together (40) | requests in flight and waiting |
| `sockets` | sockets | `MAX_SOCKETS` and `MAX_EVENT_STREAMS` together (8) | WebSockets and event streams |
| `callbackPercent` | per cent | 100; reference `"CALLBACK_TIME_LIMIT"` | the share of `CALLBACK_TIME_LIMIT` the last entry that returned used, a top level included and a close's handling not; a whole percentage rounded down, so that it is no fine clock. It may pass 100, since that figure stops nothing (section 3.2 rule 1); read inside a callback it describes the one before |
| `callbackPercentMax` | per cent | 100; `"CALLBACK_TIME_LIMIT"` | the largest `callbackPercent` of the container |
| `stepPercentMax` | per cent | 100; `"STEP_TIME_BUDGET"` | the largest share of `STEP_TIME_BUDGET` a step of the container used, its callbacks, its host-run animations and its ReGIS commit together; it may pass 100, since the step budget stops only further callbacks (section 3.2 rule 2) |
| `secondPercent` | per cent | 100; `"SECOND_TIME_BUDGET"` | the share of `SECOND_TIME_BUDGET` the container's scripts used over the last `TICKS_PER_SECOND` ticks, as of the end of the last step, top levels and closes included. At 100 or more the scripts are slowed, and it may pass 100 by the length of the entry that took it there (section 3.2 rule 3) |
| `slowedSteps` | steps | null | the steps that ran nothing of the scripts' because they were slowed, counted over the script host's life and carried from one container to the next (section 3.2 rule 3; DEC-8021 item 9). The standalone runner leaves it out of the budgets it keeps, as it leaves out every timed figure |
| `batchBytes` | bytes | `MAX_BATCH_BYTES` (262,144) | the step's output so far |
| `hostBytes` | bytes | `MAX_HOST_STATE_BYTES` (67,108,864) | what the host holds for the container outside the WebAssembly memory (section 10.1 rule 7) |
| `failures` | failures | `MAX_CONSECUTIVE_FAILURES` (16) | the context's handler failures in a row (section 3.8) |

**`sound`** (kind `"host"`): `soundCommands` (operations, against `SOUND_COMMAND_BUDGET` for the step; also `nt.sound.budget`), `meteredValues` (entries, against `MAX_WATCHED`, the metered values alone, 3.5.8), `scheduledBytes` (bytes, against `MOST_SCHEDULED_BYTES`: the scheduled messages and the notes whose off is pending), `renderShare` (per cent, the view's share of the audio thread's time over the last second against its fair share of `LOCAL_RENDER_SHARE`, reference `"the sound helper's fair share, protocol::sound::RenderShare"`, null until the sound helper has told one, as in the page runner, 3.5.11). Version 3's first draft's `localSounds` is withdrawn with `MOST_LOCAL_SOUNDS` (DEC-7904 item 14), and `watchedValues` is renamed `meteredValues` because tracked values no longer count.

**`renderer`**, the page's renderer's own tables, named as its standard names them:

| Renderer | Entry | Unit | Kind and reference | Limit |
|---|---|---|---|---|
| teletext | `localEnhancementTriplets` | triplets | standard, `"EN 300 706 clause 12.3"` | `LOCAL_TRIPLETS` (208), with the G0 count of section 5.3 |
| teletext | `colourMapEntries` | entries | standard, `"EN 300 706 Table 30"` | `TELETEXT_DEFINABLE_COLOURS` (16) |
| teletext | `controls` | controls | receiver, `"neoteletext_core::controls::MAX_CONTROLS"` | `MAX_CONTROLS` (202) |
| teletext | `sprites` | sprites | record, `"ANIM-7"` | `MAX_SPRITES` (section 10.6) |
| teletext | `bitmapCellsLossy` | cells | standard, `"EN 300 706 clause 12.2"` | the 920 cells the sixel bitmap may own (section 5.11): those of its cells that could not show what was drawn |
| ReGIS | `drawings` | drawings | host, `"MOST_DRAWINGS"` | `MOST_DRAWINGS` (12,157) less the other context's drawings |
| ReGIS | `contentsBytes` | bytes | receiver, `"regis::limits::MAX_DRAWING_CONTENT_BYTES"` | 4,194,304 less the other context's |
| ReGIS | `stagedBytes` | bytes | host, `"MAX_BATCH_BYTES"` | 262,144 |
| ReGIS | `animated` | drawings | receiver, `"none: MAX_ANIMATED_DRAWINGS was withdrawn"` | null: the drawings holding animation state |
| ReGIS | `cycling` | drawings | receiver, `"none: MAX_CYCLING_OBJECTS was withdrawn"` | null: the drawings cycling |
| ReGIS | `watched` | drawings | host, `"MAX_WATCHED_PAINTINGS"` | 1,024 |
| ReGIS | `macrographBytes` | bytes | receiver, `"regis::limits::MAX_MACROGRAPH_BYTES"` | 1,048,576 less the other context's |
| ReGIS | `outputMapLocations` | entries | host, `"DEFINABLE_LOCATIONS"` | 7 |
| ReGIS | `rebuildWork` | work units | receiver, `"regis::limits::MAX_REBUILD_WORK"` | the renderer's bound; `used` is 0, the host not seeing the renderer's work |
| NAPLPS | `definableCodes` | codes | standard, `"ANSI X3.110 clause 5.5"` | `DEFINABLE_CODES` (96), shared by the page and its channel script (DEC-8009 item 4); `used` counts both contexts' macros |
| NAPLPS | `macroBytes` | bytes | host, `"MAX_REPAINT_DEFINITION_BYTES"` | 131,072, the macros, DRCS characters and textures together (section 7.6) |
| NAPLPS | `drcsCodes` | codes | standard, `"ANSI X3.110 clause 5.5"` | 96 |
| NAPLPS | `textures` | entries | receiver, `"naplps::limits::TEXTURE_MASKS"` | 4 |
| NAPLPS | `objectStateBytes` | bytes | receiver, `"naplps::limits::MAX_OBJECT_STATE_BYTES"` | `MAX_OBJECT_STATE_BYTES` (3,080,256; DEC-8363): the renderer's own count of what the objects and regions of both contexts hold (`naplps::limits::object_state_bytes`; DEC-8020 item 4) |
| NAPLPS | `waitTicks` | ticks | receiver, `"none: the renderer withdrew its WAIT budget"` | null: the ticks of WAIT the stream holds |
| NAPLPS | `colorMapNames` | entries | receiver, `"the colour map's 16 entries"` | 16 |

**`components`** (kind `"host"`): `components` (entries, `MAX_COMPONENTS`, 64) and `uiNodes` (entries, `MAX_UI_NODES`, 16,384).

The names the browser's integration branch of 6 December 2026 used before `audit-fixes` were the bound's own: teletext `triplets` and `colours`, ReGIS `contentBytes` and `outputMap`, NAPLPS `macros` and `characters`, every entry a flat `{ used, limit }` at the top level. *Amended on 13 December 2026 for DEC-8009 and REQ-7744:* NAPLPS's `objects` (against the 64 objects of the record) and `appendedBytesThisSecond` (against `NAPLPS_MAX_BYTES_PER_SECOND`) are withdrawn with their bounds, `objectStateBytes` taking the first's place; ReGIS's `animated` and `cycling` keep their figures with no limit; and `slowedSteps` is added.

A count or size limit throws at the call. A time or work budget never throws: a renderer's painting is late and a `fault` event (section 4.2) says so, and scripts over their processor time are slowed (`secondPercent`, `slowedSteps`; section 3.2 rule 3).

### 3.8 Errors and the log

- `RangeError`: a bound was passed; the message begins with the bound's name. `TypeError`: a wrong type, a value the standard does not allow, an id that names nothing, a call the context's level may not make, a network failure (FETCH). Either is refused whole and changes nothing.
- Every error the API throws carries `detail` (`NtErrorDetail`, DEC-7732 version 5 item 2): `call` (as the script writes it, `"nt.regis.drawing"`), `path` (where in the arguments, `"contents[3].curve.arc"`), `expected` (in the standard's words), `received` (shortened to 64 characters), `didYouMean` (the nearest valid name, when there is one), for a bound `bound`, `limit` and `used`, `hint` (one concrete fix), `standard` (the chapter, clause or table the rule comes from: `"VT330/VT340 manual section 2.1.2"`, `"ANSI X3.110 clause 5.3.3.6.2"`, `"EN 300 706 Table 30"`) and `doc` (the documentation item that states the rule). `DOMException` with the standard's names where a web standard says so (`AbortError`, `TimeoutError`, `SyntaxError`, `InvalidStateError`, `DataCloneError`, `QuotaExceededError`).
  - **Not yet built:** the browser's errors carry no `detail` yet. The script host gives a `RangeError` whose message begins with the bound's name and a `TypeError` with a sentence of its own (`range` and `type_error` in `native/script/src/host.rs`), and the prelude throws plain errors; building `detail` is TODO-8014 item 2, and this section stays as DEC-7732 version 5 item 2 decides it (TODO-8025 item 10).
- An uncaught exception and an unhandled promise rejection are logged with their stack and count as one failure of the context.
- The log holds at most `MAX_LOG_LINES` lines of `MAX_LOG_CHARS` (400) characters between two steps; a longer line is cut, and more lines are counted and dropped. The runner prints each line as the script host gives it. The browser shows it in the channel's console, where the trusted core writes each line as `page script: ` or `channel script: ` and the text into a line of the channel's log of at most `MAX_CHANNEL_LOG` bytes (200, the engine's `MAX_LOG_TEXT_BYTES`; `channel_log` in `native/core/src/trusted_core/decoder_messages.rs`), so the console shows about the first 185 bytes of a script's line. The console's own entry bound, `MAX_ENTRY` (240 bytes in `native/interface-core/src/console.rs`), is raised to 16 + 400 × 4 bytes on the browser's branch `audit-fixes` (uncommitted when this was written) so that a line of `MAX_LOG_CHARS` fits; the cut at `MAX_CHANNEL_LOG` before it remains, and is NeoTeletext's to remove so that the console shows the whole line this section promises.

### 3.9 What the three renderer APIs share

Only what lies outside the formats or what the formats genuinely share (DEC-7732 version 5 item 2). Nothing about drawing is shared: each renderer draws with its own standard's commands, instructions or triplets, in its own coordinates and colours (sections 5, 6 and 7). The shared declarations are `nt-common.d.ts` (section 3.11).

**The naming style.** A standard's own terms, in its own spelling, as full words in camelCase: `outputMap`, `foregroundIntensity` and `planeSelect` (VT chapters 2 and 3); `setRectangle`, `incrementalPoint` and `colorMap` (X3.110 clauses 5.3.3.4.4, 5.3.3.6.3 and 5.3.2.5.2, American spelling as the standard has it); `fullRowColour`, `colourMap` and `holdMosaics` (EN 300 706 Tables 26 to 28 and clause 12.4, British spelling as the standard has it). A name that is NeoTeletext's own, defined by no standard, uses American spelling (`color` in `animateColor`). The standards' own names are never replaced by a common one.

**NeoTeletext's own layer, one vocabulary.** Above each format sit things that are NeoTeletext's own, defined by its records and not by the standards: ReGIS's numbered drawings (regis-v2.md), NAPLPS's objects and regions (the objects record, DEC-7716), teletext's sprites and controls (the SPRITES record, ANIM-7). Where no standard asks for a difference, they share one vocabulary:

| Word | Meaning |
|---|---|
| id | A thing is named by the id the script gives it: a string of 1 to `MAX_ID_BYTES` bytes of UTF-8 not starting with a full stop (`NtId`). The host allocates the format's own number or letter behind it (a ReGIS drawing number, a macrograph letter, a NAPLPS macro code, a teletext object address) and a script never sees one (DEC-7732 version 5 item 6). An id names one thing of its kind in a context; giving it again redefines that thing. |
| `class` | A thing's attribute: space-separated class names. `set`, `remove`, `on` and `hits` take an id or a class written as a full stop then the class name (`".rock"`, `NtTarget`), so that one call acts on many things. *Amended on 6 December 2026 by DEC-7959:* a class target names every thing that has that name among its class names, in every renderer: `".rock"` names a thing whose `class` is `"rock"` or `"big rock"`, and a full stop alone names nothing, since no thing has an empty class name (ReGIS's `set` and `remove` refuse it with a `TypeError`, as they refuse a class target holding a space). |
| `shown` | Whether the thing is drawn (ReGIS v2's `visible` renamed). |
| `set(target, attributes)` | Changes the attributes of a thing or of every thing of a class. |
| `remove(target)` | Removes a thing or every thing of a class, freeing its place in the format's table. ReGIS adds `removeAll()`, its D(Z). *Amended on 6 December 2026 by DEC-7959:* every listener on a thing removed (for ReGIS, on its children too) is dropped first, while the host still holds the thing, so a thing removed has no listeners left, and an `NtListener`'s `remove()` on it afterwards does nothing. A removal the host refuses leaves the things in place with their listeners already dropped. |
| `hits(id, target)` | The ids of the things matching `target` (an id or a class) whose extent overlaps thing `id`'s, topmost first, from the host's own record of what it drew; no pixel is ever read back. There is no query for what lies at a point: what is under the pointer comes with each pointer event (section 4.4). |
| `overlaps(a, b)` | Whether two things' bounds intersect. |
| `bounds(id)` | The thing's rectangle in the renderer's own coordinates, or null while it is not shown. |
| `animate(id, keyframes, timing)` | A host-run animation (below). |
| `layer`, `order` | Stacking: the layer, in the renderer's range (ReGIS 0 to 3, NAPLPS and teletext 1 to 3; AN ANIM-12), then the order within it, -128 to 127 (`NtOrder`), lowest drawn first. ReGIS v2's `depth` is `order`. Teletext stacking is further bound by clause 13.2's order of object types (section 5.7). |

**Host-run animation.** `animate(id, keyframes, timing)` on each renderer returns an `NtAnimation`. The keyframes are the renderer's own (`RegisKeyframe`, `NaplpsKeyframe`, `TeletextKeyframe`: position in its own coordinates, `shown`, frame, and the colour of an output-map location, colour-map entry or Colour Map entry through `animateColor`). The timing is common (`NtAnimationTiming`): `duration` and `delay` in milliseconds, rounded to whole ticks of the 60-tick clock (AN ANIM-1), at least one tick; `easing`, a CSS easing word (CSS Easing Functions Level 1: `linear`, `ease`, `ease-in`, `ease-out`, `ease-in-out`, `steps(n)`, `cubic-bezier(…)`), which the host turns into a table of 256 Q15 values; `iterations` (default 1, `Infinity` until cancelled); `direction` (`"normal"` or `"alternate"`). The host evaluates the animation each tick as a pure function of the tick and sends only the format's own operations (ANIMATE move, show, hide and frame; a colour change), with no script running. A later animation or change of the same property of the same thing ends it (one writer a property, DEC-7732 version 5 item 6). `finished` resolves with `{ completed }`, false when it was cancelled or replaced, and never rejects; `playState` is `"running"`, `"finished"` or `"cancelled"`; `cancel()` ends it where it stands.

**The ANIMATE record's operations** (type 23, AN ANIM-6), one record for all three renderers, are on each renderer's `animation` object (`NtAnimateOperations`), and as strict JSON in the host operations and the MCP server's documents (`NtAnimateOperation`):

| Operation | Call | Meaning |
|---|---|---|
| 5 | `show(id)` | Shows the thing. |
| 6 | `hide(id)` | Hides it. |
| 16 | `order(id, layer, order)` | Its layer, in the renderer's range, and its order within it. |
| 17 | `frame(id, frame)` | Shows one entry of its frame list, 0 to 65,535 (the operation's two bytes, ANIM-6), within the renderer's frame list. |
| 18 | `cycle(id, first, last, periodTicks, { once })` | The receiver steps through the frames itself, each shown 1 to 65,535 ticks, the 16 bits the ANIMATE record carries a period in (AN ANIM-14); with `once` it stops at the last frame and a `cycleend` event follows. Any number of things may cycle at once: cycling costs only the repainting it causes, which the receiver paces (AN ANIM-16). |
| 19 | `stopCycle(id)` | Stops the cycling. |
| 7 | `look(id, look)` | Forces one of the renderer's looks (ReGIS and NAPLPS `"hover"`, `"pressed"`, `"alternative"`; teletext `"hover"`, `"pressed"`), or null for none. |
| | `reset(id)` | Forgets every value the script set, so the thing's own attributes apply again. |

**How many operations.** There is no count of operations a step, a callback or a thing (DEC-8009 item 1). A step's operations travel in its batch's ANIMATE section, each charged its bytes (9 for the longest, `move`), so they are bounded as everything else the step writes is: by the batch's `MAX_BATCH_BYTES` and by the decoder's `MAX_SCRIPT_OUTPUT_BYTES_PER_SECOND` (sections 10.5 and 10.6). The decoder applies an operation through a keyed store whose cost does not grow with the things that hold a state, and that cost is measured on oldvga so that the byte bounds are shown to hold the decoder's time (AN ANIM-16). *Amended on 13 December 2026 for DEC-8009:* a step held at most `MAX_ANIMATE_OPERATIONS` (64) operations, a figure chosen and never measured, borrowed from the rule table's ANIMATE record; it held a page of bouncing balls to 61 balls (the demonstration site's page 167).

`move` is not common: each renderer declares its own in its own coordinates and order (`RegisAnimation.move(id, x, y)` in pixels relative to the parent; `NaplpsAnimation.move(id, x, y)` in the unit screen; `TeletextAnimation.move(id, row, column)`), with its layer range and which of its things take which operations (sections 5.7, 6.10 and 7.11).

A program is written for one renderer's picture model. What transfers between renderers is this section 3, sections 4, 8 and 9, and the habit of reading the standard.

### 3.10 The text tools, `nt.text`

Three functions of DEC-7699 item 10's G3 (TODO-7705): renderer-independent, allowed in either context, each one host call doing in Rust what a script would otherwise loop over in JavaScript. Offsets are UTF-16 code units, so that JavaScript can slice with them; the host converts from the UTF-8 it receives.

| # | Call | Result | Bounds | Worst cost |
|---|---|---|---|---|
| 400 `TEXT_RUNS` | `nt.text.runs(text, { language })` | An `Int32Array` of triples: start and end in UTF-16 code units of each run, and the Table 32 value (EN 300 706 Table 32) of the set the engine's encoder (`write_runs`, DEC-2199) writes it in. The runs cover the text in order, and neighbours differ in set. The text is encoded a row's 40 characters at a time and each cell's set matched to its character; a piece whose cells and characters do not match one to one (a ligature) is encoded in halves, so a run's set is the encoder's for that piece | `MAX_TEXT_CHARS`, checked before anything is encoded | linear |
| 401 `TEXT_MEASURE` | `nt.text.measure(strings, { renderer, language, regis, naplps })` | A `Float64Array` of widths, one a string, in the renderer's own unit: teletext cells; ReGIS pixels of the 960 by 540 screen; the NAPLPS unit screen (X3.110 clause 4.2.2), a binary fraction a 64-bit float holds exactly | at most `MAX_MEASURE_STRINGS` strings and `MAX_HOST_BYTES` in all | linear |
| 402 `TEXT_WRAP` | `nt.text.wrap(text, width, { renderer, language, regis, naplps })` | An `Int32Array` of line starts and ends as pairs of offsets | text at most `MAX_HOST_BYTES`; width in `measure`'s unit, 1 to 80 cells (the widest grid of cells, NAPLPS's 80 columns, since the text tools serve every renderer), 1 to 960 pixels, or above 0 and at most 1 of the unit screen; at most `MAX_WRAP_LINES` lines | linear |

- **The options** (`NtTextOptions`): `renderer` (the page's when left out), `language` (a tag from the engine's list, section 5.8; the manifest's when left out), and the renderer's own text options, `regis` (`RegisTextOptions`: the T command's size, unit cell, spacing and tilt, VT chapter 7) or `naplps` (the TEXT attributes of X3.110 clause 5.3.2.3: character field, spacing and path). A teletext width is in cells of the Level 1 page, each character one cell (clause 12.2), double width two.
- **The wrapping rule:** a break is allowed after a space or a hyphen; a line feed forces one; a word longer than the width is cut at the width, the cut found by halving, and a line is cut only where it was measured to fit or after its first character; a cut never falls between a letter and a combining mark (U+0300 to U+036F) after it, so a line may run over its width by the letter its marks are kept with rather than start with a mark; a span of more than `MAX_TEXT_CHARS` characters is taken not to fit without being measured (no renderer's widest line holds that many); widths come from the same encoder and measure the renderers use, with the engine's right-to-left handling. There is no Unicode line-breaking table, which would be a new library and needs the owner (the second set of DEC-7699 item 10).
- **What every graphics function of version 3 obeys** (REQ-7695's conditions, DEC-7699 item 10; this section, 5.3, 5.9 and 5.10): inputs are checked before a byte is copied and refused, never clamped, with a `RangeError` naming the operation, the index of the part at fault and the bound; work is linear in an input that is itself bounded, the clock is read before and after and every `HOST_COPY_CHECK_BYTES` of input or `GRAPHICS_CHECK_UNITS` cells or pixels inside long loops, and the time is the script's (section 3.2 rule 6); nothing new is reachable (pure computation on the context's own host tables, output only in the step's BATCH); safe Rust under the workspace's lints; a call is checked whole and applies completely or not at all; each has a differential fuzz target that also checks atomicity on refusal (section 11.4).

### 3.11 The schemas, the declarations and the quick references

The API's types are defined once, as data, in neoteletext-common `api/` (TODO-7733), and everything a script is checked against is generated from them:

| Path | What it holds |
|---|---|
| `api/schemas/nt-common.schema.json`, `nt-regis`, `nt-naplps`, `nt-teletext` | One JSON Schema (draft 2020-12) a renderer and one for this section's common types: every document a call takes or returns (ReGIS commands, NAPLPS instructions, teletext triplets, attributes, keyframes, budgets, errors), each type and member described with the chapter, clause, table or record it comes from. They are the documents the host operations (section 10.2) and the MCP server (TODO-7739) carry as strict JSON. |
| `api/signatures/nt-*.signatures.d.ts` | The methods: each call written by hand with the commands it writes, its chapter, clause or table, and its unit. |
| `api/limits/nt-*.limits.json` | Each renderer's limits card (`RegisLimits`, `NaplpsLimits`, `TeletextLimits`): every limit's value and its source (a standard's clause, a NeoTeletext record, a renderer constant or a decision), its values read from the renderers' Rust constants by `node api/tools/generate.mts --limits`. |
| `api/generated/nt-*.d.ts` | The TypeScript declarations a script is written against, generated by `node api/tools/generate.mts` from the three above. Never edited by hand. |
| `api/schemas/nt-audio.tables.json` | The instruments' tables as `nt.sound.kinds` carries them (section 3.5.14 item 5), written by the browser's script library from the engine's tables and naming the engine commit it read. Never edited by hand. |
| `api/generated/nt-audio-settings.d.ts`, `api/generated/nt-audio-kinds.json` | The audio API's settings types and the data of `nt.sound.kinds`, generated from the tables by `node api/tools/generate.mts` (through `api/tools/sound.mts`). Never edited by hand. |
| `api/declarations/nt-audio.d.ts` | The audio API's device interfaces (section 3.5), written by hand over the generated settings types. |
| `api/examples/` | The worked solutions of REVIEW-REQ-7784, DEC-7818's ReGIS text twins and the audio API's nineteen examples (`a*.audio.ts`, section 3.5.12), type-checked against the declarations. |
| `api/seeded-faults/` | One fault a line, each something a standard forbids; the declarations must refuse each with exactly one error. |
| `api/concepts/*.json` | Each renderer's concept inventory: the standard's concepts by chapter, clause or table, the calls that express each, and the types (TODO-7740's harness measures against it). |
| `docs/quick-reference/*.md` | One quick reference a renderer, teaching the standard: each call beside what it writes and where the standard defines it. |

The commit gate (`scripts/check.sh`) fails when a generated declaration differs from what the schemas, signatures and limits cards generate, when the generator finds a type or member without a citation or a schema keyword outside the subset it can express, when an example fails to type-check (TypeScript 7.0.2, `strict`, `exactOptionalPropertyTypes`, `noUnusedLocals`, `noUnusedParameters`), and when a seeded fault is not refused with exactly one error. Where this document and a generated declaration disagree, one of them is wrong and is corrected; neither wins by default.

---

## 4. Events

### 4.1 The model

Every event on `nt`, on a component or on a web API's object is a DOM `Event` (or a subclass named below) delivered to an `EventTarget`. It has `type`, `target`, `cancelable`, `defaultPrevented`, `preventDefault()`, `stopPropagation()` and `stopImmediatePropagation()`, as DOM defines them.

A renderer's things (ReGIS drawings, NAPLPS objects and regions, teletext sprites and controls) are not objects a script holds: they are named by id (section 3.9). A script listens to them with its renderer's `on(type, target, handler)`, where `target` is an id or a class (`".rock"`), and gets an `NtListener` whose `remove()` ends the listening (DEC-7732 version 5 item 2). The handler receives an `NtPointerEvent` or `NtWheelEvent` naming the thing by `id`, with `preventDefault()` and `stopPropagation()` as DOM defines them. *Amended on 6 December 2026 by DEC-7959 and TODO-7951:* `id` is the thing hit, which for a ReGIS listener on a parent drawing is the child the event bubbled from, and every such event carries `path`, the thing hit and then outwards (section 4.4); a thing's listeners end when the thing is removed (section 3.9).

The same input is also dispatched as a DOM event on `nt`'s side (section 4.2). There the event's `target` is the object the prelude holds for the thing hit while the thing lives (a component the script made, or an `EventTarget` standing for a renderer's thing), presses, releases and moves bubble from it to `nt`, and the event names what was under the pointer in `things` rather than by `id` and `path` (the browser's `native/script/src/prelude.js`).

**Each event has a default action**, the thing that happens when no script exists. A handler:
- **lets it through** by doing nothing: the default happens after every handler has run;
- **cancels** it with `event.preventDefault()`: the default does not happen;
- **replaces** it by cancelling and doing something else in the same handler.

The verdict travels in the step's BATCH, so the default is taken, or not, only after the script has answered. If the context is stopped or absent, or has not answered within the trusted core's `VERDICT_DEADLINE` (500 ms, twice `STEP_DEADLINE`; DEC-7450) because its handler runs long or the scripts are slowed (section 3.2 rule 3), the default happens. An event whose `cancelable` is false cannot be stopped by any script: that is every event whose default is the viewer leaving, and every event caused by the browser's own controls.

### 4.2 The events

| Type (class) | Target | Fields | Default action | Cancelable |
|---|---|---|---|---|
| `keydown` (`KeyboardEvent`) | `nt` (the focused component first, section 8) | `key` (the W3C UI Events key value, or `"Reveal"` or `"Hold"` for the viewer's Reveal or Hold control, section 4.6), `repeat`, `shiftKey`, `ctrlKey`, `altKey`, `metaKey` | What the browser does with that key on a page that does not claim it: a digit enters a page number; a Fastext colour follows its link; the keyboard's keys for Index (`i`), Reveal (`?`), Hold (`H`) and Mix (`m`) do their function; the Reveal control (`"Reveal"`) reveals the page's concealed text on a teletext page and has none on a ReGIS or NAPLPS page; the Hold control (`"Hold"`) holds the page on every renderer; any other key nothing | yes |
| `keyup` (`KeyboardEvent`) | `nt` | as `keydown`, and `lost: boolean` (the release was not seen: the page lost the keyboard, was paused or is closing) | none | no |
| `text` (`NtTextEvent`) | `nt` (the focused component first) | `data: string`, at most `MAX_TEXT_EVENT_BYTES` | none | no |
| `pointerdown`, `pointerup` (`NtPointerEvent`) | The thing hit, then outwards (4.4), then `nt` | `pointerId`, `pointerType` (`"mouse"`, `"touch"`, `"pen"`), `isPrimary`, `button`, `buttons`; `x`, `y`, `localX`, `localY` in the renderer's own coordinates (4.4), and on a teletext page `row` and `column` as well, the cell's (`y` and `x`); to a renderer's `on` handler `id` (the thing hit) and `path` (it, then outwards), and on `nt` `things`, the objects for every detectable thing under the pointer, the thing hit first, at most `MAX_POINTER_OBJECTS` | On a link or a control of the page file: follow or activate it, on `pointerup`. Otherwise none | yes |
| `click` (`NtPointerEvent`) | The thing that took the press, when the release is on it too, then outwards, then `nt` | as `pointerup` | none | no |
| `pointerenter`, `pointerleave` | The thing | as above | The receiver's hover look, which is not an event's default and cannot be cancelled | no |
| `pointermove` | The thing, then outwards, then `nt` | as above; coalesced to the latest for one target | none | no |
| `pointercancel` | The thing that took the press | `pointerId` | none | no |
| `wheel` (`NtWheelEvent`) | The thing, then outwards, then `nt` | the pointer fields (`pointerType` `"mouse"`, `isPrimary` true, the place where the pointer was, the newer place when wheel events of one step are summed, and `things` the thing alone), and `deltaX`, `deltaY` in wheel steps, summed over the step: one notch of a stepped wheel is 1 and a smooth device gives fractions, the interface's 1/120ths of a step (`WHEEL_UNITS_PER_LINE`, 120, DOC-1938) divided down, positive to the right and down, as the web's WheelEvent has it (the browser's branch `audit-fixes`, commit 41f69eb1, TODO-7978 item 2); wheel steps, not the renderer's coordinates, because a wheel moves no point of the picture (DEC-7732 version 5 item 2) | Outside a thing whose `wheel` attribute is set the wheel is the viewer's and no event is sent (REQ-6632). Inside one: none | no |
| `focus`, `blur` | `nt` | | none | no |
| `visibilitychange` | `nt` | `nt.hidden` | none | no |
| `tick` (`NtTickEvent`) | `nt` | `tick`, `missed` | none | no |
| `navigate` (`NtNavigateEvent`) | `nt`, page context then channel context | `destination: { url, number, subpage }`, `cause` (`"script"`, `"link"`, `"key"`, `"browser"`) | Go there | yes when `cause` is `"script"`, `"link"` or `"key"` (a key the page claimed); **no** when `"browser"` (the strip, Back, the browser's own page stepping, closing) |
| `pageshow`, `pagehide` | `nt` of the channel context only | `page: { number, subpage, url, renderer }`: for `pageshow` the page shown, for `pagehide` the page left (its `url` and `renderer` from the browser's branch `audit-fixes`, commit 41f69eb1; before it a `pagehide` gave the number and sub-page alone) | none | no |
| `close` | `nt` | | none; one handling, bounded by `RUNAWAY_TIME_LIMIT` as any entry is and skipped while the scripts are slowed (section 3.2 rules 3 and 4), in which a `fetch` with `keepalive: true` may still be started | no |
| `sharedchange` | `nt` | `key` | none | no |
| `painted` | A ReGIS drawing (`nt.regis.on("painted", id, handler)`, section 6.11); the NAPLPS picture (`nt.naplps.onPainted`, section 7.10) | `id` | none | no |
| `cycleend` | A thing whose `once` cycle ended (section 3.9), by the renderer's `on` | `id` | none | no |
| `cue`, `ended` | `nt.sound` | section 3.5 | none | no |
| `loadedmetadata`, `playing`, `waiting`, `pause`, `seeked`, `timeupdate`, `ended`, `error` (version 2) | a `SoundStream` | none; the stream's properties hold the state (section 3.5) | none | no |
| `fault` | `nt` | `code` (the renderer's fault code, AN ANIM-16), `bound` (a name) | none | no |
| `error`, `unhandledrejection` | `globalThis` | as HTML defines them for workers | Log it and count a failure; cancelling stops the log line, not the count | yes |

Component events are in section 8. Network events (`message`, `open`, `error`, `close` on `EventSource` and `WebSocket`; `abort` on `AbortSignal`) are their standards'.

`KeyboardEvent` has no `code`, `location` or `keyCode` (departure D18: they describe the viewer's keyboard hardware and layout, which no page needs and which identify a viewer). `NtPointerEvent` has no `pressure`, `width`, `height`, tilt or twist, and no screen or client coordinates (D19: positions are given only in the renderer's own coordinates).

### 4.3 Declaring interest

A thing takes part in pointer events only when its `detectable` attribute is set, and in wheel events only when its `wheel` attribute is set. A listener that could never be called is a mistake the host refuses at `on` with a `TypeError` (DEC-7732 version 5 item 2): a pointer listener on an id whose thing is not detectable, a `wheel` listener on one whose `wheel` is not set, and a listener on an id that names nothing. A listener on a class is refused when no thing of the class is detectable; afterwards, things of the class that are not detectable are not hit. Making a thing not detectable later keeps its listeners, which hear nothing until it is detectable again. The manifest's `pointer`, `wheel`, `keys` and `text` are the ceiling: a listener for an event the manifest did not claim is a `TypeError` too.

### 4.4 Picking and propagation, per renderer

The browser finds what is under the pointer with each renderer's own picking, where it does today (the interface and the trusted core for a teletext cell and control; the trusted core from the pick record the decoder sends for ReGIS and NAPLPS), and the decoder names the thing in the event by the host's handle number; the host gives the script the id the script chose (section 3.9). The script host never sees a pixel or a pick record. Coordinates are each standard's own (REQ-7791; DEC-7732 version 5 item 2):

| | Teletext | ReGIS | NAPLPS |
|---|---|---|---|
| What can be hit | A detectable sprite or control; a control or link of the page file; otherwise the cell | A detectable drawing (the base is never hit: it has no id) | A shown, detectable object or region |
| How | The cell under the pointer; a sprite when the cell is inside its rectangle of cells (AN ANIM-13); among sprites over one cell, clause 13.2's order of their frames' object types first, then layer, order and number (AN ANIM-8) | `Picture::pick(x, y)` on the renderer's pick record: exact to the pixel, following what is painted so far; a pixel a source, look or frame wrote belongs to the drawing that placed it (R2 "Picking") | The objects record's rectangles: every such object or region whose rectangle holds the dot, in drawing order (`objects_at`) |
| `x`, `y` | The cell of the Level 1 page: `x` the column, 0 to 39, and `y` the row, 1 to 23 (EN 300 706 clause 12.2); rows 0 and 24 are the receiver's and report no thing. A teletext call names the row first | Pixels of the 960 by 540 screen in the default screen addressing [0,0] to [959,539], y down (VT section 2.1; DEC-7789), whatever S(A) the base has set: S(A) changes the base's coordinates only, never an event's or a drawing's (section 6.1) | The unit screen, y up (X3.110 clause 4.2.2): the dot (X, Y) of the 960 by 540 display under the pointer, Y counted down from the top, is reported as x = X / 960 and y = (539 − Y) / 960, the dot's lower-left corner, within the display area x 0 to 1, y 0 to 0.5625 (DEC-7715, DEC-7716) |
| `localX`, `localY` | The cell relative to the sprite's or control's top-left cell | The pixel relative to the drawing's origin (`Pick.x`, `Pick.y`) | Relative to the object's or region's lower-left corner, in the unit screen |
| Propagation | The topmost thing with a listener, then `nt` | From the drawing hit up its parent chain (at most `MAX_DRAWING_DEPTH` steps), then `nt`: the event bubbles, and `stopPropagation()` ends it | The topmost thing with a listener, then `nt` |
| `path` | The sprite or control alone | The drawing hit and its ancestors, by id | The object or region alone |

Every detectable thing under the pointer, the thing hit first, is the `things` of the event dispatched on `nt`'s side, at most `MAX_POINTER_OBJECTS` (the rule table's bound, `neoteletext_rules::limits::MAX_POINTER_OBJECTS`, which the decoder's `objects_at` fills). The script host has no query for what lies under another point; the renderers' `hits(id, target)` tells which of a class's things overlap a thing (sections 5.7, 6.13 and 7.10).

A release goes to the thing that took the press, wherever the pointer then is. Touch is delivered as pointer events with `pointerType: "touch"`; at most `MAX_POINTERS` pointers are followed at once, and a further touch is not reported.

### 4.5 Order between the two levels

An input event is dispatched in the page context first (target, outwards, then its `nt`), and then on the channel context's `nt` with the same fields and a `target` of null. `stopPropagation()` in the page context does not hide the event from the channel context; nothing a page script does can blind the channel script, and the reverse. The default action is cancelled if either context cancelled it. A page with no script is dispatched to the channel context alone.

### 4.6 Which keys a script may claim

The rule is REQ-7037 and DEC-7157's, applied to the manifest: a key is offered to a script only when its manifest names it, and the trusted core decides that before the key is sent anywhere. The union of the two contexts' manifests is told to the trusted core in the decoder's existing key-ask message when the contexts are created, and does not change while they live.

- **Never claimable, whatever a manifest says** (PR RULE-51; REQ-2944; REQ-6390): a key pressed with the browser's own modifier; every key the trusted strip, a panel, a list or a dialog holds; Back and the browser's own navigation; the browser's chords. These never reach the decoder or the script host. A manifest that names one is not refused; the name is ignored and logged.
- **Claimable only by name:** every other key, including the digits, the Fastext colours, and the keyboard's keys for Index, Reveal, Hold and Mix (`i`, `?`, `H` and `m`). There is no "any key" claim. A script that types claims `text`.
- **The Reveal control** (DEC-8267, 15 December 2026). The viewer's Reveal control, the keyboard's `?` and the remote's Reveal button, is a page control of the trusted core and no key of the keyboard; the W3C UI Events key values name none for it. A manifest claims it by the name `"Reveal"`. While the union of the two contexts' manifests names it, the control, from either input, is delivered to the page's scripts as a `keydown` and then a `keyup` whose `key` is `"Reveal"`, with no modifier and `repeat` false, on a teletext page and on a ReGIS or NAPLPS page alike; the `keydown` is answered as any claimed key's is. On a teletext page its default action is the decoder's reveal of the page's concealed text (EN 300 706 clause 12.2, Table 26, Conceal Display), taken unless a handler cancelled the `keydown`. On a ReGIS or NAPLPS page it has no default action (the browser's REQ-6771 item 2): a picture holds no teletext concealed text, so only the script acts on it, which lets a page reveal what it drew hidden, as the component library's `Concealed` does. A page whose manifests do not claim `"Reveal"` is not given it, and the control behaves exactly as before: it reveals on a teletext page and does nothing on a picture page. On a picture page whose scripts claim it, the remote's Reveal button is shown enabled, as a plain button with no on or off state, since the trusted core cannot know what the script revealed. A script that claims both `?` and `"Reveal"` hears `?` first and, when it lets `?` through, the Reveal control that is `?`'s default. A claim of `"Reveal"` holds input, so the badge below shows. The script learns only that the viewer asked for Reveal on its page.
- **The Hold control** (DEC-8300 item 2, 15 December 2026). The viewer's Hold control, the keyboard's `H` and the remote's Hold button, is delivered exactly as the Reveal control is: a manifest claims it by the name `"Hold"`; while the union of the two contexts' manifests names it, the control, from either input, reaches the page's scripts as a `keydown` and then a `keyup` whose `key` is `"Hold"`, with no modifier and `repeat` false, on every renderer; the `keydown` is answered as any claimed key's is. Its default action, on every renderer, is the browser's hold of the page: a new version, or the next sub-page of a rotating page, is not shown until hold is let go. It is taken unless a handler cancelled the `keydown`. So an animated page or a player can take Hold as its pause and cancel it, as the component library's animation and player components do, and the remote, which has no `P`, can pause them. A claim of `"Hold"` is no claim of `"Reveal"`, holds input so the badge below shows, and tells the script only that the viewer asked for Hold on its page. A page whose manifests do not claim it is not given it, and Hold behaves exactly as before. A script that claims both `H` and `"Hold"` hears `H` first and, when it lets `H` through, the Hold control that is `H`'s default.
- **Index and Mix.** They are not delivered as keys of their own and stay the browser's (DEC-8300 item 2): Index follows the page's Fastext index link, navigation the viewer must always be able to rely on, and Mix changes nothing of a picture page's drawing and is a display setting on teletext. A script hears the keyboard's `i` and `m` when it claims those characters; the remote's Index and Mix buttons never reach a script. The names `"Index"` and `"Mix"` name no key and are ignored and logged as any such name is.
- **A claimed key and its default.** This is the one change to REQ-7037 for script pages: a claimed key goes to the script first and then takes its default action unless a handler cancelled it (section 4.2). A game cancels; a page that only wants to watch the digits lets them through. A key no manifest names behaves exactly as today.
- **Escape.** While a script claims Escape, the full-screen notice says "hold Escape to leave" (REQ-7037 item 7); holding it is the browser's and is never delivered.
- **The badge** (the owner's DEC-8064 of 13 December 2026, replacing the wording of DEC-7282 item 5 and DEC-7399 item 4; the browser's REQ-8065). The trusted strip's badge says what the open page's program does with the viewer's input, in the browser's own words, with nothing a page wrote, the parts separated by a middle dot:
  - **"Page takes keys"** while a script of the page claims any key or `text`. A claim of only the pointer, only the wheel, or both, shows nothing about keys: a script is given that input all the same, but it is not typing.
  - **"can send them to *host*"** right after it when a context of the page has `network: true` (3.1, 9.1), *host* being the channel's host as the strip names it, because what a script with the network hears it can send. A script without the network can send nothing anywhere, so no host is named.
  - **"Typing"** with it while a script claims `text`.
  - **"Not secure"**, in the warning colour, with it only when a script has the network and the channel is served over plain `http:` (not a file opened from disk, P6, nor the browser's own page), because only then can the keys leave over a connection a network attacker can read.
  - **"Page program"**, a small mark, always while a page's program runs (DEC-7282 item 6).
  - **"Control-. stops it"** ("Command-. stops it" on macOS) beside the mark only while the program runs long: while its script host has been at the oldest step or close it owes the trusted core for `STEP_DEADLINE` (10.6) or more, an opening excepted. That is the trusted core's own record of what the script host owes, the same deadline after which a page goes on without a step's answer, so no script can fake or hide it; a callback that long is on its way to `INTERRUPT_TIME_LIMIT` and the runaway bound (3.2; the browser's REQ-7744 and DEC-8035). The key itself stops the program at any time, named or not, and no page can claim it (DEC-7282 item 6). A program slowed only by `SECOND_TIME_BUDGET` answers each step at once and is not shown as running long: the trusted core keeps no state of that slowing (the browser's TODO-8068).
  - **"Page program stopped · Control-R reloads"** ("Command-R" on macOS), in the warning colour, once it has stopped, by its limits or by the viewer.

  Full-screen page-only mode shows the strip when a program starts, starts to take keys, starts to run long, or stops (section 18). The wording is the owner's.

### 4.7 Queue bounds

The rule table's bounds, by the same names (`neoteletext-rules`): at most `MAX_QUEUED_EVENTS` waiting and `MAX_EVENTS_PER_TICK` handled in a step. Waiting pointer moves for one target become the latest; wheel amounts are summed; waiting key repeats are dropped. A press, a release, an enter, a leave, a key down and a key up are never merged or reordered. On overflow the oldest moves go first; if a key or button event must be lost, the script is given lost releases for everything down. Lost releases are never held back by a budget.

---

## 5. The teletext API, `nt.teletext`

`nt.teletext` writes teletext as ETSI EN 300 706 V1.2.1 defines it, Levels 1 to 3.5, as NeoTeletext's engine presents it (REQ-7784, REQ-7791; DEC-7732 version 5 item 5). Clauses and tables in this section are EN 300 706's unless another document is named. The shapes a script passes and receives are defined once, in `api/schemas/nt-teletext.schema.json`; the declarations a script is checked against, `api/generated/nt-teletext.d.ts`, are generated from it, from the limits card `api/limits/nt-teletext.limits.json` and from the method signatures `api/signatures/nt-teletext.signatures.d.ts`. The quick reference is `docs/quick-reference/teletext.md`.

**Three planes, as the standard builds a page (clause 12).**
1. **The Level 1 page** (clause 12.2): rows of character codes and spacing attributes, `nt.teletext.page` (5.1), with cell programs (5.9), mosaic surfaces (5.10) and the sixel bitmap (5.11) writing the same rows.
2. **The local enhancement data,** packets X/26 (clause 12.3): a program of triplets, each a function of Tables 27 to 29 by its own name, `nt.teletext.enhancement` (5.2), with convenience encoders that return the triplets they wrote and a report of what the data costs (5.3).
3. **Objects** (clause 13): Active, Adaptive and Passive, defined apart from their invocation, from local, public and global sources (5.4), which also carry the side panels (5.5).

Beside them are the Colour Map (5.6) and NeoTeletext's own layer: sprites and controls named by id and animated by the ANIMATE record (5.7). NeoTeletext's own parts keep their names in American spelling and are labelled as NeoTeletext's wherever they appear; every other name is the standard's own term in its own spelling (`foreground`, `background`, `holdMosaics`, `colourMap`, `fullRowColour`, the field names of packet X/28/0).

**Units.** Cells: column 0 to 39, row 1 to 23. Rows 0 and 24 are the receiver's (the header with its security indicators and clock, and the navigation row), so no call addresses them, and Address Display Row 0 (row mode 00111) is not offered. Side panels are columns 40 to 71 (clause 12.5.3), reached through objects only (5.5). Colours are Colour Map entries 0 to 31, CLUT n entry m being 8n + m (Table 30), or the name of one of CLUT 0's eight colours (`"black"`, `"red"`, `"green"`, `"yellow"`, `"blue"`, `"magenta"`, `"cyan"`, `"white"`, entries 0 to 7 in that order). A spacing attribute can name only those eight (Table 26). A colour value is `"#rgb"`, the 12-bit word of clause 9.4.2.2; nothing finer exists, so `"#rrggbb"` is refused.

**The level.** `nt.teletext.level` is the receiver's Presentation Level by the standard's own numbers, `1`, `1.5`, `2.5` or `3.5` (clauses 10.1 and 10.2). A page is written once for every level, as a broadcast page is: what a receiver below a function's level does not read it ignores, so a Level 1 receiver shows the Level 1 page alone, a Level 1.5 receiver also the X/26 characters of Level 1.5, and Levels 2.5 and 3.5 everything. Every call succeeds at every level; the level a function needs is stated beside it. Sprites, controls' looks and colour changes show at Levels 2.5 and 3.5 only.

**Version 3.** The API of this section is version 3's (`"api": 3` in the manifest). It replaces version 2's teletext API whole, with no compatibility (DEC-7748): `ink` and `paper` are `foreground` and `background`; `overlay` is `enhancement`; `colours` is `colourMap`; `height` is `size`; `hold` is `holdMosaics`; levels are `1`, `1.5`, `2.5` and `3.5`, not 10, 15, 25 and 35; sprites and controls are named by id and moved by `animation` rather than by handle properties; sprites take object definitions as frames, with no `kind`. The library and the channels are converted by TODO-7741 and the browser's script host by TODO-7734.

**The limits.** `nt.teletext.limits` gives every bound of this section with its value, and the generated declarations give each with its source: the standard's clause, a NeoTeletext record, the engine's constant or the host's (section 10.6). `nt.budget().renderer` reports `localEnhancementTriplets`, `objectDefinitions`, `sprites`, `controls` and `colourMapEntries`, each with its unit and source (section 3.7).

### 5.1 The Level 1 page, `nt.teletext.page`, and spacing attributes

The host keeps its own copy of rows 1 to 23, one seven-bit code a cell (clause 12.2), and only rows that changed leave in the step's frame, one packet each.

| Call | Writes | Meaning, bounds and errors |
|---|---|---|
| `put(row, column, text, style?) => number` | Table 26's spacing attributes, then the text's codes | The rules below. Returns the cells written, attributes included. `text` is at most `MAX_TEXT_CHARS` characters, encoded by the engine's encoder (5.8). |
| `codes(row, column, codes: Uint8Array)` | The codes as given | Seven-bit codes 0x00 to 0x7F, along the row; a code above 0x7F is `RangeError MAX_ROW_CODE`, a run past column 39 `RangeError COLUMNS`. |
| `blit(codes: Uint8Array)` | Rows 1 to 23 | Exactly 23 × 40 codes, row by row. The array is copied. |
| `at(row, column) => number` | Nothing | The code in the host's copy. Nothing the renderer drew is read back. |
| `clear(firstRow = 1, lastRow = 23)` | Spaces (2/0) | |
| `scroll(firstRow, lastRow, rows)` | The band's rows | Moves the rows up (negative) or down by whole rows inside the band; vacated rows are spaces. |
| `settings(settings)` | Packet X/28/0 Format 1 | The table below. |
| `program() => TeletextCellProgram` | Operation 120 | A cell program (5.9). |

**`put`'s column rules** (decided by this section for version 3; TODO-7733 step 8):
1. **Where the attributes go.** Every spacing attribute `style` needs is placed in the cells immediately before `column`, one cell each, in this fixed order, so that the text's first character is at (`row`, `column`):

   | Order | Member | Codes (Table 26) | Set-At or Set-After | Cells |
   |---|---|---|---|---|
   | 1 | `background: "black"` | Black Background, 1/12 | Set-At | 1 |
   | 1 | `background: c`, c not black | Alpha c (0/c), then New Background (1/13), and the foreground is written again at step 7 | Set-After, then Set-At | 2, and step 7's cell |
   | 2 | `box: true` | Start Box, 0/11, twice | Set-After | 2 |
   | 2 | `box: false` | End Box, 0/10, twice | Set-After | 2 |
   | 3 | `size: "normal"` | Normal Size, 0/12 | Set-At | 1 |
   | 3 | `size: "double-height"`, `"double-width"`, `"double-size"` | Double Height 0/13, Double Width 0/14, Double Size 0/15 | Set-After | 1 |
   | 4 | `flash: true` or `false` | Flash 0/8, or Steady 0/9 | Set-After, or Set-At | 1 |
   | 5 | `mosaic: "contiguous"` or `"separated"` | Contiguous Mosaics 1/9 or Separated Mosaics 1/10 | Set-At | 1 |
   | 6 | `holdMosaics: true` or `false` | Hold Mosaics 1/14, or Release Mosaics 1/15 | Set-At, or Set-After | 1 |
   | 7 | `foreground`, or a colour that `background` or `mosaic` needs | Alpha colour 0/0 to 0/7, or with `mosaic` Mosaic colour 1/0 to 1/7; when no `foreground` is given, the foreground in force where the attributes begin | Set-After | 1 |
   | 8 | `conceal: true` | Conceal, 1/8, last, since a colour code ends it | Set-At | 1 |

   One attribute is written for each member given, whatever the row already holds, so that an author knows what a style costs.
2. **From which cell each takes effect.** A Set-At attribute acts in its own cell, so a background change paints the attribute cell itself; a Set-After attribute acts from the next cell (Table 26; the engine's REQ-L1-003). Every attribute lies before the text, so all are in force at its first character. An attribute cell shows a space in the colours in force there, or under Hold Mosaics the held mosaic (Table 26). Every attribute holds to the end of the row or until another changes it: `put` writes nothing after the text, so text written later to the right inherits what is in force unless its own style changes it.
3. **Free cells.** Each attribute cell must hold a space or that very attribute (as it does when the same text is put again). Otherwise, or when there are fewer cells before `column` than attributes, `put` throws `RangeError TELETEXT_ATTRIBUTE_CELL` naming the row and column, and writes nothing.
4. **Level 2.5 attributes.** Alpha Black (0/0), Mosaics Black (1/0), Double Width (0/14) and Double Size (0/15) have no response at Levels 1 and 1.5 (Table 26): there the characters keep the colour before the black, and the text shows at normal width.
5. **The footprint of each size.**
   - **Double height** takes each character's cell and the cell below it, so it starts on rows 1 to `DOUBLE_HEIGHT_LAST_ROW` (22; the engine's decision E.15), and `put` on row 23 with it is `RangeError DOUBLE_HEIGHT_LAST_ROW`. `put` writes nothing on the row below. At Levels 1 and 1.5 the receiver ignores the whole of the row below's content (Table 26; the engine's REQ-L1-008); at Levels 2.5 and 3.5 only the cells the lower halves cover (Annex C.3), so text on the row below, beyond the double-height run, shows there.
   - **Double width** takes each character's cell and the next, the next cell's own character not being shown (Annex C.3). So `put` writes each character followed by a space, and the text takes twice its length in cells; at Levels 1 and 1.5, which give 0/14 no response, it reads spaced. A double-width character in column 39 is shown at normal width (Annex C.3 rule 1).
   - **Double size** does both: two columns and two rows a character, from rows 1 to 22.
6. **Box pairs.** `box: true` writes Start Box twice, because a box starts at the second of two consecutive Start Box codes (clause 12.2; the engine's decision E.17); `box: false` writes End Box twice, so that boxing and unboxing the same text take the same cells. A box shows only on a page whose header sets C5 or C6 (newsflash, subtitle, clause 9.3.1), which is the receiver's (5.12).
7. **Another language.** `style.language` writes one run in another language: the encoder switches to the second G0 set with ESC (1/11, Set-After) inside the text, each ESC a cell, or writes X/26 characters (5.8); both are counted in the cells returned.

**`settings(settings)`** writes the page's packet X/28/0 Format 1 (clause 9.4.2.2, Table 4), each field by its own name. It applies at Levels 2.5 and 3.5; Levels 1 and 1.5 ignore it. A field left out keeps its value.

| Field | Table 4 | Meaning |
|---|---|---|
| `defaultScreenColour` | Triplet 13 bits 5 to 9 | The screen area above row 0 and below row 23; X/26's Full Screen Colour takes priority. |
| `defaultRowColour` | Triplet 13 bits 10 to 14 | Rows 0 to 23; X/26's Full Row Colour takes priority. |
| `blackBackgroundColourSubstitution` | Triplet 13 bit 15 | On a row whose Level 1 background is black from the start-of-row default or Black Background (1/12), the row's full row colour shows instead; not where Alpha or Mosaics Black then New Background made it black. |
| `colourTableRemapping: { foregroundClut, backgroundClut }` | Triplet 13 bits 16 to 18 | Colour Table Re-mapping for use with Spacing Attributes (5.6): only Table 4's eight pairs. |
| `sidePanels: { leftSidePanel, rightSidePanel, sidePanelStatusFlag, numberOfColumnsInSidePanels }` | Triplet 2 bits 4 to 10 | The side panels (5.5). |

### 5.2 The local enhancement data, `nt.teletext.enhancement`: the triplet program

The page's local enhancement data is a sequence of triplets in packets X/26, each an address, a mode and data (clause 12.3.1). `enhancement.program(triplets) => number` appends triplets to it in order and returns how many it used. The receiver processes them as clause 12.3.2 says: the Active Position starts at row 0, column 0; a row address triplet sets the row; a column address triplet sets the column and acts there. Each triplet is a plain object naming Table 27's function in camelCase as `function`, with the function's fields by name; the host writes its address, mode and data. The host writes the Termination Marker (row mode 11111) after the data and before the Local Object definitions, as clause 13.1 places them; a script writes neither.

**Row address triplets (Table 28).** The address is 40 plus the row, 1 to 23, except where the table says otherwise.

| `function` and fields | Row mode | Data | Level | Notes |
|---|---|---|---|---|
| `setActivePosition` `{ row, column? }` | 00100 | The column, 0 to 39 | Row 1.5, column 2.5 | A Level 1.5 decoder reads the row only. |
| `fullRowColour` `{ row, colour, toBottom? }` | 00001 | The colour in D4 to D0; D6 D5 (S1 S0) 00 this row, 11 every row below too | 2.5 | Sets the column to 0 itself, so it takes none. Local enhancement data and Active Objects only. |
| `fullScreenColour` `{ colour }` | 00000 | The colour | 2.5 | The address is reserved; the host writes 41, as Annex A.5 note 1 advises. Local enhancement data and Active Objects only. |
| `originModifier` `{ rowOffset, columnOffset }` | 10000 | The column offset, 0 to 71 | 2.5 | The address is 40 plus the row offset, 0 to 23. Applies to "the object whose invocation triplet immediately follows it". |
| `activeObjectInvocation` `{ object }` | 10001 | N6 to N0 | 2.5 | The address carries the source S1 S0 and N8 N7 (5.4). |
| `adaptiveObjectInvocation` `{ object }` | 10010 | As above | 2.5 | |
| `passiveObjectInvocation` `{ object }` | 10011 | As above | 2.5 | |

**Column address triplets (Table 29).** The address is the column, 0 to 39; in an object it is relative to the object's origin (clause 13.7).

| `function` and fields | Column mode | Data | Level |
|---|---|---|---|
| `foregroundColour` `{ column, colour }` | 00000 | A Colour Map entry, 0 to 31; to the end of the row unless a spacing or non-spacing colour overrides it | 2.5 |
| `blockMosaicCharacterFromG1Set` `{ column, code }` | 00001 | A G1 code (Table 47) | 2.5 |
| `g3CharacterAtLevel15` `{ column, code }` | 00010 | A G3 code (Table 48), read at Levels 1.5, 2.5 and 3.5 (Note 1) | 1.5 |
| `backgroundColour` `{ column, colour }` | 00011 | A Colour Map entry | 2.5 |
| `additionalFlashFunctions` `{ column, flash: { mode, rate? } }` | 00111 | D1 D0 the mode: steady, normal (flash to background), invert (invert phase of flash to background), adjacent-clut (flash to the corresponding colour in the adjacent CLUT); D4 to D2 the rate and phase: slow (1 Hz), fast-phase-1 to fast-phase-3 (2 Hz), incremental, decremental. The foreground only | 2.5 |
| `modifiedG0AndG2CharacterSetDesignation` `{ column, designation }` | 01000 | A designation of Tables 33 and 34, to the end of the row, for X/26 and object characters only (two pairs a page at Level 2.5) | 2.5 |
| `g0Character` `{ column, code }` | 01001 | A G0 code | 2.5 |
| `g3Character` `{ column, code }` | 01011 | A G3 code; "Level 1.5 decoders should ignore" it (Note 3) | 2.5 |
| `displayAttributes` `{ column, attributes }` | 01100 | Each bit by name: D0 `doubleHeight`, D1 `boxingWindow`, D2 `conceal`, D4 `invertColour`, D5 `underlineSeparatedMosaics`, D6 `doubleWidth`; double size is D0 and D6. A bit left out is 0, which cancels it. Boxing/Window boxes on a page whose header sets C5 or C6; elsewhere it "defines the start of an area where the full row colour becomes transparent", a window | 2.5 |
| `g2Character` `{ column, code }` | 01111 | A G2 code | 1.5 |
| `g0CharacterWithDiacriticalMark` `{ column, code, diacriticalMark }` | 1 then the mark's four bits (10000 to 11111) | A G0 code; mark 0 is none, and code 2/10 with no mark shows "@" | 1.5 |

**What a program may not do.** A triplet not of these forms is refused by the type check and by the host (DRCS Mode, DRCS Character Invocation, Font Style and the PDC functions have no form, 5.12). An Origin Modifier not followed at once by an invocation, a local invocation of an id `defineObject` never defined, and a program that would take the page past `LOCAL_TRIPLETS` are each a `RangeError` naming the rule, and nothing is appended.

**Characters overwrite.** A character written by X/26 "has the action of overwriting the character defined for this location on the Level 1 page" (Table 1), which a Level 1 receiver still shows. A page that should read at Level 1 therefore carries a fallback character there: "a suitable fall back character should be transmitted" (Table 25). `enhancement.put`'s `fallback` writes it (5.3); with `program` the script writes it with `page.put` (examples t04 and t07, 5.13).

### 5.3 The convenience encoders and the triplet-cost report

The encoders write ordinary triplets of 5.2 and return them, in order, so that their cost is visible and the same result can be written with `program`.

| Call | Writes |
|---|---|
| `put(row, column, text, style?) => TeletextTriplet[]` | Set Active Position; then the Foreground Colour, Background Colour, Additional Flash Functions and Display Attributes triplets the style needs (Table 29); then a character triplet for each character that differs from the Level 1 page's (G0 with its diacritical mark, or G2, as the encoder chooses, 5.8); then, after the run, the triplets that restore the attributes in force beyond it, so that it touches no neighbour. `fallback` writes Level 1 characters in the same cells of the page plane. `style.flash: true` is normal flash at the slow rate. |
| `fill(row, column, rows, columns, { foreground?, background? }) => TeletextTriplet[]` | For each row, Set Active Position, the colour triplets at the first column, and the triplets that restore what follows after the last. |
| `fullRowColour(row, colour, { toBottom? }) => TeletextTriplet[]` | One Full Row Colour triplet. |
| `fullScreenColour(colour) => TeletextTriplet[]` | One Full Screen Colour triplet. |
| `clear()` | Empties the local enhancement data; the Local Object definitions stay. |
| `cost() => TeletextTripletCost` | The report below. |

**The triplet-cost report.** `cost()` returns `{ limit, used, packets, byFunction, byObject }`:
- `limit` is `LOCAL_TRIPLETS`, 208: 16 packets X/26 (designation codes 0 to 15, clause 9.4.1) of 13 triplets each (clause 12.3.1). Some Level 1.5 decoders read only designation codes 0 to 14 (clause 10.1), so a page meant for every one of them keeps to 195 (`limits.level15Triplets`), which the report shows and the host does not enforce;
- `used` counts every triplet: the program's, the encoders', the bitmap's colours (5.11), the controls' (5.7), the Termination Markers and the Local Object definitions;
- `packets` is the packets X/26 the data fills;
- `byFunction` counts triplets by Table 27 function name, the Termination Markers as `"terminationMarker"` and the Object Definition triplets included;
- `byObject` counts each Local Object's triplets by id, its Object Definition triplet included.

A call that would take `used` past 208 throws `RangeError LOCAL_TRIPLETS` and changes nothing.

**The cheap idiom.** A band behind Level 1 text is one Full Row Colour triplet to the bottom with Black Background Colour Substitution, where a fill writes at least two triplets a row (Table 28, S1 S0 = 11; Table 4 triplet 13 bit 15; examples t02 and t03).

**Counting incrementally (DEC-7699 item 10's G0).** The host keeps each plane row's own triplets (its marks, its sets and its Set Active Position) as they were last laid out, and an edit lays out again only the rows it changed: every row when the settings change, otherwise the rows whose plane, overlay, bitmap colours or controls differ. The page's count is then the merge of those rows with the encoders' runs, the Termination Marker and the Local Objects, walked without being built, so it is the full layout's length by construction; the stream itself is built only for the step's BATCH. An edit of the plane alone (`put`, `codes`, `blit`, `clear`, `scroll`, a cell program, a surface's `present`) changes the plane in place with a copy kept, and restores the copy when it is refused; any other edit works on a copy of the page, as before. It is not a call: the report is the same as a full re-encoding's, and the fuzz target `script_triplet_count` (section 11.4) asserts that after any sequence of edits.

### 5.4 Objects (clause 13)

An object is a set of triplets defined once and invoked where it is needed. Clause 13 defines three types, whose attributes act differently (clauses 13.3 to 13.5):

| Type | Definition row mode | May hold | Its attributes act |
|---|---|---|---|
| Active | 10101 | Column triplets, Set Active Position, Origin Modifier, Adaptive and Passive Object Invocations, Full Row Colour, Full Screen Colour | "the same effect as they would have if they were placed in the local enhancement data ... at the current Active Position": to the end of the row, over the Level 1 page's characters too |
| Adaptive | 10110 | Column triplets, Set Active Position, Origin Modifier, Passive Object Invocations ("Adaptive Objects may invoke Passive Objects only") | From the page's attributes, between its first and last cell on a row |
| Passive | 10111 | Column triplets and Set Active Position ("Passive Object cannot invoke objects of any type") | From white on black at normal size, only where it defines a character |

The declarations enforce this nesting by type: an object's `triplets` are `TeletextActiveObjectTriplet`, `TeletextAdaptiveObjectTriplet` or `TeletextPassiveObjectTriplet`, so a Passive Object holding an invocation does not type-check, and the host refuses it with `RangeError` naming clause 13.5. Every Table 29 attribute is available inside an object. Active Position (0, 0) is the object's origin, which is the Active Position where it is invoked (clause 13.7).

| Call | Writes |
|---|---|
| `defineObject(id, { type, usage?, triplets }) => number` | A Local Object (clause 13.1): its Object Definition triplet and its triplets, after the local enhancement data's Termination Marker, within the same 208. `usage` is the levels it is for, the definition's address bits S1 S0 (Table 28): `"2.5"`, `"3.5"` or `"2.5-and-3.5"`, the last by default. Defining invokes nothing. Defined again with the same triplets it sends nothing; with others it replaces the definition. Returns the triplets it spends. A Local Object's own triplets are at most 206: 208 less the Termination Marker and its definition triplet. |
| `removeObject(id)` | Removes the definition and frees its triplets; an invocation of it then is refused, so a program or sprite that invokes it must be changed first. |
| `block(columns, rows) => TeletextBlock` | A rectangle of 1 to 40 by 1 to 23 cells to build a definition in: `cell(row, column, { char?, sixels?, foreground?, background?, separated? })` (a mosaic as six bits, bit 0 top left to bit 5 bottom right, clause 15.6.1), `sixels(lines, style?)` (lines of `"0"` and `"1"`, two characters a cell across and three lines a cell down), `text(row, column, text, style?)`, and `definition("passive" \| "adaptive")`, which writes Set Active Position, Foreground and Background Colour, and Block Mosaic Character from the G1 Set or G0 Character triplets. A cell never set is not written, so what is beneath shows. |

**Invocation and references.** An object is invoked by an invocation triplet in the local enhancement data (5.2), by an Active or Adaptive object, or by a sprite (5.7). Its reference (Table 28, Object Invocation) is:
- **local,** `{ source: "local", id }`: a Local Object of this page, by the id `defineObject` gave it; the host writes its packet designation code and triplet number;
- **public,** `{ source: "public", objectNumber }`: an object of a Public Object Page (POP) the page links;
- **global,** `{ source: "global", objectNumber }`: an object of a Global Public Object Page (GPOP).

The object number is the 9-bit N8 to N0, 0 to 511 (Table 28), as the channel's object pages define it; "A Local Object may not be invoked by a global or public object" (clause 13.6). An Active Object may be invoked only from the local enhancement data. At most `OBJECT_INVOCATIONS_PER_TYPE` (127) invocations of each type reach one display page, sprites' and side panels' included (Annex A.8 item 1).

**Priority** (clause 13.2), highest first: "Passive Objects, Adaptive Objects, Local enhancement data, Active Objects, Level 1 page".

### 5.5 Side panels (clause 12.5)

A side panel is a column area beside the 40-column page: the right panel is columns 40 to 55 and the left panel columns 56 to 71 (clause 12.5.3), together 16 columns. `page.settings({ sidePanels })` declares them in X/28/0 Format 1 (Table 4, triplet 2 bits 4 to 10), with every field required:

| Field | Bit | Meaning |
|---|---|---|
| `leftSidePanel` | 4 | A left panel. |
| `rightSidePanel` | 5 | A right panel. |
| `sidePanelStatusFlag` | 6 | `"level-3.5-only"` (0, "required at Level 3.5 only") or `"levels-2.5-and-3.5"` (1, "required at Levels 2.5 & 3.5"). |
| `numberOfColumnsInSidePanels` | 7 to 10 | The left panel's width, 0 to 15; the right panel is 16 minus it. With one panel, 0 means 16 columns. |

The panels' content "is transmitted via objects only" (clause 12.5). A column address cannot exceed 39 (a six-bit address field, clause 12.3.1), so a script reaches a panel by invoking an object after an Origin Modifier whose column offset is 40 to 71: "The valid range is 0 to 71 ... allowing access to the side-panels" (Table 28; example t06). An object may not spread from a panel into the page (clause 12.5.4 rule 4). A receiver without side panels shows the 40-column page alone.

### 5.6 The Colour Map, entry 8 and Colour Table Re-mapping (clause 12.4, Table 30)

The Colour Map is four CLUTs of eight entries, 32 in all (Table 30). CLUT 0 is the eight Level 1 colours; CLUT 1 is their half-intensity forms with entry 0 transparent; CLUTs 2 and 3 are redefinable at Level 2.5 by packet X/28/0 Format 1, and CLUTs 0 and 1 at Level 3.5 by packet X/28/4 (clause 12.4).

| Call | Writes |
|---|---|
| `colourMap.define(name, colour, { level35? }) => number` | Allocates the next free entry of CLUTs 2 and 3 (16 to 31, `TELETEXT_DEFINABLE_COLOURS`), and sets it by X/28/0 Format 1. With `level35`, it also allocates in CLUTs 0 and 1 by X/28/4, which only a Level 3.5 receiver shows. `colour` is `"#rgb"`. `name` is the script's own, kept for the budget report. A seventeenth at Level 2.5 is `RangeError TELETEXT_DEFINABLE_COLOURS`. |
| `colourMap.set(entry, colour)` | Redefines an entry: every cell drawn in it changes and no cell is rewritten. Entries 16 to 31 by X/28/0 Format 1; 0 to 7 and 9 to 15 by X/28/4, shown at Level 3.5 only. |

**Entry 8.** CLUT 1 entry 0 is "Transparent ... (fixed)" at Levels 2.5 and 3.5 (Table 30; Table 10: "CLUT 1, entry 0 is always transparent"), and is excepted from redefinition at Level 3.5 (Table 25). `define` never allocates it, and `set(8, ...)` is `RangeError` naming Table 30. Selecting entry 8 as a colour stays legal, to let what is beneath show.

**Colour Table Re-mapping.** `page.settings({ colourTableRemapping: { foregroundClut, backgroundClut } })` makes the Level 1 page's spacing colours take their entry from other CLUTs (Table 4, triplet 13 bits 16 to 18: "Colour Table Re-mapping for use with Spacing Attributes"). The field is three bits, so only Table 4's eight pairs exist, foreground then background: 0/0 (000), 0/1 (001), 0/2 (010), 1/1 (011), 1/2 (100), 2/1 (101), 2/2 (110), 2/3 (111). With 2/3, a spacing colour n draws entry 16 + n as a foreground and 24 + n as a background at Levels 2.5 and 3.5, while Levels 1 and 1.5 show CLUT 0 (example t07). Black Background Colour Substitution is 5.1's.

Colour changes are not rate-limited: the owner removed the colour-change cap of version 2 (`MAX_COLOUR_SETS_PER_SECOND`, DEC-7724) with every other constraint taken from WCAG (DEC-7729). An entry changes as often as the script sets it, every tick if it likes: the browser removed its own copies of the cap, in the script library and the decoder, on 16 December 2026 (TODO-7721, TODO-8342).

### 5.7 Sprites and controls by id (NeoTeletext's own)

Sprites and controls are NeoTeletext's own layer, named by an id the script gives (section 3.9), with the common vocabulary `set`, `remove`, `hits`, `overlaps`, `bounds`, `animate`, `layer` and `order`.

**Sprites** (ANIM-7, ANIM-8). A sprite is NeoTeletext's SPRITES record invoking an object at a position. `sprite(id, { frames, row, column, rows, columns, layer?, order?, shown?, detectable?, wheel?, label?, class? })`:
- `frames` are 1 to `MAX_OBJECT_FRAMES` (4,083, the frame pool one SPRITES record fills, ANIM-7; DEC-8346 item 3) objects: Local Object ids, or public and global references (5.4). The frames of all the page's sprites together, the page script's and the channel script's, are at most `MAX_POOLED_FRAMES` (4,083, the engine's frame pool of a sub-page: the most one SPRITES record carries in a record frame's 8,184 bytes, DEC-8017, DEC-8346 item 3); a `sprite` or `set` that would pass it is a `RangeError MAX_POOLED_FRAMES` and changes nothing, so a declaration the receiver cannot hold is never sent. The frame in force is invoked as an Object Invocation at the sprite's origin would invoke it (ANIM-8). A sprite's type is its object definition's; there is no `kind`;
- `row`, -24 to 24, and `column`, -39 to 39, are the origin; no cell outside rows 1 to 23 or columns 0 to 39 is drawn;
- `rows`, 1 to 23, and `columns`, 1 to 40, are the cells the sprite may write from its origin, and its rectangle for picking, `hits` and `overlaps` (ANIM-13);
- `layer` is 1 to 3 (2 by default) and `order` -128 to 127 (0 by default);
- `label` is plain text of at most `MAX_LABEL_BYTES`.

An id used again replaces the sprite. `set(target, changes) => number` and `remove(target) => number` take an id or a class (`".rock"`) and send the SPRITES record again; `remove` frees the sprites' places of `MAX_SPRITES` (127, EN 300 706 Annex A.8's invocations of one object type, ANIM-7) and forgets their ANIMATE states, and their objects stay defined. A sprite's frame is one invocation in the enhancement walk, so a page's sprites and its own invocations together stay within Annex A.8's 127 of each type (`OBJECT_INVOCATIONS_PER_TYPE`), which the engine enforces. Sprites are drawn at Levels 2.5 and 3.5 only.

**Stacking.** Clause 13.2's order holds whatever the layers: a sprite whose frame is Passive lies over one whose frame is Adaptive, and both over the local enhancement data and the page. `layer`, then `order`, then the sprite's number decide among sprites whose frames are of one type, the later invoked on top (ANIM-8).

**Controls** (the engine's decision E.127). `control(id, row, column, columns, { joined?, label?, class? })` declares cells the page answers itself, as triplet column mode 00101: the receiver shows the hover and pressed looks with no script running. `joined` continues the control that ends on the row above at the same column and width, as one more row of one target. Each control row costs one local triplet; at most `MAX_CONTROLS` (202, the engine's `neoteletext_core::controls::MAX_CONTROLS`, every control the 208 local triplets can declare; 32 before the engine's DEC-8349), counted apart from the sprites: the receiver keeps an animation state for every sprite and every control at once (`MAX_SPRITES + MAX_CONTROLS`, 159; ANIM-6). Controls are removed with `remove`. *Amended on 13 December 2026 for DEC-8009:* sprites were at most 32 and shared their places with controls, and a sprite's frames were at most 16.

**Animation.** `nt.teletext.animation` is the ANIMATE record (ANIM-6) on sprites and controls:

| Call | ANIMATE operation | Takes |
|---|---|---|
| `move(id, row, column)` | 15 | Sprites. Row then column, as every teletext call takes them. |
| `show(id)`, `hide(id)` | 5, 6 | Sprites and controls. |
| `order(id, layer, order)` | 16 | Sprites; layer 1 to 3, order -128 to 127. |
| `frame(id, frame)` | 17 | Sprites; frame 0 to 65,535. |
| `cycle(id, first, last, periodTicks, { once? })`, `stopCycle(id)` | 18, 19 | Sprites. |
| `look(id, "hover" \| "pressed" \| null)` | 7 | Controls. |
| `reset(id)` | | Sprites and controls: forgets every value the script set. |

`animate(id, keyframes, timing) => NtAnimation` is host-run animation (section 3.9): the keyframes give `row`, `column`, `shown` and `frame`, and the host sends only ANIMATE moves, shows, hides and frames each tick, with no script running.

**Events and queries.** `on(type, target, handler)` listens to a detectable sprite, a control, or a class of them (section 4.3); a listener on a sprite that is not detectable is a `TypeError`. `bounds(id)` gives a sprite's or control's cells at this tick (`x` the column, `y` the row, `width`, `height`), or null while hidden; `overlaps(a, b)` and `hits(id, target)`, topmost first, compare cells (section 4.4).

### 5.8 Text, the encoder and languages

- Text is encoded by the engine's own encoder, `neoteletext_formats::write_runs` (the server's path, DEC-2199), into the page's character sets (clause 15): a G0 code with the national option sub-set (Tables 35 and 36); ESC (1/11) to the second G0 set (clause 15.3); an X/26 G0 character with a diacritical mark or a G2 character (Table 29); NeoTeletext's own row-set triplet. Marks and G2 characters cost local triplets (5.3).
- The page's language is the manifest's `language`, a BCP 47 tag from the engine's list. `page.put`, `enhancement.put` and RUNS (5.9) take `language` for one run in another.
- **A character the page's sets cannot show is refused, never substituted:** `TypeError` naming the character (the engine's `RunFault::Unshown`).
- `measure(text, { language? }) => number` gives the cells the text takes, ESC codes included; `languages()` lists the engine's languages as `{ tag, name, direction }`. The renderer-independent text tools, `nt.text.runs`, `measure` and `wrap`, are section 3.10's.
- G3 line-drawing and smoothed-mosaic characters (Table 48) are not text: they are written by their codes, with `g3CharacterAtLevel15` or `g3Character` (5.2; example t04).

### 5.9 Cell programs, `page.program()` (DEC-7699 item 10's G1)

A cell program is many cell operations on the page plane in one call, checked whole and then applied, so that a game's field or a scrolling list costs one host call a step. It is NeoTeletext's own; what it writes is clause 12.2's rows. `page.program()` returns a builder; each call adds one sub-operation and returns the builder; `commit() => number` sends it as operation 120 `TT_PROGRAM` and returns the number of cells changed.

| Sub-operation | Builder call | Meaning |
|---|---|---|
| FILL | `fill(row, column, rows, columns, code)` | Every cell of the rectangle takes `code`, 0x00 to 0x7F. |
| COPY | `copy(row, column, rows, columns, toRow, toColumn)` | Moves a rectangle as `memmove` does, so overlapping moves are safe. A scroll in any direction is a COPY and a FILL. |
| CODES | `codes(row, column, rows, columns, codes)` | A rectangle of codes, row by row: `rows × columns` bytes. |
| RUNS | `runs(row, [{ column, text, style? }, ...])` | Several `put`s on one row, with 5.1's column rules. |
| BOX | `box(row, column, rows, columns, foreground, separated?)` | A frame of G1 mosaics around a rectangle, with its Mosaic colour (1/1 to 1/7) in the cell before each row, as `put` places attributes. |

- **Differencing.** The program is applied to a copy of the plane, each sub-operation seeing what the ones before it wrote; the copy becomes the page's plane only when every sub-operation applied and the page's triplets fit, and `commit()` returns the number of cells that differ from before the program (a cell written and written back counts nothing). Only rows that changed leave in the step's frame. The script never compares frames itself.
- **Encoding.** As section 10.2's programs: a sub-operation is its number then its ints; a string is its length in code points then each code point (NFC, as `put` normalises); bytes are their length then the bytes four to a word, least significant first. The words after each sub-operation's number:

  | Sub-operation | Number | Words |
  |---|---|---|
  | FILL | 1 | row, column, rows, columns, code |
  | COPY | 2 | row, column, rows, columns, toRow, toColumn |
  | CODES | 3 | row, column, rows, columns, then the codes as bytes, exactly `rows × columns` of them (another length is a `TypeError`) |
  | RUNS | 4 | row, the number of runs (0 to 40), then for each run operation 100's ints after its row (column, foreground, background, size, flags, language) and its text as a string |
  | BOX | 5 | row, column, rows, columns, foreground (1 to 7), separated (0 or 1) |

- **COPY** copies whole cells, the marks and sets of the overlay with their codes, and reads the whole source before writing, so an overlapping move in any direction is safe. Its destination is a rectangle of the same size and must lie in rows 1 to 23 and columns 0 to 39 too.
- **BOX** writes, in the cells before each row of the rectangle, Separated Mosaics (1/10) when `separated`, then the Mosaic colour (1/1 to 1/7); each such cell must be a space or already that code, as `put` asks of its attribute cells (`RangeError TELETEXT_ATTRIBUTE_CELL`), and the rectangle's column must leave room for them. A contiguous box writes no form code: a row starts contiguous (clause 12.2). It then writes the frame only: the top row's cells take the top two sixels, the bottom row's the bottom two, the left column's the left three and the right column's the right three, a corner the union of its two edges and a one-cell box all of its own (clause 15.6.1's bit order); the cells inside are left as they are.
- **RUNS** plans each run as `put` does on the plane as the program has left it, so its attribute cells and the row a double-height run hides are checked there.
- **Bounds and errors.** At most `MAX_PROGRAM_WORDS` (65,536) words, as many as one host call's payload carries (`MAX_HOST_BYTES` of four bytes a word), with as many sub-operations as they hold: each sub-operation is at least one word, so no count of them is kept (DEC-8338; `MAX_PROGRAM_OPERATIONS` was withdrawn), and the program's work is held to its entry's deadline by the host's clock (section 3.2); rectangles within rows 1 to 23 and columns 0 to 39; never on rows the bitmap owns or cells a mosaic surface owns (`TypeError`, as for `put` there); each run's text at most `MAX_TEXT_CHARS`; diacritical marks counted against `LOCAL_TRIPLETS`. A program that breaks any rule is refused whole, with `RangeError` or `TypeError` naming the sub-operation's index and the bound, and changes nothing. Every word, count, rectangle, code, colour and string length is checked before the plane is read; what depends on the plane as the program leaves it (a run's attribute cells and characters, a box's attribute cells, the cells a run writes on a surface or the bitmap's rows, the page's triplets) is checked as it is applied, and a refusal there restores the plane.
- **Cost.** Checking is linear in the words. Applying is at most 920 cells a sub-operation, plus the encoder's linear cost for RUNS, plus one incremental triplet update (G0) for each row touched. The host reads the clock every `GRAPHICS_CHECK_UNITS` (4,096) words read, cells written or characters encoded, and its time is the script's (section 3.2). A call that finds the script's time spent ends the entry it runs in, as section 3.2's time limit does: it is not an error the script can catch, and the context is not entered again.
- **The channel context** may not run a cell program: the plane is the page's (`TypeError`, section 3.1).

### 5.10 Mosaic surfaces, `nt.teletext.mosaic` (DEC-7699 item 10's G2)

A mosaic surface is a one-bit pixel buffer over a rectangle of cells, presented as G1 block mosaics (Table 47). It is NeoTeletext's own; what it writes is clause 12.2's rows and clause 15.6.1's mosaics.

`mosaic(row, column, rows, columns, { foreground, background?, separated? }) => TeletextMosaicSurface` (operation 140 `TT_SURFACE`) makes a surface of `columns × 2` by `rows × 3` pixels. Its Mosaic colour code (Table 26, 1/1 to 1/7), and with `background` New Background or Black Background, lie in the cell or cells before each row, which must be free, as for `put`; Separated Mosaics (1/10) with `separated`. It is single-coloured: per-sixel colour is the bitmap's (5.11).

| Call | Operation | Meaning |
|---|---|---|
| `clear()`, `set(x, y, on)`, `line(x0, y0, x1, y1)`, `rect(x, y, width, height, { fill? })`, `bits(x, y, width, height, data)` | 141 `TT_SURFACE_DRAW` | Draw into the surface. `bits` is a packed one-bit image, rows from the top, each row starting on a new byte, most significant bit first. A coordinate outside the surface is a `RangeError`: nothing is clipped. |
| `present() => number` | 142 `TT_SURFACE_PRESENT` | Converts each cell's six pixels to its G1 code in clause 15.6.1's bit order (bit 0 top left to bit 5 bottom right, as `block.sixels`), then writes the codes through the cell programs' differencing. Returns the cells changed. |
| `remove()` | 143 `TT_SURFACE_REMOVE` | Ends the surface; its cells keep what they show. |

Making a surface writes its attribute cells and presents it blank (every cell 2/0, the empty mosaic), and returns its handle; the background's codes come first, as `put` places them (section 5.1): Black Background (1/12) for black, otherwise the colour's alphanumeric code and New Background (1/13); then Separated Mosaics when asked; then the Mosaic colour. The cells before each row must be spaces or already those codes (`RangeError TELETEXT_ATTRIBUTE_CELL`).

The surface owns its rectangle and its attribute cells: `put` (and the row a double-height `put` hides), `codes`, `blit`, `clear` and `scroll` over its rows, `enhancement.put`'s Level 1 fallback, cell programs, another surface and the bitmap's `rows` (or the bitmap's first `present`, which takes rows 1 to 23) there are a `TypeError`. A surface may not lie on rows the bitmap owns. At most `MAX_SURFACES` (460) surfaces a page context (`RangeError MAX_SURFACES`): surfaces never meet, and the smallest owns two cells, its cell and the attribute cell before it, so the plane's 920 cells hold 460 (DEC-8338). Their pixels together are at most the plane's sixels, `BITMAP_WIDTH × BITMAP_HEIGHT`, and their buffers are counted in `MAX_HOST_STATE_BYTES` at their most. A handle names one surface for its life: a removed surface's handle, or a number that was never one, is a `TypeError`. A line is at most 149 pixels of work, a rectangle or `bits` at most 5,520, and `present` at most 920 cells.

The surface program (operation 141's `Int32Array`, encoded as cell programs are):

| Sub-operation | Number | Words |
|---|---|---|
| CLEAR | 1 | none: every pixel off |
| SET | 2 | x, y, on (0 or 1) |
| LINE | 3 | x0, y0, x1, y1: the pixels on, both ends included, by Bresenham's algorithm as the bitmap's `line` |
| RECT | 4 | x, y, width, height, fill (0 an outline one pixel thick, 1 filled): the pixels on |
| BITS | 5 | x, y, width, height, then the image as bytes, exactly `height × ⌈width ÷ 8⌉` of them; each bit sets its pixel on or off |

A coordinate outside the surface, or a width or height of 0 or past its edge, is `RangeError MOSAIC_SURFACE`; nothing is clipped. The program is checked whole before a pixel changes, so a refused one changes nothing. Drawing changes only the surface's pixels: nothing shows until `present`.

The prelude gathers a surface's drawing calls into one surface program, checking each coordinate at the call that gives it, and sends it as operation 141 before `present`, and before a call that would take it past `MAX_PROGRAM_WORDS`; `remove` discards what is gathered. It is not sent at the end of a step: drawing shows only at `present`, so a program held across steps shows nothing sooner by being sent. The channel context may not make one.

### 5.11 The sixel bitmap, `nt.teletext.bitmap` (DEC-7245)

A double-buffered bitmap of `BITMAP_WIDTH` by `BITMAP_HEIGHT` sixels (80 by 69: two a cell across and three down, over columns 0 to 39 and rows 1 to 23), one colour a sixel, converted into characters and attributes (DEC-7245). The script draws into the back buffer; nothing shows until `present()`.

| Call | Meaning and bounds |
|---|---|
| `rows(first, last)` | The rows the bitmap owns, 1 to 23 by default. While it owns a row, `page.put`, `codes`, `blit` and cell programs on that row throw `TypeError`; text there is `bitmap.text`. |
| `clear(colour = 0)`, `set(x, y, colour)`, `get(x, y) => number`, `line(x0, y0, x1, y1, colour)`, `rect(x, y, width, height, colour, { fill = true })` | Draw in the back buffer, which `get` reads: it is the script's own. Coordinates outside are clipped, whatever they are: a line or a rectangle is clipped to the bitmap before a sixel is visited, so its work is at most the bitmap's whatever its ends, and a rectangle of negative width or height covers nothing (DEC-8338 withdrew `MAX_BITMAP_COORDINATE`, 1,024). `get` outside the bitmap is `undefined`. |
| `blit(x, y, width, height, data: Uint8Array, { transparent = 255 })` | One byte a sixel; a byte equal to `transparent` leaves the sixel as it is. The array is copied. |
| `text(row, column, text, { foreground?, background? })` | Reserves cells for characters; those cells hold no sixels until cleared. The options are `foreground` and `background` alone; any other member is a `TypeError`. The browser's integration branch read `ink` and `paper` and ignored the documented names; its branch `audit-fixes` reads these and refuses others (TODO-8025, "What stays"; uncommitted when this was written). |
| `present() => { cells, lossy }` | The conversion below; sends only what changed. |

**Colours.** A sixel's colour is 0 to 7, or a defined entry 16 to 31 (5.6).

**How `present()` reduces a cell, and what `lossy` counts** (decided by this section for version 3; TODO-7733 step 8). The conversion is the engine's one converter (`neoteletext_picture::bitmap::present`, the engine's DEC-7355), so that there is one converter and this text describes it:
1. **The cell rule.** A mosaic cell shows one foreground and one background colour. Of a cell's six sixels the commonest colour is the background and the next commonest the foreground; a tie goes to the lower entry number; a sixel of any third colour is drawn in whichever of the two is nearer in squared 12-bit RGB distance.
2. **At Levels 2.5 and 3.5,** each row is written either with X/26 Foreground and Background Colour triplets, which take no cell, or by the Level 1 rule below, rows from the top:
   - with triplets, the row's Level 1 codes are a mosaic colour code in column 0 and a mosaic in every other cell, a colour triplet is written only where a cell's colour differs from the colour in force (Table 29: a colour holds to the end of the row), column 0's mosaic is shown by a Block Mosaic Character triplet, and a cell of two colours is drawn whichever way round costs fewer triplets;
   - the row is written by the Level 1 rule when that draws exactly the same cells, so that no triplet is spent on what spacing attributes already show, and when its triplets do not fit in what the page has left of `LOCAL_TRIPLETS`; otherwise with triplets. A row with triplets costs them and one more for its row address.
3. **At Levels 1 and 1.5,** and for a row that takes the Level 1 rule, the colours are CLUT 0's eight (a defined entry is drawn in the nearest of them), every change is a spacing attribute in a cell of its own (Table 26), and the row written is the one with the least colour error: the sum, over the row's 240 sixels, of the squared 12-bit distance between the colour asked and the colour drawn, a reserved character not drawn counting more than any six sixels can. Between rows of equal error the one with fewer attributes is written. So a colour change goes in a cell that is empty where there is one, and where there is none the row gives up whatever costs least: a cell to the attribute, which under Hold Mosaics repeats the mosaic before it, or cells drawn in the colours in force. Black is never a foreground at Level 1, since 0/0 and 1/0 have no response there (Table 26).
4. **`cells`** counts the cells that look different from the frame shown before.
5. **`lossy`** counts the cells of the owned rows that do not show exactly what was asked: a sixel drawn in another colour than its own (by the cell rule, or by a row that took the Level 1 rule), or a reserved character not shown. At Levels 1 and 1.5 what is asked is each sixel's colour as the nearest of CLUT 0's eight, so a defined colour is not itself counted as lost there; only a further loss is.

The work of a present is fixed by the page, not by the input, and the buffers are fixed in size. The bitmap's triplets are paid for from the same `LOCAL_TRIPLETS` as everything else (5.3).

**How the models layer.** The bitmap, cell programs, mosaic surfaces and `page` write the same Level 1 plane, each on the rows or cells it owns. The local enhancement data lies over the plane; objects and sprites lie in clause 13.2's order (5.4, 5.7); controls are cells of the plane.

### 5.12 What is left out, and the departures that stand

**Left out, each with its reason** (DEC-7732 version 5 item 9):

| Clause or table | What | Reason |
|---|---|---|
| Clause 14; Table 28 row mode 11000 (DRCS Mode); Table 29 column mode 01101 (DRCS Character Invocation) | DRCS of every kind | Banned: REQ-2196 (the owner: "we do not want any form of bitmap graphics") and DEC-7800 (the owner: "we do not support ANY DRCS in teletext or regis"). Neither function has a form, and a page that carries them shows the Level 1 characters beneath (DEC-619). |
| Table 29 column mode 01110 (Font Style, Level 3.5) | Proportional spacing, bold, italics | The engine draws no font style but underline (its decision E.96): offering it would draw nothing. |
| Table 28 row modes 01000 to 01101; Table 29 column mode 00110 | The PDC triplets | Programme delivery control, which presents nothing. |
| Table 28 row mode 00111; clause 9.3 | Address Display Row 0, rows 0 and 24 | The receiver's: the header with its security indicators and clock, and the navigation row. |
| Clause 9.3.1 | The header's control bits C4 to C14 | The receiver's. Erase is `page.clear`; the national option is the language (5.8); newsflash and subtitle frame a television picture NeoTeletext does not have. |
| Clauses 9.6 and 9.7 | X/27/0 links and row 24's prompts | The page file's and the receiver's; a script navigates with `nt.navigate`. |

**The departures that stand** (TODO-7733 step 7; DEC-7732 version 5 item 9): in teletext none changes a form the standard defines. NeoTeletext's own records and calls (sprites and the SPRITES record, ANIM-7; controls, the engine's E.127; the sixel bitmap, DEC-7245; cell programs and mosaic surfaces, DEC-7699 item 10) are labelled as NeoTeletext's wherever they appear, and each writes only the standard's rows, triplets and packets.

### 5.13 Worked examples

The examples are files of `api/examples/`, type-checked by the gate against the generated declarations with `strict`, `exactOptionalPropertyTypes`, `noUnusedLocals` and `noUnusedParameters`. The triplets each comment expects, written (address, mode, data), are proved by TODO-7734's round-trip tests.

**A page** (`t01-page.teletext.ts`, page 101): a title, an index, a band and a clock.

```ts
/*! nt
{ "api": 3, "renderer": "teletext", "tick": 60, "keys": ["1", "2"], "pointer": "press" }
*/
const tt = nt.teletext;
tt.page.put(1, 2, "HARBOUR NEWS", { foreground: "yellow", size: "double-height" }); // 0/13 at column 0, 0/3 at 1
tt.page.put(4, 1, "1 Shipping forecast", { foreground: "cyan" });
tt.page.put(5, 1, "2 Tide tables", { foreground: "cyan" });
const amber = tt.colourMap.define("amber", "#fa0");
tt.enhancement.fill(22, 0, 1, 40, { background: amber, foreground: 0 }); // X/26: no neighbour touched
tt.enhancement.put(3, 2, "Updated hourly", { foreground: "white", underline: true, flash: { mode: "invert", rate: "slow" } });
tt.control("forecast", 4, 1, 19, { label: "Shipping forecast" }); // hover and pressed looks are the receiver's
tt.on("pointerup", "forecast", () => nt.navigate("102"));
nt.addEventListener("keydown", (e) => {
  if (e.key === "1") { nt.navigate("102"); e.preventDefault(); }
  else if (e.key === "2") { nt.navigate("103"); e.preventDefault(); }
});
nt.addEventListener("tick", () => {
  tt.page.put(22, 31, new Date().toTimeString().slice(0, 8), { foreground: "white" });
});
```

**A small game** (`t02-boat.teletext.ts`, page 110): a boat steered between rocks. The boat and rocks are Local Objects defined once and invoked by sprites; the sea is one Full Row Colour triplet to the bottom with Black Background Colour Substitution, not a fill of every cell.

```ts
/*! nt
{ "api": 3, "renderer": "teletext", "tick": 6, "keys": ["ArrowLeft", "ArrowRight", " "] }
*/
const tt = nt.teletext;
const sea = tt.colourMap.define("sea", "#024");              // CLUT 2 or 3, X/28/0 Format 1
tt.page.settings({ blackBackgroundColourSubstitution: true });
tt.enhancement.fullRowColour(3, sea, { toBottom: true });   // (43, 00001, S1 S0 = 11 and the entry)
// The boat is Passive and the rocks Adaptive, so the boat lies over a rock whatever their layers (clause 13.2).
tt.defineObject("hull", tt.block(3, 2).sixels(["011110", "111111", "111111", "100001", "100001", "000000"], { foreground: 7 }).definition());
tt.defineObject("rock", tt.block(2, 1).sixels(["0110", "1111", "1111"], { foreground: 3 }).definition("adaptive"));
tt.sprite("boat", { frames: ["hull"], row: 21, column: 18, rows: 2, columns: 3, layer: 2, label: "Boat" });
let boatColumn = 18;
let rocks: { id: string; row: number; column: number }[] = [];
let next = 0, score = 0, over = false;
nt.addEventListener("tick", () => {
  if (over) return;
  if (nt.keys.down("ArrowLeft") && boatColumn > 0) boatColumn--;
  if (nt.keys.down("ArrowRight") && boatColumn < 37) boatColumn++;
  tt.animation.move("boat", 21, boatColumn);                // row, then column
  if (Math.random() < 0.2 && rocks.length < 12) {
    const id = `rock-${next++}`;
    const column = Math.floor(Math.random() * 38);
    tt.sprite(id, { class: "rock", frames: ["rock"], row: 3, column, rows: 1, columns: 2, layer: 1 });
    rocks.push({ id, row: 3, column });
  }
  if (tt.hits("boat", ".rock").length > 0) { over = true; tt.colourMap.set(sea, "#400"); }
  rocks = rocks.filter((rock) => {
    if (rock.row >= 22) { tt.remove(rock.id); score++; return false; } // frees its place of the 32
    rock.row++;
    tt.animation.move(rock.id, rock.row, rock.column);
    return true;
  });
  tt.page.put(1, 30, "SCORE " + String(score).padStart(3, "0"), { foreground: "white" });
});
```

**The standard's functions, one example each.** Each file's comment gives the triplets expected.

| Example | What it shows | Expected (address, mode, data) |
|---|---|---|
| `t03-row-colours.teletext.ts` | Full Row Colour with Black Background Colour Substitution: coloured bands behind Level 1 text with no cell spent (Table 28; Table 4 triplet 13 bit 15) | (41, 00001, 0x04) row 1 only, entry 4; (43, 00001, 0x70) rows 3 to 23, S1 S0 = 11, entry 16; (45, 00001, 0x71) rows 5 to 23, entry 17; the Termination Marker (63, 11111, 0x07). Four triplets of 208. |
| `t04-g3.teletext.ts` | G3 line drawing in both of Table 29's forms, with Level 1 fallback characters beneath (Table 25) | For the box's first row: (45, 00100, 10); (10, 00010, 0x52); (11, 00010, 0x51) to (18, 00010, 0x51); (19, 00010, 0x53). 32 triplets with the edge and the Termination Marker. |
| `t05-active-object.teletext.ts` | An Active Object defined once and invoked on any menu line (clause 13.3) | The definition: Active Object Definition, (0, 00011, 0x04), (0, 00000, 0x03). Each invocation: (44, 00100, 2); (address, 10001, data) of the local object, source 01. |
| `t06-side-panel.teletext.ts` | A right side panel of 16 columns through a Passive Object and an Origin Modifier (clause 12.5; Table 28) | X/28/0 Format 1: Right Side Panel 1, Side Panel Status Flag 1, Number of Columns 0. X/26: (41, 00100, 0); (40, 10000, 40); (address, 10011, data). |
| `t07-remapping-and-fallback.teletext.ts` | Colour Table Re-mapping 2/3 and an accented word by X/26 over its Level 1 fallback (Table 4; Table 25) | X/28/0 Format 1 triplet 13 bits 16 to 18 = 111; X/26 for "Café": (43, 00100, 1); (4, 10010, 0x65), "e" with the acute of column 4 of G2; the Termination Marker. |
| `t08-cell-program.teletext.ts` | A scrolling list as one cell program a step (5.9) | Rows 4 to 19 hold rows 5 to 20 as they were; row 20 holds 0x06 at column 0, then the new line. |
| `t09-mosaic-surface.teletext.ts` | A ball bouncing on a mosaic surface (5.10) | Column 1 of rows 3 to 20 holds Mosaic Green, 0x12; the box's top edge between its corners holds 0x23. |

## 6. The ReGIS API, `nt.regis`

`nt.regis` is ReGIS as the VT330/VT340 Programmer Reference Manual, Volume 2 (VT; "the manual" in this section) defines it, with NeoTeletext's numbered drawings (ReGIS v2, `regis-v2.md` in neoteletext-renderer-regis; DEC-7748) and the ANIMATE record (AN ANIM-6). It is matched to the manual and abstracts nothing away (REQ-7784): the commands are the manual's commands, keyed by the manual's names, with the manual's options, coordinates, colour systems and defaults (REQ-7791). Every call below names the ReGIS it writes (REQ-7747) and the chapter, section or table it implements. The data shapes are `api/schemas/nt-regis.schema.json`, the declarations `api/generated/nt-regis.d.ts`, the quick reference `docs/quick-reference/regis.md`, and the examples `api/examples/*.regis.ts` with their ReGIS-text twins `*.regis-text.ts` (section 3.11). The design and its review are DEC-7732 version 5 item 3 and REVIEW-REQ-7784 sections 8.6 and 9.2 (findings R1 to R16).

The host does what ReGIS leaves to the sender and nothing more (REQ-7784): it types the commands and checks them at the call; it encodes them, quoting strings and writing every extent in ReGIS's syntax; it reads its own encoding back with the renderer's reader, so it knows ReGIS's hidden state (the position, the stacks, the controls in force) exactly as the receiver will; it allocates drawing numbers and macrograph letters behind the script's ids; it appends one `D(C)` commit at the end of each step that changed anything; and it keeps the budgets.

### 6.1 The screen and default addressing

The screen is 960 by 540 pixels (DEC-7789 items 1 and 3), where the manual's VT340 has 800 by 480 (VT section 1.5). In the default addressing a coordinate is a pixel: [0,0] is the top left and [959,539] the bottom right, x to the right and y down (VT sections 1.6 and 2.1). `nt.regis.width` and `nt.regis.height` are 960 and 540, and `nt.regis.limits` is the limits card (`RegisLimits`, section 10.6), every bound with its value and source.

A numbered drawing always uses the default addressing, whatever S(A) the base uses (`regis-v2.md` section "Attributes": "a numbered drawing always uses default v1 addressing, one unit per pixel"), with [0,0] at the drawing's own origin and the full signed 16-bit range, so a drawing may reach beyond the screen and is cut only by the screen's edge and its clip rectangles. Only the base takes S(A) (section 6.2).

The 960 by 540 screen is a departure that stands (section 6.14).

### 6.2 The base, `screen`, and the composition rule

ReGIS v2 has two places to draw (`regis-v2.md` section "Model"), and the API has one entry point for each:

- **The base**, `nt.regis.screen(commands)`: ReGIS as the VT340 runs it. The commands are appended in order to one stream whose state persists from call to call (the position, the write controls, the text controls, the screen addressing), drawn at once on the base bitmap ("Any command outside a numbered drawing executes immediately on the bitmap") and never replayed. It is for what ReGIS draws once: a background, a trace that scrolls, a picture made by plane select.
- **Numbered drawings**, `drawing` and `define` (section 6.4): each kept by the receiver and replayed from a fresh drawing context whenever the screen needs it. They are for anything that changes, moves, animates or is clicked.

*Amended on 6 December 2026 by DEC-7952:* the ReGIS renderer holds a quoted string after its closing quote, and a number, until the next byte shows it is complete, and the receiver ends a ReGIS stream itself only at the end of a fetched page file (`naplps-raster.md` RAS-12). It does not end a script's appends, so a string or number at the very end of what a step wrote is drawn when the next byte arrives. After a step that staged any drawing operation that byte is the host's `D(C)` (section 6.4, "Commit"). *Amended on 12 December 2026 under DEC-7854 (TODO-7945):* a step that staged no drawing operation but wrote base commands or macrograph definitions ends with `;`, ReGIS's resynchronisation character (VT section 1.3.1), which at command level does nothing but end a held string or number; so does the base sent alone after a refused commit. A string or number at the end of what any step wrote is therefore drawn in that step. A step that changed only colours of the output map, or nothing, gets no `;`, an `S(M…)` setting holding nothing. The host feeds the same bytes, `;` included, to its own copy of the terminal, so `bounds`, `hits` and `overlaps` see what the receiver draws.

`screen` takes `RegisScreenContents`: ReGIS text from the `regis` template, or an array of typed commands (section 6.5), S commands and ReGIS text, mixed. S, the Screen Control command (VT chapter 2, table 2-4), is offered on the base and only there, with four of its options:

| Option | ReGIS | Typed | VT | What it does |
|---|---|---|---|---|
| Display addressing | `S(A[x1,y1][x2,y2])` | `{ addressing: [[x1, y1], [x2, y2]] }` | 2.1 | The coordinates of the upper-left and lower-right corners of the 960 by 540 raster from here on. A right value below the left makes x increase to the left, and a bottom value below the top makes y increase upward (2.1.2). Each value is 0 or more (2.1.2; a sign in brackets would be read as relative, 4.1.2). An aspect ratio far from the screen's is clipped to one close to it (2.1.1). |
| Scroll | `S[x,y]`, `S<pv>` | `{ scroll: extent }`, `{ scroll: { pixelVectors } }` | 2.2, 2.2.1 | The position given becomes the new upper-left corner of the base's data; "Any data scrolled out of the boundaries of the screen is lost". The area uncovered takes the background intensity's location. |
| Background Intensity | `S(I n)`, `S(I(R))`, `S(I(H…L…S…))` | `{ backgroundIntensity: location or specifier }` | 2.5 | The location that the base's screen erase, scroll, erase writing and the 0-bits of replace writing use; a colour specifier selects "the closest value". It changes no pixel by itself in NeoTeletext's renderer (the manual does not say either way, DEC-7732 version 5 item 3 and REVIEW-REQ-7784 section 9.3 J3); S(E) applies it. |
| Screen Erase | `S(E)` | `{ erase: true }` | 2.7 | The base to the background intensity, in every plane whatever plane select says (3.4); also shading off, curves stopped and the position stacks cleared. |

S's other options are not offered (section 6.14). The typed command is `{ screen: [options] }`, written as one S command for each option, in the order given: `{ screen: [{ backgroundIntensity: 0 }, { erase: true }] }` is `S(I0)S(E)`, which also keeps clear of the manual's rule that a number followed by E needs a comma between them (VT section 1.3.2.4).

**The composition rule** (DEC-7732 version 5 item 3; `regis-v2.md` section "Rules for contents"):

1. The screen is the base with the numbered drawings drawn over it, layer by layer (0 to 3), then by `order`, then by drawing number, each from a fresh context (rule 1).
2. The base and the drawings of layer 0 make the background raster, which the receiver keeps as one picture (ANIM-12).
3. A base command's complement writing, erase writing and plane select act on the base bitmap's own stored locations, never on a drawing's pixels; the drawings over the area it changed are drawn again over the new base.
4. A drawing's complement writing, erase writing and plane select act on the locations beneath it as composed: the base and every drawing drawn before it (rule 2).
5. S(E) and scroll act on the base only; drawings stay where they are.
6. The output map is one for the base and every drawing (rule 4; section 6.3).

```js
/*! nt
{ "api": 3, "renderer": "regis", "tick": 6 }
*/
// A chart recorder on the base (solution 18): S(A) gives the raster y upward, each step scrolls it left.
const g = nt.regis;
const STEP = 8, RIGHT = 1599, TOP = 900;
g.screen(regis`S(A[0,${TOP}][${RIGHT},0])S(I0)S(E)W(I(G))`);      // S(A[0,900][1599,0])S(I0)S(E)W(I(G))
let level = TOP / 2;
nt.addEventListener("tick", () => {
  const next = Math.max(0, Math.min(TOP, level + Math.round((Math.random() - 0.5) * 80)));
  g.screen(regis`S[+${STEP}]P[${RIGHT - STEP},${level}]V[${RIGHT},${next}]`);   // S[+8]P[1591,450]V[1599,463]
  level = next;
});
```

### 6.3 The output map

The output map is VT section 2.4's Output Mapping Control: 16 locations (`outputMapLocations`), set at first to the VT340's default colour map (table 2-3): 0 black, 1 blue, 2 red, 3 green, 4 magenta, 5 cyan, 6 yellow, 7 grey 50 per cent, 8 grey 25 per cent, 9 to 14 less saturated copies of 1 to 6, 15 grey 75 per cent. Table 2-3 has no white.

A colour is written only in the manual's forms (REQ-7791; REVIEW-REQ-7784 R2): the HLS system (VT 2.4.4.2), `{ h, l, s }` with hue 0 to 360 where 0 is blue, 120 red and 240 green, and lightness and saturation 0 to 100 per cent; the RGB system's letters (VT 2.4.4.1), `"D"` dark, `"R"`, `"G"`, `"B"`, `"C"`, `"Y"`, `"M"`, `"W"`; and, for S(M) only, lightness alone, `{ l }`, a monochrome shade (VT 2.4.3) that the VT340 uses for both its monochrome and colour values. There is no hexadecimal and no CSS colour.

| Call | ReGIS written | Meaning |
|---|---|---|
| `outputMap.define(name, colour) => location` | `S(M n(…))` | Allocates a location from 8 to 14 and sets it (DEC-7732 version 5 item 3). Seven can be allocated (`definableLocations`); an eighth is a `RangeError` naming the rule. `name` is kept for the budget report: at most `MAX_COLOUR_NAME_BYTES` bytes of plain text (255, `MAX_LABEL_BYTES` by name; 32 and unpublished before 16 December 2026, limits audit R-6, DEC-8338), a longer one a `RangeError` naming it. |
| `outputMap.set(location, colour)` | `S(M n(…))` | Sets any location 0 to 15. Every pixel drawn in it changes, base and drawings, and nothing is replayed. |
| `outputMap.get(location) => { h, l, s }` | nothing | The location's colour as the host holds it, in HLS. |
| `animateColor(location, keyframes, timing)` | `S(M n(…))` each tick the colour changes | Host-run (section 6.10). |

An S(M) is written outside any drawing. While the step's batch is open it is held by the receiver and takes effect at the step's commit for the whole screen, so new drawings and their colours appear in one frame (`regis-v2.md` rule 4).

**Colours by location and by specifier.** Foreground intensity (VT 3.3) and background intensity (VT 2.5) take either a location number or a colour specifier, an RGB letter or an HLS value, written as given: `W(I2)`, `W(I(R))`, `W(I(H120L50S100))`. With a specifier "the VT300 compares your color to the colors stored in the output map and uses the closest match. … If you select a color that is too different from those in the output map, the result is unpredictable" (VT 3.3). The host does not resolve the specifier itself (REVIEW-REQ-7784 R3): it writes it, and the receiver matches it. NeoTeletext's renderer takes the location nearest by the sum of the squared differences of red, green and blue in per cent, the lowest-numbered on a tie, and the host's bounds and reports name the location it chose.

**Why `define` allocates 8 to 14.** In the default map the letters match D 0, B 1, R 2, G 3, M 4, C 5, Y 6 and W 15 (grey 75 per cent, the nearest location to white). Locations 0 to 7 and 15 keep their defaults, so each letter keeps matching its own location, as long as a colour defined is not nearer a letter than that letter's own location is (DEC-7732 version 5 item 3; REVIEW-REQ-7784 R9). `set` may change any location, and changing 0 to 6 or 15 changes what the letters match. Where the exact location matters (complement writing and plane select act on its bits, VT 3.4 and 3.5.3), write the number.

### 6.4 Numbered drawings

A numbered drawing (`regis-v2.md` sections "The D command" and "Attributes") is the receiver's: it holds ReGIS commands, kept and replayed from a fresh drawing context each time it is drawn, so it can be moved, hidden, restacked, looked at by the pointer and animated without the script drawing it again. The host names each by the id the script gives it (`NtId`, section 3.9) and allocates its number, 1 to `MAX_DRAWING_NUMBER` (65,535); a script never sees or chooses one.

| Call | ReGIS written | Meaning |
|---|---|---|
| `drawing(id, { contents, …attributes })` | `D(B n)` contents `D(E)`, then `D(S n(…))` | Makes the drawing. A second drawing with an id in use is a `TypeError` naming both. With no contents it is a group. |
| `define(id, contents)` | `D(B n)` contents `D(E)` | Defines the contents again, keeping the attributes and children; the receiver replays it inside the damage and restarts gradual painting. The host compares the encoding with the last one sent and sends nothing when it is the same, so a script may call it every tick. |
| `set(target, attributes) => count` | `D(S n(…))` for each | Changes attributes of one drawing (an id) or every drawing of a class (`".rock"`). |
| `remove(target) => count` | `D(K n)` for each | Removes the drawings and their current children, freeing their numbers and contents bytes. *Amended on 6 December 2026 by DEC-7959:* the listeners of the drawings and of their children are dropped first (section 3.9); a scope's end removes the drawings made in it the same way (section 3.3). |
| `removeAll()` | `D(Z)` | Removes every drawing of the page context. *Amended on 6 December 2026 by DEC-7959:* every drawing's listeners are dropped first. |
| (each step) | `D(C)`, or `;` | The host appends one commit at the end of a step that staged a drawing operation ("Commit", below); a step that wrote base commands or macrograph definitions alone, and a base sent alone after a refused commit, end with `;` instead (VT section 1.3.1; *amended on 12 December 2026 under DEC-7854, TODO-7945*). |

The picture's title, `D(T'…')`, is `nt.page.title` (section 3.3).

**Attributes** (`RegisAttributes`), each the ReGIS v2 letter's; where v2 is NeoTeletext's own the names are the common vocabulary of section 3.9:

| Attribute | v2 | Type and range | Default | Meaning |
|---|---|---|---|---|
| `x`, `y` | X, Y | int, signed 16-bit | 0 | Pixels relative to the parent; the screen position is the sum up the parent chain. |
| `order` | L | -128 to 127 (`NtOrder`) | 0 | The order among the children of one parent, or among the top-level drawings of a layer; lowest drawn first, equal orders by drawing number. |
| `shown` | V | boolean | true | Whether it and its children are shown. |
| `parent` | P | id or null | null | The parent; the chain is at most `MAX_DRAWING_DEPTH` (1,000) deep. A child moves, hides and clips with its parent. |
| `source` | R | id or null | null | A drawing drawn in place of this one's own contents: a hidden master named as a source is a symbol, and a placed copy an instance. |
| `detectable` | I | boolean | false | Picking reports it (section 6.11). |
| `hover`, `pressed`, `alternative` | H, A, N | id or null | null | The drawings the receiver draws in this one's place while the pointer is over it, while it is pressed, and while the alternative look is forced (`regis-v2.md` sections "Viewer state" and "What is drawn in a drawing's place"). |
| `clip` | C | `{ x, y, width, height }` or null | null | It and its children appear only inside this rectangle, in its own coordinates; a clipped parent moved by `x` and `y` scrolls its children. |
| `layer` | G | 0 to 3 | 1 | The layer of a top-level drawing: 0 background (with the base, kept as its own raster), 1 scene, 2 sprites, 3 overlay; a child is in its top-level ancestor's layer (ANIM-12). |
| `frames` | F | 1 to `MAX_FRAME_ENTRIES` (65,536) ids, or null | null | The frame list: the entry numbered by the frame in force is drawn in its place (section 6.10). |
| `paintRate` | T | null, 0, or 1 to `MAX_PAINT_RATE` (32,767) | null | How fast the receiver paints it, in units of `PAINT_RATE_UNIT`, 1,200 work units a second: T1 is a pen of 100 pixels a second; 0 at once; null the receiver's default (`regis-v2.md` section "Paint rate"; ANIM-15). |
| `label` | U | string of at most `MAX_LABEL_BYTES` (255) of ISO 8859-1's printable characters, one byte each in the quoted string, or null | null | What a screen reader speaks for it; never drawn (DEC-7745; section 10.6: every renderer's label is held to the records' one-byte length, `MAX_LABEL_BYTES`, which is within the renderer's `MAX_STRING_BYTES`). |
| `class` | (host) | space-separated names | `""` | NeoTeletext's own, for `set`, `remove`, `on` and `hits` (section 3.9). |
| `wheel` | (host) | boolean | false | Wheel events are sent over it (section 4.2). |

Order within one drawing: its own contents, or what is drawn in their place, then its children by order. Order among top-level drawings: by layer, then order, then drawing number (`regis-v2.md` section "Attributes").

**Commit.** Before a step's ReGIS leaves, the host runs it through the renderer's own `Validator` (`regis-v2.md` section "Failed commits"); a commit that would fail (contents, staged, depth, cycle, parent, work, malformed, drawings) is refused whole: the step's ReGIS changes are discarded, the host's tables are put back, and an `error` event carries a `RangeError` naming the code and the drawing. A step's staged bytes are bounded first by `MAX_BATCH_BYTES` (262,144), its whole output, and only then by `MAX_STAGED_BYTES`, which no script's step reaches (the browser asserts `MAX_BATCH_BYTES` is at most `MAX_STAGED_BYTES`; the limits card marks `maxStagedBytes` informative, DEC-8343); all drawings' contents together at most `MAX_DRAWING_CONTENT_BYTES`; the drawing records at most `MAX_DRAWING_RECORD_BYTES`; the commit's work at most `MAX_REBUILD_WORK` (section 10.6).

### 6.5 Contents, command by command

A drawing's contents, a macrograph's body and the base's stream are ReGIS commands (VT table 1-1), in either of two forms (DEC-7818):

- **ReGIS's own text,** written with the tagged template `regis`: `` regis`P[480,270]W(I(Y))F(C[+120])` ``. It reads as the manual writes ReGIS, and it is the form this document teaches first for a static picture.
- **Typed commands,** one object a command keyed by the command's name, with the manual's options: `{ position: [[480, 270]] }`. Their mistakes are found by the type checker before the page runs, and they are the form for contents a program computes.

Both forms produce the same commands, and an array may mix them in any order (`RegisContents`, `RegisScreenContents`). Raw ReGIS, `{ raw }`, stays as the escape for text a script did not write through either form (section 6.12).

**The template.** Each interpolated value is written in ReGIS's syntax: a number in decimal, which must be a whole number ("The VT300 is an integer-oriented device", VT 1.3.3; a fraction is a `RangeError`); a string of printable ASCII as a quoted ReGIS string, a quote inside it doubled (VT 1.3.2.3), so no value can end the string it is in; an extent `[x, y]` as `[x,y]`, null leaving that part out (VT 4.1.3); an array of extents as each in turn; ReGIS text, or an array of it, as its text. A string in any other script is written with the typed `{ text, options: { language } }`, which may sit in the same array (section 6.7). The template only builds text (`RegisText`). The call that takes it reads it with the renderer's own reader (`regis::Reader`, the reader the raw escape uses, REQ-7711) and refuses it whole, changing nothing, on the first fault, with a `TypeError` or `RangeError` naming the offset, the command and its chapter. What the text may hold is exactly what the typed form may express: the rules of section 6.12 apply to it as to a raw fragment, so S, L, R and D are refused inside a drawing, L everywhere (DEC-7800), and a macrograph definition or clear everywhere; on the base, S is allowed with the four options of section 6.2.

**The commands.** Each typed command, the ReGIS it writes, and the chapter:

| Command | Typed | ReGIS | VT | Notes |
|---|---|---|---|---|
| Position | `{ position: steps, write? }` | `P[x,y]…`, `P<pv>`, `P(B)…(E)`, `P(S)…(E)` | 4 | Moves without drawing. `write` takes PV Multiplication only, the one write control that affects a move: `P(W(M100))` (1.3.2.1; REVIEW-REQ-7784 R4). |
| Vector | `{ vector: steps, write? }` | `V[x,y]…`, `V[]`, `V<pv>`, `V(B)…(E)`, `V(S)…(E)` | 5 | A line to each extent in turn; `[null, null]` draws the pixel at the current position, `V[]` (5.2); with a bounded stack the line returns to the saved position at (E) (5.4.1). `write` lasts to the end of the command (5.5). |
| Curve | `{ curve: curve or [curves], write? }` | `C…` | 6 | One curve, or several in one command (table 6-1: "that command can include several curves"; R13). The forms are below. |
| Text | `{ text, options?, write? }` | `T(…)'…'` | 7 | The string, its character cell's top left at the current position (7.1). `options` last to the end of the string (7.10); quoting is the host's. Printable ASCII with no language named, drawn in alphabet 0, is written as quoted strings each at most `MAX_STRING_BYTES` after encoding, which the one text command draws one after another, so its only bounds are the call's (`MAX_HOST_BYTES`) and the drawing's contents (`MAX_DRAWING_CONTENT_BYTES`); text in the provided character sets is at most `MAX_TEXT_CHARS` characters, the engine's run of picture text (*amended on 16 December 2026 for TODO-8119 option 2 and the limits audit's R-8, DEC-8338:* plain text was refused past `MAX_TEXT_CHARS` and past `MAX_STRING_BYTES` after encoding). |
| Text options | `{ textOptions }` | `T(…)` | 7, table 7-4 | Text options set until changed, with no string (R16). |
| Text controls | `{ textControls: "save" }`, `"restore"` | `T(B)`, `T(E)` | 7.10 | Saves and restores the text controls, `MAX_TEXT_STACK` (1,024) deep: the save past it, in typed commands, ReGIS text, raw fragments or a macrograph's body where it is called, is a `RangeError` naming `MAX_TEXT_STACK` (TODO-8123); a restore with nothing saved does nothing, as on the receiver. |
| Write | `{ write }` | `W(…)` | 3 | The write controls until changed. |
| Fill | `{ fill: commands, write? }` | `F(…)` | 11 | Fills the outline the commands inside trace, and returns the position (section 6.9). Inside: P, V, C, W and a macrograph call. |
| Macrograph call | `{ call: id }`, or the value `macrograph` returned | `@x` | 9.3 | The macrograph's body inserted into the stream here (section 6.8). |
| Raw | `{ raw: text }` | the text | all | The escape (section 6.12). |

**Steps** of P and V (`RegisStep`): an extent (section 6.6); pixel vectors, `{ pixelVectors: "0246" }`, digits 0 to 7, each one step of the PV multiplication, 0 right, 2 up, 4 left, 6 down whatever the addressing (VT 1.11, 2.1, 4.1.4); and the position stack's options, `{ begin: "bounded" }` (B), `{ begin: "unbounded" }` (S) and `{ end: true }` (E), sixteen deep and shared by P and V (VT 4.2, 5.4; `MAX_POSITION_STACK`). The host refuses a stack left unbalanced at the end of a command array.

**Curves** (`RegisCurve`, VT chapter 6). Angles are whole degrees from -360 to 360; "If you use a + sign or no sign, ReGIS draws the arc counterclockwise … If you use a - sign, ReGIS draws the arc clockwise" (6.3).

| Typed | ReGIS | VT | Centre, start and where the position ends |
|---|---|---|---|
| `{ circle: { through: extent } }` | `C[x,y]` | 6.2.1 | About the current position, through the point; the position is unchanged. |
| `{ circle: { center: extent } }` | `C(C)[x,y]` | 6.2.2 | About the point, through the current position; the position is unchanged. |
| `{ arc: d, start: extent }` | `C(A±d)[x,y]` | 6.3.1 | About the current position, starting at the point; the position returns to the centre. |
| `{ arc: d, center: extent }` | `C(A±d C)[x,y]` | 6.3.2 | About the point, starting at the current position; the position ends at the arc's end, which off a 10-degree boundary "may not be where you expect" (the host reads it back, section 6.6). |
| `{ open: extents }` | `C(S)[…]…(E)` | 6.4.3 | An open interpolated curve through the positions. |
| `{ closed: extents }` | `C(B)[…]…(E)` | 6.4.2 | A closed interpolated curve. |

**Write controls** (`RegisWriteControls`, VT chapter 3, table 3-6), each by the manual's name (REVIEW-REQ-7784 R11). As a command they last until changed; as the `write` option of P, V, C, T or F, until that command's end (VT 5.5, 6.5, 7.12); in F only the last W has an effect (VT 11.4).

| Member | ReGIS | VT | Values |
|---|---|---|---|
| `pvMultiplication` | `W(M n)` | 3.1 | Pixels moved for each pixel-vector digit. |
| `pattern` | `W(P n)`, `W(P bits)` | 3.2.1, 3.2.2, table 3-1 | A standard pattern 0 to 9, or a binary pattern of 2 to 8 bits as a string of `"0"` and `"1"` ("from 2 to 8 bits long"; the manual's receiver keeps only the last 8 of a longer one, so the type refuses one, R6). |
| `patternMultiplication` | `W(P n(M m))` | 3.2.3 | Pixels drawn for each bit, 1 to `MAX_PATTERN_MULTIPLIER` (16), default 2. |
| `foregroundIntensity` | `W(I n)`, `W(I(R))`, `W(I(H…L…S…))` | 3.3 | A location 0 to 15, or a colour specifier matched to the closest location (section 6.3). |
| `planeSelect` | `W(F n)` | 3.4, table 3-3 | A 4-bit write mask, one bit a plane: only these bits of a pixel's location change. |
| `writingStyle` | `W(V)`, `W(R)`, `W(C)`, `W(E)` | 3.5 | `"overlay"`, `"replace"`, `"complement"` (changes "the binary code for that pixel to its opposite value" in the planes plane select allows, ignoring the foreground, 3.5.3), `"erase"`. |
| `negativePattern` | `W(N1)`, `W(N0)` | 3.6 | Swaps the pattern's 1-bits and 0-bits. |
| `shading` | `W(S1)`, `W(S0)`; `W(S1[,y])`, `W(S1(X)[x])`; `W(S'c')`, `W(S'c'[,y])`, `W(S'c'(X)[x])` | 3.7.1 to 3.7.3, table 3-6 | `true` or `false` shades to the row of the current position; `{ toY }` and `{ toX }` shade to a horizontal or vertical reference line, absolute or relative (figure 3-19's `W(S1[,+25])`); `{ character }` shades with the top 8 by 8 of a character's cell, alone or with a reference line (R5). The manual prints the character's horizontal form as `[<Y position>]`; the host writes `[,y]`, the form every other horizontal reference line has, since `[y]` would be read as an x (4.1.3). |

ReGIS has no rectangle command. Its filled box is one horizontal line shaded to a reference line: `P[100,100]V(W(S1[,200]))[300]` fills from [100,100] to [300,200] (VT 3.7.2; solutions 01, 10 and 14).

**Text options** (`RegisTextOptions`, VT chapter 7, table 7-4), each by the manual's name:

| Member | ReGIS | VT | Values |
|---|---|---|---|
| `size` | `T(S n)` | 7.5.1, table 7-3 | Standard size 0 to 16: sets the display cell, unit cell and character positioning (size 0 a 9 by 10 display cell, 1 9 by 20, 2 18 by 30, 3 27 by 45). |
| `displayCell` | `T(S[w,h])` | 7.5.2 | The area each character takes; each side 0 to `MAX_CELL_SIDE`. |
| `unitCell` | `T(U[w,h])` | 7.5.3 | The size of the character's shape. |
| `height` | `T(H n)` | 7.6 | Height multiplier 1 to 256. |
| `sizeMultiplier` | `T(M[w,h])` | 7.7 | Size multiplier, 1 to 16 each. |
| `characterPositioning` | `T[dx,dy]` | 7.4; tables 7-4 and 1-2 | The relative move after each character. |
| `stringTilt` | `T(D a)` | 7.8.3 | Turns the string and its characters, to the nearest 45 degrees. |
| `characterTilt` | the second `T(D a)` of `T(D a,S n,D a)` | 7.8.4 | Turns the characters only. |
| `italic` | `T(I a)` | 7.9 | 0, ±22 or ±45 degrees, the values the manual maps every argument to; positive "the slant is up and to left". |
| `pvSpacing` | `T<pv>` | 7.11 | Half-cell moves before the string, for subscripts, superscripts and overstrikes; not multiplied by PV Multiplication. |
| `characterSet` | `T(A0(L"(B"))`, `T(A0(R")%5"))` | 7.3.1, 7.3.2; tables 7-1 and 7-2 | GL and GR with alphabet 0 (section 6.7). |
| `language` | `T(A n)`, n 100 to 154 | `regis-v2.md` section "Provided character sets" | NeoTeletext's provided sets for other scripts (section 6.7). |

```js
// The same drawing in both forms (solution 01m): P to the centre, W(I(Y)), and a filled circle.
nt.regis.drawing("sun", { contents: regis`P[480,270]W(I(Y))F(C[+120])` });
nt.regis.drawing("sun", { contents: [
  { position: [[480, 270]] }, { write: { foregroundIntensity: "Y" } },
  { fill: [{ curve: { circle: { through: ["+120", null] } } }] },
] });
```

### 6.6 Coordinates and the tracked position

**Extents** (`RegisExtent`, VT 1.3.2.2 and 4.1) are `[x, y]`, each part one of:

- **a number,** an absolute coordinate (VT 4.1.1), 0 to `MAX_COORDINATE` (32,767). It is never negative: "You can use negative addresses, but you cannot address them directly. There is no valid way to specify an absolute negative address. However, you can specify a relative value that produces a negative address" (VT 2.1.2). A negative number is a `RangeError` naming section 2.1.2 (REVIEW-REQ-7784 R8);
- **`"+n"` or `"-n"`,** relative to the current position (VT 4.1.2), which may reach a negative position as the manual allows;
- **null,** that part left where it is (VT 4.1.3): `[null, 200]` is ReGIS's `[,200]` and `[null, null]` is `[]`.

A shape drawn about a drawing's own origin is therefore written with relative coordinates, as ReGIS writes it: a drawing's fresh context starts at [0,0], and `P[-12,+0]` moves to an x of -12 (solution 12). Accepting negative absolute numbers and lowering them to relative moves was rejected under REQ-7791 (DEC-7732 version 5, alternatives).

**The tracked position.** The host encodes the commands and reads them back with the renderer's own reader (the `regis` crate's validator, the code the receiver runs), so it knows the current position, the stacks and the controls in force after every command exactly as the receiver does: after a macrograph call (expanded as the receiver expands it), after raw text and ReGIS text (read by the same reader), and after an arc (C(A d C) leaves the position at the arc's end, VT 6.3.2, computed with the receiver's own rounding). A script never needs the tracked position to write a command, because no absolute coordinate is negative and a relative one is written as given; the host uses it for bounds, picking and `rotated`.

### 6.7 GL and GR, and the provided sets

ReGIS's Character Set Option (VT 7.3) selects an alphabet and designates sets into GL and GR. NeoTeletext offers alphabet 0, the built-in sets, with the designators that name sets it provides (DEC-6669 item 1, DEC-7800; REVIEW-REQ-7784 R7):

| `characterSet` | ReGIS | VT | The set |
|---|---|---|---|
| `{ gl: "(B" }` | `T(A0(L"(B"))` | 7.3.1, table 7-1 | ASCII into GL |
| `{ gr: ")%5" }` | `T(A0(R")%5"))` | 7.3.2, table 7-2 | DEC Supplemental Graphic, the right half of DEC Multinational, into GR |
| `{ gr: "(B" }` | `T(A0(R"(B"))` | 7.3.2, table 7-1 | ASCII into GR |

The manual's other designators (DEC Special Graphics, DEC Technical, the national replacement sets, ISO Latin-1 supplemental) name sets NeoTeletext does not provide, and no page may bring its own (DEC-6669, DEC-7800), so the type refuses them. NeoTeletext's renderer reads and skips designators today; the encoder work (TODO-7734) makes them select these sets.

**Other scripts.** Text in any other script is written with `{ text, options: { language } }`, a tag from the engine's list (section 5.8). The host selects T(A n), alphabet `FIRST_PROVIDED_ALPHABET` (100) to 154: set n - 100 of NeoTeletext's `PROVIDED_SETS` (55) provided sets, the same sets as teletext, drawn from glyphs the caller gives the renderer and never loaded by the page, with Arabic-script letters joined (`regis-v2.md` section "Provided character sets"). A character of printable ASCII that the language's sets do not hold is written in alphabet 0, as a string of the template is: a teletext national option gives some of ASCII's places to its own letters, so English's set has no `{ } [ ] \ | ~ ^` and German's no `[ ] { }` (EN 300 706 table 36), and text in either still draws them (TODO-7833). The rest of the string stays in the language's sets, and a right-to-left run is put in visual order within each stretch between such characters. Any other character none of them holds is a `TypeError` naming it. The loadable alphabets 1 to 3 (VT 7.3.3) are not offered (DEC-7800; section 6.14).

### 6.8 Macrographs

A macrograph (VT chapter 9) is stored ReGIS that a call inserts into the command stream. "Macrographs can store parts of commands" (VT 9.1).

| Call | ReGIS written | Meaning |
|---|---|---|
| `macrograph(id, contents) => RegisMacrograph` | `@:x` body `@;` (9.2) | Defines a macrograph under a letter the host allocates, `MACROGRAPHS` (26) in all, `MAX_MACROGRAPH_BYTES` (1,048,576) together. Returns the call: ReGIS text `@x`, to place in a template or a command array, with `.letter` for raw text. Defining an id again redefines its letter. |
| `{ call: id }` in contents | `@x` (9.3) | Calls it by id. |
| `clearMacrograph(id)` | `@:x@;` (9.4) | Clears one: an empty definition. |
| `clearMacrograph()` | `@.` (9.4) | Clears every macrograph of the page context. |

The body is commands, ReGIS text, or both (REVIEW-REQ-7784 R14). ReGIS text in a body may be part of a command, so it is not checked when it is defined: it is checked where it is called, with the text around the call, by the renderer's reader, as the receiver will expand it. Macrographs nest `MAX_MACROGRAPH_DEPTH` (16) deep and never call themselves, and a body may not define or clear macrographs (VT 9.1). Definitions are written outside any drawing: macrographs are one table for the page context, and drawings use them as they stood at the last commit, so a redefinition reaches every drawing that calls it at the step's commit; the base uses it at once (`regis-v2.md` rule 4).

```js
// A rosette of 36 circles from one macrograph (solution 02).
const petal = g.macrograph("petal", regis`C[+60]`);                         // @:A C[+60] @;
g.drawing("rosette", { contents: Array.from({ length: 36 }, (_, i) =>
  regis`W(I(${i % 2 === 0 ? regis`M` : regis`C`}))P${around(600, 240, 70, i * 10)}${petal}`) });
```

### 6.9 Fill, and NeoTeletext's receiver behaviour

`{ fill: commands, write? }` writes `F(…)` (VT chapter 11): the outline that the commands inside trace is filled with the foreground, and the position returns to where it was. Inside a fill: V (VT 11.1), C (11.2), P (11.3), W (11.4; only the last W has an effect) and a macrograph call (`RegisFillCommand`), as section 11.5's `F(@A)` fills the outline a macrograph draws (figure 11-5: `F(W(I1),@X)`; REVIEW-REQ-7784 R3).

**The manual's outline** is one closed outline that does not cross itself, of 3 to 256 vertices; it "must not have any gaps or cross over itself", and intersecting groups are "unpredictable" (VT 11.5, 11.6). **NeoTeletext's renderer goes further,** as its own receiver behaviour and not the manual's (REVIEW-REQ-7784 R10; DEC-7732 version 5 item 9): it fills any outline, crossing or in several parts, by the even-odd rule, and takes up to `MAX_FILL_VERTICES` (4,096) vertices. A picture that must look the same on a VT340 keeps to the manual's. Solution 02's star crosses itself and is filled by the even-odd rule, which its comment says.

### 6.10 Animation

**The ANIMATE record** on drawings, `nt.regis.animation` (`RegisAnimation`; ANIM-6; `regis-v2.md` section "Animation state"), stands in for a drawing's own attributes while set, with no ReGIS written:

| Call | Operation | Meaning |
|---|---|---|
| `move(id, x, y)` | 15 | To x, y in pixels, signed 16-bit, relative to the parent, standing in for X and Y. ReGIS's own order: x then y. |
| `show(id)`, `hide(id)` | 5, 6 | Standing in for V. |
| `order(id, layer, order)` | 16 | Layer 0 to 3 and order -128 to 127, standing in for G and L. |
| `frame(id, frame)` | 17 | Shows one entry of the drawing's frame list. |
| `cycle(id, first, last, periodTicks, { once })`, `stopCycle(id)` | 18, 19 | The receiver steps through the frame list itself (ANIM-14). |
| `look(id, "hover" or "pressed" or "alternative" or null)` | 7 | Forces H, A or N, or none. |
| `reset(id)` | | Forgets every value the script set. |

A step may move, show, hide or cycle as many drawings as its bytes carry (section 3.9, "How many operations"); a drawing holds an animation state whatever their number, each charged against the renderer's memory bound (AN ANIM-9), and any number may cycle at once.

As strict JSON (section 10.2, the MCP server's documents) a ReGIS move is `RegisMove`, `{ operation: "move", id, x, y }`, beside the common operations of `NtAnimateOperation` (section 3.9).

**Host-run animation:** `animate(id, keyframes, timing) => NtAnimation` sends ANIMATE moves, shows, hides and frames each tick from `RegisKeyframe`s (`x`, `y`, `shown`, `frame`, `offset`, `easing`) with no script running; `animateColor(location, keyframes, timing) => NtAnimation` sends `S(M n(…))` for the location each tick its value changes. Timing, easing, `finished` and the one-writer rule are section 3.9's.

**Frame lists** are ReGIS v2's way to change a drawing's look without redefining it: hidden drawings named in `frames`, one shown at a time by `frame` or `cycle`. ReGIS drawings only translate (`regis-v2.md` section "Attributes": "Position is the only transform"), so headings are frames made once by `rotated` (section 6.13; solution 12). **Paint rate** and the painted report are the receiver's gradual painting (`regis-v2.md` sections "Paint rate" and "The painted report").

### 6.11 Events

`nt.regis.on(type, target, handler) => NtListener`, where `target` is an id or a class (section 4.1):

| Type | Event | Notes |
|---|---|---|
| `click`, `pointerdown`, `pointerup`, `pointerenter`, `pointerleave`, `pointermove` | `NtPointerEvent` | On detectable drawings only; a listener on a drawing that is not detectable is a `TypeError` (section 4.3). |
| `wheel` | `NtWheelEvent` | Over drawings whose `wheel` attribute is set (section 4.2). |
| `painted` | `{ id }` (`RegisPaintedEvent`) | The drawing has finished painting (the painted report); at most `MAX_WATCHED_PAINTINGS` (1,024) watched at once. |

**Picking** is the renderer's own, exact to the pixel, following what is painted so far: a pixel belongs to the pick target of the last drawing to write it, the first detectable drawing at or above that drawing in its parent chain, and a pixel that a source, look or frame wrote belongs to the drawing that placed it (`regis-v2.md` section "Picking"). The event's `x` and `y` are pixels of the 960 by 540 screen in the default addressing, and `localX` and `localY` relative to the hit drawing's origin (section 4.4). The event bubbles from the drawing hit up its parent chain, then to `nt`; `stopPropagation()` ends it. *Amended on 6 December 2026 by TODO-7951 and DEC-7959:* each listener on the way is given the same `id`, the drawing hit, not the listener's own drawing, and `path`, the drawing hit and then its ancestors by id (section 4.4); the chain is the `parent` each drawing has now, as `set` last changed it.

### 6.12 The raw escape

`{ raw: text }` writes ReGIS text into the contents or the base's stream as it stands, after a `;` the host writes so that the receiver's interpreter reads the fragment from command level with no command in force, exactly as the host's check reads it (REQ-7711, DEC-7713). The host reads the fragment with the renderer's own `regis::Reader` (its lexer, its `@` handling and its command table) and refuses the whole fragment, changing nothing, on the first rule it breaks. The same rules apply to ReGIS text from the `regis` template (section 6.5; DEC-7818), except where a rule says otherwise.

1. **Where:** in a drawing's contents or the base's stream, outside a typed `fill`; not in a macrograph's body, which runs wherever it is called. Otherwise a `TypeError`. (ReGIS text from the template may be a macrograph's body, and is then checked where it is called, section 6.8.)
2. **Bytes:** printable ASCII, 2/0 to 7/14; a control character or an eight-bit byte is a `TypeError` naming its place. Nothing in a fragment can end the device control string the picture travels in.
3. **Commands:** at command level only `W`, `P`, `V`, `C`, `T` and `F`, and inside a fill's body only `W`, `P`, `V` and `C`; on the base, also `S` with the options of section 6.2 (A, scroll, I and E). `S` elsewhere, `L` (withdrawn by the owner's DEC-7800), `R` and `D`, and any other letter, are a `TypeError` naming the command: they are the commands never written inside contents (`regis-v2.md` rule 3).
4. **Macrographs:** a call `@x` only of a letter in the context's own table (a macrograph the script defined; DEC-7713 item 5); a definition `@:`, a clear `@.` or a stray `@` is a `TypeError`.
5. **Text:** quoted strings hold printable ASCII (rule 2) and are drawn in alphabet 0, which typed text always leaves selected; selecting an alphabet (`T(A…)`) is a `TypeError`. Text in any other script is written with `{ text }`, which chooses the provided set for its language (section 6.7).
6. **Framing:** the fragment ends at rest: no quoted string, extent, number, parenthesis, macrograph definition or `@` left open. Otherwise a `TypeError`. (Not for a macrograph's body in ReGIS text, which may be part of a command, VT 9.1.)
7. **Bounds:** a fragment holds at most `MAX_POINTS` extents and pixel-vector digits together (so a fill it holds traces at most `MAX_FILL_VERTICES`), each quoted string at most `MAX_STRING_BYTES` bytes, and all drawings' contents stay within `MAX_DRAWING_CONTENT_BYTES`; each a `RangeError` naming it. The step's commit is checked by the renderer's `Validator` as every step is (`MAX_REBUILD_WORK`), and the checking runs inside the step, against the script's time budgets.

After a fragment the host asks the renderer's own interpreter where the position is, as it does after text, arcs and calls, so the typed commands that follow are written from the right place (section 6.6). The write controls a fragment sets stay in force for the commands after it, as they would in ReGIS.

### 6.13 Queries and `rotated`

Every query is answered by the host from what it encoded and read back (section 6.6), never from a pixel read back from the receiver.

| Call | Result |
|---|---|
| `bounds(id) => { x, y, width, height } or null` | The drawing's rectangle on the screen at this tick, in pixels; null while it is not shown. |
| `overlaps(a, b) => boolean` | Whether two drawings' rectangles intersect at this tick. |
| `hits(id, target) => ids` | The drawings matching `target` (an id or a class) whose rectangles overlap drawing `id`'s, topmost first. |
| `measure(text, options) => { width, height }` | The pixels a string takes with these text options, from the manual's cell sizes (VT 7.5, table 7-3) and character positioning (VT 7.4); `nt.text.measure` (section 3.10) measures many strings in one call. |
| `rotated(contents, degrees, pivot = [0, 0]) => RegisCommand[]` | New ReGIS commands: the contents turned about `pivot` by `degrees`, positive counterclockwise as VT chapter 6 counts. |

**`rotated`'s rounding rule** (DEC-7732 version 5 item 3; REVIEW-REQ-7784 R15). Each absolute coordinate is turned about the pivot in exact arithmetic and then rounded to the nearest whole pixel, halves away from zero; a relative coordinate is turned as a displacement and rounded the same way, so the rounding never accumulates along a path. The result is exact at multiples of 90 degrees and within half a pixel of each true vertex otherwise. Circles keep their radius and an arc keeps its angle. ReGIS text is read with the renderer's reader first, so both forms turn alike. Refused, each a `RangeError` naming the command: text not at a multiple of 45 degrees (text turns by `stringTilt`, VT 7.8.3, to the nearest 45), pixel vectors not at a multiple of 45 (their eight directions, VT 1.11), interpolated curves, macrograph calls and raw. A frame list of headings is `rotated` called once a heading (solution 12).

### 6.14 What is not offered, and the departures that stand

**Not offered**, each with its reason:

| What | VT | Reason |
|---|---|---|
| L, the Load command, and the loadable alphabets 1 to 3 | chapter 8; 7.3.3 | The owner's DEC-7800: "we do not support ANY DRCS in teletext or regis". It supersedes DEC-6295's exception. There is no `load` and no `alphabet` option. |
| S(T), time delay | 2.6 | The renderer reports it and never waits; timing in ReGIS v2 is the paint rate and ANIMATE (DEC-7732 version 5 item 3). |
| S(P) and P(P), graphics pages | 2.10, 4.3 | ReGIS v2 has no page identity (DEC-7732 version 5 item 3). |
| S(C), the graphics cursor | 2.9 | Not drawn by the receiver. |
| S(H), hard copy | 2.3 | No printer. |
| R, the reports, and the input cursor | chapter 10 | No read-back reaches a script (section 4.4); the host tracks the position itself (section 6.6), errors come at the call, and the locator is the pointer events. |
| A background colour call | 2.5 | S(I) has no effect inside a drawing (`regis-v2.md` rule 3); it is the base's `backgroundIntensity` (section 6.2). |
| Hexadecimal and CSS colours | 2.4 | Not the manual's forms (REQ-7791; section 6.3). |

**The departures that stand** (DEC-7732 version 5 item 9; REQ-7791 asks that each be listed beside the calls it touches, with its clause and decision):

| VT | What NeoTeletext does | Calls | Decided by |
|---|---|---|---|
| 1.5, 2.1: the 800 by 480 screen | A 960 by 540 screen, default addressing [0,0] to [959,539] | every coordinate; `width`, `height` | DEC-7789 (DEC-7715 for the display areas) |
| chapter 2: S anywhere | S, L, R and D have no effect inside a numbered drawing; S is offered on the base only | `screen`; the contents of `drawing`, `define`, `macrograph` | `regis-v2.md` rule 3, DEC-7748 |
| (none: NeoTeletext's own) | Numbered drawings, their attributes and the commit; the ANIMATE record; ids, classes and the host's queries | `drawing`, `define`, `set`, `remove`, `removeAll`, `animation`, `animate`, `animateColor`, `on`, `bounds`, `overlaps`, `hits`, `measure`, `rotated` | DEC-7748, DEC-7247; DEC-7732 version 5 items 2 and 6 |
| chapter 8: L | Withdrawn | (none) | DEC-7800 |
| 11.5, 11.6: one non-crossing outline, 256 vertices | The receiver fills any outline by the even-odd rule, up to 4,096 vertices: NeoTeletext's receiver behaviour, labelled as such | `fill` | DEC-7732 version 5 item 9 (labelled, not a change of form) |

### 6.15 Worked examples

The examples are the reference solutions in `api/examples/`, type-checked by the commit gate (section 3.11); their expected ReGIS, written in their comments, is to be proved by TODO-7734's round-trip tests through the renderer's reader.

**A static picture, in ReGIS text** (solution 01): sky, sea, a sun and a caption in layer 0. ReGIS has no rectangle, so each band is one line shaded to a reference line (VT 3.7.2). Location 15 is set to white, since table 2-3 has none.

```js
/*! nt
{ "api": 3, "renderer": "regis" }
*/
const g = nt.regis;
const sky = g.outputMap.define("sky", { h: 315, l: 50, s: 100 });   // location 8
const sea = g.outputMap.define("sea", { h: 0, l: 27, s: 100 });     // location 9
g.outputMap.set(15, { h: 0, l: 100, s: 0 });                        // W matches 15
g.drawing("picture", {
  layer: 0,
  contents: regis`P[0,0]V(W(I${sky},S1[,289]))[959]P[,290]V(W(I${sea},S1[,539]))[959]W(I(Y))P[720,145]F(C[+50])W(I(W))P[40,40]T(S3)'Harbour'`,
});
// Contents: P[0,0]V(W(I8,S1[,289]))[959]P[,290]V(W(I9,S1[,539]))[959]W(I(Y))P[720,145]F(C[+50])W(I(W))P[40,40]T(S3)'Harbour'
```

**The same picture, typed** (solution 01, typed twin): the contents a program would compute.

```js
g.drawing("picture", {
  layer: 0,
  contents: [
    { position: [[0, 0]] }, { vector: [[959, null]], write: { foregroundIntensity: sky, shading: { toY: 289 } } },
    { position: [[null, 290]] }, { vector: [[959, null]], write: { foregroundIntensity: sea, shading: { toY: 539 } } },
    { write: { foregroundIntensity: "Y" } }, { position: [[720, 145]] }, { fill: [{ curve: { circle: { through: ["+50", null] } } }] },
    { write: { foregroundIntensity: "W" } }, { position: [[40, 40]] }, { text: "Harbour", options: { size: 3 } },
  ],
});
```

**A clickable map** (solution 09): the sea is the base (S(I) then S(E)); each region is a detectable drawing whose hover look is a hidden drawing in gold, which the receiver draws under the pointer; a click names the region.

```js
/*! nt
{ "api": 3, "renderer": "regis", "pointer": "press" }
*/
const g = nt.regis;
const regions = [
  { name: "North", points: [[100, 40], [380, 40], [360, 180], [120, 200]] },
  { name: "East", points: [[380, 40], [700, 60], [680, 220], [360, 180]] },
  // … four more
];
const sea = g.outputMap.define("sea", { h: 0, l: 27, s: 100 });
const land = g.outputMap.define("land", { h: 257, l: 37, s: 64 });
const lit = g.outputMap.define("lit", { h: 172, l: 50, s: 100 });
const coast = g.outputMap.define("coast", { h: 0, l: 0, s: 0 });
g.screen(regis`S(I${sea})S(E)`);                                       // VT 2.5, 2.7
const shape = (points, location) =>
  regis`W(I${location})P${points[0]}F(V${points.slice(1)}${points[0]})W(I${coast})V(B)${points.slice(1)}(E)`;
regions.forEach(({ name, points }, i) => {
  g.drawing(`region-${i}-lit`, { shown: false, contents: shape(points, lit) });
  g.drawing(`region-${i}`, { class: "region", detectable: true, label: name, hover: `region-${i}-lit`, contents: shape(points, land) });
});
g.drawing("caption", { layer: 3 });
g.on("click", ".region", (event) => {
  const name = regions[Number(event.id.slice("region-".length))].name;
  g.define("caption", regis`W(I(W))P[${480 - name.length * 9},480]T(S2)${name}`);
});
```

**A menu with the receiver's looks** (solution 10, abridged: the panels each button shows are left out): each button is a drawing whose source, hover and pressed looks are hidden faces; the keyboard focus is the alternative look, forced by the ANIMATE look operation.

```js
/*! nt
{ "api": 3, "renderer": "regis", "pointer": "press", "keys": ["Tab", "ArrowUp", "ArrowDown", "Enter"] }
*/
const g = nt.regis;
const items = ["Tides", "Weather", "Ferries", "Harbour cam"];
const dark = g.outputMap.define("button", { h: 0, l: 27, s: 100 });
const bright = g.outputMap.define("hover", "B");
const gold = g.outputMap.define("focus", { h: 172, l: 50, s: 100 });
// A face: its top edge shaded down 48 pixels, W(S1[,+48]), ReGIS's filled box, then the label.
const face = (id, paper, ink, text) =>
  g.drawing(id, { shown: false, contents: regis`V(W(I${paper},S1[,+48]))[+200]W(I${ink})P[-180,+14]T(S1)${text}` });
items.forEach((text, i) => {
  face(`item-${i}`, regis`${dark}`, regis`(W)`, text);
  face(`item-${i}-hover`, regis`${bright}`, regis`(W)`, text);
  face(`item-${i}-pressed`, regis`(C)`, regis`(D)`, text);
  face(`item-${i}-focus`, regis`${gold}`, regis`(D)`, text);
  g.drawing(`button-${i}`, {
    class: "button", detectable: true, label: text, x: 40, y: 80 + i * 64,
    source: `item-${i}`, hover: `item-${i}-hover`, pressed: `item-${i}-pressed`, alternative: `item-${i}-focus`,
  });
});
let focus = 0;
const focusOn = (i) => {
  g.animation.look(`button-${focus}`, null);
  focus = (i + items.length) % items.length;
  g.animation.look(`button-${focus}`, "alternative");
};
focusOn(0);
g.on("click", ".button", (event) => focusOn(Number(event.id.slice("button-".length))));
nt.addEventListener("keydown", (event) => {
  if (event.key === "Tab" || event.key === "ArrowDown") focusOn(focus + 1);
  else if (event.key === "ArrowUp") focusOn(focus - 1);
  else return;
  event.preventDefault();
});
```

**A game with frame lists** (solution 12, abridged): a ship in 16 headings made once by `rotated`, each a hidden drawing in the ship's frame list; turning is the ANIMATE frame operation and moving the ANIMATE move. The hull is drawn about the drawing's origin in relative coordinates, since ReGIS has no absolute negative address (VT 2.1.2).

```js
/*! nt
{ "api": 3, "renderer": "regis", "tick": 1, "keys": ["ArrowLeft", "ArrowRight", "ArrowUp", " "] }
*/
const g = nt.regis;
const HEADINGS = 16, STEP = 360 / HEADINGS;
const hull = regis`W(I(W))P[+0,-12]V[+9,+22][-9,-5][-9,+5][+9,-22]`;    // relative moves from [0,0]
for (let h = 0; h < HEADINGS; h++) g.drawing(`ship-${h}`, { shown: false, contents: g.rotated(hull, -h * STEP, [0, 0]) });
g.drawing("ship", { layer: 2, x: 480, y: 270, frames: Array.from({ length: HEADINGS }, (_, h) => `ship-${h}`), label: "Ship" });
let heading = 0;
nt.addEventListener("tick", () => {
  if (nt.keys.pressed("ArrowLeft")) heading = (heading + HEADINGS - 1) % HEADINGS;
  if (nt.keys.pressed("ArrowRight")) heading = (heading + 1) % HEADINGS;
  g.animation.frame("ship", heading);                                    // ANIMATE operation 17
});
```

**The base with S(A) and scroll** (solution 18) is the example of section 6.2. Solutions 16 (the standard patterns, pattern multiplication, a binary pattern and its negative on the base, and a selection band drawn by complement writing) and 17 (two pictures in one bitmap, kept apart by plane select and shown in turn by the output map, the VT340's own page flip) carry their expected ReGIS in their comments.

---

## 7. The NAPLPS API, `nt.naplps`

`nt.naplps` is NAPLPS as ANSI X3.110-1983 defines it (CSA T500-1983 is the same text), written as typed data, with NeoTeletext's objects record, the ANIMATE record and the 960 by 540 display (REQ-7784, REQ-7791; DEC-7732 version 5 item 4). A picture is a stream of picture description instructions (PDIs, clause 5.3), C0 and C1 controls (clause 6) and characters: one object an instruction, `op` the standard's name in camelCase, with every form the standard gives it. The host writes the bytes and tracks the presentation state; a script sees an opcode only when it writes raw. Every call below names the clause it implements; every name is the standard's in full (`rectangle`, `setRectangle`, `polygon`, `setPolygon`). The shapes are defined once, in `api/schemas/nt-naplps.schema.json`, and the declarations a script is checked against, `api/generated/nt-naplps.d.ts`, are generated from it with the method signatures and the limits card; `docs/quick-reference/naplps.md` teaches the API in brief.

### 7.1 The unit screen, the display area and the precision

**The coordinate system is the standard's** (clause 4.2.2, Figure 2): fractions of the unit screen, origin (0, 0) at the lower left, x to the right and **y upward**. An absolute coordinate is a point of the unit screen; a relative one, a step, is a displacement from the drawing point. Each coordinate is a two's complement binary fraction from -1 inclusive to 1 exclusive (clause 5.3.1.1, Figure 11); a number outside that range is a `RangeError` naming clause 5.3.1.1. A drawing that leaves the unit screen is "in error" (clause 5.3.1.1), which lets the receiver execute and clip it; NeoTeletext's renderer clips, and the API does not refuse it.

**The display area.** Clause 4.2.2 leaves "the amount of the unit screen visible in the display area" to the implementation. NeoTeletext's is DEC-7715 item 4's: x from 0 to 1 spans the 960 dots of the raster, y from 0 to 0.5625 (540 / 960 = 9/16) spans its 540 lines, one dot being 1/960 of the unit screen both ways, so circles stay round. Dot (X, Y) of the raster, counted from the top left, is the unit-screen point (X / 960, (539 - Y) / 960) (DEC-7716 item 2). This is the mapping `docs/naplps-raster.md` RAS-2 states once TODO-7719 rewrites it ("across = X / 960, up = (539 - Y) / 960", the `NEOTELETEXT` view of 9/16); the two documents must agree, and a change to one is a change to both. The unit screen above y = 0.5625 exists and may be drawn on, but is not visible. `nt.naplps.displayArea` is `{ width: 1, height: 0.5625 }`; `limits.rasterWidth` and `limits.rasterHeight` give the dots. Since the visible amount is the implementation's to choose, the 960 by 540 display complies with the standard; section 7.13 lists it because REQ-7791 names it.

**The precision is DOMAIN's** (clause 5.3.2.2.3, Table 5): a multi-value operand of n bytes gives each coordinate 3n bits in two dimensions, one sign bit and 3n - 1 bits of fraction, so a step of 2^-(3n-1).

| Multi-value bytes | Bits a coordinate | Step (unit screen) | Dots a step (of 960) |
|---|---|---|---|
| 1 | 3 | 1/4 | 240 |
| 2 | 6 | 1/32 | 30 |
| 3 (the standard's default) | 9 | 1/256 | 3.75 |
| 4 | 12 | 1/2048 | 0.469 |
| 5 | 15 | 1/16384 | 0.059 |
| 6 (`gridText`, and NeoTeletext's writers, DEC-7716 item 6) | 18 | 1/131072 | 0.0073 |
| 7 | 21 | 1/1048576 | 0.00092 |
| 8 | 24 | 1/8388608 | 0.00011 |

A number the operand cannot carry exactly is truncated to the step below it: Appendix B's "eliminating unrepresentable least significant bits by an implementation-dependent truncation process". The host keeps the truncated value as the drawing point, so its bounds and picking match what the renderer draws. Multiples of 1/256 are exact at the default length, which is the state an object's macro runs in; the solutions use them.

**No operand reaches 1**, so a single RECTANGLE cannot span the display: a full-width band is RECTANGLE's own repetition (two halves of 0.5, section 7.4), and a background is RESET's "display area to current drawing color" (Table 15).

**Colours** are the standard's (clause 5.3.2.5.1, Figures 12, 22 and 23): `{ green, red, blue }`, each an intensity from 0 to 1, 1 being the full intensity ("the maximum color fraction attainable ... shall be interpreted as full intensity"), encoded at two bits a primary for each byte of the multi-value length in force (six bits a primary at the default three bytes) and rounded to the nearest level. **Entries** are the standard's ordinal addresses 0 to 15 of a 16-entry map (N = 4, DEC-5767). **Times** are tenths of a second where the standard counts them (WAIT, BLINK).

**NeoTeletext's own records in the same coordinates.** The objects record and ANIMATE carry whole dots of the raster, y down (DEC-7716 item 1), but the API gives every NAPLPS coordinate in the unit screen, so that an object's rectangle, its origin, an ANIMATE move, a pointer event, `nt.pointer`, `bounds`, `measure` and `cell` share the instructions' system. Section 7.10 gives the conversion. DEC-7716 item 1 said every coordinate NeoTeletext defines on a NAPLPS page, "the script API" included, is a dot; the owner's ruling on question Q4 (DEC-7732 version 3) replaced that for the script API, and the records, the pointer path and the rule tables stay in dots.

### 7.2 DOMAIN and macros

**DOMAIN governs operand length, as the standard has it.** `{ op: "domain", multiValueBytes?, singleValueBytes?, pel? }` writes DOMAIN (2/1): its fixed byte (clauses 5.3.2.2.2 and 5.3.2.2.3, Tables 4 and 5) and the logical pel (clause 5.3.2.2.6). A length left out keeps the one in force; a pel left out is "not changed", as the clause says of an omitted operand. The stream starts in the power-up state with the standard's defaults: three-byte multi-values, one-byte single values, pel [0, 0]. RESET's DOMAIN bit and NSR return to the defaults. The host encodes every later operand at the lengths in force, tracking them through typed instructions, raw fragments (read by the renderer's own reader, DEC-7713) and macro calls.

**A macro is encoded at the lengths it will be called at.** A macro's bytes are processed "in the state the terminal is in" (clause 6.2.2), so a body is meaningful only at the lengths it was encoded for. The host encodes a `defineMacro` body at the lengths in force on entry: the standard's defaults (clause 5.3.2.2), unless the `domain` option gives others; a `domain` instruction inside the body changes them from there on, and the host knows from the body what lengths a call leaves. The rules that follow from this:
- a `{ op: "macro" }` call where lengths other than the body's entry lengths are in force is a `TypeError` naming clauses 5.3.2.2 and 6.2.2;
- a DEFP MACRO (`execute: true`) executes as it is stored (clause 6.2.2.2), so its entry lengths must be the stream's at that point, or it is a `TypeError`;
- an object runs its frame's and its looks' macros in the power-up state (section 7.10), so a macro defined with a `domain` option other than the defaults cannot be named as an object's frame or look; naming one is a `TypeError`.

**A macro body is whole instructions** (decided here, TODO-7733 step 8). A body never ends inside an instruction, and a call never completes an instruction its body began or begins one its body completes. The typed instructions are whole by construction; a raw fragment in a body is framed by SUB (section 7.12), which ends any PDI, and a fragment whose last instruction is cut short before its SUB (an operand with fewer bytes than its length in force) is refused by rule 8 of section 7.12, the renderer's reader passing those bytes over. So no check is needed where the macro is called: what a call does is what the body does, at every call site. The reasons, and the alternative, are recorded with TODO-7733's other choices in rdm: a body that could end part-way would make each call's meaning depend on the bytes after it, so the unchanged-body comparison of `defineMacro`, an object's frames (which run alone, in the power-up state) and the runner's report of macros (TODO-7738) could no longer treat a macro as a unit, and every call would need a reader pass of its own. ReGIS differs on purpose: its manual says "Macrographs can store parts of commands" (VT330/VT340 manual section 9.1), and section 6 follows it; clause 5.5 says only that a macro holds presentation code.

### 7.3 The stream-order contract

One stream, one order. Everything that writes presentation code (`paint`, `repaint`, `colorMap.define` and `set`, `animateColor`, `defineMacro`, `defineCharacter`, `defineTexture`) appends to one picture stream in call order; nothing is reordered, merged across a WAIT or sent early. What each leaves for the next instruction:
- **an instruction:** what the standard says it leaves (the drawing point, the attributes in force);
- **WAIT:** the processing of everything after it in the stream waits, later calls' colour changes and definitions included; the objects record and ANIMATE are records beside the stream and are not delayed by a WAIT;
- **raw bytes:** whatever state they leave, which the host knows because it reads them with the renderer's own reader (DEC-7713); typed instructions after them are encoded for that state, its DOMAIN lengths included;
- **`colorMap.define` and `set`:** nothing changed but the entry: the host follows SELECT COLOR and SET COLOR with SELECT COLOR back to the colour mode and entries that were in force (in colour mode 0, SELECT COLOR with no operand and SET COLOR with the colour value in use);
- **`gridText`:** DOMAIN, TEXT and the drawing point as they were: the host writes them back after the characters; the cursor is left after the text;
- **a definition:** DEF MACRO stores and changes nothing (clause 6.2.2.1); DEFP MACRO executes as it stores, and what it changes persists (clause 6.2.2.2); DEF DRCS and DEF TEXTURE draw into their buffer and every other change persists, "Any changes to the state of the receiving device ... shall persist", and at the end "the drawing point reset to (0,0)" (clauses 6.2.3, 6.2.4);
- **`repaint`:** the power-up state with the script's colour map and definitions (section 7.6).

The contract is stated once, at the head of the schema, and so at the head of the generated declarations.

*Amended on 6 December 2026 by DEC-7952:* a picture description instruction collects its operands until the next opcode or other presentation-layer code ends it (X3.110 clause 5.3.1.1), and the receiver ends a NAPLPS stream itself only at the end of a fetched page file (`naplps-raster.md` RAS-12), never a script's appends. So when what a call wrote ends inside an instruction, the host ends it with 1/10 (SUB, NAPLPS's SERVICE DELIMITER CHARACTER, which "shall be executed as a null operation at the presentation layer", clause 6.1.6.4), and the receiver draws the instruction at once; a raw fragment is framed by the same 1/10 (section 7.12).

**The stream calls.**

| Call | What it writes | Clause |
|---|---|---|
| `paint(instructions)` | Appends to the picture stream (layer 0), in order, over what is there: the stream NAPLPS paints and forgets. The first paint of a page starts from the power-up state. What is painted has no identity; to change it, paint over it, clear it (`clearScreen`, `reset`), or `repaint`. At most a step's output, `MAX_BATCH_BYTES`, a step; a callback has no bound of its own (DEC-8338). Its drawing is held to the decoder's drawing meter, `NAPLPS_DRAWING_WORK_PER_SECOND` (section 10.5): past it the drawing is late and the script is paced, never refused. | 4.2.3 |
| `repaint(instructions)` | NeoTeletext's generation: RESET with both bytes 7/15 (clause 5.3.2.9: DOMAIN to its defaults; colour mode 1, the default colour map, drawing in white; display and border to nominal black; the cursor home and the text parameters and active field to their defaults; every blink ended; textures to their defaults; every macro and DRCS character cleared), then the definitions again (macros as DEF MACRO, stored without executing, since what a DEFP MACRO drew belonged to the old generation; DRCS characters; textures), then SELECT COLOR and SET COLOR for each entry the script changed, then NSR (clause 6.1.6.5), which returns the sets, DOMAIN, text, textures and colour mode 0 in white to their defaults and keeps the colour map. So the first of `instructions` sees the power-up state with the script's colour map and definitions. The objects are sent again. Deferred and merged to what the decoder's repaint meter allows (REQ-7617); it never throws for rate. The host drops the stream it kept for the old generation. | 5.3.2.9, 6.1.6.5; the generation is NeoTeletext's |
| `onPainted(handler)` | Fires when everything appended has been painted and every WAIT has passed (`Player::idle`). | 5.3.2.8 |

### 7.4 The picture description instructions

Opcodes are in the standard's column/row notation (Figure 13). `relative: true` selects the relative form and `filled: true` the filled form; left out, the absolute and outlined forms. A list operand repeats the opcode's operands, as clause 5.3.2.2.5 allows.

| PDI, opcode | Typed form | Clause |
|---|---|---|
| RESET 2/0 | `{ op: "reset", domain?, colorMode?, screen?, text?, blinks?, texture?, macros?, drcs? }`. Byte 1: b1 DOMAIN; b3 b2 the colour mode by Table 14, `"mode-0"` (01) colour mode 0, the default map, drawing in white, `"mode-1"` (10) colour mode 1 and the default map, `"mode-1-white"` (11) colour mode 1, the default map, drawing in white; b6 b5 b4 the screen by Table 15, `"nominal-black"` (001) or `"drawing-color"` (010). Byte 2: b1 text, b2 blinks, b4 texture (the masks kept), b5 macros, b6 DRCS. The host forgets the ids of the macros and characters it clears. Each part left out is not reset. | 5.3.2.9, Tables 14, 15 |
| DOMAIN 2/1 | `{ op: "domain", multiValueBytes?: 1 to 8, singleValueBytes?: 1 to 4, pel?: [width, height] }` (section 7.2) | 5.3.2.2, Tables 4, 5 |
| TEXT 2/2 | `{ op: "text", field?, rotation?, path?, spacing?, rowSpacing?, move? }`: the character field (default [1/40, 5/128]; a negative width or height reflects the characters); rotation 0, 90, 180 or 270 degrees counterclockwise; path `"right"`, `"left"`, `"up"`, `"down"`; intercharacter spacing 1, 1.25, 1.5 or `"proportional"`; interrow spacing 1, 1.25, 1.5 or 2; move attributes by Table 10, `"together"`, `"cursor-leads"`, `"drawing-point-leads"`, `"independently"`. Anything left out is unchanged. | 5.3.2.3 (5.3.2.3.2 to 5.3.2.3.5, 5.3.2.3.7, 5.3.2.3.9) |
| TEXTURE 2/3 | `{ op: "texture", line?, fill?, highlight?, mask? }`: line texture by Table 12, `"solid"`, `"dotted"`, `"dashed"`, `"dotted-dashed"`; texture pattern by Table 13, `"solid"`, `"vertical-hatching"`, `"horizontal-hatching"`, `"cross-hatching"`, `"mask-A"` to `"mask-D"`; highlight, filled areas outlined in nominal black (colour mode 2: the background); mask size, default [1/40, 5/128] | 5.3.2.4 (5.3.2.4.2 to 5.3.2.4.5) |
| POINT SET 2/4, 2/5 | `{ op: "pointSet", to, relative? }`: moves the drawing point | 5.3.3.1.2, 5.3.3.1.3 |
| POINT 2/6, 2/7 | `{ op: "point", to: [...], relative? }`: moves to and draws the logical pel at each operand | 5.3.3.1.4, 5.3.3.1.5 |
| LINE 2/8, 2/9 | `{ op: "line", to: [...], relative? }`: from the drawing point to each operand in turn | 5.3.3.2.2, 5.3.3.2.3 |
| SET & LINE 2/10, 2/11 | `{ op: "setLine", pairs: [[start, end], ...], relative? }`: "from the first to the second point, then from the third to the fourth". The start is always absolute; in the relative form "the end point is specified as a relative displacement from the start point" | 5.3.3.2.4, 5.3.3.2.5 |
| ARC 2/12, 2/13 | `{ op: "arc", steps: [...], filled? }` from the drawing point. Each step is relative to the point before it; the standard's terms are the start point, the intermediate point and the end point (clause 5.3.3.3.1). One step: the full circle whose diameter runs to it. Two: through the intermediate point to the end point. More: a curve through every point. Filled: the area between the arc and its chord | 5.3.3.3.2, 5.3.3.3.3 |
| SET & ARC 2/14, 2/15 | `{ op: "setArc", start, steps, filled? }`: ARC from `start`, absolute | 5.3.3.3.4, 5.3.3.3.5 |
| RECTANGLE 3/0, 3/1 | `{ op: "rectangle", sizes: [...], filled? }`: one corner at the drawing point, the width to the right and the height upward when positive. "At the completion of drawing a rectangle, the drawing point is the start point altered in x only, by the amount of the dx displacement", so each further size draws an adjoining rectangle, as the standard's histogram does | 5.3.3.4.1 to 5.3.3.4.3 |
| SET & RECTANGLE 3/2, 3/3 | `{ op: "setRectangle", pairs: [[corner, size], ...], filled? }`: "the start point ... in absolute coordinates as the first block of coordinate data, and the width and height (dx, dy) ... as the second"; further data repeats the opcode with new operands, so each pair is a corner and a size | 5.3.3.4.4, 5.3.3.4.5, 5.3.2.2.5 |
| POLYGON 3/4, 3/5 | `{ op: "polygon", steps: [...], filled? }`: from the drawing point, a step to each next vertex; closed | 5.3.3.5.2, 5.3.3.5.3 |
| SET & POLYGON 3/6, 3/7 | `{ op: "setPolygon", first, steps, filled? }`: the same from `first`, absolute | 5.3.3.5 |
| FIELD 3/8 | Three forms. `{ op: "field" }`: "the active field is set to the full unit screen and the origin point is (0,0)". `{ op: "field", size }`: "the field dimensions and the origin point is the current drawing point". `{ op: "field", origin, size }`: an origin, absolute, and a size, either signed, "so that the origin point may be placed in any of the four corners". The drawing point is set to the origin. An origin alone is not a form and is refused by the type | 5.3.3.6.2 |
| INCREMENTAL POINT 3/9 | `{ op: "incrementalPoint", packingCounter, rows }` or `{ ..., data }` (section 7.7) | 5.3.3.6.3 |
| INCREMENTAL LINE 3/10 | `{ op: "incrementalLine", step: [dx, dy], moves }`: the step size parameters, then the move instructions, three two-bit nibbles a byte (Tables 16 and 17), one letter a move: `"x"` (01) advance dx, `"y"` (10) advance dy, `"d"` (11) both, drawing while the draw flag is on; after a modify parameter instruction (00) by Table 17, `"f"` (00 00) change the state of the draw flag, `"<"` (00 01) change the sign of dx, `"^"` (00 10) of dy, `"%"` (00 11) of both. The draw flag is on at the start; the line ends where the moves end. The host pads the last byte with nibbles that move nothing (00 01, then a lone 00 as needed). Anything else in the string is a `TypeError` | 5.3.3.6.4 |
| INCREMENTAL POLYGON (Filled) 3/11 | `{ op: "incrementalPolygon", step, moves }`: the same moves, except that "the draw flag is always on" (so `"f"` is a `TypeError`), the final drawing point closes the figure, and it "shall enclose a single area" | 5.3.3.6.5 |
| SET COLOR 3/12 | `{ op: "setColor", colors: [{ green, red, blue }, ...] }`. In colour mode 0, the colour to draw with: the terminal uses the lowest address already holding it, else the lowest unused address that is neither nominal black nor nominal white. In colour modes 1 and 2, the colour of the selected entry, each further colour going to the next address by the standard's incrementing (0, 8, 4, 12, 2 and so on with 16 entries). No colour (`colors: []`): the transparent colour, which shows as black where there is nothing behind the display, as the clause allows. Inside a macro an object draws, it changes no entry (ANIM-11) | 5.3.2.5 |
| WAIT 3/13 | `{ op: "wait", tenths }`: the processing of the stream pauses. The host writes the format byte 5/12 and intervals of at most 63 tenths a byte, which the receiver adds. Picture stream only: inside an object's macro it does nothing (ANIM-11) | 5.3.2.8 |
| SELECT COLOR 3/14 | Four forms, as SELECT COLOR "can take zero, one, or two single-value operands": `{ op: "selectColor" }`, colour mode 0; `{ entry }`, colour mode 1; `{ entry, background }`, colour mode 2, characters and textures drawn in the entry on cells of the background; `{ background }`, colour mode 2 with the drawing colour left as it is, which the host writes as the standard's two identical operands ("the drawing color is, instead, left at its current value and only the background color is changed"). The host writes an entry left-justified in the single-value operand (clause 5.3.2.6.1) | 5.3.2.6.1 to 5.3.2.6.3 |
| BLINK 3/15 | `{ op: "blink", groups? }` (section 7.9) | 5.3.2.7 |

The three-dimensional mode of DOMAIN (clause 5.3.2.2.4) and the cursor style of TEXT (clause 5.3.2.3.8) are not offered (section 7.13).

### 7.5 Characters and controls

**Characters.**

| Typed form | What it writes | Clause |
|---|---|---|
| `{ op: "characters", text, language? }` | Text at the cursor in the primary set (clause 5.1), the supplementary set (clause 5.2, accents as its non-spacing characters) or one of NeoTeletext's 55 private sets (REQ-6668): the host designates and shifts (clause 4.3) for the language, with Arabic-script letters joined. A character of printable ASCII the language's sets do not hold is written in the primary set, as ReGIS writes one in alphabet 0 (section 6.7); any other character no provided set holds is a `TypeError`. A script never chooses a G-set itself (DEC-6669). At most `MAX_TEXT_CHARS`. | 4.3, 5.1, 5.2 |
| `{ op: "mosaics", codes }` | The mosaic set by its codes: 2/0 to 3/15, 5/15 and 6/0 to 7/15. Bits b1 top left, b2 top right, b3 middle left, b4 middle right, b5 bottom left and b7 bottom right of the 2 by 3 elements; separated while UNDERLINE is on | 5.4, Figures 62, 63 |
| `{ op: "drcs", characters: [id, ...] }` | DRCS characters by the ids `defineCharacter` gave them; the host allocates the 96 codes of the DRCS G-set (`DEFINABLE_CODES`) | 5.6 |
| `{ op: "macro", id }` | A macro call: its bytes are processed here, in the state the terminal is in (section 7.2) | 5.5, 6.2.2 |
| `{ op: "gridText", row, column, text, size?, language? }` | NeoTeletext's text grid of 80 columns by 27 rows, row 0 at the top (DEC-7716 item 4), an approved extension beside the standard's APS, whose row 0 is at the bottom. The host writes DOMAIN with six-byte multi-values (pel unchanged), TEXT with the field (1,638 by 2,730 steps of 1/131072, or the doubled sizes of DEC-7716 item 5: `"double-height"`, `"double-width"`, `"double-size"`), rotation 0, path right, spacing 1 and the move attribute "together" (so the POINT SET moves the cursor too, clause 5.3.2.3.7), a POINT SET at the cell, the characters, then TEXT, DOMAIN and a POINT SET back to what was in force. It leaves the cursor after the text and everything else as it found it. `cell(row, column)` gives the cell's lower-left corner and size in the unit screen (12 / 960 by 20 / 960). | DEC-7716 items 4, 5, with 5.3.2.2, 5.3.2.3.9, 5.3.3.1 |

**Controls.**

| Control, code | Typed form | Clause |
|---|---|---|
| APB 0/8, APF 0/9, APD 0/10, APU 0/11, APR 0/13, APH 1/14 | `{ op: "cursor", move: "back" \| "forward" \| "down" \| "up" \| "return" \| "home" }` | 6.1.2.1 to 6.1.2.3, 6.1.2.5, 6.1.2.7, 6.1.2.8 |
| APS 1/12 | `{ op: "cursorTo", row, column }`: 0 to 95 each, in character fields of the current size, row 0 at the bottom | 6.1.2.4 |
| CS 0/12 | `{ op: "clearScreen" }`: the cursor to the top left; the display area cleared to nominal black (colour mode 2: the background). Definitions, the colour map and the objects are untouched | 6.1.2.6 |
| CAN 1/8 | `{ op: "cancel" }`: ends the processing of every macro being executed | 6.1.6.3 |
| NSR 1/15 | `{ op: "nonSelectiveReset" }`, or with `row` and `column` together, 0 to 63 of the default character size, row 0 at the top: the sets, DOMAIN, text, textures and colour mode 0 in white to their defaults, the colour map kept, the cursor placed | 6.1.6.5 |
| SMALL TEXT 8/10, MEDIUM TEXT 8/11, NORMAL TEXT 8/12, DOUBLE HEIGHT 8/13, DOUBLE SIZE 8/15 | `{ op: "size", size: "small" \| "medium" \| "normal" \| "double-height" \| "double-size" }` | 6.2.7.6 to 6.2.7.10 |
| REVERSE VIDEO 8/8, NORMAL VIDEO 8/9 | `{ op: "reverseVideo", on }` | 6.2.7.4, 6.2.7.5 |
| UNDERLINE START 9/9, UNDERLINE STOP 9/10 | `{ op: "underline", on }`; mosaics are separated while it is on (clause 5.4) | 6.2.7.15, 6.2.7.16 |
| WORD WRAP ON 9/5, OFF 9/6 | `{ op: "wordWrap", on }` | 6.2.7.11, 6.2.7.12 |
| SCROLL ON 9/7, OFF 9/8 | `{ op: "scroll", on }` | 6.2.7.13, 6.2.7.14 |
| REPEAT 8/6 | `{ op: "repeat", count }`: the preceding character `count` more times, 0 to 63 | 6.2.7.2 |
| REPEAT TO EOL 8/7 | `{ op: "repeatToEndOfLine" }` | 6.2.7.3 |
| BLINK START 8/14, BLINK STOP 9/14 | `{ op: "blinkStart" }`, `{ op: "blinkStop" }`: the drawing colour blinks to nominal black (colour mode 2: the background). Picture stream only (ANIM-11) | 6.2.8.1, 6.2.8.2 |
| any presentation code | `{ op: "raw", bytes }` (section 7.12) | REQ-7711, DEC-7713 |

C1 controls are written in the seven-bit form, ESC 4/0 to 5/15 (clause 4.3).

`nt.naplps.measure(text, attributes?)` gives the width and height a string takes in the unit screen with these TEXT attributes (clauses 5.3.2.3.4 and 5.3.2.3.9), computed by the host from the field size; with `"proportional"` spacing it is the upper bound of fixed spacing, because the renderer offers no measure. `nt.text.measure` and `nt.text.wrap` take the same attributes as their `naplps` option (section 3.10).

### 7.6 Definitions

| Call | What it writes | Clause |
|---|---|---|
| `defineMacro(id, instructions, { execute?, domain? })` | DEF MACRO 8/0, or DEFP MACRO 8/1 with `execute`, then the body and END 8/5: a macro the host names from the 96 codes of the macro set. Redefining it changes every object drawn by it. An unchanged DEF MACRO body sends nothing, so a script may call it every tick; DEFP MACRO is sent every time, even unchanged, because it executes as it is stored. An empty body sends the null definition, which "causes that macro to be deleted" (clause 6.2.2.1): the id keeps its code, and an object or a `macro` call naming it draws nothing until it is defined again. Its DOMAIN rules are section 7.2's. The macros, DRCS characters and textures together at most `MAX_REPAINT_DEFINITION_BYTES` (131,072), which a repaint sends again in its step's output (the renderer's `MAX_ALL_MACRO_BYTES`, 1 MiB, binds a channel's stream); a call nests at most `MAX_MACRO_DEPTH` (96) deep. DEFT MACRO (clause 6.2.2.3) is not offered (section 7.13). | 5.5, 6.2.2.1, 6.2.2.2 |
| `defineCharacter(id, instructions)` | DEF DRCS 8/3, the instructions, END: a character drawn into a storage buffer whose aspect is the character field's "when the DEF DRCS character is received". Coordinates inside run from (0, 0) at the field's lower left, the field's longer side being 1. Every change the instructions make to the receiver's state persists (the colour map included); at the end the drawing point is (0,0). An empty definition frees the character, which then shows as SPACE (clause 5.6). The buffer is at most `MASK_SIDE` pixels on its longer side. | 5.6, 6.2.3 |
| `defineTexture(pattern, mask, instructions)` | TEXTURE with the mask size (clause 5.3.2.4.5), which stays in force, then DEF TEXTURE 8/4, the instructions, END: programmable mask `"A"` to `"D"`, drawn into a bitmap of the mask size and tiled from the unit screen's origin. As with DEF DRCS, state changes persist and the drawing point is (0,0) at the end; an empty definition leaves the mask cleared. | 6.2.4 |

**DEF DRCS is offered as ANSI X3.110 defines it** by the owner's DEC-7800 version 2 (5 December 2026: "leave it in NAPLPS the reason is because i suspect naplps needs it for making its own characters"), while DRCS of every kind is ruled out in teletext and ReGIS. DEC-6669 item 2 still holds: a DRCS character is a page's own character, a pictorial symbol or an object's frame, never a means of writing text in another script, for which the provided sets are used.

### 7.7 INCREMENTAL POINT and its packer

INCREMENTAL POINT (3/9, clause 5.3.3.6.3) carries a raster in the stream, offered as the standard defines it (DEC-7800 version 2). `packingCounter`, 1 to 48, is "the number of consecutive bits to be taken from the string operand to make up a single color specification": a colour-map address in colour modes 1 and 2, a colour value (G, R, B interleaved, high bit first) in colour mode 0. The string operand carries six bits a byte, b6 first, "without regard to byte boundaries". The scan "starts at the current drawing point", which must lie with its logical pel inside the active field (FIELD, section 7.4); it steps by the pel's dx, rightward when positive, and where the next pel would leave the field "any remaining bits in the byte ... are discarded", the drawing point goes to the field's opposite boundary and steps by dy, upward when positive, the field scrolling by -dy at its end. When it ends the drawing point is the field's origin.

Two forms:
- **`rows`:** one array of values for each row of pels, each value below 2 to the power of the packing counter. The host packs them, starting each row on a new byte as the discard rule requires, and checks each row's length against the active field and the logical pel it tracks, refusing a mismatch with a `TypeError` naming clause 5.3.3.6.3, so that a row never wraps where the script did not mean it to.
- **`data`:** the string operand's six-bit values themselves, 0 to 63, as the standard lays them out; the host sets bit b7 of each.

Either is at most `MAX_PDI_BYTES` once packed. Solution 18 gives a worked example with its expected bytes (section 7.14).

### 7.8 The colour map

The map has 16 entries (DEC-5767) and starts as the standard's default colour map (clause 5.3.2.5.2, Figure 25): entries 0 to 7 a grey scale from nominal black (0) to nominal white (7), entries 8 to 15 hues from blue round the hue circle. Every entry is the script's.

| Call | What it writes | Clause |
|---|---|---|
| `colorMap.define(name, color) => entry` | Allocates the lowest entry not yet used since the last colour-map reset that is neither nominal black (0) nor nominal white (7), as colour mode 0 allocates, and sets it: SELECT COLOR with the entry, SET COLOR (colour mode 1), then SELECT COLOR back to the colour mode and entries in force before, so the next instruction draws as it would have. `name`, 1 to `MAX_COLOUR_NAME_BYTES` (255) bytes, is kept for the budget report; a longer one is a `RangeError` naming `MAX_COLOUR_NAME_BYTES`. A `RangeError` when no entry is left. | 5.3.2.5.1, 5.3.2.6.2 |
| `colorMap.set(entry, color)` | Redefines any entry 0 to 15 the same way: everything painted in it changes and no pixel is repainted. | 5.3.2.5.1 |
| `animateColor(entry, keyframes, timing)` | Host-run (section 7.11): SELECT COLOR and SET COLOR for the entry each tick its value changes. | 5.3.2.6, 5.3.2.5 |

The colour-map calls join the stream in call order (section 7.3); a WAIT before them delays them. Within an instruction list, `selectColor` and `setColor` are the standard's own instructions and change the colour mode as the standard says.

### 7.9 BLINK and its timing

BLINK (3/15, clause 5.3.2.7) is `{ op: "blink", groups? }`. A group `{ to, on, off, delay }`: the blink-from colour (the drawing colour for the first group) shows the blink-to entry `to` for `on`, then its own for `off`, each in tenths of a second, 0 to 63, one byte each (clause 5.3.2.7.3), after a start delay "referenced to the start of the ON interval of the most recently defined active blink process", ignored when none is active (clause 5.3.2.7.2). Each further group applies to the next blink-from address by the standard's incrementing (clause 5.3.2.7.5). The rules:
- **only the last group may leave out its delay,** read as 0 (clause 5.3.2.7.3), because a delay left out elsewhere would be read from the next group's bytes; the type refuses it elsewhere;
- **an `on` or `off` of 0 ends the process on that pair; no groups at all ends every process whose blink-from is the drawing colour** (clause 5.3.2.7.4);
- **processes whose intervals expire together run newest first,** each "takes as its input the color map that resulted from the previously executed blink process" (clause 5.3.2.7.2): two entries blinking to each other do not swap, so a page blinks each to a copy that never blinks (solution 06);
- **picture stream only:** inside an object's macro BLINK does nothing (ANIM-11).

The receiver runs one process for each (blink-from, blink-to) pair at most (`naplps::limits::blink_pairs`, 256 with 16 entries); defining a process on a pair ends an earlier one on the same pair. Each process is paid for from the renderer's work allowance (`WORK_CAP`), with no count of its own (DEC-7745). BLINK START and BLINK STOP (section 7.5) blink the drawing colour to nominal black.

### 7.10 Objects and regions

NeoTeletext's objects record (`NAPLPS_OBJECTS`, ANIM-11; DEC-7748) puts things with identity over the picture stream. Both kinds take a rectangle in the unit screen, its lower-left corner (x, y), width to the right and height upward, as RECTANGLE and FIELD place one. The host writes the record's whole dots (DEC-7716 item 1):

| Record field | Computed from the unit screen |
|---|---|
| left | round(x × 960) |
| top | round(540 - (y + height) × 960) |
| width | round(width × 960), 1 to 960 |
| height | round(height × 960), 1 to 540 |

| Call | What it does | Source |
|---|---|---|
| `object(id, { frames, x, y, width, height, originX?, originY?, layer?, order?, shown?, detectable?, hover?, pressed?, alternative?, label?, class?, wheel? })` | A macro object: drawn by running its frame's macro in the power-up state (so with DOMAIN's defaults unless the macro sets its own, section 7.2), clipped to the rectangle, and moved so that the macro's own point (originX, originY), default (0, 0), lies at the rectangle's lower-left corner. `frames` are 1 to `MAX_OBJECT_FRAMES` macro ids, frame 0 shown at first; `hover`, `pressed` and `alternative` are the macros of its three looks; `layer` 1 to 3 (layer 0 is the picture stream); `order` -128 to 127; `label` at most `MAX_LABEL_BYTES` of UTF-8, what a screen reader says, never drawn. | ANIM-11, ANIM-12, ANIM-14 |
| `region(id, { x, y, width, height, cover, ... })` | A rectangle of the picture itself: shown, it changes nothing; hidden, it is covered by the entry `cover`. With `detectable` it is how a part of the picture takes the pointer. | ANIM-11 |
| `set(target, changes)` | Sends the objects again (the record's `MERGE` flag, every other object kept) with these fields changed: one object (an id) or a class. Returns how many. | ANIM-11 |
| `remove(target)` | Removes objects and regions, freeing their share of `MAX_OBJECT_STATE_BYTES` and their ANIMATE states. Returns how many. | ANIM-11 |
| `on(type, target, handler)` | Pointer events (section 4) on detectable objects and regions, an id or a class, picked by their rectangles: `objects_at(x, y)`, every shown, detectable object whose rectangle holds the dot, topmost first. The event's x and y are the unit-screen point of the dot under the pointer, (X / 960, (539 - Y) / 960); `localX` and `localY` are from the rectangle's lower-left corner. The types are `click`, `pointerdown`, `pointerup`, `pointerenter`, `pointerleave`, `pointermove`, `wheel` and `cycleend`; any other type is a `TypeError` naming them, and `click` is heard as on ReGIS and teletext, a release on the object or region that took the press (the browser's branch `audit-fixes`, commit c6daf27d, TODO-8025 item 6). A pointer listener on an object that is not detectable is a `TypeError`. `"wheel"` only over an object whose `wheel` is set. | section 4.4 |
| `bounds(id)`, `overlaps(a, b)`, `hits(id, target)` | The rectangle at this tick, lower-left corner and size, null while hidden; whether two overlap; the objects matching `target` whose rectangles overlap `id`'s, topmost first. | NeoTeletext's |
| `cell(row, column)` | A cell of the 80 by 27 grid, row 0 at the top: its lower-left corner and size. | DEC-7716 item 4 |

The objects and their state are held within `MAX_OBJECT_STATE_BYTES` (3,080,256 bytes, what the renderer's `MOST_HELD_OBJECTS`, 16,384 objects of the fewest bytes, hold: 13,937 objects of one frame and no label fit it; the renderer's DEC-8363, set by the time composing and hit-testing take; it was 65,360, the largest `NAPLPS_OBJECTS` record, DEC-8027, which replaced DEC-7745's 21,088); a set of objects that would pass it is refused whole with a `RangeError` naming the bound. A script meets the step's output first: whenever more than one object changes in a step, every object is sent again whole in that step's batch, each at its fixed fields (28 bytes), its frames and its label, with room for the operations that give back its state (33 bytes), so `MAX_BATCH_BYTES` (262,144) holds a page's objects to about 4,300 regions, fewer with frames and labels; one past it is a `RangeError` naming `MAX_BATCH_BYTES` (DEC-8338, the limits audit's N-1). A channel's objects, sent in merging `NAPLPS_OBJECTS` records, meet `MAX_OBJECT_STATE_BYTES`. An object's macro's processed bytes are paid for from the renderer's compose work (`MAX_COMPOSE_WORK`).

### 7.11 Animation

| Call | What it sends | Source |
|---|---|---|
| `animation.show(id)`, `hide(id)` | ANIMATE operations 5 and 6, on objects and regions | ANIM-6 |
| `animation.move(id, x, y)` | Operation 15: the rectangle's lower-left corner to (x, y) in the unit screen; the host writes whole dots | ANIM-6 |
| `animation.order(id, layer, order)` | Operation 16: layer 1 to 3, order -128 to 127 | ANIM-6 |
| `animation.frame(id, frame)`, `cycle(id, first, last, periodTicks, { once? })`, `stopCycle(id)` | Operations 17 to 19, on a macro object: frames 0 to 65,535 of its 1 to `maxFrames` (8,150) macros (as many as one NAPLPS_OBJECTS record carries for one object, ANIM-11); the receiver cycles by itself | ANIM-6, ANIM-14 |
| `animation.look(id, look)` | Operation 7: `"hover"`, `"pressed"`, `"alternative"` on an object with looks; `"hover"` and `"pressed"` on a region; null for none | ANIM-6 |
| `animation.reset(id)` | Forgets every value the script set | ANIM-6 |
| `animate(id, keyframes, timing)` | Host-run: ANIMATE moves, shows, hides and frames each tick, from keyframes `{ offset?, x?, y?, shown?, frame?, easing? }` in the unit screen, with no script running | DEC-7732 version 5 item 6; section 3.9 |
| `animateColor(entry, keyframes, timing)` | Host-run: SELECT COLOR and SET COLOR each tick the entry's value changes (section 7.8). The receiver's own alternation is BLINK (section 7.9), an instruction | clauses 5.3.2.5, 5.3.2.6 |

A later animation or change of the same property of the same thing ends an earlier one (section 3.9). The JSON form of ANIMATE operations is `NtAnimateOperation` (the common schema) with `NaplpsMove` for operation 15.

A step may animate as many objects and regions as its bytes carry (section 3.9, "How many operations"); every object holds its animation state within the objects' bytes (`MAX_OBJECT_STATE_BYTES`, section 7.10), and any number may cycle at once.

### 7.12 The raw escape

`{ op: "raw", bytes: Uint8Array }` writes a fragment of NAPLPS presentation-layer codes into the stream, a macro body, a DRCS character or a texture (REQ-7711, DEC-7713). The host frames it: before it, the power-up designations (G0 the primary set, G1 the PDI set, G2 the supplementary set, G3 the mosaic set) and SI; after it, SUB, which ends a PDI and cancels any escape, cursor-position, REPEAT or single-shift sequence the fragment left incomplete, then the same designations and SI, and reverse video, underline, word wrap and scroll turned off. The host reads the fragment followed by SUB with the renderer's own reader, a fresh `naplps::Validator` and its `feed_reading`, which reads from the same state, so the receiver reads the fragment exactly as the check did. A fragment starts in the presentation state the instructions before it left (at a page's first paint, the power-up state: three-byte multi-values, one-byte single values, pel [0, 0]; after `repaint`'s NSR, colour mode 0 in white); a fragment that depends on the operand lengths or the colour mode sets them itself. After it, typed instructions are encoded for the state it left, which the reader reports (section 7.3). The whole fragment is refused, changing nothing, on the first rule it breaks; these are 6ca8026's rules, with its names brought to this section's:

1. **Bytes:** the seven-bit form, every byte below 8/0; a C1 control is written ESC 4/0 to 5/15. Otherwise a `TypeError` naming the place.
2. **Definitions:** DEF MACRO, DEFP MACRO, DEFT MACRO, DEF DRCS, DEF TEXTURE and END (C1 8/0 to 8/5) are a `TypeError`: definitions are made with section 7.6's calls, which the host counts and names.
3. **Controls:** NUL to BEL (0/0 to 0/7), DLE to ETB (1/0 to 1/7), CS (0/12) and CAN (1/8) are a `TypeError`: they belong to other layers or sound, or clear and cancel what the host tracks; `clearScreen` and `cancel` are their typed forms. BLINK START and BLINK STOP (C1 8/14, 9/14) and the BLINK PDI (3/15) may be written raw in the picture stream, as their typed forms `blinkStart`, `blinkStop` and `blink` are, at any speed the format holds: the count the refusal served (`MAX_BLINKS`) was removed by DEC-7745, the renderer pays for blinks by work, and the owner removed the shortest blink cycle with every constraint taken from WCAG (DEC-7729; the owner's DEC-8338, limits permissive; built 16 December 2026, TODO-8342).
4. **RESET** (2/0) is a `TypeError` everywhere; `reset` is its typed form.
5. **The picture stream alone** may hold SET COLOR (3/12), WAIT (3/13), BLINK (3/15), BLINK START and BLINK STOP; in a macro body, a DRCS character or a texture they are a `TypeError` (ANIM-11: in a macro BLINK does nothing).
6. **Character sets:** a designation must name a set the renderer holds: the primary, supplementary, PDI, mosaic, macro or DRCS set, or one of NeoTeletext's 55 sets by its private designation (REQ-6668). A designation the renderer reads as a null set, or an escape sequence that designates and shifts nothing, is a `TypeError`. Raw text is therefore always in a set the receiver draws, as typed text is.
7. **Macros:** a call (a code of the macro set) only of a macro the context defined, at the DOMAIN lengths it was encoded for (section 7.2); any other is a `TypeError`.
8. **What the renderer refuses:** a byte the renderer passes over is a `TypeError` (so is an instruction cut short by the framing SUB, section 7.2); a refusal it counts is a `RangeError` naming its bound (`MAX_PDI_BYTES`, `MAX_VERTICES`, `WORK_CAP`).
9. **Bounds:** the fragment and its framing count against one step's output (`MAX_BATCH_BYTES`) in the stream, and their drawing against the decoder's drawing meter (`NAPLPS_DRAWING_WORK_PER_SECOND`, section 10.5), and against `MAX_ALL_MACRO_BYTES` in a macro body, as typed bytes do; its reading runs inside the step, against the script's time budgets.

In a macro body the drawing point after a fragment is not known (a macro is drawn wherever it is called or its object is placed, and the renderer does not report where a fragment leaves the point), so a typed instruction after a fragment in a macro body is a `TypeError`: a body's fragment comes after its typed instructions, or the body is written raw whole.

### 7.13 What is left out, and the departures that stand

**No new departure from ANSI X3.110 is made.** These stand because the owner has decided them; each is beside the call it touches.

| Clause | What is done instead | Call it touches | Decided by | Reason |
|---|---|---|---|---|
| 4.2.2 (the visible amount); the renderer's 25/32 | The display area shows y 0 to 0.5625 on 960 by 540 dots | `displayArea`, `limits.rasterWidth`, `rasterHeight`, every coordinate | DEC-7715, DEC-7716 | The standard leaves the visible amount to the implementation, so this complies; listed because REQ-7791 names it |
| 4.2.2 with DEC-7716 item 1 | NeoTeletext's records carry dots; the API converts from the unit screen | `object`, `region`, `animation.move`, `animate`, `on`, `bounds` | DEC-7732 version 3 (the owner's Q4) | The API keeps the standard's system; the records are NeoTeletext's own |
| none (NeoTeletext's own) | The objects record, ANIMATE, the 80 by 27 grid, `repaint`'s generation, host-run animation, picking | `object`, `region`, `set`, `remove`, `animation`, `animate`, `animateColor`, `gridText`, `cell`, `repaint`, `on`, `bounds`, `overlaps`, `hits`, `measure` | DEC-7748, DEC-7716 item 4, DEC-7732 version 5 items 2 and 6 | Approved extensions beside the standard, not changes of it (REQ-7747) |
| 6.2.2.3, DEFT MACRO | Not offered | `defineMacro` | DEC-7732 version 5 item 9; the renderer | Security: a page must not make a key send bytes upstream |
| 6.2.6, 6.2.7.17 to 6.2.7.19, 6.2.8.3, 5.3.2.3.8, 5.3.2.9.3 byte 2 b3 | PROTECT, UNPROTECT, FLASH CURSOR, STEADY CURSOR, CURSOR OFF, EDC1 to EDC4, the cursor style and RESET's unprotected-fields bit not offered | `text`, `reset`, the controls | DEC-7732 version 5 item 9; the renderer | A page takes no input; the renderer gives them no effect |
| 6.1.6.2, BEL | Not offered | the controls | DEC-7732 version 5 item 9 | The renderer reports it as an event and the browser gives that event no effect |
| 5.3.2.2.4, three dimensions | Not offered | `domain` | DEC-7732 version 5 item 9; the renderer | The standard reserves the mode for future standardization; the renderer discards z |
| 5.3.2.9.2 Table 15, the border codes 011 to 111 | Only the display-area codes 001 and 010 are offered | `reset.screen` | DEC-7732 version 5 item 9 | NeoTeletext's display area has no border: the header and prompt rows are drawn outside it (DEC-7716 item 9), and the renderer only reports the border's entry |
| none (the renderer's caller) | Painting at a line's pace (`Player::set_pace`) is not offered | `paint` | DEC-7732 version 5 item 9 | No page record carries it to a script; offering it would need the owner's approval as an extension (REQ-7747) |
| 4.3, code extension | A script does not designate or shift G-sets; the host does, by language | `characters`, `gridText` | DEC-6669 | The provided sets are the host's to choose; raw fragments may designate only sets the renderer holds (section 7.12 rule 6) |

**Offered as the standard defines them** by the owner's rulings: DEF DRCS with the DRCS set, and INCREMENTAL POINT (DEC-7800 version 2, the owner's Q3 and Q7), with DEC-6669 item 2's bar on DRCS as a means of writing another script's text. **Restored from version 2's left-outs** because no very strong reason held: CS (`clearScreen`), CAN (`cancel`), the transparent colour (`setColor` with no colour), RESET's screen, macro and DRCS bits.

### 7.14 Worked examples

The examples are the reference solutions in `api/examples/`, type-checked by neoteletext-common's gate against the generated declarations with `strict`, `exactOptionalPropertyTypes`, `noUnusedLocals` and `noUnusedParameters`. Each is shown with its manifest.

**A first picture** (solution 01): sky, sea and a sun disc, and a caption on the text grid. A full-width band is two halves: SET & RECTANGLE, then RECTANGLE from where it left the drawing point.

```js
/*! nt
{ "api": 3, "renderer": "naplps" }
*/
const n = nt.naplps;
const NOMINAL_WHITE = 7; // the last grey of the default colour map (5.3.2.5.2, Figure 25)
const sky = n.colorMap.define("sky", { green: 0.75, red: 0, blue: 1 });
const sea = n.colorMap.define("sea", { green: 0, red: 0, blue: 0.5 });
const sun = n.colorMap.define("sun", { green: 1, red: 1, blue: 0 });
n.paint([
  { op: "selectColor", entry: sky },
  { op: "setRectangle", pairs: [[[0, 0.25], [0.5, 0.3125]]], filled: true }, { op: "rectangle", sizes: [[0.5, 0.3125]], filled: true },
  { op: "selectColor", entry: sea },
  { op: "setRectangle", pairs: [[[0, 0], [0.5, 0.25]]], filled: true }, { op: "rectangle", sizes: [[0.5, 0.25]], filled: true },
  { op: "selectColor", entry: sun },
  { op: "setArc", start: [0.6875, 0.40625], steps: [[0.125, 0]], filled: true },
  { op: "selectColor", entry: NOMINAL_WHITE },
  { op: "gridText", row: 2, column: 4, text: "Harbour", size: "double-height" },
]);
```

**A lighthouse** (solution 06): the lamp and the water played by the receiver's colour map alone, with BLINK. The water's two blues blink to copies, because processes expiring together run newest first on the map the previous one left.

```js
/*! nt
{ "api": 3, "renderer": "naplps" }
*/
const n = nt.naplps;
const NOMINAL_WHITE = 7;
const U = 1 / 256; // one step of the default three-byte operands
const night = n.colorMap.define("night", { green: 0.0625, red: 0.0625, blue: 0.1875 });
const lamp = n.colorMap.define("lamp", { green: 0, red: 0, blue: 0 });
const swell = n.colorMap.define("swell", { green: 0.1875, red: 0, blue: 0.375 });
const trough = n.colorMap.define("trough", { green: 0.25, red: 0, blue: 0.5 });
const yellow = n.colorMap.define("yellow", { green: 1, red: 1, blue: 0 });
const swellCopy = n.colorMap.define("swell copy", { green: 0.1875, red: 0, blue: 0.375 });
const troughCopy = n.colorMap.define("trough copy", { green: 0.25, red: 0, blue: 0.5 });
n.paint([
  { op: "selectColor", entry: night }, { op: "reset", screen: "drawing-color" },
  { op: "selectColor", entry: swell }, { op: "setRectangle", pairs: [[[0, 26 * U], [0.5, 26 * U]]], filled: true }, { op: "rectangle", sizes: [[0.5, 26 * U]], filled: true },
  { op: "selectColor", entry: trough }, { op: "setRectangle", pairs: [[[0, 0], [0.5, 26 * U]]], filled: true }, { op: "rectangle", sizes: [[0.5, 26 * U]], filled: true },
  { op: "selectColor", entry: NOMINAL_WHITE }, { op: "setPolygon", first: [186 * U, 52 * U], steps: [[11 * U, 0], [-2 * U, 48 * U], [-6 * U, 0]], filled: true },
  { op: "selectColor", entry: lamp }, { op: "setArc", start: [188 * U, 104 * U], steps: [[8 * U, 0]], filled: true },
  { op: "selectColor", entry: lamp }, { op: "blink", groups: [{ to: yellow, on: 5, off: 5 }] },
  { op: "selectColor", entry: swell }, { op: "blink", groups: [{ to: troughCopy, on: 8, off: 8 }] },
  { op: "selectColor", entry: trough }, { op: "blink", groups: [{ to: swellCopy, on: 8, off: 8 }] },
]);
```

**A staged infographic** (solution 07): three panels revealed a second apart by the receiver's WAIT, and a caption in English, Greek and Arabic, the host designating the sets.

```js
/*! nt
{ "api": 3, "renderer": "naplps" }
*/
const n = nt.naplps;
const NOMINAL_WHITE = 7;
const U = 1 / 256;
const navy = n.colorMap.define("navy", { green: 0, red: 0, blue: 0.5 });
const panels = [
  { fill: n.colorMap.define("red", { green: 0, red: 1, blue: 0 }), title: "Catch" },
  { fill: n.colorMap.define("green", { green: 1, red: 0, blue: 0 }), title: "Fleet" },
  { fill: n.colorMap.define("magenta", { green: 0, red: 1, blue: 1 }), title: "Trade" },
];
const yellow = n.colorMap.define("yellow", { green: 1, red: 1, blue: 0 });
n.paint([
  { op: "selectColor", entry: navy },
  { op: "reset", screen: "drawing-color" },
  ...panels.flatMap(({ fill, title }, i) => [
    ...(i === 0 ? [] : [{ op: "wait", tenths: 10 }]),
    { op: "selectColor", entry: fill },
    { op: "setRectangle", pairs: [[[(8 + i * 82) * U, 32 * U], [75 * U, 80 * U]]], filled: true },
    { op: "selectColor", entry: NOMINAL_WHITE },
    { op: "gridText", row: 7, column: 5 + i * 26, text: title },
  ]),
  { op: "wait", tenths: 10 },
  { op: "selectColor", entry: yellow },
  { op: "gridText", row: 23, column: 4, text: "The harbour in numbers" },
  { op: "gridText", row: 24, column: 4, text: "Το λιμάνι σε αριθμούς", language: "el" },
  { op: "gridText", row: 25, column: 62, text: "الميناء بالأرقام", language: "ar" },
]);
```

**A walking sprite** (solution 08): a four-frame walker, each frame a macro drawn from the object's lower-left corner, its legs in LINE's relative form; the object cycles its frames by itself while the script moves it.

```js
/*! nt
{ "api": 3, "renderer": "naplps", "tick": 1, "keys": ["ArrowLeft", "ArrowRight"] }
*/
const n = nt.naplps;
const NOMINAL_WHITE = 7;
const U = 1 / 256; // exact at the default three-byte operands, the state an object's macro runs in
const SPEED = U;
const WALKER = { width: 8 * U, height: 14 * U };
const GROUND = 32 * U;
const right = n.displayArea.width - WALKER.width;
const skyBlue = n.colorMap.define("sky", { green: 0.8, red: 0.5, blue: 1 });
const yellow = n.colorMap.define("yellow", { green: 1, red: 1, blue: 0 });
const red = n.colorMap.define("red", { green: 0, red: 1, blue: 0 });
const green = n.colorMap.define("green", { green: 1, red: 0, blue: 0 });
[-1, 0, 1, 0].forEach((lift, i) =>
  n.defineMacro(`step-${i}`, [
    { op: "selectColor", entry: yellow }, { op: "setArc", start: [2 * U, 10 * U], steps: [[4 * U, 0]], filled: true },
    { op: "selectColor", entry: red }, { op: "setRectangle", pairs: [[[2 * U, 4 * U], [4 * U, 4 * U]]], filled: true },
    { op: "selectColor", entry: NOMINAL_WHITE }, { op: "pointSet", to: [(3 - lift) * U, 0] },
    { op: "line", to: [[lift * U, 4 * U], [2 * U, 0], [lift * U, -4 * U]], relative: true },
  ]),
);
n.paint([
  { op: "selectColor", entry: skyBlue }, { op: "reset", screen: "drawing-color" },
  { op: "selectColor", entry: green }, { op: "setRectangle", pairs: [[[0, 0], [0.5, GROUND]]], filled: true }, { op: "rectangle", sizes: [[0.5, GROUND]], filled: true },
]);
n.object("walker", { frames: ["step-0", "step-1", "step-2", "step-3"], layer: 2, x: 0.125, y: GROUND, ...WALKER, label: "Walker" });
let x = 0.125, walking = false, atEdge = false;
nt.addEventListener("tick", () => {
  const dx = (nt.keys.down("ArrowRight") ? SPEED : 0) - (nt.keys.down("ArrowLeft") ? SPEED : 0);
  const next = Math.min(right, Math.max(0, x + dx));
  const blocked = dx !== 0 && next === x;
  if (blocked && !atEdge) nt.log("EDGE");
  atEdge = blocked;
  const moving = next !== x;
  x = next;
  if (moving) n.animation.move("walker", x, GROUND);
  if (moving && !walking) n.animation.cycle("walker", 0, 3, 8);
  if (!moving && walking) n.animation.frame("walker", 0);
  walking = moving;
});
```

**A page's own art** (solution 15): a supplied historical fragment painted raw, a refused fragment caught and logged, a gull that flaps (ANIMATE cycle) and flies (host-run moves), one frame in LINE's relative form and the other in INCREMENTAL LINE, and a clickable region.

```js
/*! nt
{ "api": 3, "renderer": "naplps", "pointer": "press" }
*/
const n = nt.naplps;
const U = 1 / 256;
const NOMINAL_BLACK = 0;
const SO = 0x0e, SUB = 0x1a;
// DOMAIN (three-byte operands), SELECT COLOR, SET & RECTANGLE (filled) at (1/4, 1/4) sized 1/2 by 1/4, WAIT half a second.
const ART = new Uint8Array([SO, 0x21, 0x48, 0x40, 0x40, 0x40, 0x3e, 0x50, 0x33, 0x49, 0x40, 0x40, 0x51, 0x40, 0x40, 0x3d, 0x5c, 0x45, SUB]);
const BAD = new Uint8Array([SO, 0x20, 0x7f, 0x7f]); // RESET, which a fragment may not hold (section 7.12 rule 4)
n.paint([{ op: "raw", bytes: ART }]);
try {
  n.paint([{ op: "raw", bytes: BAD }]);
} catch (error) {
  if (error instanceof TypeError) nt.log(`REFUSED ${error.detail?.path ?? ""}: ${error.message}`);
}
n.defineMacro("gull-up", [{ op: "pointSet", to: [0, 0] }, { op: "line", to: [[2 * U, 2 * U], [2 * U, -2 * U], [2 * U, 2 * U], [2 * U, -2 * U]], relative: true }]);
n.defineMacro("gull-down", [{ op: "pointSet", to: [0, 2 * U] }, { op: "incrementalLine", step: [2 * U, -2 * U], moves: "d^d^d^d" }]);
n.object("gull", { frames: ["gull-up", "gull-down"], layer: 2, x: 16 * U, y: 90 * U, width: 8 * U, height: 3 * U, label: "Gull" });
n.animation.cycle("gull", 0, 1, 15);
n.animate("gull", [{ x: 16 * U }, { x: 240 * U }], { duration: 4000, direction: "alternate", iterations: Infinity });
n.region("lighthouse", { x: 107 * U, y: 43 * U, width: 43 * U, height: 21 * U, cover: NOMINAL_BLACK, detectable: true, label: "Lighthouse" });
n.on("click", "lighthouse", () => nt.log("CLICK Lighthouse"));
```

**INCREMENTAL POINT** (solution 18): a picture of 4 by 2 logical pels packed four bits a colour-map address. The field's origin is at its upper left with a negative height, and the pel's height is negative, so the scan runs left to right along the top row and then down. Each row is 16 bits: two whole bytes of six and four bits of a third, whose last two bits are discarded when the next pel would leave the field, so the second row starts on a new byte. The expected bytes, which TODO-7734's round-trip test proves:
- FIELD 0x38, origin (0.5, 0.25) 0x51 0x40 0x40, size (1/32, -1/64) 0x47 0x4f 0x44;
- DOMAIN 2/1 with the pel (1/128, -1/128): 0x47 0x47 0x56 after DOMAIN's fixed byte;
- INCREMENTAL POINT 0x39, packing counter 4 0x44, then 0x44 0x63 0x50 (1 2 3 4) and 0x55 0x67 0x60 (5 6 7 8).

```js
/*! nt
{ "api": 3, "renderer": "naplps" }
*/
const n = nt.naplps;
const ROWS = [
  [1, 2, 3, 4],
  [5, 6, 7, 8],
];
n.paint([
  { op: "selectColor", entry: 7 },
  { op: "field", origin: [0.5, 0.25], size: [1 / 32, -1 / 64] },
  { op: "domain", pel: [1 / 128, -1 / 128] },
  { op: "incrementalPoint", packingCounter: 4, rows: ROWS },
  { op: "domain", pel: [0, 0] },
  { op: "field" }, // back to the unit screen (5.3.3.6.2); the drawing point is the origin
]);
```

---

## 8. Components, `nt.ui`

One vocabulary, the same names, options and events on every renderer, each implemented on its renderer's own model (DEC-7205). It is the one place a retained, DOM-like tree belongs (DEC-7247 item 1): a component is created once, changed by its options, and reports events; its view state (a highlighted row, a scroll position, a field's text and caret) is the host's. Components are implemented in Rust in the script host, on the same tables and allocators as the script's own things, so the two cannot collide.

**Placement.** Every component takes `at: { row, column, columns, rows }` on its renderer's own cell grid, which is that renderer's text grid:

| Renderer | Columns | Rows | A cell | Source |
|---|---|---|---|---|
| Teletext | 40, 0 to 39 | 23, rows 1 to 23 (row 0 is the page's header and row 24 its prompts) | one character cell | EN 300 706 clause 12.2 |
| NAPLPS | 80, 0 to 79 | 27, rows 0 to 26 | 12 by 20 dots of the 960 by 540 raster | DEC-7716 items 4 and 13 (`naplps-raster.md` RAS-7 and RAS-8) |
| ReGIS | 60, 0 to 59 | 27, rows 0 to 26 | 16 by 20 pixels of the 960 by 540 screen; column c is pixels 16c to 16c + 15 across and row r lines 20r to 20r + 19 down | DEC-7792 item 9 (`renderer-parity.md` PAR-42) |

On NAPLPS and ReGIS the grid fills the picture exactly (80 × 12 = 60 × 16 = 960, 27 × 20 = 540), and the picture page's teletext rows 0 and 24 lie above and below it, outside it. **`nt.ui.grid`** is the page's renderer's grid as a frozen object, `{ columns, rows, firstRow, lastRow }` (`NtUiGrid` in `api/generated/nt-common.d.ts`): teletext `{ 40, 23, 1, 23 }`, NAPLPS `{ 80, 27, 0, 26 }`, ReGIS `{ 60, 27, 0, 26 }`. A page lays out against it rather than against a figure, so that one script places its components on any renderer. An `at` that does not lie wholly within the grid is a `RangeError`, both when the component is made and at `set`. There is no layout engine in version 1; rows and columns are the author's arithmetic on `nt.ui.grid`, or a script library's. (Until the 960 by 540 screens, every renderer had teletext's 40 by 23 grid, with NAPLPS cells of 12 by 20 dots on the old 480 by 460 canvas and ReGIS cells of 20 by 20 pixels on the VT340's 800 by 480; the browser built the per-renderer grid on its branch `screen-960-script`, 9367b75b.)

**Common options:** `id` (a string at most `MAX_UI_ID_BYTES`, for the script), `label` (spoken by a screen reader), `disabled`, `ink`, `paper` (named colours or entries of the renderer), `language`. **Common members:** `set(options)` changes any option; `remove()`; `focus()`; the component is an `EventTarget`. At most `MAX_COMPONENTS` components and `MAX_UI_ITEMS` items in one.

**Focus and keys.** One component of a context has the focus. A `keydown` or `text` event is offered to the focused component first; what it does with the key is that event's default action, so a listener on the component (or on `nt`, which hears it next) may cancel or replace it. A component uses only keys the manifest claims: a page with a menu claims `ArrowUp`, `ArrowDown` and `Enter`; `nt.ui.keys(kind)` returns the names a kind uses, for the author to copy. `Tab` and `Shift+Tab`, when claimed, move the focus in creation order.

**The first set** (the thirteen the channels use most or that every interactive page needs, from the count of uses in the channel repositories on 22 November 2026):

| Kind | Options | Events (default action) | Keys |
|---|---|---|---|
| `frame` | `title`, `hint`, `prompts` (up to four coloured labels), `bare` | none | none |
| `text` | `text`, `align`, `height` (1 or 2), `fit` (`"refuse"`, `"shrink"`, `"cut"`) | none | none |
| `paragraph` | `text`, `lines`, `more` (a prompt when it does not fit) | `page` (shows the next part) | `" "`, `PageDown`, `PageUp` |
| `band` | `text` | none | none |
| `link` | `text`, `target` (as `nt.navigate`) | `activate` (navigates) | `Enter` |
| `button` | `text` | `activate` | `Enter`, `" "` |
| `menu` | `items: { text, value?, target?, disabled? }[]`, `selected`, `shown` (rows visible) | `move` (moves the highlight), `activate` (navigates when the item has `target`) | `ArrowUp`, `ArrowDown`, `Home`, `End`, `Enter` |
| `table` | `columns: { title, width, align }[]`, `rows: string[][]`, `selectable`, `shown` | `move`, `activate` | as `menu`, and `PageUp`, `PageDown` |
| `field` | `value`, `longest`, `placeholder`, `masked` | `change` (takes the text), `submit`, `cancel` | the manifest's `text` claim; `Enter`, `Escape`, `Backspace`, `ArrowLeft`, `ArrowRight` |
| `toggle` | `text`, `on` | `change` (flips) | `Enter`, `" "` |
| `slider` | `min`, `max`, `step`, `value` | `change` (moves) | `ArrowLeft`, `ArrowRight` |
| `progress` | `value`, `max`, `text` | none | none |
| `clock` | `format` (`"HH:MM"`, `"HH:MM:SS"`), `zone` (`"local"`, `"utc"`) | none | none; drawn by the host each second |

Every event carries `component`, and `value` where there is one; `activate` and `change` are cancelable.

**How each is built** (the pattern; work packages U1 to U3 carry each kind):

| | Teletext | ReGIS | NAPLPS |
|---|---|---|---|
| Static text (`frame`, `text`, `band`, `paragraph`, `progress`) | The page plane, with spacing attributes; a band's colour by the overlay | One drawing in layer 1 for each component, text in the provided sets, shrunk before cut | Painted on the backdrop on the cell grid; a change paints the cells over |
| Things the pointer takes (`button`, `link`, `toggle`, `menu` and `table` rows) | Controls (5.4): hover and pressed looks are the receiver's, by the adjacent CLUT | A child drawing for each, with `hover` and `pressed` looks the receiver draws; a `menu` is a group with a clip, scrolled by moving it | Regions for the pointer; one highlight actor moved over the rows |
| The highlight | A change of row background by the overlay | The `alternative` look forced on one row | An actor |
| `field` | Cells of the plane; the caret a flashing cell | A drawing redefined on change; the caret a child drawing cycling two frames | Painted on the backdrop; the caret an actor with a two-frame cycle |
| `slider` | Mosaic cells | A track drawing and a thumb moved by `x` | A track on the backdrop and a thumb actor |
| `clock` | Cells rewritten each second | One drawing redefined each second | An actor whose frames are digits is too many macros; the cells are painted over each second |
| Accessibility | The cells are text already; controls are announced as today | Each drawing's label | Each object's label |

Components draw in the scene layers and count against the same budgets as the script (`nt.budget()`): a page that runs out is told at the call.

---

## 9. The web APIs

### 9.1 What is provided, by reference to its standard

Each of these is a global of every context, with the names, arguments, results, errors and behaviour its standard gives, except for the numbered departures of 9.4. Nothing else of the web platform exists: there is no `window`, `document`, `navigator`, `location`, `XMLHttpRequest`, `localStorage`, `indexedDB`, `Worker`, `importScripts`, `eval` of fetched text as a module, `WebAssembly` or `Intl`.

**The network's globals** are globals only of a context whose manifest says `network: true`; in any other context they are absent, so that `typeof fetch` is `"undefined"` there rather than a function that fails at once. They are `fetch`, `Request`, `Response`, `Headers`, `Blob`, `File`, `FormData`, `ReadableStream`, `ReadableStreamDefaultReader`, `ReadableStreamBYOBReader`, `ReadableStreamBYOBRequest`, `ReadableByteStreamController`, `ReadableStreamDefaultController`, `WritableStream`, `WritableStreamDefaultWriter`, `WritableStreamDefaultController`, `TransformStream`, `TransformStreamDefaultController`, `ByteLengthQueuingStrategy`, `CountQueuingStrategy`, `TextDecoderStream`, `TextEncoderStream`, `EventSource`, `WebSocket`, `MessageEvent` and `CloseEvent`. Every other global of this table is in every context, `URL`, `URLSearchParams`, `TextEncoder` and `TextDecoder` among them. Why (the browser's DEC-7699 item 8, TODO-7704 step 2): the streams, fetch and socket parts of the prelude are about half of what running the prelude costs, about 6 ms on a slow reference machine, and a context without the network has no use for them.

| API | Standard | Built how (DEC-7260) |
|---|---|---|
| `fetch`, `Request`, `Response`, `Headers` | FETCH | Our JavaScript in the prelude over host operations 41 to 44; the network half in the partition's web client |
| `ReadableStream`, `WritableStream`, `TransformStream`, the queuing strategies | STREAMS | web-streams-polyfill, pinned and bundled (DEC-7261) |
| `TextDecoderStream`, `TextEncoderStream`, `CompressionStream`: only the first two | ENC | Over the polyfill and `TextDecoder` |
| `AbortController`, `AbortSignal` (`abort`, `timeout`, `any`), `EventTarget`, `Event`, `CustomEvent`, `MessageEvent`, `CloseEvent`, `ErrorEvent`, `PromiseRejectionEvent` | DOM, HTML | Prelude |
| `DOMException` | Web IDL | Prelude |
| `URL`, `URLSearchParams`, `URL.canParse`, `URL.parse` | URL | Parsed by the host with the `url` crate (operation 40), so the script and the fetcher agree on every address |
| `TextEncoder`, `TextDecoder` | ENC | UTF-8 in the prelude; every other encoding of the standard by the host (operation 49, the pure-Rust `encoding_rs`) |
| `Blob`, `File` | FILEAPI | Prelude; no `URL.createObjectURL` (D11) |
| `FormData` | XHR | Prelude; sent as `multipart/form-data`, and parsed from `multipart/form-data` and `application/x-www-form-urlencoded` answers |
| `EventSource` | HTML section 9.2 | The object in the prelude; the event-stream parser, reconnection, `retry` and `Last-Event-ID` in the fetcher, as the fetcher session built them (a request of the kind "event stream"), each event bounded by `MAX_EVENT_TYPE_BYTES`, `MAX_EVENT_ID_BYTES` and `MAX_EVENT_DATA_BYTES` |
| `WebSocket` | WS; RFC 6455 | Prelude over host operations 45 to 47; the handshake and framing in the fetcher |
| `setTimeout`, `setInterval`, `clearTimeout`, `clearInterval`, `queueMicrotask`, `structuredClone`, `atob`, `btoa`, `console`, `reportError` | HTML, Console | Prelude and host |
| `performance.now()`, `performance.timeOrigin` | High Resolution Time | Host, in ticks (D13) |
| `crypto.getRandomValues`, `crypto.randomUUID` | Web Cryptography | Host operation 18, from the host's generator, which the trusted core seeds for each context |

### 9.2 How a request travels

A script never touches the network. `fetch` turns its `Request` into one flat `Start` message (section 11.3); the partition's web client, which alone has the network, applies `ChannelPolicy` (section 2) and the whole of FETCH's network half: the scheme check, bad ports, the referrer and its policy, the `Origin` header, CORS and its preflight with a preflight cache, credentials and the channel's cookie jar, redirects in each mode with no downgrade from `https:`, the cache modes over an RFC 9111 cache, `integrity`, the refusal of local-network addresses (P7), decompression of `gzip`, `deflate` and `br` with a bound on the decompressed size, and every limit and timeout. The answer returns as events: one head, body chunks under a credit window so that a slow script holds the fetcher back and not the reverse, and an end or a failure. A failure reaches the script only as the standard's `TypeError` (or `AbortError`, `TimeoutError`); the reason goes to the developer log, never to the script, so that a script cannot map the viewer's network by error text.

**The origin of a script** is the origin of its channel. The `Origin` header and CORS use it. A script's *base URL* is the address of its own file.

### 9.3 Cookies

Cookies are the fetcher's (DEC-7260 item 8): the `cookie` and `cookie_store` crates, one jar for each `JarKey` (P3), with what COOKIES requires beyond the crates added and tested: SameSite enforcement, the `__Host-` and `__Secure-` prefixes, the cap on a cookie's lifetime, the limits on size and count, and the public suffix list. A script has no access to any cookie: there is no `document.cookie` because there is no document, and version 1 provides no Cookie Store API. That is not a departure (a web worker has none either), and it makes every cookie behave as `HttpOnly` towards scripts. `Set-Cookie` is never visible in `Headers` (FETCH's forbidden response-header name).

### 9.4 The departures, each with its reason

Every difference from a standard is listed here and nowhere else; anything not listed is a fault to be fixed. The web-platform-tests results (work package W3) are kept per test case, and a failing case MUST map to one of these or be fixed.

| # | Standard | The standard says | NeoTeletext does | Reason |
|---|---|---|---|---|
| D1 | FETCH | A request to the same origin is same-origin | A request to the same origin outside the channel's folder is cross-origin: CORS, preflight, credentials only by `include` (P2) | REQ-712: the channel is the unit of isolation, and channels share origins (DEC-7264) |
| D2 | COOKIES | One jar; Domain and Path decide which cookies go | One jar for each channel identity and window jar; inside it the standard's rules (P3) | REQ-712, DEC-7264: Path is no security boundary (RFC 6265 section 8.6) |
| D3 | FETCH, RFC 9111 | One HTTP cache (browsers already partition it by site) | The HTTP cache, the preflight cache and connection-bound state are keyed by channel identity (P4) | REQ-712, DEC-7264 |
| D4 | HTML | A script may be loaded from any origin | A channel's scripts load only from inside its own folder (P5) | REQ-712, DEC-7264, DEC-7255's same-origin recommendation |
| D5 | FETCH | `mode: "no-cors"` gives an opaque response | `mode: "no-cors"` rejects with `TypeError` | An opaque response exists to feed elements (`<img>`, `<script>`) that do not exist here; without them it is only a way to send credentialed requests blind |
| D6 | FETCH | Requests to private addresses are allowed (the Private Network Access work is changing this) | Refused on every resolved address and redirect unless the channel itself is on such an address (P7) | A public page must not reach a viewer's router or devices; the standard's direction, taken early |
| D7 | FETCH | `duplex: "half"` streams a request body | A `ReadableStream` request body is read to its end (at most `MAX_REQUEST_BODY_BYTES`) and sent with its length | Two of three browser engines do not stream uploads either; it needs HTTP/2-only paths; reconsider with a use |
| D8 | FETCH | No limit on body sizes, header sizes or the number of requests | Named bounds (section 10.6): at most `MAX_REQUESTS_IN_FLIGHT` in flight with further ones queued to `MAX_REQUESTS_QUEUED`; `MAX_REQUESTS_PER_STEP` and `MAX_REQUESTS_PER_SECOND` started; URL, header and request-body sizes bounded; a response body is unbounded as a stream but `text()`, `json()`, `arrayBuffer()`, `bytes()`, `blob()` and `formData()` reject with `TypeError` past `MAX_RESPONSE_BUFFER_BYTES`. Beyond a bound the promise rejects with `TypeError` | All input is bounded (DEVELOPMENT.md section 6); the review's lead that requests need rate limits for each callback |
| D9 | FETCH | `keepalive` requests outlive the page | Honoured for requests started in the `close` handling, with the standard's 64 KiB quota and a deadline of `KEEPALIVE_SECONDS`; the answer is discarded | The same purpose, bounded |
| D10 | FETCH | `blob:`, `about:` and `data:` URLs can be fetched | `data:` is fetched (in the prelude); `blob:` and `about:` reject | No object URLs exist (D11) |
| D11 | FILEAPI | `URL.createObjectURL` | Not provided | Nothing can consume an object URL |
| D12 | HTML | Timer delays are milliseconds, clamped to 4 ms when nested | A delay is rounded up to whole ticks of 1/60 s; the least is one tick | One presentation clock (AN ANIM-1); no clock finer than a tick exists for a script (RPT section 7.8 item 4) |
| D13 | High Resolution Time | `performance.now()` is fine-grained | It advances once a tick | The same: no instrument for timing attacks |
| D14 | ECMAScript | `Date` gives milliseconds | The time is given to the tick it was read in | The same |
| D15 | ECMAScript | `Math.random` is unseeded | Seeded for each context from the trusted core's fresh seed; in the runner alone, from its command line. `crypto.getRandomValues` is a cryptographic generator, never predictable from `Math.random` | Deterministic runs in tests (RPT section 9.2 item 2); no shared state between tabs |
| D16 | DOM | `AbortSignal.timeout(ms)` | Rounded up to ticks | D12 |
| D17 | HTML | `structuredClone` copies every serializable type | JSON-representable values, `Date`, `Map`, `Set`, `ArrayBuffer` and typed arrays; no transfer list | No other serializable platform object exists here |
| D18 | UI Events | `KeyboardEvent` has `code`, `location`, `keyCode` | Only `key`, `repeat` and the four modifier flags | The others describe the viewer's hardware and layout and identify a viewer |
| D19 | Pointer Events | Pressure, size, tilt, screen and client coordinates | Only the fields of section 4.2 | Positions are given in the page's own units and nothing else of the device |
| D20 | WS | `permessage-deflate` may be negotiated | Never offered | A decompressor of server-chosen input in the fetcher for no need; the standard makes extensions optional |
| D21 | WS | No limit on a message | A message is at most `MAX_WS_MESSAGE_BYTES`; a longer one closes the socket with code 1009 | Bounded input |
| D22 | HTML | `EventSource` and `WebSocket` have no count limit in the standard (browsers have their own) | At most `MAX_EVENT_STREAMS` and `MAX_SOCKETS` a container, `MAX_SOCKET_OPENS_PER_STEP` opened a step; beyond that the object fires `error` and closes | The review's lead: rate limits, not only concurrency limits |
| D23 | HTML | Scripts may be modules and may `import()` | Classic scripts only | One file, one fetch, one manifest read before run (section 3.1) |
| D24 | ECMA-402 | `Intl` | Absent | quickjs-ng has none; a script formats with its own code |
| D25 | FETCH | `Request.destination`, `Request.referrer` default `"about:client"` resolve against a client document | `destination` is `""`; the default referrer is the script's own address | There is no document |
| D27 | FETCH | A page on plain HTTP may make cross-origin requests | A plain `http:` channel's scripts reach only their own channel (P8) | A network attacker who replaces a plain channel's script must not gain a request cannon or the viewer's cookies elsewhere (DEC-7282 item 3, pending the owner) |
| D26 | HTML | Unhandled errors go to `window.onerror` | To `globalThis` as for a worker (section 4.2), and count as a failure | There is no window |
| D28 | HTML (media elements) | Long sound is an `HTMLAudioElement` in a document, with `src`, `load()`, `currentTime` and `duration` in seconds as a double, seeking by assigning `currentTime`, `buffered` a `TimeRanges`, `volume` 0 to 1, `muted`, `loop`, `playbackRate`, `readyState`, `networkState`, an `error` property holding a `MediaError`, and `play()` returning a promise | `nt.sound.stream` returns a `SoundStream` (version 2, section 3.5), an `EventTarget` with HTMLMediaElement's names `play()`, `pause()`, `paused`, `ended`, `duration`, `currentTime`, `buffered` and the events `loadedmetadata`, `playing`, `waiting`, `pause`, `seeked`, `timeupdate`, `ended` and `error`, where the meaning is the same. It differs in these: times are whole milliseconds; seeking is the method `seek(milliseconds)`; `buffered` is the milliseconds held ahead; loudness is `gain` 0 to 100, as for every sound of `nt.sound`; `play()` returns nothing, and a refusal or failure arrives as the `error` event; there is no `src`, `load()`, `muted`, `loop`, `readyState`, `networkState`, `MediaError` or `canPlayType`; `playbackRate` comes in a later version | There is no document, so there is no element to create; the host boundary carries ints only (section 10.1), so a time is an int, and every time is given to the tick (D12 to D14); `gain` is the audio profile's and `nt.sound.channels[n].play`'s scale; the source is a file of the channel named by `name` (P9), never an address that a `src` would hold; one file format (section 12.8) leaves nothing for `canPlayType` to answer |

The standards' editions followed, pinned as rdm sources at integration: the WHATWG living standards as of 22 November 2026 (by commit), RFC 6455, RFC 9110, RFC 9111, RFC 9113, and draft-ietf-httpbis-rfc6265bis in its edition of that date.

---

## 10. The flat host boundary

### 10.1 The one call

The module's shim gives each context's realm one native function, `__host(op, ...ints, payload?)`, which the prelude takes and deletes from the global object before any page code runs. It accepts: the operation, an int; at most `MAX_HOST_INTS` further ints, each checked to be a number that is a finite integer in the signed 32-bit range *without* running script code (no `valueOf`, no `toString`); and at most one payload, which MUST already be a primitive string, a `Uint8Array` or an `Int32Array` (a typed array's bytes are copied once, after its length is checked). It never reads a property of an object, never calls a function and never keeps a reference. It returns an int, a string, a `Uint8Array` or `undefined`, or throws `RangeError`, `TypeError` or `Error`.

Rules every operation obeys (the review's leads):
1. **Bound before copying.** Lengths are checked against the operation's bound and `MAX_HOST_BYTES` before a byte is read from the WebAssembly memory, and a result's length against `MAX_RESULT_BYTES` before a byte is written.
2. **Constant or linear, bounded work,** with the scripts' clock read as section 3.2 says.
3. **Validate, then change.** An operation that fails changes nothing.
4. **Handles are checked indices.** A handle is an int naming a kind and a slot in a fixed host table of its context; a stale, foreign or forged handle is a `TypeError`. No host pointer exists in the script.
5. **Any trap ends the container for good:** a WebAssembly trap, an import called with a pointer or length outside the linear memory, the engine's stack limit (`MAX_WASM_STACK_BYTES`), the memory cap, or an internal error of the host. The process exits and is not restarted for that page until the viewer reloads.
6. **Rate before work.** Every operation that causes a request, an event stream, a socket, a sound command, a navigation, a repaint or a log line is counted against its bounds of 10.5 before it does anything, and the count is never given back: a request that is started and aborted has still been counted (the review made 1,240 requests in one step by fetching and aborting).
7. **Host memory is bounded as the script's is.** The container's `WASM_MEMORY_BYTES` (64 MiB) covers only the WebAssembly memory. Every byte the host holds for a container outside it (tables, timers, listeners, scopes, staged output, the `Validator`'s copy, network buffers, the log, the shared store) is counted against `MAX_HOST_STATE_BYTES` for the container, and against a named bound for its table where the renderer or the standard sets one, the host keeping no count of timers, listeners, scopes or shared keys (REQ-7743 item 2), and one step's output against `MAX_BATCH_BYTES`; a call that would pass any of them throws `RangeError` and changes nothing. The review made the spike's host hold 130 MB and emit one 160 MB frame from 2,048 ReGIS drawings of 63 KiB each. The process also runs under an operating-system limit on its memory, `SCRIPT_PROCESS_MEMORY_BYTES`, so that a counting fault ends the process rather than the machine's memory.

The numbers of 10.2 to 10.4 are defined once, in Rust (`native/script/src/ops.rs`), and written in front of the prelude, so the two halves cannot disagree. A number is never reused; a change is a new API version.

### 10.2 Operations

"p:" names the payload. A handle argument is written `h`.

| # | Name | Ints | p: | Result | Bound or note |
|---|---|---|---|---|---|
| 1 | LOG | level 0 to 4 | text | | `MAX_LOG_CHARS`, `MAX_LOG_LINES` |
| 2 | NOW | | | tick (low 31 bits; high by 2,1) | |
| 3 | INFO | field | | text or int | the fields of `nt.page`, `nt.channel`, `nt.level`, `nt.version` |
| 4 | TIMER | ticks, repeat | | id | `MAX_TIMER_TICKS`, `MAX_HOST_STATE_BYTES` |
| 5 | CANCEL | id | | | |
| 6 | BUDGET | | | JSON text the host writes | |
| 7 | KEY_STATE | which (0 down, 1 pressed) | key name | 0 or 1 | `MAX_KEY_NAME_BYTES` |
| 8 | POINTER_STATE | | | text `x,y,buttons,inside,h` | |
| 9 | TITLE | | text | | `MAX_TITLE_BYTES` |
| 10 | NAVIGATE | | target | | `MAX_URL_BYTES`, `MAX_NAVIGATIONS_PER_SECOND` |
| 11 | SCOPE_BEGIN | | | scope | `MAX_HOST_STATE_BYTES` |
| 12 | SCOPE_LEAVE | scope | | | stops assigning new things to it |
| 13 | SCOPE_END | scope | | | removes everything in it |
| 14 | SHARED_GET | | key | text or undefined | |
| 15 | SHARED_SET | key length | key then JSON | | `MAX_HOST_BYTES`, `MAX_HOST_STATE_BYTES` |
| 16 | SHARED_DELETE | | key | | |
| 17 | SHARED_KEYS | | | JSON text | |
| 18 | RANDOM | count | | bytes | at most 65,536, the standard's quota |
| 19 | CLOCK | | | text: milliseconds since the epoch, to the tick | |
| 20 | ZONE | | | minutes east of UTC | |
| 21 | LISTEN | event kind, on | the target: an id or `.class` | | tells the host a thing or class has a listener: watches `painted`, asks for `pointermove`; refused for a listener that could never be called (section 4.3) |
| 22 | SOUND_GAIN (version 3) | channel, gain, fade (milliseconds), at | | | `AUDIO_CHANNELS`, `MAX_GAIN`, `MIN_FADE_MS` to `MAX_FADE_MS`; one sound command |
| 23 | SYNTH_SYSEX (version 3) | local id, form, MIDI channel, at | by form (DEC-7894 item 6): **0** one system exclusive message, the bytes after its `0xF0`, the last `0xF7`; **1** a patch, the family's own bytes, sent through the core's `inline::patch_messages` on the MIDI channel given; **2** a chip's register writes, pairs of ASID register identifier and value, sent as `RegisterData`; **3** settings, pairs of field number (u16) and value (i16, signed since DEC-8300 item 6: the graphic equaliser's bands are −12 to +12 decibels, and every setting's range fits), each sent as the one message its family document names through the core's `set_field` (an effect's through `effects::interface::set_messages`), gap M3; **4** a synth80 preset tone, the tone (0 or 1) and the preset's number in S80-42's order, gap M4 | | form 0: 1 to `MOST_MESSAGE_BYTES` of the device's family, as the core's `midi::block::whole_system_exclusive` counts them, a message the family's `interface::accepts` takes; form 1: a patch the family's own patch check accepts; form 2: identifiers 0 to `REGISTER_IDS` − 1; form 3: field numbers of the kind's table and values in their ranges; each message sent counts one sound command, and all are sent or none |
| 24 | SOUND_WATCH (version 3) | write form: none; read form: the item's index | write form: the context's whole watch list: for each, a target (0 a channel, 1 a local id), its number, and RULE-44's space, `a`, `b`, `c` and `d` for the value; *DEC-8300 item 7:* a channel's `"bands"` is target 0 with a value of a kind of its own, which no rule table can name, carrying `SPECTRUM_BANDS` values (its encoding is the browser's, section 11.2); read form: none | read form: the item's last value (DEC-7894 item 8), or a bands item's ten values | the list's metered items at most `MAX_WATCHED` (tracked items are not counted, DEC-7904 item 14); replaces the context's list; the values come in each STEP (section 11.2) |
| 25 | SOUND_CLEAR (version 3, DEC-7904) | local id | | | drops every message of the device scheduled and not yet due; one sound command |
| 26 | PATCH_PACK (version 3, DEC-7904) | code, variant | pairs of field number (u16) and value (u16) | the family's patch bytes | through the families' own packers, the instruments' `interface` feature (gap M4); not a sound command; bounded by `MAX_HOST_BYTES` and `MAX_RESULT_BYTES` |
| 27 | PATCH_UNPACK (version 3, DEC-7904) | code, variant | the family's patch bytes | pairs of field number (u16) and value (u16) | the family's own patch check first, a `TypeError` if it refuses; not a sound command |
| 28 | SOUND_BUDGET (version 3, DEC-7904) | | | the sound commands used in this step by both contexts | `nt.sound.budget`; not a sound command |
| 30 | SOUND_PLAY | channel, sound, gain, flags (loop 1, after-current 2, other bits 0), fade (milliseconds), duck (0 to 6), at | | local id of the local sound started, or 0 | `SOUND_COMMAND_BUDGET`; a handle of 192 to 255 only as section 3.5.5 allows; version 3 adds fade, duck, at and the result |
| 31 | SOUND_STOP | channel, fade, at | | | version 3 adds fade and at; drops what every device on the channel has scheduled |
| 32 | SYNTH_START | channel, code, variant, gain, fade, duck, option (synth8's key mode, the chip's clock), split, at | the setup (DEC-7894 item 9): a list of entries, which the decoder encodes with `BlockWriter` into the setup block at tick 0: kind **1** a patch (MIDI channel, length high, length low, the bytes); kind **2** a control change (MIDI channel, controller, value); kind **3** a setting (field number high and low, value high and low), as form 3 of operation 23; kind **4** a chip's register writes (a count, then identifier and value pairs) | local id | the codes and variants of section 3.5.6; the encoded block at most `MOST_BLOCK_BYTES`; no count of devices (`MOST_LOCAL_SOUNDS` withdrawn, DEC-7904 item 14): a start is refused only by the instrument process, for `MOST_EFFECT_BYTES` or a clockless port's capacity, told as event 25 |
| 33 | SYNTH_MIDI | local id, status, data1, data2, at | optional: further messages as triples of status, data1 and data2, all at the same `at`, all sent or none (DEC-7894 item 7) | | status `0x8n`, `0x9n`, `0xAn` (key pressure), `0xBn`, `0xCn`, `0xDn` (channel pressure, data2 0) or `0xEn` with any MIDI channel n (pressure added by DEC-7904 item 8, gap M1); *amended on 6 December 2026 by DEC-7960 item 1, decided under DEC-7854:* or a system real-time message, timing clock `0xF8`, start `0xFA`, continue `0xFB` or stop `0xFC`, with data1 and data2 both 0, which synth8's and synth60's arpeggiators follow (`audio/synth8.md` S8-33, `audio/synth106-synth60.md` S106-42; the same four that `audio/midi-architecture.md` MIDI-8 lets a block of those two families carry as MIDI-23's `real-time` event), any other status from `0xF0` up, or a real-time status with a data byte not 0, being a `TypeError`; each a message the family takes (`interface::accepts`, which takes the four for synth8 and synth60 alone, so that in any other family they are a `TypeError`); each counts one sound command. A real-time message goes to the device and to no tracker, since it changes nothing a page's rules read (the tracker of RULE-30), and it is carried on as a `LocalMidi` to the script's device with both data bytes 0 (`page-rules.md` RULE-63); a rule's own device, device 0, still takes channel voice messages alone (RULE-21) |
| 34 | SYNTH_NOTE | local id, MIDI channel, key, velocity, length (tenths of a millisecond), at | | | length 1 to `MOST_NOTE_LENGTH_MS` × 10; the note's off, if it falls beyond the horizon, is held by the host keyed by device, part and key, a new note on the key replacing it, its bytes charged to `MAX_HOST_STATE_BYTES` (`MAX_PENDING_NOTES` withdrawn); two sound commands |
| 35 | SYNTH_STOP | local id, fade, at | | | drops what the device has scheduled |
| 36 | SOUND_LOAD (version 2) | | the sound file's name, ASCII | load id | the name declared in the manifest and of section 12.2's form; `MAX_SOUND_FILES`, `MAX_SOUND_LOADS_IN_FLIGHT`, `MAX_SOUND_LOADS_PER_SECOND`, `MAX_SOUND_OPERATIONS_*`. The result arrives as event 23 |
| 37 | SOUND_RELEASE (version 2) | load id | | | a load id of this context; releasing one still loading cancels it, and its promise rejects with `AbortError` |
| 38 | STREAM_OPEN (version 2) | channel, from (milliseconds, 0 or more), gain, flags (paused 1, other bits 0), *DEC-8300 item 5:* rate (hundredths, `MIN_STREAM_RATE` to `MAX_STREAM_RATE`) | the stream file's name, ASCII | stream id | manifest `stream: true`; section 12.2's form; `MAX_STREAMS`, `MAX_STREAM_REQUESTS_PER_SECOND`, `MAX_SOUND_OPERATIONS_*`. States arrive as event 24 |
| 39 | STREAM_CONTROL (version 2) | stream id, operation (1 play, 2 pause, 3 seek, 4 stop, 5 gain, *DEC-8300 item 5:* 6 rate), value (milliseconds for seek, 0 to 100 for gain, hundredths `MIN_STREAM_RATE` to `MAX_STREAM_RATE` for rate, otherwise 0) | | | a stream id of this context that is not stopped; one sound command; a play after a pause and a seek also `MAX_STREAM_REQUESTS_PER_SECOND`, a rate not (it makes no request by itself); the rate checked again by the decoder |
| 40 | URL_PARSE | | input, NUL, base | text: the serialised URL and its component offsets, or undefined | `MAX_URL_BYTES` |
| 41 | FETCH | flags (kind: fetch or event stream; mode, credentials, cache, redirect, referrer policy, keepalive, body follows), head length | UTF-8: method, NUL, URL, NUL, referrer, NUL, integrity, NUL, header lines; then the first body bytes | request id | D8's bounds |
| 42 | FETCH_BODY | id, last | bytes | | `MAX_REQUEST_BODY_BYTES` |
| 43 | FETCH_ABORT | id | | | |
| 44 | FETCH_CREDIT | id, bytes | | | opens the response window |
| 45 | WS_OPEN | | URL, NUL, protocols | socket id | `MAX_SOCKETS`, `MAX_SOCKET_OPENS_PER_STEP` |
| 46 | WS_SEND | id, binary, last | bytes | | `MAX_WS_MESSAGE_BYTES`, `MAX_WS_BUFFERED_BYTES` |
| 47 | WS_CLOSE | id, code | reason | | reason at most 123 bytes |
| 49 | DECODE | encoding index, flags (fatal, ignore BOM, stream), decoder id | bytes | text | the encodings of ENC |
| 60 | UI_CREATE | kind, row, column, columns, rows | options as strict JSON | h | `MAX_COMPONENTS`, `MAX_UI_OPTION_BYTES`, `MAX_UI_ITEMS` |
| 61 | UI_SET | h | options as strict JSON | | |
| 62 | UI_REMOVE | h | | | |
| 63 | UI_FOCUS | h | | | |
| 64 | UI_KEYS | kind | | JSON text | |
| 65 | UI_VALUE | h | | JSON text | |
| 100 | TT_PUT | row, column, foreground, background (−1 none), size (0 none, 1 normal, 2 double height, 3 double width, 4 double size), flags (flash, conceal, box, mosaic, hold), language | text | cells written | section 5.1's column rules; `TELETEXT_ATTRIBUTE_CELL`, `DOUBLE_HEIGHT_LAST_ROW`, `MAX_TEXT_CHARS` |
| 101 | TT_CODES | row, column | bytes | | `MAX_ROW_CODE`, `COLUMNS` |
| 102 | TT_BLIT | | 920 bytes | | |
| 103 | TT_AT | row, column | | code | |
| 104 | TT_CLEAR | first, last | | | |
| 105 | TT_SCROLL | first, last, rows | | | |
| 106 | TT_SETTINGS | | JSON `TeletextPageSettings` | | every field of X/28/0 Format 1 by name (EN 300 706 Table 4), the remapping pairs and side panels included |
| 110 | TT_COLOUR_DEFINE | rgb12, level35 (0 or 1) | name | entry | `TELETEXT_DEFINABLE_COLOURS`; never entry 8 (Table 30) |
| 111 | TT_COLOUR_SET | entry, rgb12 | | | entry 8 a `RangeError` naming Table 30; not rate-limited (DEC-7724) |
| 117 | TT_MEASURE | language | text | cells | |
| 118 | TT_LANGUAGES | | | JSON text | |
| 119 | TT_LEVEL | | | 10, 15, 25 or 35 | the prelude gives the script 1, 1.5, 2.5 or 3.5 |
| 120 | TT_PROGRAM | | `Int32Array` cell program | cells changed | G1, section 5.9: `MAX_PROGRAM_WORDS`; refused in the channel context |
| 130 to 138 | BM_ROWS to BM_PRESENT | as version 2 | | | BM_TEXT's ints are foreground and background; BM_PRESENT's result as section 5.11 |
| 140 | TT_SURFACE | row, column, rows, columns, foreground, background (−1 none), separated | | h | G2, section 5.10: `MAX_SURFACES`; refused in the channel context |
| 141 | TT_SURFACE_DRAW | h | `Int32Array` surface program | | bounded as 120 |
| 142 | TT_SURFACE_PRESENT | h | | cells changed | |
| 143 | TT_SURFACE_REMOVE | h | | | |
| 150 | TT_ENHANCEMENT_PROGRAM | | JSON array of `TeletextTriplet` | triplets used | section 5.2: `LOCAL_TRIPLETS`; an Origin Modifier not followed by an invocation, and an undefined local id, refused |
| 151 | TT_ENHANCEMENT_PUT | row, column | JSON `{ text, style }` (`TeletextNonSpacingStyle`) | JSON array of the triplets written | section 5.3 |
| 152 | TT_ENHANCEMENT_FILL | row, column, rows, columns | JSON `TeletextFillStyle` | JSON array of the triplets written | section 5.3 |
| 153 | TT_ENHANCEMENT_CLEAR | | | | Local Object definitions stay |
| 154 | TT_ENHANCEMENT_COST | | | JSON `TeletextTripletCost` | the G0 count, section 5.3 |
| 155 | TT_OBJECT_DEFINE | | JSON `{ id, definition }` (`TeletextObjectDefinition`) | triplets spent | section 5.4: the nesting of clauses 13.3 to 13.5 checked; at most 206 triplets of its own |
| 156 | TT_OBJECT_REMOVE | | id | | |
| 160 | TT_SPRITE | | JSON `{ id, sprite }` (`TeletextSprite`) | | `MAX_SPRITES`, `MAX_OBJECT_FRAMES`, `MAX_POOLED_FRAMES`, `MAX_LABEL_BYTES` |
| 161 | TT_SET | | JSON `{ target, changes }` | things changed | |
| 162 | TT_REMOVE | | target, an id or `.class` | things removed | sprites and controls; frees places of `MAX_SPRITES` |
| 163 | TT_ANIMATE | | JSON `NtAnimateOperation` or `TeletextMove` | | AN ANIM-6 operations 5, 6, 7, 15 to 19 and reset; which things take which as section 5.7 says |
| 164 | TT_CONTROL | row, column, columns, joined | JSON `{ id, label?, class? }` | | `MAX_CONTROLS` |
| 165 | TT_QUERY | kind (0 bounds, 1 overlaps, 2 hits) | JSON `{ id, other }` or `{ id, target }` | JSON text | in cells |
| 166 | TT_ANIMATION_START | | JSON `{ id, keyframes, timing }` (`TeletextKeyframe`, `NtAnimationTiming`) | animation id | host-run `animate`, section 3.9 |
| 167 | TT_ANIMATE_COLOUR | entry | JSON `{ keyframes, timing }` | animation id | host-run `animateColor` |
| 200 | RG_OUTPUT_MAP_DEFINE | | JSON `{ name, color }` (`RegisColor`) | location 8 to 14 | `definableLocations`; S(M n(…)) held to the commit (section 6.3); the colour in any of the manual's forms |
| 201 | RG_OUTPUT_MAP_SET | location | JSON `RegisColor` | | 0 to 15; not rate-limited (DEC-7724) |
| 202 | RG_DRAWING | | JSON `{ id, drawing }` (`RegisDrawing`) | | `MAX_DRAWING_NUMBER`, `MOST_DRAWINGS`, `MAX_DRAWING_RECORD_BYTES`, `MAX_DRAWING_CONTENT_BYTES`, `MAX_STRING_BYTES`; the clip, frames and label are attributes |
| 203 | RG_SET | | JSON `{ target, attributes }` (`NtTarget`, `RegisAttributes`) | drawings changed | |
| 207 | RG_DEFINE | | JSON `{ id, contents }` (`RegisContents`; ReGIS text read by `regis::Reader`) | | sends D(B n)…D(E) only when the encoding differs from the last sent; `MAX_DRAWING_CONTENT_BYTES` for one drawing's contents and for every drawing's together |
| 208 | RG_REMOVE | | JSON `NtTarget` | drawings removed | D(K n) for each |
| 209 | RG_REMOVE_ALL | | | | D(Z); was RG_CLEAR, the same meaning |
| 210 | RG_ANIMATE | | JSON `NtAnimateOperation` or `RegisMove` | | AN ANIM-6 operations 5, 6, 7, 15 to 19 and reset |
| 211 | RG_MACROGRAPH | | JSON `{ id, contents }` | the letter, 65 to 90 | `MACROGRAPHS`, `MAX_MACROGRAPH_BYTES`, `MAX_MACROGRAPH_DEPTH` |
| 212 | RG_MEASURE | | JSON `{ text, options }` (`RegisTextOptions`) | width + 65,536 × height | `MAX_STRING_BYTES` |
| 213 | RG_BOUNDS | | id | JSON `RegisBox` or `null` | |
| 214 | RG_SCREEN | | JSON `RegisScreenContents` | | the base stream (section 6.2); S with A, scroll, I and E only |
| 215 | RG_CLEAR_MACROGRAPH | | id, or empty for all | | @:x@; or @. |
| 216 | RG_HITS | | JSON `{ id, target }` | JSON array of ids | at most `MAX_POINTER_OBJECTS` |
| 217 | RG_OVERLAPS | | JSON `{ a, b }` | 0 or 1 | |
| 218 | RG_ROTATED | degrees | JSON `{ contents, pivot }` | JSON `RegisCommand[]` | `MAX_DRAWING_CONTENT_BYTES` on the result; the refusals of section 6.13 |
| 219 | RG_ANIMATION_START | | JSON `{ id, keyframes, timing }` (`RegisKeyframe`, `NtAnimationTiming`) | animation id | `MAX_HOST_STATE_BYTES`: each running animation is held as the host's state |
| 220 | RG_ANIMATE_COLOR | location | JSON `{ keyframes, timing }` (`RegisColorKeyframe`) | animation id | |
| 300 | NP_COLOR_DEFINE | | JSON `{ name, color }` (`NaplpsColor`) | entry | no entry left is a `RangeError` |
| 301 | NP_COLOR_SET | | JSON `{ entry, color }` | | not rate-limited (DEC-7724) |
| 303 | NP_PAINT | | JSON `NaplpsInstruction[]` | | `MAX_BATCH_BYTES`, `MAX_PDI_BYTES`; drawn under `NAPLPS_DRAWING_WORK_PER_SECOND` |
| 304 | NP_REPAINT | | JSON `NaplpsInstruction[]` | | deferred to the decoder's repaint meter (REQ-7617); never refused for rate |
| 305 | NP_DEFINE_MACRO | | JSON `{ id, instructions, options? }` (`NaplpsMacroOptions`) | | was NP_SYMBOL; `DEFINABLE_CODES`, `MAX_REPAINT_DEFINITION_BYTES`, `MAX_MACRO_DEPTH`; whole instructions only (section 7.2) |
| 306 | NP_DEFINE_CHARACTER | | JSON `{ id, instructions }` | | was NP_DRCS; `DEFINABLE_CODES`; DEF DRCS (X3.110 clause 6.2.3) |
| 307 | NP_DEFINE_TEXTURE | | JSON `{ pattern, mask, instructions }` (`NaplpsTextureMask`, `NaplpsSize`) | | was NP_TEXTURE; `TEXTURE_MASKS` |
| 308 | NP_OBJECT | kind (1 macro object, 2 region) | JSON `{ id, object }` (`NaplpsMacroObject`) or `{ id, region }` (`NaplpsRegion`) | | was NP_ACTOR; `MAX_OBJECT_STATE_BYTES`, `MAX_OBJECT_FRAMES`, `MAX_LABEL_BYTES` |
| 310 | NP_ANIMATE | | JSON `NtAnimateOperation` or `NaplpsMove` | | |
| 311 | NP_REMOVE | | target, an id or `.class` | things removed | |
| 312 | NP_MEASURE | | JSON `{ text, attributes? }` (`NaplpsTextFields`) | JSON `{ width, height }` in the unit screen | |
| 313 | NP_SET | | JSON `{ target, changes }` | things changed | the objects record's flags |
| 314 | NP_ANIMATION_START | | JSON `{ id, keyframes, timing }` (`NaplpsKeyframe`, `NtAnimationTiming`) | animation id | host-run `animate` |
| 315 | NP_ANIMATE_COLOR | | JSON `{ entry, keyframes, timing }` (`NaplpsColorKeyframe`) | animation id | host-run `animateColor` |
| 317 | NP_BOUNDS | | id | JSON `NaplpsBounds` or `null` | at this tick, as the host-run animations have placed it |
| 318 | NP_OVERLAPS | | JSON `{ a, b }` | 0 or 1 | |
| 319 | NP_HITS | | JSON `{ id, target }` | JSON array of ids, topmost first | at most `MAX_POINTER_OBJECTS` |
| 400 | TEXT_RUNS | | JSON `{ text, language? }` | `Int32Array` of start, end, set | section 3.10: `MAX_TEXT_CHARS` |
| 401 | TEXT_MEASURE | | JSON `{ strings, options? }` (`NtTextOptions`) | `Float64Array` of widths | section 3.10: `MAX_MEASURE_STRINGS`, `MAX_HOST_BYTES` |
| 402 | TEXT_WRAP | | JSON `{ text, width, options? }` | `Int32Array` of line starts and ends | section 3.10: `MAX_WRAP_LINES`, `MAX_HOST_BYTES` |
| 410 | ANIMATION_CANCEL | animation id | | | ends a host-run animation of any renderer where it stands (section 3.9); its end is reported by event 50. Numbered with the renderer-independent operations of 400, apart from the core's and the sound API's |

**Sound's `at` and ids** (DEC-7904; DEC-7894 items 2 and 3). The last int of operations 22, 23 and 30 to 35, `at`, is the message's time offset after the step's audio time, in tenths of a millisecond, 0 to `SCHEDULE_HORIZON_MS` × 10 (section 3.5.3; MIDI-5 and MIDI-17's resolution); 0 is "at the step". A local id is 16 bits and unique in the container; a message to a local id no longer live is dropped silently by the decoder (the device's `live` turns false at the next call), never an end of the link. Version 3's first draft's statuses without pressure, `MAX_PENDING_NOTES` and `MOST_LOCAL_SOUNDS` are withdrawn; the operations keep their numbers.

**Documents, not painter programs.** Version 3 has no painter programs. Every picture payload is strict JSON of the types of `api/schemas/` (section 3.11), read by the host's bounded strict JSON reader: an unknown member, a duplicate, a wrong type or a value out of range refuses the whole operation, as the type checker refuses it in the script, so the same documents serve the MCP server (TODO-7739). Things are named by the script's ids (`NtId`), which the host maps to the format's own numbers (section 3.9); no handle of a renderer's thing crosses the boundary. ReGIS text in a document is read by `regis::Reader`; NAPLPS raw bytes, a `Uint8Array` in the script, are an array of integers 0 to 255 in the JSON. The cell programs of 120 and the surface programs of 141 stay `Int32Array`s, each sub-operation its number then its ints, checked whole before anything changes (DEC-7699 item 10).

**Withdrawn in version 3, their numbers not reused** (section 10.1): 107 to 109 (the overlay, replaced by 150 to 154, which return the triplets written), 112 to 116 (sprites, labels, animation, removal and controls by handle, replaced by 160 to 164 by id), 204 to 206 (`clip`, `frames` and `label` are drawing attributes), 302 (BLINK is an instruction inside 303), 309 (the label is a member of the object's document) and 316 (one cancel for every renderer, operation 410). `nt.naplps.cell` and `displayArea` are arithmetic of DEC-7716 item 4 done in the prelude; `outputMap.get` is answered by the prelude from what 200 and 201 returned.

### 10.3 Events given to a context

The shim's entry `nt_event(context, kind, a, b, c, d, payload)` returns an int whose bit 0 is "the default was cancelled". At most one string or byte payload, as for a call.

| # | Kind | a, b, c, d | payload |
|---|---|---|---|
| 1 | TICK | tick, missed | |
| 2 | KEY_DOWN | modifiers and repeat | key name |
| 3 | KEY_UP | modifiers and lost | key name |
| 4 | TEXT | | the text |
| 5 | POINTER | action, button and type packed; x; y; h | Int32Array: pointer id, buttons, local x, local y, then the other handles |
| 6 | WHEEL | delta x, delta y, h | |
| 7 | FOCUS | | |
| 8 | BLUR | | |
| 9 | VISIBILITY | hidden | |
| 10 | TIMER | id | |
| 11 | NAVIGATE | cause | destination |
| 12 | PAGE_SHOW | page, sub-code, renderer | the page's address |
| 13 | PAGE_HIDE | page, sub-code | |
| 14 | CLOSE | | |
| 15 | SHARED | | key |
| 16 | PAINTED | h | |
| 17 | CYCLE_END | h | |
| 18 | SOUND_CUE | channel, cue | |
| 19 | SOUND_ENDED | channel | |
| 20 | FAULT | code | bound name |
| 21 | UI | h, what | value as JSON |
| 22 | (withdrawn) | | Version 3's first draft's SOUND_ALLOWED, withdrawn with the first-press rule by the owner's DEC-7746 item 1; the number is not reused |
| 23 | SOUND_LOADED (version 2) | load id; result (0 loaded, 1 failed, 2 refused, 3 a bound passed, 4 cancelled); the number of playable sounds | for a load: for each playable sound, in file order, its handle (u8), its duration in milliseconds (u32), **version 3:** its codec (u8), its variant (u8) and whether it is local (u8), then its label's length (u8) and its label; for result 3: the bound's name; otherwise none |
| 24 | STREAM_STATE (version 2) | stream id + 256 × state (1 metadata known, 2 playing, 3 waiting, 4 paused, 5 seeked, 6 progress, 7 ended, 8 failed, 9 stopped, *DEC-8300 item 5:* 10 rate changed, the decoder's answer to operation 39's rate, which fires `ratechange` at the step after the change); position in milliseconds; duration in milliseconds (−1 while unknown); milliseconds buffered ahead | the stream's label, with state 1 only |
| 25 | SOUND_REFUSED (version 3) | channel, local id, what (1 the instrument process refused the start for `MOST_EFFECT_BYTES` or a clockless port's capacity; 2 the sound helper dropped scheduled messages past `MOST_SCHEDULED_BYTES`; 3 the trusted core dropped commands past `SOUND_COMMAND_BUDGET`; **DEC-7888, adopted by DEC-7904 item 7:** 4 the render budget's ladder halved the most voices of this device, 5 rendered this view's devices one 128-sample step ahead, 6 stopped this device, 7 restored this view to full) | | none; 1 and 6 make the device's `live` false; 1 to 3 become the `refused` event and 4 to 7 the `degraded` event of section 3.5.10, and each is a log line |
| 26 | STREAM_PEAKS (DEC-8300 item 7) | stream id; the first span's index; the span in milliseconds | the spans' peaks, one byte each, 0 to 255 on RULE-32's scale, at most `STREAM_PEAKS_PER_REPORT`; sent with a report of state 6, at most one every `STREAM_REPORT_TICKS`, and the last spans' before the report of state 7; fires the stream's `progress` event (3.5.9) |
| 30 | FETCH_HEAD | id, status, flags | final URL, NUL, status text, NUL, header lines |
| 31 | FETCH_CHUNK | id | bytes |
| 32 | FETCH_END | id | |
| 33 | FETCH_FAILED | id, kind (network, abort, timeout) | |
| 34 | FETCH_SENT | id, bytes | |
| 35 | WS_OPENED | id | protocol |
| 36 | WS_MESSAGE | id, binary, last | bytes |
| 37 | WS_CLOSED | id, code, clean | reason |
| 38 | WS_SENT | id, bytes | |
| 39 | SSE_OPENED | id | |
| 40 | SSE_EVENT | id, type length, id length | type, last event id, data |
| 41 | SSE_RETRYING | id | |
| 50 | ANIMATION_END | animation id, completed (0 or 1) | none: the host resolves the animation's `finished` (section 3.9); numbered apart from the sound and network events so that their ranges can grow |

### 10.4 Properties

`X 1, Y 2, SHOWN 3, ORDER 4, LAYER 5, PARENT 6, SOURCE 7, DETECTABLE 8, PAINT_RATE 9, HOVER 10, PRESSED 11, ALTERNATIVE 12, WHEEL 13, TRACK 14` (version 3 renames ReGIS v2's `VISIBLE` and `DEPTH` to the common vocabulary's `shown` and `order`, section 3.9, keeping their numbers). Frame, cycle and forced look are animation operations, not properties. A property is set by the operation that takes the renderer's attributes as strict JSON (section 10.2), which names it by these words in lower camel case.

### 10.5 Rates

Held by the host, which throws or defers at the call so the author is told, and held again by the decoder or the fetcher, which is the authority, since a host that has been subverted cannot be relied on to count.

| Bound | What it holds | Past it |
|---|---|---|
| `MAX_REQUESTS_PER_STEP`, `MAX_REQUESTS_PER_SECOND` | Requests started (`fetch`, `EventSource` connections and reconnections), aborted or not | queued, then `TypeError` (D8) |
| `MAX_EVENT_STREAM_OPENS_PER_STEP`, `MAX_EVENT_STREAMS` | `EventSource` opens | `error` and close (D22) |
| `MAX_SOCKET_OPENS_PER_STEP`, `MAX_SOCKET_OPENS_PER_MINUTE` | `WebSocket` opens | `error` and close (D22) |
| `SOUND_COMMAND_BUDGET` (version 3, replacing version 1's `MAX_SOUND_OPERATIONS_PER_CALLBACK`, `_PER_STEP` and `_PER_SECOND`) | Every message a sound call sends, in one step of both contexts together, whatever its `at`: plays, stops, gains, starts, MIDI messages, system exclusive messages, register writes, settings (a 14-bit pair counting two, a parameter number four), a note's note on and its note off, clears, loads, releases, stream opens and every stream control (section 3.5.2). It is the trusted core's own bound (RULE-52 item 5), 30,720 messages a second, and limits no music (DEC-7884) | `RangeError`; for a load, the promise rejects with it |
| `MAX_SOUND_LOADS_IN_FLIGHT`, `MAX_SOUND_LOADS_PER_SECOND` (version 2) | Sound-file loads, counted when the call is made, whether or not the file then arrives, is refused or is released before it arrives; the decoder's requests for the manifest's files as a context opens are held to the in-flight bound too, the rest waiting | the promise rejects with `RangeError` |
| `MAX_STREAMS`, `MAX_STREAM_REQUESTS_PER_SECOND` (version 2) | Streams open in a container; for the request rate, every open, every play after a pause and every seek, counted at the call whether or not the decoder then needs a new request (it does not when its buffer already holds the place) | `RangeError` at `nt.sound.stream`, `play()` or `seek()`, and the stream keeps its state |
| `MAX_BATCH_BYTES` a step; `MAX_SCRIPT_OUTPUT_BYTES_PER_SECOND` for a channel's tab, held by the decoder | Renderer output of every kind, ANIMATE operations included: these two bound a step's and a second's animation, each operation charged its bytes (section 3.9) | `RangeError` at the call for the step's bound. Past the second's bound the decoder holds the batch whole: the verdicts in it are told at once, so that no event's default waits on it, the log says so once in a line beginning `MAX_SCRIPT_OUTPUT_BYTES_PER_SECOND`, no further step is asked while it is held, and it is applied at the first tick at which its bytes fit the second again, so the scripts are slowed and never stopped for rate (REQ-7744; section 3.2 rule 3; DEC-8021). Only a batch larger than a whole second's output, which no waiting can fit, ends the script host (the browser's branch `slowdown`, `native/decoder/src/scripts.rs`) *Measured on 16 December 2026 (limits audit R-5, DEC-8338; the browser's ignored test `a_second_of_output_at_the_rate_is_applied_in_the_time_measured`, a release build on chunko):* the decoder applies a second's output at the rate (1 MiB) in 4.1 ms of teletext rows, 58.7 ms of ReGIS line drawings, 402.6 ms of ReGIS text drawings and 957.8 ms of NAPLPS text. NAPLPS is held by `NAPLPS_DRAWING_WORK_PER_SECOND`; no meter holds a script's ReGIS batches, so for ReGIS this rate is the bound on the decoder's time, and it stays 1 MiB until one does (the browser's TODO-8367). |
| `MAX_NAVIGATIONS_PER_SECOND` | `nt.navigate` | `RangeError` at the call; the decoder ends the script host if a batch passes it |
| `NAPLPS_DRAWING_WORK_PER_SECOND`, held by the decoder | The NAPLPS renderer's own work drawing what the scripts of a tab append, in its work units (those of `WORK_CAP` and `MAX_COMPOSE_WORK`): a meter of the decoder's (`native/decoder/src/work_meter.rs`, the one REQ-7617's repaint meter is) that holds and earns this many units a second. After each drawing the decoder charges it the work the renderer reports; while the meter is in debt, appended bytes are held undrawn, at most `MAX_WAIT_HELD_BYTES` (8,388,608), and drawn when it has earned them back. A `repaint` is deferred to the repaint meter (REQ-7617) | As DEC-8009 item 2 decides it, never refused: the picture is late, and while more than `MAX_WAIT_HELD_BYTES` are held the scripts are slowed (section 3.2 rule 3). **As built** in the browser (`native/decoder/src/scripts/rates.rs`, `naplps_fits`; `native/decoder/src/scripts.rs`): a batch that appends NAPLPS while the meter has nothing in hand is held whole, and no step is asked until the meter has earned back what the drawing spent, so the scripts are slowed and the page's log says so (`NAPLPS_DRAWING_WORK_PER_SECOND: … are slowed`). Only a batch counted without that wait, which a working decoder never makes, passes the rate, and then the decoder ends the script host. A new generation (`repaint`) is paced the same way, by the drawing it costs, and its composing by the repaint meter (REQ-7617); no count of ticks holds it (DEC-8338 withdrew `NAPLPS_REPAINT_TICKS`, 30 ticks, which ended the script host past it) |
| `MAX_LOG_LINES` a step | Log lines | counted and dropped |
| One commit or frame a step | Renderer output | by construction |

*Amended on 13 December 2026 for the owner's DEC-8009 item 2 and REQ-7744:* the NAPLPS rate was `NAPLPS_MAX_BYTES_PER_SECOND`, 262,144 appended bytes a second, refused with a `RangeError`: a guess carried over from an early prototype, and a poor proxy for drawing time, since a few bytes can fill the screen while thin lines were held back using 27 per cent of their time (the demonstration site's page 171, stopped at 531 lines). The meter measures the work itself, which is the real concern and a tighter bound than bytes. The output rate stopped the script past it; it now slows the scripts (DEC-8021).

*Amended on 16 December 2026 for the owner's DEC-8338 (the limits audit's rows N-5 and N-6; TODO-7754 step 5):* `NAPLPS_REPAINT_TICKS` (30), a new NAPLPS picture at most once in 30 ticks, is withdrawn in the script host and in the decoder: a figure never measured against a cost, which the drawing meter, the rebuild meter and the repaint meter of REQ-7617 measure. A repaint goes out in the step it is made. This table said that past it "the decoder ends the script host"; the host in fact held a script's repaint until the rate allowed and threw nothing, and only a script host that had been subverted ever met the decoder's copy.

### 10.6 The bounds

Values marked * are starting values to be confirmed by measurement in the build and changed only here.

| Name | Value | Source |
|---|---|---|
| `MAX_SCRIPT_BYTES` | 1,048,576 | SPIKE. *Measured on 16 December 2026 (limits audit T-8, DEC-8338; the browser's ignored test `script_size_measurement`, a release build on chunko):* a script of 1 MiB of small functions takes 87 ms to evaluate and leaves 8 MB more of QuickJS heap held and 24 MB of the WebAssembly memory in use (one long string literal: 9 ms, 1 MB; an array of numbers: 92 ms, 2 MB); 2 MiB of functions takes 166 ms, 16 MB of heap and 43 MB of memory; 4 MiB of functions or numbers is stopped for memory, since the source, its parse and its bytecode pass `WASM_MEMORY_BYTES` (64 MiB) before `QUICKJS_HEAP_BYTES` (48 MiB). One container holds both contexts' scripts, so two scripts of 1 MiB of code take about 48 of the 64 MiB, and a larger bound would let the two scripts alone fill the memory a page's state needs; the evaluation, about 4.4 times longer on oldvga (the NAPLPS drawing measurements of section 10.5), is also the time to first picture. It stays 1 MiB, binding before the heap. |
| `MAX_MANIFEST_BYTES` | 4,096 * | this document |
| `WASM_MEMORY_BYTES`, `QUICKJS_HEAP_BYTES`, `QUICKJS_STACK_BYTES` | 64 MiB, 48 MiB, 768 KiB | DEC-7256 (one container holds both contexts) |
| `MAX_WASM_STACK_BYTES` | 1,048,576 | DEC-7699 item 7; DEC-7822 item 3: wasmtime's bound on the native stack the module's machine code may use (`native/script-code/src/config.rs`), set so that it is reached before QuickJS's own `QUICKJS_STACK_BYTES` check on x86-64 and AArch64; measured at 1,233 plain recursive calls and 345 through a native callback (`[].map`). It replaces `WASM_MAX_RECURSION` (16,384), an interpreter's call depth, and `FUEL_SLICE` (1,000,000,000) is gone with fuel: the engine is wasmtime, which counts no fuel and checks an epoch (section 3.2 rule 5) |
| `STEP_TIME_BUDGET` | 12 ms * | this document. Derived from the tick, as the library writes it (the browser's branch `slowdown`, `native/script/src/limits.rs`): a tick, `TICK_TIME`, lasts 1,000 ms / `TICKS_PER_SECOND` = 16.7 ms, and a step's batch must be applied, rendered and painted in the tick it was made for if the scripts are to keep the presentation clock (section 3.2). The step budget is that tick less the decoder's share of it, `DECODER_TICK_ALLOWANCE`, 4.7 ms for applying the batch and painting the picture, asserted to be the difference. That share is starred until the decoder's apply-and-paint time is measured on oldvga in the final pass; if it is longer, the budget is lowered by the difference. The budget only decides how queued work is spread over ticks (section 3.2 rule 2), so it stops no script |
| `SECOND_TIME_BUDGET`, `SECOND_WINDOW` | 500 ms *, 1 s | DEC-7256; REQ-7744: half of one processor over any window of `TICKS_PER_SECOND` ticks for the container's scripts, both contexts together, past which they are slowed (section 3.2 rule 3). Its figure is fixed after measurement in the final pass (DEC-8009, "What stays") |
| `INTERRUPT_TIME_LIMIT`, `INTERRUPT_MARGIN` | 400 ms *, 100 ms | REQ-7744 item 3; DEC-8035: the processor time a callback with its microtasks, or a top level, may run without returning before QuickJS interrupts it and the context goes on (section 3.2 rule 4); `RUNAWAY_TIME_LIMIT` less the margin QuickJS is given to stop it and free what it left. The margin is chosen, at least ten times `TIME_CHECK_MARGIN`, and the interrupt is at least the 300 ms first render REQ-7744 asks to complete; both are measured on oldvga in the final pass (TODO-8024) |
| `RUNAWAY_TIME_LIMIT` | 500 ms * | REQ-7744 item 3; DEC-8021 item 1: the processor time one entry (a top level, a callback with its microtasks, or a close's handling) may run without returning before the container is stopped (section 3.2 rule 4), the backstop behind `INTERRUPT_TIME_LIMIT`. Derived and computed in the library from the other constants: SECOND_TIME_BUDGET² / (SECOND_WINDOW − SECOND_TIME_BUDGET), the longest entry for which slowing still holds the scripts to their share of the processor (section 3.2 rule 4 gives the working); asserted to be at least ten times `CALLBACK_TIME_LIMIT`. REQ-7744 item 3 had suggested 1 s, which would let a channel take 60 per cent of a processor against a 50 per cent share. It is measured under wasmtime on oldvga with `SECOND_TIME_BUDGET` in the final pass |
| `CALLBACK_TIME_LIMIT` | 50 ms | DEC-7256 item 6; REQ-7744 item 2: a figure of the budget report only (`callbackPercent`, section 3.7), which stops nothing |
| `UNRESPONSIVE_SECONDS` | 15, not yet built | DEC-7450 item 3: Chrome's `kHungRendererDelay`, the time a shown page may leave input unanswered, or its scripts stay slowed, before the viewer is asked. The browser has no such constant and asks the viewer nothing yet (TODO-7460) |
| `WATCHDOG_GRACE`, `STEP_DEADLINE` | 10 ms *, 250 ms * | DEC-7256; TODO-7267; DEC-7450 item 2: `STEP_DEADLINE` (the trusted core's relay, `native/protocol/src/script/relay.rs`) ends no script host; `STEP_TIME_BUDGET` plus `WATCHDOG_GRACE` is asserted to fit within it |
| `STEP_HUNG_AFTER`, `START_HUNG_AFTER`, `MAX_STEPS_UNANSWERED`, `VERDICT_DEADLINE` | 10 s, 30 s, 60, 500 ms | the trusted core's relay and gate (`native/protocol/src/script/relay.rs`, `native/core/src/script_gate.rs`): a script host that owes an answer and has said nothing for 10 s, or 30 s from an opening, or is a second's steps behind, is ended; the first two are asserted to be at least ten times `RUNAWAY_TIME_LIMIT`. `VERDICT_DEADLINE` is twice `STEP_DEADLINE` (section 4.1) |
| `CONTAINER_START_LIMIT`, `PRELUDE_COMPILE_LIMIT` | 1 s, 60 s | the library: making a container, and compiling the prelude once in the build |
| *Withdrawn on 13 December 2026 (REQ-7744; DEC-8009; DEC-8021)* | | `START_TIME_LIMIT` (1 s) and `CLOSE_TIME_LIMIT` (50 ms), and `CALLBACK_TIME_LIMIT` as a stopping rule, all of which stopped the container for good, replaced as stopping rules by `RUNAWAY_TIME_LIMIT` |
| `HOST_COPY_CHECK_BYTES` | 65,536 * | the review's lead |
| `MAX_CONSECUTIVE_FAILURES` | 16 * | this document |
| `MAX_HOST_INTS`, `MAX_HOST_BYTES`, `MAX_RESULT_BYTES` | 23, 262,144, 1,048,576 | SPIKE |
| `TICKS_PER_SECOND`, `MAX_TICK_DIVISOR` | 60, 60 | AN ANIM-1 |
| `MAX_TIMER_TICKS` | 128,849,019 | REQ-7743 item 4: HTML's longest timeout, a Web IDL `long` of 2³¹ − 1 ms, taken up to whole ticks, asserted in the library. It was 216,000, the rule table's own timer bound (`neoteletext_rules::limits::MAX_TIMER_TICKS`), which is a different bound. `MAX_TIMERS` (32) is withdrawn (REQ-7743 item 2): timers are charged their size against `MAX_HOST_STATE_BYTES` |
| `MAX_QUEUED_EVENTS`, `MAX_EVENTS_PER_TICK`, `MAX_KEYS_DOWN`, `MAX_POINTER_OBJECTS` | 64, 16, 16, 1,000 | `neoteletext-rules/src/limits.rs`; `MAX_POINTER_OBJECTS` is the ReGIS renderer's `MAX_DRAWING_DEPTH`, the most ancestors a drawing can have, so that every drawing a pointer is inside can be followed (RULE-57; TODO-7749 step 18; it was 16) |
| `MAX_KEY_ASKS`, `MAX_KEY_NAME_BYTES` | 128, 32 | the browser's `protocol/src/rules.rs`; SPIKE |
| `MAX_NETWORK_EVENTS_PER_STEP`, `MAX_POINTERS`, `MAX_TEXT_EVENT_BYTES` | 32 *, 4 *, 4,096 | this document; the browser's input-stream item |
| *Withdrawn (REQ-7743 item 2)* | | `MAX_SCOPE_DEPTH` (8 *), `MAX_SCOPES` (64 *), `MAX_SHARED_KEYS` (64 *), `MAX_SHARED_KEY_BYTES` (64), `MAX_SHARED_VALUE_BYTES` (16,384 *) and `MAX_SHARED_BYTES` (65,536 *): scopes and shared values are charged their bytes against `MAX_HOST_STATE_BYTES` (sections 3.3 and 3.6); one call's payload is still held to `MAX_HOST_BYTES` |
| `MAX_LOG_LINES`, `MAX_LOG_CHARS` | 64, 400 | SPIKE; the browser's console cuts a script's line shorter (section 3.8) |
| `MAX_TITLE_BYTES`, `MAX_LABEL_BYTES` | 255, 255 | the browser's `native/protocol/src/script.rs`, for every renderer: the renderers' own figures, every length the records' one-byte title and label lengths give (the engine's and the NAPLPS renderer's DEC-7745), which the browser asserts its figures equal. A title is one check of the host's, and a teletext sprite's or control's, a NAPLPS object's and a ReGIS thing's label are held to the same 255 bytes (asserted for ReGIS to be within `MAX_STRING_BYTES`). *Amended on 13 December 2026 (DEC-8022):* the browser held both to 64 until it took the engine's labels and titles of 255 |
| `MAX_SOUND_LABEL_BYTES` | 64 | the audio format's `neoteletext_audio::record::MAX_LABEL` (REQ-AUD-004), by name, in the browser's `native/protocol/src/script/sound.rs`: the label of a sound in a sound file and of a stream's metadata. It is apart from `MAX_LABEL_BYTES` because a step's sound reports must fit its payload: twelve reports of up to 32 sounds each, at 255 bytes a label, would take about 103 KB, more than the 40 KiB a step keeps for everything beside its events, cycle ends and watched values (DEC-8022) |
| `MAX_NAVIGATIONS_PER_SECOND` | 2 * | this document |
| `AUDIO_CHANNELS`, `MAX_SOUND_NUMBER`, `MAX_GAIN`, `MIN_FADE_MS`, `MAX_FADE_MS`, `DUCK_PERCENT` | 4, 255, 100, 5, 10,000, seven steps 0 to 6 (EN 300 708 Table 19; the library's `MAX_DUCK`, 6) | `neoteletext-audio` (`profile.rs`, `codec.rs`); the browser takes `AUDIO_CHANNELS` from the rule table's bound of that name. A fade longer than `MAX_FADE_MS` is a chain of ramps at successive `at` (3.5.5) |
| `LOCAL_RENDER_SHARE` (version 3, DEC-7888) | 70 % * | the sound helper (`LOCAL_RENDER_SHARE_PERCENT` in the browser's `native/sound/src/audio/link.rs`): the share of each device buffer the audio thread may spend waiting on every view's local sounds together; starred until the mixer's own cost is measured (DEC-7888; gap M6). It replaces version 3's first draft's `MOST_LOCAL_SOUNDS` (2), which limited music (a 303, an 808 and a pad could not play together) and is withdrawn by DEC-7904 item 14. The view furthest over its fair share degrades by the ladder of 3.5.2; RULE-62's stop after eight buffers over, measured on the thread's total, and DEC-7614's link deadline stay as the backstop. A clockless port refuses by its `ReceiverLimits` capacity instead. What each family costs, measured in instructions a 128-sample block on 6 December 2026 (DEC-7888) and as a share of a block on two machines: synth808 eleven circuits 3,532,773 (9.3 % on foundintelquiet4060, 16.4 % on oldvga); synth8 eight voices 2,975,954 (6.8 %, 11.6 %); synth106 and synth60 about 2,104,000 (4.9 %, 8.0 %); the synth53 family about 2,053,000 (4.8 %, 7.9 %); bandvocoder 1,596,907 (3.3 %, 5.8 %); synthd about 1,352,000 (3.2 %, 5.3 %); synth303 about 1,253,000 (3.6 %, 6.0 %); synth80 900,180 (2.1 %, 3.7 %); hallreverb 857,889 (1.9 %, 3.2 %); synth7 764,666 (2.2 %, 4.0 %); the synth6581 family about 752,000 (1.5 %, 2.8 %); tapeecho 734,994 (1.6 %, 2.7 %). A reference band of eight devices costs 35 % of a block on foundintelquiet4060 and 58 % on oldvga, so nothing musical is refused on a desktop |
| `SOUND_COMMAND_BUDGET` (version 3) | 512 | the browser's `protocol::rules`, the trusted core's bound on sound commands a tick from one view (RULE-52 item 5); the batch's section SOUND is held to it, asserted where the batch is defined. 30,720 messages a second: it limits no music (DEC-7884) and is kept (DEC-7904 item 14). Version 1's `MAX_SOUND_OPERATIONS_PER_CALLBACK`, `_PER_STEP` (64) and `_PER_SECOND` (256 *), and `MAX_NOTE_TICKS` (600), are withdrawn (REQ-7743; DEC-7894 item 13) |
| `SCHEDULE_HORIZON_MS` (version 3, DEC-7904) | 1,000 * | the review's measure (SYNTHESIS.md of the audio API review, section 5; "A tale of two clocks"): the horizon must outlast the script's worst stall and a hidden tab's throttled timers; it bounds staleness only, the memory being bounded by `MOST_SCHEDULED_BYTES`. Starred until the cost of a time-ordered queue on the real-time path is measured on oldvga (gap M2) |
| `MOST_SCHEDULED_BYTES` (version 3, DEC-7904) | 1,048,576 * | the sound helper: the bytes of messages scheduled and not yet due for one view, replacing version 3's first draft's `MAX_QUEUED_MIDI` (256 messages a local sound, which a dense scheduled passage could fill). It is sized to hold at least `SOUND_COMMAND_BUDGET` × the horizon's 60 ticks of the largest channel voice message, so a page within its rate can never fill it; past it the sound helper drops and counts, and the script is told by event 25 (gap M2) |
| `MOST_NOTE_LENGTH_MS` (version 3) | 3,600,000 | one hour, version 3's first draft's `MAX_TIMER_TICKS` bound on a note's length renamed in milliseconds (DEC-7904 item 14); it bounds nothing anyone plays. `MAX_PENDING_NOTES` (256) is withdrawn: a note's off beyond the horizon is held keyed by device, part and key, so there are never more than the started devices' keys, charged against `MAX_HOST_STATE_BYTES` |
| `MIDI_CHANNELS`, `MAX_MIDI_DATA`, `MOST_BLOCK_BYTES` (version 3) | 16, 127, 1,005 | the instruments' core (`midi::CHANNELS`, `midi::DATA_MAX`, `midi::MOST_BLOCK_BYTES`): MIDI 1.0's channels and data bytes; the longest event block, which a local start's setup block is (RULE-60); what does not fit goes as ordinary messages at `at: 0` |
| `MOST_MESSAGE_BYTES` (version 3, DEC-7904 item 13) | each family's largest message: 4,104 for synth7 (its 32-voice dump, S7-41); 256 for every other family | the instruments' core: each system exclusive message is bounded by the largest its own family's interface defines, read by the same fuzzed reader and counted in bytes; it replaces `MOST_SYSTEM_EXCLUSIVE_BYTES` (256) for a script's messages, which kept a page from giving synth7 a bank it built or fetched (gap M7) |
| `REGISTER_IDS` (version 3) | 28 | the instruments' core (`synth6581::interface::REGISTER_IDS`): ASID's register identifiers (S6581-11) |
| `MOST_EFFECT_BYTES` (version 3) | 33,554,432 * | the instruments' core (`effects::MOST_EFFECT_BYTES`), effects.md EFX-10: enforced in the instrument process as the sum of each effect's storage when it is made (DEC-7904 item 14); starred until it is sized from the machine's memory rather than oldvga's (gap M8) |
| `MAX_WATCHED` (version 3) | 32 | `neoteletext-rules` (`limits::MAX_WATCHED`, RULE-33): the page's one watch list of *metered* values to the sound helper, the rule table's and the scripts' together (3.5.8). Tracked values (settings, notes, programs, bend) are the decoder's own record, cost the sound helper nothing, are not counted (DEC-7904 item 14), and are bounded by the script's memory |
| `MAX_SCRIPT_HOSTS` (browser-wide) | 64 (`MAX_TABS`) | DEC-7282 item 8. `MAX_SCRIPT_MEMORY_BYTES` (536,870,912 *), a bound on every script host's memory together, is not built: the browser holds each script host to `SCRIPT_PROCESS_MEMORY_BYTES` and their number to `MAX_SCRIPT_HOSTS` |
| `MAX_BATCH_BYTES`, `MAX_SCRIPT_OUTPUT_BYTES_PER_SECOND`, `MAX_HOST_STATE_BYTES`, `SCRIPT_PROCESS_MEMORY_BYTES` | 262,144 (the engine's `MAX_FRAME_BYTES`), 1,048,576 (measured, section 10.5), 67,108,864, 268,435,456 | TODO-7267; this document. *Amended on 16 December 2026 for TODO-8142 and DEC-8338:* `MAX_HOST_STATE_BYTES` was 8,388,608 *, which refused a ReGIS page at about 2,300 of its 12,157 drawings. It is now measured: a ReGIS page that reaches `MOST_DRAWINGS` with the longest ids, moves every drawing in one step and fills `MAX_DRAWING_CONTENT_BYTES` holds 16,384,367 bytes in the host at its most (the browser's `MEASURED_FULL_REGIS_PAGE_BYTES`, held by a test), the heaviest page of any renderer; with the network buffers' and the components' bounds beside it and about 4 MiB for what has no table bound of its own (timers, listeners, scopes, the shared store, the log, running animations), taken up to 24 MiB at first. Then, under the owner's memory principle (DEC-8338 item 4: "the machines running this probably have gigabytes of memory. security is important but we msut not constrain applications too much"), it is 64 MiB: about four times the heaviest page measured, so that a page may hold its renderer's tables full and as much again in timers, scopes, the shared store and the rest, still a bound. The host charges each drawing at its real size (its record, id, classes, label and frame list at their lengths, the step's snapshot while one exists) where it charged every drawing a label and a frame list at their longest, twice. Memory per tab: one container a script host process. `SCRIPT_PROCESS_MEMORY_BYTES`, the operating system's backstop on the whole process, was 134,217,728 *; it is 268,435,456: the scripts' stack, the WebAssembly memory and this (136 MiB) with the process's own room beside them, at least the largest whole script-host process measured (46.8 MiB) *Amended later on 16 December 2026 for the limits audit's R-10 (DEC-8338):* with ids of 255 bytes (`MAX_ID_BYTES`), the same full page holds 18,706,354 bytes at its most (14,376,245 made, 14,512,050 moving), the browser's `MEASURED_FULL_REGIS_PAGE_BYTES`, within the 64 MiB. |
| Host state by table: teletext (plane, local enhancement data and Local Objects, sprites, controls, bitmap and surface buffers) fixed; the ReGIS renderer's `MAX_DRAWING_CONTENT_BYTES` and the drawings table (`MOST_DRAWINGS`); NAPLPS definitions `MAX_REPAINT_DEFINITION_BYTES` and the objects record (`MAX_OBJECT_STATE_BYTES`); components `MAX_UI_STATE_BYTES`; network buffers `MAX_NETWORK_BUFFER_BYTES` | fixed; 4,194,304 and 12,157 drawings; 131,072 and 3,080,256 bytes; 262,144 *; 4,194,304 (the fetcher's `MAX_ROOM`) | this document; DEC-8009; DEC-8020 |
| `MAX_ID_BYTES` | 255 | this document: a thing's id (section 3.9), in every renderer, as `MAX_UI_ID_BYTES`: the longest label, `MAX_LABEL_BYTES`, by name. *Amended on 16 December 2026 (limits audit R-10, DEC-8338):* it was 64 *, a starting value. An id is the host's own and never reaches a renderer; the heaviest page, a ReGIS page at `MOST_DRAWINGS` with every id this long, every drawing moved in one step and `MAX_DRAWING_CONTENT_BYTES` of contents, was measured within `MAX_HOST_STATE_BYTES` (the browser's `MEASURED_FULL_REGIS_PAGE_BYTES`) |
| `MAX_MEASURE_STRINGS`, `MAX_WRAP_LINES` | 16,384, 16,384 | Section 3.10, set by the time one call takes (DEC-8338, raised from the starting values 1,024 and 8,192 of DEC-7699 item 10's G3). Measured on 16 December 2026 in a release build: a string of eleven characters about 4.5 µs to measure, a line about 3.9 µs to wrap, so the 131,072 that one result (`MAX_RESULT_BYTES`) carries took 592 ms and 511 ms, past the entry's runaway limit of 500 ms; 16,384 take about 74 ms and 64 ms, and their results are 128 KiB. A text of 16,384 characters wrapped at one cell reaches `MAX_WRAP_LINES`. Before the measurement a long word's cut was found again from the whole rest of the word on every line (131,072 lines took 1,180 s in a debug build); it now costs each line its own length, so `wrap` is linear as section 3.10 says |
| `GRAPHICS_CHECK_UNITS` | 4,096 * | DEC-7699 item 10: cells or pixels a long graphics call processes between clock reads |
| `LOCAL_TRIPLETS`, `OBJECT_BODY_TRIPLETS`, `OBJECT_INVOCATIONS_PER_TYPE`, `DOUBLE_HEIGHT_LAST_ROW` | 208, 507, 127, 22 | EN 300 706 clauses 9.4.1, 12.3.1 and 13.1, Annex A.8 item 1; TC, by name. A Local Object holds at most 206 triplets of its own (208 less the Termination Marker and its definition triplet) |
| `MAX_POOLED_FRAMES` | 4,083 | AN ANIM-7; TC, by name (`neoteletext_core::limits::MAX_POOLED_FRAMES`, DEC-8017): the frames of all a page's sprites together, the most one SPRITES record carries in a record frame's 8,184 bytes (6 fixed bytes, 11 a sprite and 2 a frame, so one sprite carries the most: 6 + 11 + 4,083 × 2 = 8,183; each sprite more takes its 11 bytes; it was 4,009 with one-byte frame counts, DEC-8346 item 3). Refused at the call that would pass it (section 5.7; DEC-8338), where the decoder refused the whole batch and the script host was stopped |
| `MAX_SPRITES`, `MAX_OBJECT_FRAMES`, `MAX_CONTROLS`, `MAX_ANIMATED_OBJECTS` | 127, 4,083, 202, 329 | AN ANIM-6, ANIM-7; TC, by name. `MAX_SPRITES` is EN 300 706 Annex A.8's invocations of one object type a page (`OBJECT_INVOCATIONS_PER_TYPE`, DEC-8009 item 3); `MAX_OBJECT_FRAMES` the frame pool one SPRITES record fills, (8,184 − 6 − 11) ÷ 2 (DEC-8346 item 3; it was 255, all that the record's one-byte frame count could say); `MAX_ANIMATED_OBJECTS` is `MAX_SPRITES + MAX_CONTROLS`, asserted, so that the count of states never binds before either. *Amended on 13 December 2026:* they were 32, 16 and 32, with `MAX_CYCLING_OBJECTS` 16, now withdrawn. The figures are the teletext engine's (`neoteletext_core::limits`, and `MAX_CONTROLS` its `controls` module's), which the browser uses by name; its pin, 41ff9d9d, has 127, 4,083 and 202 (`MAX_CONTROLS` every control a page's 208 local triplets can declare, the engine's DEC-8349, the limits audit's T-2; it was 32) (*corrected on 16 December 2026 under DEC-8338, TODO-8341:* an "As built" note here named the old pin d37e6507 and its 32, 16 and 32). The script library no longer names `MAX_ANIMATED_OBJECTS` |
| `TELETEXT_DEFINABLE_COLOURS`, `BITMAP_WIDTH`, `BITMAP_HEIGHT` | 16, 80, 69 | EN 300 706 clause 12.4; DEC-7245. *Amended on 16 December 2026 (DEC-8338):* `MAX_BITMAP_COORDINATE` (1,024) is withdrawn; a line or rectangle is clipped to the bitmap before a sixel is visited (section 5.11), at most 80 steps of a line whatever its ends, where the bound allowed 2,049 |
| `MAX_TEXT_CHARS`, `MAX_POINTS` | 1,000, 4,096 | TODO-7754 step 4, each the engine's own bound by name, replacing the 1,024 of the spike: `MAX_TEXT_CHARS` is `neoteletext_formats::picture_text::MAX_PART_CHARACTERS`, the longest run of picture text (PAR-3), and binds the text a script gives that becomes picture text: teletext's, NAPLPS's, and ReGIS text in the provided character sets; ReGIS's printable ASCII in alphabet 0 never becomes picture text and is not held to it (section 6.5; since 16 December 2026, TODO-8119 option 2, limits audit R-8); `MAX_POINTS` is the ReGIS renderer's `MAX_FILL_VERTICES`, asserted equal to the NAPLPS renderer's `MAX_VERTICES` |
| `MAX_PROGRAM_WORDS`, `MAX_SURFACES` | 65,536, 460 | Sections 5.9 and 5.10 (DEC-8338, raised from DEC-7699 item 10's starting values 16,384 and 8 of G1 and G2): `MAX_PROGRAM_WORDS` is what one host call's payload carries, `MAX_HOST_BYTES` / 4; `MAX_SURFACES` is what the plane holds, its 920 cells over the smallest surface's two. `MAX_PROGRAM_OPERATIONS` (256 *) is withdrawn: each sub-operation is at least one word, so `MAX_PROGRAM_WORDS` bounds their count |
| `MOSAIC_SURFACE` | a surface's `columns × 2` by `rows × 3` pixels | DEC-7699 item 10, G2 (section 5.10): the name a surface program's `RangeError` gives a coordinate or extent outside its surface |
| `MAX_COORDINATE`, `MAX_DRAWING_NUMBER`, `MAX_DRAWING_CONTENT_BYTES`, `MAX_STAGED_BYTES`, `MAX_DRAWING_RECORD_BYTES`, `MAX_DRAWING_DEPTH`, `MAX_REBUILD_WORK` | 32,767, 65,535, 4,194,304, 8,388,608, 4,194,304, 1,000, 150,000,000 | RL, by name. `MAX_STAGED_BYTES` bounds a channel's own stream; a script's step is bounded first by `MAX_BATCH_BYTES` (262,144), which the browser asserts is at most it (section 6.4, "Commit"; DEC-8343). `MAX_REBUILD_WORK` is set in time, not scaled from the VT340's screen: about 150 ms on oldvga, a work unit costing about a nanosecond of oldvga's time once the weights were measured in time (DEC-8220, TODO-8205); the dearest real page's repaint is 4.2 % of it and the dearest gallery picture's (`gnuplot-svg/image-02`) 90.9 %, timed at 153 ms (REQ-6326 version 9). *Corrected on 16 December 2026 under DEC-8338 (TODO-8341):* it was published here as 135,000,000, the VT340 screen's 100,000,000 scaled to 960 by 540 by 27/20 (DEC-7792 item 11) |
| `LAYERS`, `MAX_FRAME_ENTRIES`, `PAINT_RATE_UNIT`, `MAX_PAINT_RATE`, `MAX_WATCHED_PAINTINGS` | 4, 65,536, 1,200 work units a second, 32,767, 1,024 | RL, by name (regis-v2.md; AN ANIM-6, ANIM-12, ANIM-15). `PAINT_RATE_UNIT` is a pen of 100 pixels a second, 100 points of a line at `POINT_COST` 12 units each (DEC-6382 item 1; TODO-8205); *corrected on 16 December 2026 under DEC-8338 (TODO-8341):* it was published here as 100. `MAX_FRAME_ENTRIES` is the two-byte frame number's 65,536 (DEC-8346; it was 256); a script's frame list meets `MAX_HOST_BYTES` first, each entry taking at least four bytes of one call |
| `MACROGRAPHS`, `MAX_MACROGRAPH_BYTES`, `MAX_MACROGRAPH_DEPTH` | 26, 1,048,576, 16 | RL, by name (VT chapter 9). `MAX_MACROGRAPH_BYTES` was 16,384; the renderer's DEC-8354 (the limits audit's R-2) raised it to what the renderer measured holding and expanding in time |
| `GRANTED_WORK_PER_SECOND` | 250,000,000 work units a second | RL, by name (the renderer's DEC-8351, the limits audit's R-1): what the decoder grants the terminal that draws a script's page's base for each second, beside what its bytes earn, and what the script host grants its own terminal alike, so that a page scrolling at every tick (1,555,200 units a scroll, 93,312,000 a second) keeps drawing; a quarter of one of oldvga's cores. Before it the base earned by its bytes alone and stopped after about 33 scrolls. A channel's stream earns by its bytes |
| `MAX_POSITION_STACK`, `MAX_TEXT_STACK`, `MAX_FILL_VERTICES`, `MAX_STRING_BYTES`, `MAX_PATTERN_MULTIPLIER`, `MAX_CELL_SIDE` | 16, 1,024, 4,096, 1,024, 16, 2,560 | RL, by name (VT sections 4.2, 7.10, 11.6, 7.2, 3.2.3, 7.5) |
| `MAX_COLOUR_NAME_BYTES` | 255 | the longest name `outputMap.define` keeps (section 6.3): `MAX_LABEL_BYTES` by name, the one length of a short name a script gives a thing; the host's bookkeeping, never sent to the renderer, charged its bytes. *Added on 16 December 2026 (limits audit R-6, DEC-8338):* it was 32, the browser's own choice, unpublished |
| `FIRST_PROVIDED_ALPHABET`, `PROVIDED_SETS` | 100, 55 | RL, by name (DEC-6669) |
| `REGIS_COLOURS`, `DEFINABLE_LOCATIONS` | 16, 7 | VT section 2.4, table 2-3; DEC-7732 version 5 item 3 (locations 8 to 14); the library's `limits/regis.rs` |
| `MOST_DRAWINGS` | 12,157 | DEC-8020: `MOST_DRAWINGS` is the renderer's `MAX_DRAWING_RECORD_BYTES` (4 MiB) divided by `DRAWING_HELD_BYTES`, what the host holds for one drawing (345 bytes on a 64-bit machine), in the library's `limits/regis.rs`; it is also the protocol's `MAX_CYCLE_ENDS` (section 11.2). A script reaches it (since TODO-8142, 16 December 2026), and the drawing past it is a `RangeError` naming `MOST_DRAWINGS`. A drawing's record is charged as the renderer charges it, with its label and frame list at their lengths, and a drawing, label or frame list the records have no room for is a `RangeError` naming `MAX_DRAWING_RECORD_BYTES` when it is asked for, not a refused commit; labelled drawings are therefore fewer than `MOST_DRAWINGS` (with 64-character labels 9,510, the browser's `regisfill.js` test). A drawing's contents, and every drawing's together, are held to the renderer's `MAX_DRAWING_CONTENT_BYTES`. They replace `REGIS_MAX_DRAWINGS` (2,048), `REGIS_MAX_CONTENTS_BYTES` (65,536) and `REGIS_MAX_TOTAL_CONTENTS_BYTES` (1,048,576 *). *Amended on 13 December 2026 for DEC-8009:* `MAX_ANIMATED_DRAWINGS` (64), the drawings that may hold animation state, is withdrawn, as the renderer withdrew it (AN ANIM-9); a state is charged its bytes. *Amended on 16 December 2026 (limits audit R-4, DEC-8338):* `MAX_TRACKED_DRAWINGS` (64 *), the drawings whose bounds each step reported, is withdrawn with the report (section 11.2, section WATCH): no script reached it, and the decoder's walk of each tracked drawing had no meter. A drawing's class names have no count of their own: they are the host's bookkeeping, never sent to the renderer, bounded by the call (`MAX_HOST_BYTES`) and charged their bytes to `MAX_HOST_STATE_BYTES`; the browser's unpublished 1,024 bytes, refused naming `MAX_STRING_BYTES`, was withdrawn the same day (R-7) |
| `DEFINABLE_CODES`, `TEXTURE_MASKS`, `MASK_SIDE` | 96, 4, 128 | X3.110 clauses 5.5, 5.6 and 6.2.4; NL, by name |
| `MAX_ALL_MACRO_BYTES`, `MAX_MACRO_DEPTH`, `MAX_PDI_BYTES`, `MAX_VERTICES`, `MAX_OBJECT_STATE_BYTES`, `MAX_WAIT_HELD_BYTES` | 1,048,576, 96, 32,768, 4,096, 3,080,256, 8,388,608 | NL, by name (REQ-7743 item 2; DEC-7745; AN ANIM-20). *Amended on 17 December 2026 for the renderer's limits work (DEC-8338):* `MAX_ALL_MACRO_BYTES` was 65,536 and `MAX_MACRO_DEPTH` 16 (DEC-8359, the limits audit's N-2 and N-4: the depth is every definable code, 96, so no call can nest deeper than the macros there are, and the bytes the picture stream's own bound); `MAX_OBJECT_STATE_BYTES` was 65,360, the memory of the largest `NAPLPS_OBJECTS` record (DEC-8027, which replaced 21,088), and is what `MOST_HELD_OBJECTS` (16,384) objects of the fewest bytes hold (DEC-8363, N-1); each macro object composing draws by its macro pays `MACRO_OBJECT_WORK` (260 work units) from the compose work besides, which the decoder's repaint meter counts; `MAX_WAIT_HELD_BYTES` was 262,144 and is eight picture streams, 8 MiB (DEC-8360, N-3), equal to ReGIS's `MAX_REPLAY_HELD_BYTES` (DEC-8354), which the decoder asserts. A script's macros, DRCS characters and textures together are held to `MAX_REPAINT_DEFINITION_BYTES` (131,072, the host's) first (section 7.6) |
| `MAX_REPAINT_DEFINITION_BYTES` | 131,072 | this document (DEC-8338, the limits audit's N-2 and N-4): a script's NAPLPS definitions together, its macros' bodies and its DRCS characters' and textures' contents, which a `repaint` sends again in its step's output: half of `MAX_BATCH_BYTES`, the other half left to the repaint's own instructions, the components and the objects' record. It replaced the host's 65,536 bytes of macros and 65,536 of characters and textures. Sending the definitions over several steps instead was not chosen: a new generation's drawing would wait on definitions not yet sent, and every call that draws with a macro would have to know which step its definition went in |
| `WORK_CAP` | 128 × the receiver canvas's pixels, 66,355,200 at 960 by 540 | NL, by name (REQ-7743 item 2) |
| `MAX_COLOUR_NAME_BYTES` (NAPLPS) | 255 | DEC-8338: a name `colorMap.define` gives a colour (section 7.8), as long as an object's label, `MAX_LABEL_BYTES`, by name in the browser's `native/script/src/host/naplps/limits.rs`; a name is held once for each of the 16 entries and charged to the host's state. It was 32 and unpublished |
| *Withdrawn on 16 December 2026 (DEC-8338)* | | `NAPLPS_MAX_BYTES_PER_CALLBACK` (65,536, SPIKE): one callback's NAPLPS has no bound of its own; the step's output (`MAX_BATCH_BYTES`), the tab's output a second (`MAX_SCRIPT_OUTPUT_BYTES_PER_SECOND`), the host's state and the decoder's drawing meter (`NAPLPS_DRAWING_WORK_PER_SECOND`) bound what its bytes cost. `NAPLPS_REPAINT_TICKS` (30, section 10.5) |
| `NAPLPS_DRAWING_WORK_PER_SECOND`, `NAPLPS_DRAWING_WORK_HELD` | 7,119,656 *, the same | DEC-8009 item 2: the NAPLPS renderer's work units a second the decoder's drawing meter earns for one tab's scripts (section 10.5), and the most it holds, one second's. The figure is `WORK_CAP` × 25 / 233 (`native/decoder/src/scripts/limits.rs` on the browser's branch `caps-decoder`): a whole `WORK_CAP` takes 2.33 s on oldvga, and the scripts are given a quarter of a core. It is starred until it is measured in the final pass, so that a second of drawing at the meter's rate costs the decoder no more processor time than the repaint meter allows a page. It replaces `NAPLPS_MAX_BYTES_PER_SECOND` (262,144 *), withdrawn on 13 December 2026. *Measured on 16 December 2026 (DEC-8338, the limits audit's row N-11):* Reef Minute, the most demanding NAPLPS script page (neoteletext-channel-naplpsdemo page 108), over the channel's whole game in the standalone runner (`test/runs/108.in`, 4,720 ticks), had the renderer do at most 6,841,010 units of drawing in any 60 ticks, 96.1 % of the figure, in its first 8 ticks as it draws its picture; after its first second at most 57,474 units in any 60 ticks (0.8 %). It does not bind, so the figure is kept; the time a second of it takes on oldvga is still to be measured |
| `REPAINT_WORK_PER_SECOND`, `REPAINT_WORK_HELD` (NAPLPS, the decoder's repaint meter) | 33,177,600, the same | REQ-7617; DEC-8338 (row N-7): what composing a NAPLPS picture may cost a second for each page number on screen, four composings at the renderer's `MAX_COMPOSE_WORK`; past it a composing is late, never refused. It was two (16,588,800), and Reef Minute's game asked for 25,694,284 units in its busiest second, six seconds at that rate as its dive ends, where the meter held back 151 composings; four composings a second leave 1.29 times that peak, at about a third of a core of oldvga at the dearest composing (83 milliseconds for `MAX_COMPOSE_WORK` there, the renderer's TODO-8185) |
| *Withdrawn on 13 December 2026 (DEC-8009 item 4)* | | `CHANNEL_SHARE_SPRITES` (4 *), `CHANNEL_SHARE_DRAWINGS` (64 *), `CHANNEL_SHARE_OBJECTS` (8 *) and `CHANNEL_SHARE_MACROS` (16 *): the page and its channel script belong to one channel and share one budget (section 3.1) |
| `MAX_COMPONENTS`, `MAX_UI_ITEMS`, `MAX_UI_OPTION_BYTES`, `MAX_UI_ID_BYTES` | 64 *, 256 *, 16,384 *, 255 | this document; `MAX_UI_ID_BYTES` is `MAX_LABEL_BYTES` by name, one bound with `MAX_ID_BYTES` (64 before 16 December 2026, limits audit R-10) |
| `MAX_URL_BYTES`, `MAX_METHOD_BYTES`, `MAX_REQUEST_HEADERS`, `MAX_RESPONSE_HEADERS`, `MAX_HEADER_NAME_BYTES`, `MAX_HEADER_VALUE_BYTES`, `MAX_HEADER_BYTES`, `MAX_STATUS_TEXT_BYTES`, `MAX_INTEGRITY_BYTES` | 8,000, 40, 64, 128, 128, 8,192, 65,536, 128, 512 | the fetcher session's `native/protocol/src/web.rs` as it stood on 22 November 2026 (`MAX_URL`, `MAX_METHOD` and the rest), adopted here by these names |
| `MAX_REQUEST_BODY_BYTES`, `MAX_RESPONSE_BUFFER_BYTES`, `FETCH_WINDOW_BYTES`, `MAX_NETWORK_BUFFER_BYTES`, `MAX_CHUNK_BYTES`, `MAX_DECOMPRESSED_RATIO` | 16,777,216, 8,388,608 *, 262,144, 4,194,304, 65,536, 100 * | the fetcher's `MAX_REQUEST_BODY`, `INITIAL_ROOM`, `MAX_ROOM`, `MAX_BODY_PIECE`; this document |
| `MAX_EVENT_TYPE_BYTES`, `MAX_EVENT_ID_BYTES`, `MAX_EVENT_DATA_BYTES`, `MAX_EVENT_STREAM_OPENS_PER_STEP`, `MAX_WEB_CLIENTS`, `MAX_JAR_BYTES`, `MAX_SUBPROTOCOL_BYTES` | 256, 1,024, 131,072, 2 *, 64 (`MAX_TABS`), 4,194,304, 128 | the fetcher's `web.rs`; this document |
| `MAX_REQUESTS_IN_FLIGHT`, `MAX_REQUESTS_QUEUED`, `MAX_REQUESTS_PER_STEP`, `MAX_REQUESTS_PER_SECOND`, `REQUEST_SECONDS`, `KEEPALIVE_SECONDS` | 8 *, 32 *, 8 *, 32 *, 30 for the head with no limit on a stream that keeps arriving, 30 | this document; in the fetcher (`native/fetcher/src/web/limits.rs`) the two times are `HEAD_TIMEOUT` and `KEEPALIVE_DEADLINE`, and a body that goes silent for `BODY_IDLE_TIMEOUT` (120 s) is ended |
| `MAX_EVENT_STREAMS`, `MAX_SOCKETS`, `MAX_SOCKET_OPENS_PER_STEP`, `MAX_SOCKET_OPENS_PER_MINUTE`, `MAX_WS_MESSAGE_BYTES`, `MAX_WS_BUFFERED_BYTES`, `MAX_WS_PROTOCOLS` | 4 *, 4 *, 2 *, 16 *, 1,048,576 *, 1,048,576 *, 8 | this document |

**Version 2: sound files and streams** (DEC-7649). Each starred value is a starting value, to be confirmed by measurement in work packages B3, B4 and B6 of TODO-7650 and changed only here. A bound that is an engine constant is used by that name.

| Name | Value | Source and note |
|---|---|---|
| `MAX_SOUND_FILE_BYTES` | 1,048,576 * | this document: nearly 9 minutes of 16 kilobits a second Opus, far more than any effect needs; the fetcher's body bound for a sound file (work package E1) |
| `MAX_SOUND_FILES`, `CHANNEL_SHARE_SOUND_FILES` | 16 *, 4 * | this document: names in one manifest's `sounds`, and sound files loaded at once in a container, of which the channel context holds a reserved share. **As built**, `MAX_SOUND_FILES` bounds the names in a manifest only, and the browser defines `CHANNEL_SHARE_SOUND_FILES` but enforces it nowhere |
| `MAX_SOUNDS_PER_FILE` | 32 * | this document: OBJECT records in one sound file, banks included |
| `SCRIPT_SOUND_HANDLES`, `CHANNEL_SHARE_SOUND_HANDLES` | handles 192 to 254 (63), 16 * | DEC-7649 choice (b): the receiver's handles reserved for loaded sounds, banks included, of which the channel context holds a reserved share. **As built**, the browser defines `CHANNEL_SHARE_SOUND_HANDLES` but enforces it nowhere |
| `SCRIPT_STREAM_HANDLE` | 255 | DEC-7649: the receiver's handle of a container's stream |
| `MAX_LOADED_SOUND_SECONDS` | 349 | the decoded length of every loaded sampled sound of a container together, derived in the browser's `native/protocol/src/script/sound.rs` as `MAX_HELD_SAMPLES` (16,777,216) / `HIGHEST_RATE_HZ` (48,000), one channel's whole share of held samples, and held by the decoder's `script_sound.rs`; it was a round 180. **DEC-7904 item 14:** held samples are to be sized from the machine's memory (REQ-5524's `MAX_TOTAL_HELD_SAMPLES` likewise, keeping the per-identity figure; gap M8) |
| `MAX_SOUND_SAMPLES` | 16,777,216 (one channel's whole share, `MAX_HELD_SAMPLES`; about 349 seconds at 48 kilohertz) | the browser's `native/protocol/src/audio.rs`: one sound's bound, applied by the loader too, asserted equal to `MAX_HELD_SAMPLES` (REQ-5524). **DEC-7904 item 14** dropped its two-minute length cap; the engine's `MOST_EVENT_SOUND_BLOCKS` is 65,535 (gap M8, filled 12 December 2026, DEC-7974 item 7) |
| `MAX_SOUND_LOADS_IN_FLIGHT`, `MAX_SOUND_LOADS_PER_SECOND` | 2 *, 4 * | this document |
| `MAX_STREAMS` | 1, until gap M8 | the engine's `OPUS_DECODERS` − 1, asserted where the decoder defines it: one of the receiver's two Opus decoders stays free for stored sounds. **DEC-7904 item 14** makes the decoders a figure in each port's `ReceiverLimits`, sized from its memory (a desktop holds dozens), and this bound follows it (gap M8) |
| `MAX_STREAM_SECONDS` | 14,400 * | this document: four hours, 720,000 blocks of the engine's 20-millisecond Opus frame (`OPUS_FRAME_SAMPLES` at `OPUS_RATE`) |
| `STREAM_BUFFER_BYTES` | 65,536 * | this document: the decoder's buffer of a stream's fetched bytes and the most credit it grants; about 32 seconds at 16 kilobits a second |
| `STREAM_LEAD_MS` | 400 | DEC-7934 choice 2: the lead a playing stream holds on average, equal to the mixer's `STREAM_TARGET_MS` (the engine's `neoteletext-audio-mix`), the buffer the mixer trims a live sound's playing rate to hold. The equality MUST be asserted where the sound helper links both, so that a change to the mixer's target fails the build until this value follows it. A lead held higher on average is played away faster than the stream's rate until it comes down to the target, and the stream is heard early by the difference (TODO-7928, measured at 70 milliseconds with a lead of 400 to 600) |
| `STREAM_LEAD_MIN_MS`, `STREAM_LEAD_MAX_MS` | 350, 450 | DEC-7934 choice 2, derived and not chosen: `STREAM_LEAD_MS` less and plus half of one push of `STREAM_PUSH_BLOCKS` (100 milliseconds), so that a push made when the lead falls to the least brings it to the most and the lead's average is `STREAM_LEAD_MS`. Version 2 had 400 and 600, above the mixer's target. The most MUST stay below the receiver's live ring, `LIVE_RING_BLOCKS` (32) blocks of 20 milliseconds, 640 milliseconds, asserted where the decoder defines it |
| `STREAM_RING_BLOCKS` | `LIVE_RING_BLOCKS` (32) | the engine: the ring a live sound keeps, fixed by the receiver for every live sound, not chosen by the sender |
| `STREAM_PUSH_BLOCKS` | 5 * | this document: the blocks the stream feeder pushes at a time, 100 milliseconds; ten wakes a second. One block at a time would hold the lead within 10 milliseconds of `STREAM_LEAD_MS` at 50 wakes a second, and is the remedy if a stream is heard to warble (DEC-7934 choice 2) |
| `STREAM_REPORT_TICKS` | 6 * | this document: a `timeupdate` every 100 milliseconds while playing |
| `MAX_STREAM_REQUESTS_PER_SECOND` | 4 * | this document |
| `MAX_STREAM_DISCARD_BYTES` | 8,388,608 * | this document: the most the fetcher reads and discards to reach a place when a server ignores `Range` (section 12.8) |
| `MAX_SOUND_REPORTS` | 12 | this document: cues, ends, loads and stream states in one STEP (section 11.2), raised from version 1's 8 |

**DEC-8300 items 5 to 7: playback rate, the equaliser, band levels and stream peaks** (DEC-8301). Each is an engine or browser constant used by that name, published on the audio limits card (3.5.15).

| Name | Value | Source and note |
|---|---|---|
| `MIN_STREAM_RATE`, `MAX_STREAM_RATE`, `STREAM_RATE_UNIT` | 50, 200, 100 | DEC-8300 item 5: a stream's playback rate in hundredths, 0.5 to 2.0, the engine's time stretcher's own bounds (`neoteletext-audio-mix`, `STRETCH_RATE_LEAST`, `STRETCH_RATE_MOST`, `STRETCH_RATE_UNIT`), asserted equal where the browser's protocol defines these names. Two times is what podcast players offer at most, and half what they offer at least; beyond them a waveform-similarity stretch is heard to smear |
| `EQUALISER_BANDS`, `EQUALISER_MOST_DECIBELS` | 10, 12 | DEC-8300 item 6: the ISO 266 octave bands from 31.5 hertz to 16 kilohertz, each from −12 to +12 decibels; the engine's `graphicequaliser` interface (`graphicequaliser.md` GEQ-3) |
| `SPECTRUM_BANDS` | 10 | DEC-8300 item 7: the band levels of `"bands"`, at the equaliser's centres; the engine mixer's band meter, asserted equal to `EQUALISER_BANDS` where both are linked |
| `MAX_STREAM_PEAKS` | 4,096 | DEC-8301 item 4: the most values one `peaks` call answers, the component library's own bound on a waveform's peaks (REQ-8287) |
| `STREAM_PEAK_MS` | 40 | DEC-8301 item 4: the span one peak covers, two of the engine's 20-millisecond Opus frames (`OPUS_FRAME_SAMPLES` at `OPUS_RATE`); a span of 40 milliseconds draws a three-minute track in 4,500 peaks, about the 4,096 a waveform draws |
| `STREAM_PEAK_SPANS` | 16,384 | DEC-8301 item 4: the most peaks the prelude keeps for one stream, 16,384 values in the script's own memory; a stream longer than 10 minutes 55 seconds takes the least whole number of 20-millisecond frames a span that keeps it within them |
| `STREAM_PEAKS_PER_REPORT` | 512 | DEC-8301 item 4: the most spans one event 26 carries (20 seconds at 40 milliseconds a span, more than a stream's lead at the highest rate decodes in a report's 100 milliseconds); the rest follow in the next report |

---

## 11. Processes and messages

### 11.1 The processes

Scripts run in a confined process of their own, the same on every platform (DEC-7266). A prepared parent (a zygote) is not built; it remains possible later behind the same interface.

- **The program** is `neoteletext-script-host`: it links the library `neoteletext-script` (the container, the host, the encoders, the prelude, the messages) and nothing of the decoder, the renderers' drawing code, the network or the interface. Through the library it links wasmtime's runtime and the module's machine code (`neoteletext-script-code`: the module compiled by Cranelift when the browser is built, held in the program's own code section and used there in place), and no compiler: the browser's gate fails if Cranelift's or Winch's code generator is in a shipped program's tree (DEC-7699 items 1 and 4). The prelude is compiled when the browser is built too (DEC-7699 item 8, TODO-7704): its QuickJS bytecode is committed beside the module and held equal to a fresh compilation by a test, every context starts from it, and it is the only bytecode QuickJS's unchecked reader is ever given. The encoders need the engine's text encoder, the renderers' `Validator`s and limits, and the picture converter; they do not need a renderer that draws.
- **Its role** is a new `Role::Script` in the browser's `confine` crate, with exactly the decoder's confinement on each platform (its pipes only: no network, no files, no process creation, the same system-call filter), kept as a role of its own so that the two can diverge only by a recorded decision. The process asks for no executable memory, since the module's code is the program's own. That the role also refuses it is DEC-7699's: on Windows Arbitrary Code Guard from the process's creation, which every helper has; on macOS the hardened runtime with no entitlement; on Linux rules of the system-call filter not yet built (TODO-7703).
- **Who starts it.** The broker, at the trusted core's request, as it starts every helper: one for each (tab, channel) that has a script, when the decoder reports that a script is to run. It is ended when its tab leaves the channel, and when it can no longer answer: when it owes an answer and has said nothing for `STEP_HUNG_AFTER`, or `START_HUNG_AFTER` from an opening, or is `MAX_STEPS_UNANSWERED` steps behind (section 3.2 rule 5). A step not answered within `STEP_DEADLINE` is gone on without, and ends nothing (DEC-7450 item 2).
- **Its pipes** are its standard input and output, to the trusted core, as every helper's. **The trusted core relays** between it and the decoder, and between it and the channel's fetcher, by the frame's kind and length alone: it never reads a payload of these messages, as it never reads a page's bytes. The core adds the tab number on the fetcher's side, as it does today, and it relays the network kinds only for a context the decoder reported with `network: true` and only while `ChannelPolicy::network_allowed()` holds.
- **One interface.** In the library the split is one trait:

```rust
/// What runs a (tab, channel)'s scripts. The browser's implementation speaks the
/// messages of 11.2 to a script-host process; the runner's calls the library in
/// its own process. Nothing else differs between them.
pub trait ScriptLink {
    fn open(&mut self, context: ContextOpen, source: &[u8]) -> Result<(), LinkError>;
    fn step(&mut self, step: Step) -> Result<Batch, LinkError>;
    fn close(&mut self, context: ContextId);
    fn network(&mut self, event: FromFetcher) ;      // an answer for the script
    fn take_requests(&mut self) -> Vec<ToFetcher>;   // what the script asked of the network
}
```

### 11.2 Script host and decoder

Framing is the browser's own (`native/protocol/src/framing.rs`): a kind byte, a big-endian u32 length, at most `MAX_PAYLOAD` (256 KiB) of payload, parsed strictly, each side accepting only its own kinds. Integers are big-endian; a string or byte field is a u32 length then the bytes; a list is a u16 count then the items; every count and length has the bound named. A frame that breaks a bound, has bytes left over, or names an unknown kind ends the link: the decoder treats the script as stopped. Each message below has an encoder, a decoder and a fuzz target in `native/protocol/src/script.rs` and `native/fuzz`.

**Decoder to script host**

| Kind | Fields |
|---|---|
| HELLO | `link_version: u16` |
| CONTEXT_OPEN | `context: u8` (1 channel, 2 page); `api: u16`; `renderer: u8`; `level: u8`; `page: u16`; `subcode: u16`; `flags: u8` (pointer press, pointer move, wheel, text, network, from disk); `tick_divisor: u8`; `language` ≤ 16; `channel_url`, `page_url`, `script_url` each ≤ `MAX_URL_BYTES`; `channel_title` ≤ 64; `seed: [u8; 32]`; `epoch_seconds: u64`; `zone_minutes: i16`; `keys`: ≤ `MAX_KEY_ASKS` names; `sounds`: ≤ 255 handles; `source_bytes: u32` ≤ `MAX_SCRIPT_BYTES` |
| SOURCE | `context`; `offset: u32`; `bytes` ≤ 131,072. The context starts when `offset + length = source_bytes` |
| STEP | `sequence: u32`; `tick: u64`; `missed: u16`; `flags: u8` (a tick, pausing, resumed, closing); `events`: ≤ `MAX_EVENTS_PER_TICK + MAX_KEYS_DOWN`, each a kind of 10.3 numbered 1 to 21 with its four ints and a payload ≤ 4,096; `painted`: ≤ 1,024 handles (`MAX_STEP_PAINTED`, 32 before DEC-8353 and DEC-8356); `cycle_ended`: ≤ `MAX_CYCLE_ENDS` handles (16,384, the protocol's bound, asserted equal to the largest of the renderers' figures: the NAPLPS renderer's `MOST_HELD_OBJECTS`, above ReGIS's `MOST_DRAWINGS` (12,157) and teletext's sprites and controls (329), so that every thing whose `once` cycle can end in one tick is reported in it; four bytes each, `STEP_CYCLE_END_BYTES`, 65,536 (48,628 at 12,157 before the NAPLPS renderer's DEC-8363), which the protocol asserts fits one message with the step's other parts; DEC-8020); `sound`: ≤ `MAX_SOUND_REPORTS` reports (version 1: ≤ 8), each a cue or an end of a channel, in version 3 a refusal or a degradation of event 25, and, in version 2, a load's result (`Loaded`: load id, result, and for a load its sounds as event 23 carries them, at most `MAX_SOUNDS_PER_FILE`; for a bound, the bound's name ≤ 64 bytes) or a stream's state (`StreamState`: stream id, state, position, duration, buffered, and the label ≤ `MAX_LABEL_BYTES` with the first report only); `audio_values` (version 3): the context's watched values, signed 32-bit integers in the order of its watch list, its metered ones ≤ `MAX_WATCHED` and its tracked ones bounded by the list the context sent, sent whenever one changed; `faults`: ≤ 8 (`MAX_STEP_FAULTS`) |
| CONTEXT_CLOSE | `context` |
| SHUTDOWN | none |

**Script host to decoder**

| Kind | Fields |
|---|---|
| READY | `link_version: u16`; `api_max: u16` |
| BATCH | `sequence: u32`; then sections, each a tag byte, a u32 length and a body, each at most once and in this order; the whole at most `MAX_BATCH_BYTES`, so a batch is always one frame: |
| section VERDICTS | one byte for each event of the STEP: bit 0 default cancelled, bit 1 handled by a listener |
| section TELETEXT_ROWS | ≤ 23 of (`row: u8` 1 to 23, 40 seven-bit codes) |
| section TELETEXT_ENHANCEMENT | the open page's local enhancement data, whole: ≤ `LOCAL_TRIPLETS` triplets of (address, mode, data), which the decoder checks and orders |
| section TELETEXT_SETTINGS | default screen colour, default row colour, substitution flag, and ≤ 16 of (entry 16 to 31, 12-bit colour) |
| section TELETEXT_OBJECTS | ≤ `MAX_TELETEXT_OBJECTS` (512: the 16 sub-pages of the Object page the decoder writes, each of the 32 Passive objects its pointer packets can point to, EN 300 706 clause 10.5.1.1 and Table 28) of (object number, ≤ `OBJECT_BODY_TRIPLETS` triplets): the Passive objects sprites' frames are. Sprites share frames by object number, so 127 sprites of 255 frames need not hold more objects than the page has. *Amended on 13 December 2026 for DEC-8009:* the bound was `MAX_SPRITES × MAX_OBJECT_FRAMES`, 32 × 16, which was the same 512 |
| section SPRITES | ≤ `MAX_SPRITES`, each the fields of the engine's `SPRITES` record for one sprite (number, flags, layer, order, column, row, width, height, 1 to `MAX_OBJECT_FRAMES` object numbers, the page's sprites together at most `MAX_POOLED_FRAMES`, 4,083), with no page or sub-code field |
| section ANIMATE | operations of (code 5, 6, 7 or 15 to 19, target kind and number, operands), with no page or sub-code field, as many as the batch's `MAX_BATCH_BYTES` holds, each charged its bytes (section 3.9, "How many operations"). *Amended on 13 December 2026 for DEC-8009 item 1:* at most `MAX_ANIMATE_OPERATIONS` (64) |
| section REGIS | ≤ `MAX_BATCH_BYTES` of ReGIS text to append to the open page's one stream |
| section NAPLPS | `new_generation: bool`, then ≤ `MAX_BATCH_BYTES` of NAPLPS bytes to append |
| section NAPLPS_OBJECTS | `one: bool` (true sends the record with `MERGE`: the objects replace or join the page's, every other object kept), a title ≤ 255, and objects, each the per-object fields of the engine's `NAPLPS_OBJECTS` record, as many as the renderer's `MAX_OBJECT_STATE_BYTES` holds (AN ANIM-11). *Amended on 13 December 2026 for DEC-8009:* a title ≤ 64 and ≤ `MAX_OBJECTS` (64) objects |
| section SOUND | ≤ `SOUND_COMMAND_BUDGET` of: play (channel, sound, gain, flags, fade, duck), stop (channel, fade), gain (channel, gain, fade), local start (local id u16, channel, code, variant, gain, fade, duck, option, split, setup entries of operation 32 encoded by the decoder ≤ `MOST_BLOCK_BYTES`), MIDI (local id, status, data 1, data 2; statuses `0xAn` and `0xDn` included, DEC-7904 item 8; *amended on 6 December 2026 by DEC-7960 item 1:* also `0xF8`, `0xFA`, `0xFB` and `0xFC` with both data bytes 0, as operation 33 takes them, and never to local id 0), system exclusive (local id, the bytes after its `0xF0`, 1 to the family's `MOST_MESSAGE_BYTES`, counted in bytes against the section's byte bound, DEC-7904 item 13), local stop (local id, fade), clear (local id: drop what it has scheduled), watch list (target, number and RULE-44 value, its metered entries ≤ `MAX_WATCHED`) (version 3). **Every entry but the watch list carries `at`** (u16, tenths of a millisecond after the step's audio time, 0 to `SCHEDULE_HORIZON_MS` × 10; DEC-7904, gap M2). **Version 2:** play gains its flags (u8: loop 1, after-current 2); load (load id u16, name ≤ 69 bytes, a sound-file name of section 12.2); release (load id); stream open (stream id u8, channel u8, from u32 milliseconds, gain u8, flags u8, name ≤ 69 bytes); stream control (stream id u8, operation u8 as operation 39 numbers them, value u32). The decoder refuses, and ends the link for, a load of a name the context's manifest does not declare, a stream open from a context whose manifest lacks `stream: true`, and an id it did not give this context. A local id that it gave this context and that has since ended is not a fault: the entry is dropped silently (DEC-7894 item 3) |
| section WATCH | the painted watch list (≤ `MAX_WATCHED_PAINTINGS`, 1,024; 32 before DEC-8353) and the wheel things (≤ `MAX_WHEEL_THINGS`, 1,000): each sent whole when it changed. *Amended on 16 December 2026 (limits audit R-4, DEC-8338):* its tracked drawings (≤ 64, `MAX_TRACKED_DRAWINGS`), whose bounds each step reported, are withdrawn, and a section naming them is refused: no script host asked for them (a ReGIS drawing's bounds are the host's own, section 6.13), and a host that had been subverted could make the decoder walk the whole page for each of them every step, measured at 2.0 seconds a step for 64 (a release build of the ReGIS renderer on foundintelquiet4060) with no meter on it |
| section LABELS | ≤ `MAX_SPRITES + MAX_CONTROLS` (329) of (handle, label ≤ 64) for things whose record carries no label (teletext sprites and controls), so that every one of them can be labelled. *Amended on 13 December 2026 for DEC-8009:* ≤ 128 |
| section TITLE | ≤ `MAX_TITLE_BYTES`, 255 bytes |
| section NAVIGATE | target ≤ `MAX_URL_BYTES` |
| section LOG | ≤ `MAX_LOG_LINES` (64) lines of ≤ `MAX_LOG_CHARS` (400) characters, each with a level and a context; the trusted core cuts each to the channel log's `MAX_CHANNEL_LOG` (200 bytes) with its label (section 3.8) |
| section STATE | for each context: running or stopped with a reason code; `failures: u16`; and `next_due: u64`, the tick of the earliest timer, so that the decoder wakes for it and never polls |
| FAILED | `context`; `reason: u8` (time, memory, stack, trap, failures, link, viewer); `text` ≤ 400. Time is an entry that ran past `RUNAWAY_TIME_LIMIT` (section 3.2 rule 4), or the watchdog's, for one still running `WATCHDOG_GRACE` after it; scripts over their share are slowed, which is not a FAILED (section 3.2 rule 3) |

**A script's output never takes the channel's stream path** (the security review's finding, TODO-7267 item 6). The batch holds only the typed drawing commands above, for the page and sub-page that are open and for nothing else: no section names a page, and none can carry an arbitrary record or packet. The decoder builds the packets and records itself (FRAME 27 begin and end around the step, the rows, X/26, X/28, the object page, SPRITES 24, ANIMATE 23, REGIS 40, NAPLPS 38, NAPLPS_OBJECTS 39, CONTROL 3, LOCAL_MIDI 28) and gives them to the engine as the open page's. A script process that has been subverted therefore cannot send a SCRIPT_REF, REDIRECT, LINKS, RULES, INDEX, SUBPAGES, DENIED, LOG or state record, cannot write a row 0 or 24, and cannot touch another page of the channel's store. The ReGIS and NAPLPS sections are still that renderer's language, which the decoder's renderers read as they read a channel's (bounded, fuzzed), so a subverted script process gains nothing a hostile server lacks. As a second line the decoder SHOULD hold both sections to the host encoder's subset before feeding them, with a small validator of its own that is fuzzed: for ReGIS, no macrograph definition outside the forms the host writes, no screen, load or report command, and `D` operations only in the shapes of section 6; for NAPLPS, only the opcodes of section 7.3 and 7.4 and the designations the host uses (work package D1). The decoder holds the rates of 10.5 and the bounds of 10.6 again, as the authority.

The decoder, for its part: reads manifests (it is the process that parses outside input); reports each context's claims to the trusted core in its existing key-ask message, extended to say that a script holds them and whether it has the network; makes STEPs on its own presentation clock and for input between ticks; turns a BATCH into the open page's packets and records and applies them inside one frame; tells the trusted core each event's verdict so that defaults are taken or not; and maps what the pointer hit to the host's handle (a ReGIS drawing's handle is its number; sprites, controls and actors by the numbers the host's records gave them).

**Sound, version 2.** The decoder is the authority on sound. For a load it validates the sound file whole, rewrites it into the scripts' handles and pushes it into its receiver (section 12.8); it keeps, for each context, its loads and their handles, a generation counter of its own for each handle, and the decoded seconds loaded, and it frees a load's handles on release and at the context's end. For a stream it runs the stream feeder of section 12.8 and reports the stream's state in STEP. It counts the rates of section 10.5 again, as the authority, and ends the link of a script host that exceeds them. A sound file's or a stream file's bytes never reach the script host: only the results of event 23 and the states of event 24 do.

**Sound, version 3** (section 3.5). The decoder gives each device a script starts a local id of its own, 16 bits and unique in the container (DEC-7894 item 2), and keeps for it its channel, its kind, its generation on the channel and a tracker of every message it sends it (RULE-30). It ends the link for a message to a local id it never gave this context; a message to one it gave and that has since ended (stopped by another rule's play on its channel, or by the render budget's ladder) is dropped silently (DEC-7894 item 3), because the script cannot know of the end before its next call. It forwards each entry's `at` to the sound helper unchanged, which anchors the step's entries to the step's audio time and places each at its offset (gap M2); a clear entry and a stop drop the device's scheduled messages there. When the scripts stop for good it stops their channels and forgets their watch lists (DEC-7894 item 15). It encodes nothing from the script's bytes without reading them: a setup block, a patch and a system exclusive message are read by the family's own interface check (`interface::accepts`, the patch check of MIDI-63) before any is sent on, as the script host already did, and the receiver reads them again as it reads every block. It merges the context's watch list with the rule table's into the page's one list for the sound helper (RULE-33), refusing a list whose metered entries with the rule table's would pass `MAX_WATCHED` (tracked entries are the decoder's own record and are not counted, DEC-7904 item 14), and sends the values in each STEP. It reports to the context, as event 25, a start the instrument process refused, the sound helper's dropped scheduled messages, the trusted core's fault 10, and each step of the render budget's ladder at this view (DEC-7888), each for the context's own channels.

### 11.3 Scripts and the web client

The messages are the fetcher session's own (`native/protocol/src/web.rs`, `ToWebClient` and `FromWebClient`, as they stood uncommitted on the browser's branch `reqresp-fetcher` on 22 November 2026), adopted here by their names with the changes marked **(change)**, which work package W1 makes. The framing is the browser's. The trusted core relays them between the script host and the partition's web-client process, adding the tab number on the web client's side.

**What the process knows and from whom.** The web-client process is started for one partition and is told it once, by the trusted core, at its start: the channel identity, the window jar, and the saved cookie jar (`JarKept`). **(change)** `Start` no longer carries a jar and a channel for the process to select by: it carries the partition's token, a 16-byte value the trusted core gave the process at its start and adds to each relayed `Start` itself, and **a `Start` whose token is not the process's own ends the process at once**, as a fetcher's wrong tab does today. A script host never sees the token. `ForgetJar` forgets the process's one jar. The process is confined as a fetcher is (`Role::Network`).

Every field is hostile input to the web client, which checks each against its bound and against `ChannelPolicy` before acting; the script host checks everything arriving as hostile too.

**To the web client**

| Message | Fields |
|---|---|
| `Start` | `id: u32`, unique for the container's life; `context` (channel or page); `kind` (fetch, event stream, socket); `method` ≤ `MAX_METHOD_BYTES`, an RFC 9110 token, never `CONNECT`, `TRACE` or `TRACK`; `url` ≤ `MAX_URL_BYTES`, as the host's parser serialised it, `http:` or `https:`, or `ws:` or `wss:` for a socket; `referrer` (none, the client's default, or an address); `referrer_policy`; `mode` (same-origin, cors); `credentials` (omit, same-origin, include); `cache` (the six modes); `redirect` (follow, error, manual); `integrity` ≤ `MAX_INTEGRITY_BYTES`; `keepalive`; `headers`: ≤ `MAX_REQUEST_HEADERS` of (name ≤ `MAX_HEADER_NAME_BYTES`, value ≤ `MAX_HEADER_VALUE_BYTES`), ≤ `MAX_HEADER_BYTES` in all, forbidden request-header names removed by the prelude and removed again by the web client; `body` (none, bytes of a stated length ≤ `MAX_REQUEST_BODY_BYTES`, or a stream, which version 1's host never sends: D7); for a socket, `protocols`: ≤ `MAX_WS_PROTOCOLS` tokens of ≤ `MAX_SUBPROTOCOL_BYTES`; for an event stream, the last event identifier ≤ `MAX_EVENT_ID_BYTES` |
| `RequestBody` | `id`; bytes ≤ `MAX_CHUNK_BYTES` |
| `RequestBodyEnd` | `id` |
| `Abort` | `id` |
| `More` | `id`; `bytes: u32`: the script consumed this much; the room never exceeds `MAX_NETWORK_BUFFER_BYTES` |
| `SocketSend` | `id`; binary or text; last; bytes ≤ `MAX_CHUNK_BYTES`; a whole message ≤ `MAX_WS_MESSAGE_BYTES` |
| `SocketClose` | `id`; `code: u16`; `reason` ≤ 123 bytes |
| `TabCloses` | the tab: cancel everything of it but keepalive requests. **(change)** also `ContextCloses { context }`, for a page context that ends while its tab stays |

**From the web client**

| Message | Fields |
|---|---|
| `Head` | `id`; `status: u16`; response type (basic, cors, opaque-redirect); `redirected`; `url` ≤ `MAX_URL_BYTES`, the final address; `status_text` ≤ `MAX_STATUS_TEXT_BYTES`; `headers`: ≤ `MAX_RESPONSE_HEADERS`, ≤ `MAX_HEADER_BYTES`, already filtered: for a cors response only the CORS-safelisted names and those the server exposed; never `Set-Cookie` |
| `Body` | `id`; bytes ≤ `MAX_CHUNK_BYTES`, sent only within the room the script has given (`FETCH_WINDOW_BYTES` at first) |
| `End` | `id` |
| `Failed` | `id`; `kind` (network, aborted, timed out) and a `reason` code for the developer log, which the host never gives the script |
| `Opened` | `id`: an event stream or a socket is open; a socket's `protocol` ≤ `MAX_SUBPROTOCOL_BYTES` |
| `Event` | `id`; `type` ≤ `MAX_EVENT_TYPE_BYTES`; `last_event_id` ≤ `MAX_EVENT_ID_BYTES`; `data` ≤ `MAX_EVENT_DATA_BYTES` |
| `Retrying` | `id`: the event stream was lost and is being reconnected (the object's `error` event with `readyState` connecting) |
| `SocketMessage` | `id`; binary or text; last; bytes ≤ `MAX_CHUNK_BYTES` |
| `SocketClosed` | `id`; `code`; clean; `reason` ≤ 123 |
| **(change)** `Sent` | `id`; `bytes: u32`: request body or socket bytes written, for `bufferedAmount` and upload flow |
| `Jar` | to the trusted core only, never relayed to a script host: the partition's jar as it changed, ≤ `MAX_JAR_BYTES` |

**A web answer wakes the page's scripts.** *Amended on 6 December 2026 by DEC-7939:* the script host keeps each answer the trusted core relays to it for its next step, and only the decoder asks for steps (section 3.2), so each time the trusted core writes an answer of the partition's web client to a channel's script host it then sends that channel's decoder the order `ScriptOrder::NetworkAnswered`, form 12 of the decoder's script orders (`protocol::decoder::script`), which has no fields. On it the decoder, while either of the channel's contexts is open, owes a step and asks one at the next tick it may, as it does for any report it owes: at most one step a tick, and only within the link's own bounds (room in the link, and no more than `MAX_UNANSWERED` steps unanswered). The answer and the order's step travel down the same pipe to the script host, the answer first, so the step finds it. A page's `fetch`, event stream or socket therefore settles within a tick of its answer, without a key press or a timer of the page's own, and the decoder still never polls: a step is owed only when there is an answer to deliver. The decoder reads no answer; the trusted core relays them unread, as before. State: built in the browser (the integration branch at 50771b6d; first on branch `hackaday-fixes`, 1105fe68); DEC-7939 is decided under DEC-7854 (TODO-7948).

The web client holds the authoritative rates of 10.5 and D8 for each container (requests and event-stream and socket opens for each step and second, counted whether or not they are aborted; `MAX_REQUESTS_IN_FLIGHT` at a time). A page's own files and a channel's scripts are fetched as today's page files are, by the trusted core's typed requests (section 12.5), not by these messages.

### 11.4 Fuzz targets the build must have

The security review's list (its analysis, section 6), each attached to the work package that creates what it tests, with two this document adds. Each replays its corpus first and runs in the full gate; the gates check that each exists.

| # | Target | Tests | Work package |
|---|---|---|---|
| 1 | `script_host_ops` | Every host operation with arbitrary ints and payloads, interleaved with steps and input; no panic, host state within `MAX_HOST_STATE_BYTES`, a batch within `MAX_BATCH_BYTES` | F2, extended by T1 to N2 and U1 |
| 2 | `script_imports` | Each import (the module `nt`'s `call` and `check`, `clock_time_get`, `fd_write`, the `fd_*` stubs) with arbitrary pointers and lengths over an arbitrary memory image; bounded time and memory, a trap and never a panic | F2 |
| 3 | `script_js` | Arbitrary JavaScript run under the limits; stopped within each limit's margin, process memory bounded | F2 |
| 4 | `script_manifest` | The manifest reader | F4 |
| 5 | `script_link_to_host`, `script_link_to_decoder` | The message readers of 11.2 | F1 |
| 6 | `script_batch_apply` | An arbitrary BATCH applied by the decoder; only the open page and sub-page change, no channel record is produced, rows 0 and 24 untouched | F4 |
| 7 | `regis_batch_subset`, `naplps_batch_subset` | The decoder's subset validators | D1 |
| 8 | `web_to_client`, `web_from_client` | The messages of 11.3, both ways | F1 |
| 9 | `channel_policy_relation` | `ChannelPolicy::relation` against an oracle that decodes as servers do; nothing outside the folder is `InChannel` | W1 |
| 10 | `cookie_set_cookie` | `Set-Cookie` and the jar's invariants (prefixes, public suffixes, limits, SameSite) | W1 |
| 11 | `cookie_jar_kept` | The jar bytes the trusted core hands back | W1 |
| 12 | `cors_response` | `Access-Control-*` headers, preflight, response filtering | W1 |
| 13 | `integrity_metadata` | The integrity parser | W1 |
| 14 | `content_coding` | gzip, deflate and brotli with bounded room | W1 |
| 15 | `sse_stream` | The event-stream parser | W1 |
| 16 | `websocket_frames` | WebSocket framing | W1 |
| 17 | `web_client_hostile_server` | Arbitrary HTTP/1.1 and HTTP/2 answers, end to end | W1 |
| 18 | `channel_file_scripts` | The `scripts` member, the TTI `JS` line, the `SCRIPT_REF` record | C1 |
| 19 | `bitmap_present` | An arbitrary sixel bitmap and previous frame through the converter | T3 |
| 20 | `script_url_resolve` | The host's URL operation (40) | W2 |
| 21 | `referrer_policy` | The referrer computation | W1 |
| 22 | (withdrawn in version 3: there are no painter programs; targets 31 and 32 test the documents that replace them) | | |
| 23 | `ui_options` | Arbitrary bytes to the component options reader | U1 |
| 24 | `sound_file_load` | An arbitrary sound file through the decoder's loader and its rewrite: nothing reaches the receiver unless the whole file is valid, every handle pushed is in `SCRIPT_SOUND_HANDLES`, every banks tag names only the file's own banks, and the bounds hold (version 2) | B3 of TODO-7650 |
| 25 | `stream_feed` | An arbitrary stream file, cut into arbitrary pieces and interleaved with plays, pauses, seeks, stops and requests superseded by a seek, through the stream feeder: only handle `SCRIPT_STREAM_HANDLE` is written, the lead and the buffer stay within their bounds (version 2) | B3 of TODO-7650 |
| 26 | `sound_messages_to_fetcher`, `sound_messages_from_fetcher` | The messages of section 12.5 for sound files and streams, both ways (version 2) | B1 of TODO-7650 |
| 27 | `stream_ranged_response` | Arbitrary answers to a ranged request (status, `Content-Range`, `Content-Length`, body) in the fetcher: only a `206` starting at the place asked, or a `200` read and discarded within `MAX_STREAM_DISCARD_BYTES`, is passed on (version 2) | B4 of TODO-7650 |
| 28 | `script_raw_escape` | Arbitrary raw fragments, a selector choosing ReGIS (drawing contents, a macrograph body or the base) or NAPLPS (a paint, a macro or a definition), through the host: an accepted fragment leaves the drawing well-framed, as the renderer's own reader reads the whole result back, and a refused one changes nothing (REQ-7711) | TODO-7712 |
| 29 | `script_sound_operations` | Arbitrary calls of operations 22 to 28 and 30 to 35 with arbitrary ints, `at` values and payloads (every form of operation 23, every setup entry of operation 32, operation 33's triples, pressure statuses), interleaved with starts, stops and clears: nothing is sent that the family's `interface::accepts` or patch check refuses, no setup block passes `MOST_BLOCK_BYTES`, no message passes its family's `MOST_MESSAGE_BYTES`, no `at` passes the horizon, no message names a local id the context never held, pack and unpack round-trip, and a refused call changes nothing (version 3) | TODO-7831, TODO-7907 |
| 30 | `batch_sound_section` | Arbitrary bytes of the batch's section SOUND to the decoder's reader, `at` and clear entries included, with arbitrary watch lists merged with a rule table's: no fault, nothing past `SOUND_COMMAND_BUDGET`, no metered list past `MAX_WATCHED`, a link ended for a foreign local id and an entry to an ended one dropped silently, and every section the decoder's check passes is one the trusted core accepts (version 3) | TODO-7831, TODO-7907 |
| 31 | `script_regis_contents` | Arbitrary strict-JSON contents, screen commands, macrograph bodies and `regis` template texts with arbitrary interpolated values, mixed with raw fragments, through the host's reader, encoder and `regis::Reader`: an accepted call's output is read back whole by the renderer's own reader with the position and state the host tracked; every bound of `RegisLimits` holds; a refused call changes nothing in the host's tables; nothing written ends the device control string. With target 32 it replaces target 22 and extends target 28 | TODO-7734 (version 3) |
| 32 | `script_naplps_stream` | Arbitrary NAPLPS documents as strict JSON (instruction lists, macro, character and texture definitions, objects, regions, ANIMATE operations) and raw fragments, interleaved, through operations 300 to 319: nothing panics; every accepted operation's bytes, read back whole by the renderer's own reader from the power-up state, leave the host's tracked state (DOMAIN's lengths, colour mode, drawing point, defined ids) equal to the reader's; every macro body is whole instructions and every call is at its body's DOMAIN lengths (section 7.2); a refused operation changes nothing; host state stays within `MAX_HOST_STATE_BYTES` and `MAX_ALL_MACRO_BYTES`, `MAX_OBJECT_STATE_BYTES` and `MAX_PDI_BYTES` | TODO-7734 (version 3) |
| 33 | `script_teletext_enhancement` | Arbitrary triplet programs, object definitions, sprite records and settings as JSON documents through the host's reader and encoders: a refused document changes nothing; an accepted one's X/26 and X/28/0, read back by the engine's own decoder, equal the document; the nesting of EN 300 706 clauses 13.3 to 13.5 holds in every object; no Origin Modifier is left without its invocation; the count never passes `LOCAL_TRIPLETS` | TODO-7734 (version 3) |
| 34 | `script_animation` | Arbitrary ANIMATE operations, `move`s and host-run animations (keyframes, timings, cancels) for each renderer, interleaved with steps, removals and redefinitions: one writer a property, every value a pure function of the tick, a cancelled or replaced animation reported once with `completed` false, nothing sent for a thing removed, and the operations within the record's ranges (AN ANIM-6, ANIM-14) | TODO-7736 (version 3) |
| 35 | `script_triplet_count` | After any sequence of teletext edits (puts, encoder runs, programs, controls, objects, bitmap presents), the incremental count of local triplets equals the full re-encoding's (G0, section 5.3) | TODO-7705 |
| 36 | `script_cells_program` | Random cell programs on random planes: no panic; a refused program leaves the plane and the triplet count unchanged; an accepted one leaves the same plane as a reference model running the sub-operations one by one; no row 0 or 24 and no owned cell changed (G1, section 5.9) | TODO-7705 |
| 37 | `script_mosaic_surface` | Random surfaces, surface programs, presents and removals, with `put`, `codes`, `clear` and the bitmap's rows tried over them: a program is accepted exactly when every coordinate is inside, and a refused one changes no pixel; the pixels are kept by a reference line, rectangle and bit image, and the codes presented equal a reference encoder of EN 300 706 clause 15.6.1 and Table 47, with each attribute cell its attribute; no cell outside the rectangle and its attribute cells changes, a refused write changes nothing, and a removed or forged handle is refused (G2, section 5.10) | TODO-7705 |
| 38 | `script_text_tools` | Random UTF-8, UTF-16 and options through operations 400 to 402: offsets lie on code-unit boundaries and cover the text in order; each line measures at most the width unless it is a single unbreakable character; `runs` gives triples that cover the text in order on code-unit boundaries, with no empty run and no two neighbours of one set, each set the Table 32 value of one of the engine's languages; a refused call leaves the budget report unchanged (G3, section 3.10) | TODO-7705 |
| 39 | `stream_rate_and_peaks` | DEC-8300 items 5 and 7: arbitrary operation 39 rate values and arbitrary decoded sample runs through the decoder's stream sink with the engine's time stretcher at arbitrary rates, and arbitrary event 26 payloads to the script host's peaks table: a rate outside `MIN_STREAM_RATE` to `MAX_STREAM_RATE` is refused; no fault; the stretched output stays within the lead's bound; the host holds at most `STREAM_PEAK_SPANS` peaks a stream and answers `peaks` within its bounds | 2.4 |
| 40 | `watch_list_bands` | DEC-8300 item 7: arbitrary watch lists with `"bands"` slots mixed with a rule table's, through the trusted core's merge and the sound helper's reader: at most `MAX_WATCHED` metered slots, a bands slot answered with exactly `SPECTRUM_BANDS` values | 2.4 |

---

## 12. The channel file, page files and their scripts

### 12.1 The channel file is `channel.ttx`

The channel file of DEC-7254 is the channel's existing entry file, `channel.ttx` (the engine's REQ-508 and REQ-513; DEC-594 item 7), which every channel is already opened by: least machinery, one file, one strict reader (`Descriptor::parse_channel`). It gains one member. A channel without the file, or without the member, has no scripts. A live channel (one whose file has the member `push`) runs no script: its `scripts` member is ignored and the fact logged, so that the push system's report gate and rule tables never meet page code (DEC-7282 item 10).

```json
{
  "name": "Harbour",
  "initial_page": "100",
  "scripts": {
    "channel": "channel.js",
    "pages": { "101": "101.js", "110": "boat.js", "1A0/0002": "tides-2.js" }
  }
}
```

| Member | Type and bounds |
|---|---|
| `scripts` | object with the members `channel` and `pages`, each optional; any other member refuses the file, as everywhere in it |
| `scripts.channel` | a script name (12.2): the channel-level script |
| `scripts.pages` | object of at most `MAX_SCRIPT_PAGES` (800, the contents file's page bound) entries. A key is a page, `NNN`, or a page and sub-page, `NNN/SSSS`, in the spelling of the channel's file names (hexadecimal, capitals; REQ-508, DEC-2116). A value is a script name |

**Keys are exact; nothing is inherited** (DEC-6599: a sub-page is exactly a page). `"1A0"` names the script of page 1A0 shown with no sub-code; `"1A0/0002"` names the script of that sub-page and of no other. A sub-page with no entry of its own has no page-level script, whatever its page has.

To hold 800 entries the engine's bound on a channel file, `DEFAULT_DESCRIPTOR_LIMIT`, is raised from 16 KiB to 64 KiB for `channel.ttx`.

### 12.2 Script names, sound-file names and files

A script name is a file name: 1 to 64 characters of `A` to `Z`, `a` to `z`, `0` to `9`, `-` and `_`, then `.js`. It names a file in the channel's own folder, for a sub-page's script too: there is one place a script can be. It is never an address, never has a folder, a query or a fragment, and so can never leave the channel's folder: P5 holds by construction, and a folder inside a channel, which is a different channel (DEC-594 item 1), is never reached. `*.js` in that form is added to the fixed file names of REQ-508.

A script file MUST be served with a JavaScript media type (the MIME Sniffing standard's list: `text/javascript`, `application/javascript` and their legacy aliases); any other type is refused, and the content is never sniffed. It is fetched with the channel's credentials, cached under the channel's partition by RFC 9111 like any file, and revalidated when its page is opened. Version 1 keeps no bytecode or compiled-code cache: a cache written by an untrusted process and read back as code is a way for one run to subvert the next.

**Sound-file names (version 2, DEC-7649).** A sound file and a stream file (section 12.8) are named by the same grammar with `.ttau` in place of `.js`: 1 to 64 characters of `A` to `Z`, `a` to `z`, `0` to `9`, `-` and `_`, then `.ttau`, in lower case, read exactly as written (nothing trimmed, no case changed), so a name is 6 to 69 bytes. It names a file in the channel's own folder and nowhere else, never an address, never with a folder, a query or a fragment, so P9 holds by construction as P5 does for scripts. `.ttau` is the engine's existing file carriage of the audio profile's records (the engine's REQ-2838; `neoteletext-audio/src/ttau.rs`); the name says nothing of whether a file is a sound file or a stream file, which the call that asks for it decides. `NAME.ttau` in that form is added to the fixed file names of REQ-508, beside `NAME.js`. The engine reads the name with one checked type, `SoundName`, beside `ScriptName` (work package E1).

A sound file or a stream file MUST be served as `application/x-teletext-audio`, NeoTeletext's own type (a new `MediaType::TeletextAudio` in the engine), or as `application/octet-stream`, the type static hosts give a file whose extension they do not know; any other type, `text/html` among them, is refused, and the content is never sniffed (DEC-7649 choice (a), section 18). Every byte is then checked by the engine's record reader and by the loader or the stream feeder of section 12.8 before any of it is used, so accepting the generic type admits nothing unchecked. A sound file is fetched with the channel's credentials and cached under the channel's partition by RFC 9111 like a script; a stream file's ranged responses are never stored (section 12.8).

### 12.3 A page with a script, and a JavaScript page

- A page that has a page file and a script: the page file is shown first, exactly as with no script (principle 5), and the script then starts with the page's renderer.
- A page that has a script and no page file (`NNN.tti` and `NNN.t42` both absent) is a **JavaScript page** (DEC-7246 item 2): it opens blank in the renderer its manifest names. `contents.txt` lists it as any page.

### 12.4 A page file that names its script (DEC-7255)

**TTI.** A new page-level line, `JS,<script name>`, between a `PN` line and the next: it names the script of that sub-page. The code `JS` is used by none of the lines the engine reads (file level `PN`, `DE`, `DS`, `CT`, `LG`; page level `SC`, `PS`, `OL`, `FL`, `LN`, `LK`, `LT`, `RE`, `PF`, `CK`, `CU`; withdrawn `TF`, `IM`; `neoteletext-formats/src/tti/commands.rs`). At most one for each `PN`; a second, or a name that breaks 12.2, is reported and the line ignored. The engine's reader reports and ignores an unknown code; that other tools that read TTI files do the same is to be checked against them (section 18).

**T42.** A new channel record, `SCRIPT_REF`, **type 37**, carried in packets 4/31 like every channel record (version 2 frame, CRC-32). Types 1 to 35 are in use on the engine's working branch (35 is PAINT; 8 is retired; 13 is reserved); 36 was the two spikes' SCRIPT record on unmerged branches and is left unassigned so that no build of theirs misreads a new file. Body: `page: u16`, `subcode: u16`, `reserved: u8` (0), `name_length: u8` (4 to 67), the script name. One for each page and sub-page; a later one for the same page replaces the earlier. A reader that does not know the type skips the record, as the engine's does for every unknown type. The record also serves ReGIS and NAPLPS pages, which travel as records inside `NNN.t42`.

### 12.5 How scripts are loaded

1. The fetcher's agent reads `channel.ttx` as today. When the trusted core asks for a page, the fetcher also fetches the script `scripts.pages` names for it, and the channel-level script with the channel's first page, and gives each to the trusted core as a new typed message (`FromFetcher::Script { level, page, subcode, name, bytes }`), which the core passes to the decoder unread. *Amended on 6 December 2026 by DEC-7922:* the agent fetches that script only with a page it is asked for, and for the page as asked, so a page or sub-page shown from a file the browser already holds would bring no script: a sub-page that arrived inside its page's file (`121.t42` holds the first sub-page of a page whose others are in `121/`, `guides/creating-a-channel.md` section 9), whose own key is exact (12.1), or a page that arrived in another file, as a channel's `index.t42` brings every page at once and a page arrived is not asked for again (REQ-703). So the page's decoder, which alone reads page files, asks for it: once it has read the open page's file and found that it names no script of its own (no TTI `JS` line, no T42 `SCRIPT_REF` record, section 12.4), and only while it holds no page script for that page, it reports `ScriptReport::ChannelFileScriptWanted { page }` (decoder report form 10, carrying the page and sub-code alone), once an opening: when a page opens whose file it already holds, or when the open page's file arrives. *Amended on 12 December 2026 under DEC-7854 (DEC-7922 version 3, TODO-7412):* until then the trusted core asked as soon as the rules were told which page and sub-page were drawn, before anything had read the page file. On that report, which it treats as untrusted and follows only for the page open in the decoder's tab, the trusted core sends the fetcher `ToFetcher::FetchChannelFileScript { page }`, fetcher message kind 167, carrying the page number and sub-code alone, and the fetcher answers it by asking the engine's agent for the script the channel file names for exactly that page and sub-code (`UserAgent::page_script`) and, when it names one, fetching it by that name (`Input::FetchScript`); it then arrives as every script does, and when the channel file names none nothing is fetched. The trusted core does not send it for a page or sub-page asked of the fetcher since the page opened (a sub-page fetched, or the page fetched whole with `FetchPage`), whose script came with that fetch; nor twice while the page stays open; nor on a live channel, which is asked for no file. The message carries no name and no address, so REQ-2948 holds, and REQ-2946's closed list of the fetcher's messages lists it. A page file that names its own script therefore never has the channel file's asked for this way, as section 12.6 says. Known gap: the engine's agent still fetches the channel file's script for a page with every page it is asked for (`FetchPage`), before the page file is read, so a page fetched whose file names its own script still has the channel file's fetched, though never run (the engine's TODO-7413).
2. The decoder, reading a page file, finds a `JS` line or a `SCRIPT_REF` record and asks for that script by a new typed message that carries the script name only (`FromDecoder::ScriptWanted { page, subcode, name }` to the core; `ToFetcher::FetchScript { page, subcode, name }`). The fetcher takes a name of 12.2's form, never an address (the browser's REQ-2948 is kept in that sense), and resolves it in the channel's folder.
3. The decoder reads the manifest, reports the claims, and has the script host started.

**How sound files and stream files are fetched (version 2).** Neither is named by a channel file or a page file; a script names them, and only the decoder asks for them.

4. **A sound file** is asked for by the decoder, for each name of the manifest's `sounds` as the context opens and again for a load of a name whose bytes it no longer holds, at most `MAX_SOUND_LOADS_IN_FLIGHT` at a time: `FromDecoder::SoundWanted { load, name }` to the trusted core, which counts it against the tab's loads and sends it on unread as `ToFetcher::FetchSound { load, name }`. The fetcher fetches it exactly as it fetches a script: through the engine's agent, a new `Input::FetchSound` with `Purpose::Sound`, the address built only by `sounds::sound_url(folder, name)` and judged by `sounds::may_load` (P9), a GET with the channel's cookie jar and cache partition, the media type checked as section 12.2 says, the body bounded by `MAX_SOUND_FILE_BYTES` and a redirect followed only as a script's is (the engine's DEC-7324 item 10). It answers with `FromFetcher::Sound(SoundPiece { load, offset, total, bytes })`, pieces of at most 131,072 bytes, or `FromFetcher::SoundFailed { load, reason }`, which the core passes to the decoder unread. The decoder holds a declared file's bytes, compressed, until the context ends, and checks and pushes them only when the script calls `nt.sound.load` (section 12.8).
5. **A stream file** is read through the fetcher's web client (the hyper client of the scripts' requests, section 11.3), as a new request kind, because the engine's agent has one connection for the channel's files and a long stream on it would hold every page load behind it. The decoder sends `FromDecoder::StreamOpen { stream, request, name, from_byte }`, `StreamMore { stream, request, bytes }` (credit: the room the decoder has freed) and `StreamClose { stream, request }`; the core counts the opens against the tab's, and sends each on unread as the `ToFetcher` message of the same name. The fetcher answers `FromFetcher::StreamHead { stream, request, start_byte, total_bytes }` (the total, or none when the server did not say), `StreamPiece { stream, request, bytes }` of at most 65,536 bytes, `StreamEnd { stream, request }` and `StreamFailed { stream, request, reason }`, which the core passes to the decoder unread. `request` is a number the decoder gives each request of a stream, so that it drops the pieces of a request a seek has superseded. The fetcher's rules for these requests are section 12.8's.

Every one of these messages carries a name of section 12.2's form or numbers, never an address (REQ-2948), and each has an encoder, a strict decoder and a fuzz target in `native/protocol` (section 11.4, targets 26 and 27). The fetcher's closed list of messages, REQ-2946, lists them.

### 12.6 When both name a script for one page

The page file's own reference is used, because it is the more specific and travels with the page (DEC-7258's proposal). The channel file's entry for that page is then not fetched for it, and the decoder logs the difference for the channel's developer. Only one page-level script ever runs for a page. The owner is asked to confirm (section 18, question 2).

### 12.7 A file opened from disk

Today the broker reads a T42 or TTI file the viewer chose and the trusted core passes it to a decoder with no rights; each file is its own channel (DEC-1762). With DEC-7255 such a file may name a script. The owner ruled on it in DEC-7315 (version 3, 23 November 2026): local files and the local network follow Chrome, except that a file opened from disk is a public page for local-network access. What the browser does, as DEC-7315 and DEC-7392 item 8 decide it:

1. **The named script runs at once, with no prompt** (DEC-7315 item 2), as Chrome runs a local HTML file's script. It is read by the broker from the same folder as the page file, under the same grant (no folder grant wider than the page file's), and only when it is a script name of 12.2's form (DEC-7264 item 5); the read is bounded by `MAX_SCRIPT_BYTES` and refuses a symbolic or hard link. A script carried whole inside a file (the spikes' SCRIPT record) is refused.
2. **It has the network its manifest claims** (DEC-7392 item 8). A context whose manifest says `network: true` is given a web client of its own, as a channel's partition is (DEC-7268), and the network's globals of section 9.1; one whose manifest says `network: false` has none of them, as any such context. Its requests carry the origin `null` (`protocol::web::FILE_PAGE_IDENTITY`), are cross-origin to everything, are not held back as mixed content, and `fetch` of another local file is refused, as in Chrome (DEC-7315 item 3). Its cookies follow Chrome's cross-site rule from a jar of the page's own (DEC-7401).
3. **It is a public page for local-network access** (DEC-7315 item 4, the more secure choice under DEC-7465): the browser's `protocol::web::FILE_PAGE_SPACE` is the public address space, so a request to this computer or the local network needs the viewer's permission as a public https page's does, and until the permission prompt is built it is refused and reaches the script as a network error (`TypeError`). Requests to public addresses are unchanged.
4. Drawing, input (the keys its manifest claims), sound and synthesizers work. `nt.navigate` works to pages of the same file or folder and, to a channel on the network, only on the viewer's activation and through the trusted core's usual prompt for a link out of a file.

**Risk that remains** (DEC-7315): a page file received from someone else and opened from disk runs its script and may make requests to public addresses, as a received HTML file can in Chrome; the requests are cross-origin with origin `null`, the script cannot read files, and it runs confined. It cannot reach the viewer's own machine or local network without the viewer's permission.

*Amended on 13 December 2026 to match the owner's ruling and the browser:* this section recommended no network and an opaque origin for a file opened from disk, and the security review proposed that its script not run until the viewer chose (DEC-7282 item 1); both alternatives were put to the owner, who ruled as above in DEC-7315, which replaces them.

**Sound files and stream files from disk (version 2).** A page opened from disk loads no sound file and opens no stream: the trusted core answers each such load as failed (`native/core/src/trusted_core/scripts/sound.rs`), so its loads reject with `TypeError` and its streams fail. Reading them by the broker from the page file's folder, as rule 1 reads the script, bounded by `MAX_SOUND_FILE_BYTES` for a sound file and read in pieces within the decoder's credit for a stream file, is the open question 14 of section 18.

### 12.8 Sound files and stream files: what they hold, how they are checked, and seeking by arithmetic (version 2, DEC-7649; the feeder's timing, DEC-7934)

Both are `.ttau` files: the audio profile's records back to back, with nothing between them (the engine's REQ-2838, its `audio.md` section 6.2). Each record is framed as the profile frames every record: a header of `RECORD_HEADER` (4) bytes (version, type, a two-byte body length), the body, and a CRC-32 of `RECORD_CRC` (4) bytes; a record is at most `MAX_RECORD` (1,024) bytes, so a body is at most `MAX_BODY` (1,016). They are read only with the engine's readers, `ttau::records` and `record::parse`. Where a broadcast carriage refuses a damaged record and goes on (REQ-2838), a sound file with any record that is damaged, truncated, of a type it may not hold or out of its place is refused whole, and a stream fails at such a record: a file a script asked for by name has no reason to be partly wrong.

**A sound file** holds the stored sounds a script loads, and nothing that plays.
1. Only OBJECT (type 1) and DATA (type 2) records. A CONTROL, a PAGE_MUSIC or any other record refuses the file, so a sound file plays nothing by itself.
2. Every OBJECT is a stored sound the build plays: an Opus sound (mono, 48 kilohertz, every block the same length, 1 to `OPUS_MAX_PACKET` bytes: constant-rate Opus); a synthesizer event sound (codecs 12 to 18, and in version 3 also 20 and 21, synth303 and synth808); a local instrument (the local tag, `TAG_LOCAL`, on a codec that plays notes, with its one setup block and a banks tag, `TAG_BANKS`, naming its banks), and in version 3 a local synth6581 or synth8580 once the engine has one (section 3.5.13, N1); an effect (version 3: the local tag on codec 22, 23, 24 or, by DEC-8300 item 6, 25, one setup block and no banks tag, effects.md EFX-6); or a bank (codec 19). A live sound (sample count 0), a codec the build has compiled out (PCM16 and IMA ADPCM on desktop builds, the engine's DEC-655) and the stream-length tag (tag 10, below) each refuse the file.
3. The handles in the file are the file's own names for its sounds, 1 to 255, each announced by one OBJECT. Every DATA record follows the OBJECT of its handle and generation, and by the file's end every sound has every block. A block given twice with different bytes refuses the file.
4. Every sound a script may play has a label (`TAG_LABEL`, at most `MAX_SOUND_LABEL_BYTES`, 64 bytes, of UTF-8 with no control character), unique among the file's labels. A bank's label is optional.
5. A banks tag names only banks announced in the same file.
6. Only the tags the engine's reader knows (1 to 9) are present; an unknown tag refuses the file, so that what the loader pushes is exactly what the file said.
7. The file is at most `MAX_SOUND_FILE_BYTES` and holds at most `MAX_SOUNDS_PER_FILE` OBJECT records; each sampled sound is at most `MAX_SOUND_SAMPLES`.

**Loading** is the decoder's, in this order, and nothing changes until step 3:
1. It has the whole file, bounded, and reads every record with the engine's readers.
2. It checks items 1 to 7, and that the file's playable sampled sounds fit within what is left of `MAX_LOADED_SOUND_SECONDS`, and that enough handles of `SCRIPT_SOUND_HANDLES` are free for every OBJECT of the file, banks included, within the context's share. A file that breaks an item is refused (event 23, result 2); one that would pass a bound is refused naming it (result 3).
3. It takes a handle of 192 to 254 for each OBJECT and gives each a generation from its own counter for that handle (never the file's, never 0). It rewrites each OBJECT's and DATA record's handle and generation, and each banks tag's handles to the banks' new handles, and frames each record again with the engine's record writer, with a new CRC-32.
4. It pushes the records into its receiver through `Receiver::push_reserved_record` (work package E2). When every sound is complete it reports the load (result 0), with each playable sound's new handle, label and duration in whole milliseconds: an Opus sound's sample count over `OPUS_RATE`, a synthesizer event sound's length, and 0 for a local instrument.
5. On release, or at the context's end, it stops every one of the load's sounds that plays, removes them from the receiver (by the receiver's removal of a sound, which work package E2 adds if the receiver has none), and frees their handles and their share of `MAX_LOADED_SOUND_SECONDS`.

**The scripts' handles.** In a channel whose `channel.ttx` names scripts, and in any channel from when a script context of it first opens, until the tab leaves the channel, the decoder's receiver reserves handles 192 to 255 (`Receiver::reserve`, work package E2): a record on any other carriage, a page file or `index.t42`, that names one of them is refused and counted, never stored. A channel's page files therefore cannot replace a sound a script loaded, and a script cannot play a sound of a page file by a reserved handle. This is DEC-7649 choice (b), put to the owner in section 18.

**A stream file** holds one long Opus sound laid out so that a position is found by arithmetic.
1. **The first record** is an OBJECT of a live Opus sound: sample count 0 and block count 0 (live, as the audio profile defines it), 48 kilohertz, block bytes B, 1 to `OPUS_MAX_PACKET`, the length of every block (constant-rate Opus), the label tag, and a new tag, **tag 10, `TAG_STREAM_BLOCKS`**, of four bytes, a big-endian count N of the sound's blocks, 1 to `MAX_STREAM_SECONDS` × 50. A receiver that does not know tag 10 skips it, as the profile skips every unknown tag; the engine gains its reader and writer in work package E4. The record's handle and generation are the file's own, and the decoder ignores them. Its whole framed length is H bytes.
2. **Then DATA records,** record i (counted from 0) holding blocks i × K to the lesser of (i + 1) × K and N, less one, where **K = floor((`MAX_BODY` − 5) / B)**: the most blocks of B bytes a DATA body holds after its handle (one byte), generation (two) and first block (two). Every DATA record but the last holds exactly K blocks; the last holds the rest, N − (R − 1) × K, where R = ceil(N / K) is the number of DATA records. A record's first-block field is i × K modulo 65,536, because the field has two bytes and a live sound's block indexes wrap (`audio.md` section 8.3, RFC 1982). Each DATA record has the first record's handle and generation.
3. **Nothing else:** no other record, and nothing after the last DATA record.

So every DATA record but the last has one framed length, **L = `RECORD_HEADER` + 5 + K × B + `RECORD_CRC`**, and the file's length is exactly H + (R − 1) × L + (`RECORD_HEADER` + 5 + (N − (R − 1) × K) × B + `RECORD_CRC`). The decoder checks every DATA record's type, handle, generation, first block, block count and length against these, and the total a server gives against this length; any difference fails the stream (`error`, the reason to the developer log).

**Seeking is arithmetic.** A block is one Opus frame of 20 milliseconds (the engine's `OPUS_FRAME_SAMPLES`, 960, at `OPUS_RATE`, 48,000), so the duration is N × 20 milliseconds. To play from t milliseconds, t below the duration, the decoder takes block b = floor(t / 20) and record r = floor(b / K), asks for the file from **byte H + r × L**, and discards the b − r × K blocks of that record that come before b. No index, no search and no request beyond the one is needed.

*Example.* At 16 kilobits a second constant rate, B is 40, so K = floor(1,011 / 40) = 25 blocks (500 milliseconds) and L = 4 + 5 + 1,000 + 4 = 1,013 bytes. A 34-minute clip is 102,000 blocks in 4,080 DATA records, H + 4,133,040 bytes, about 4.1 MB. Seeking to 17 minutes is block 51,000, record 2,040, byte H + 2,066,520.

**The stream feeder** is the decoder's, one for each stream.
- **The head.** A stream's first request starts at byte 0, and the feeder reads the first record from it, learning H, B, N and the label (state 1, `loadedmetadata`). When `from` lies further into the file than the feeder's buffer will reach, it closes that request and opens a ranged one at the computed byte; the two count as the one open.
- **The buffer.** It holds at most `STREAM_BUFFER_BYTES` of fetched bytes and grants the fetcher credit (`StreamMore`) only for room it has freed.
- **Play.** It pushes into its receiver an OBJECT of its own, a live Opus sound on `SCRIPT_STREAM_HANDLE` with a new generation, block bytes B and the label; then a DATA record of the generation's **first block alone**, numbered 0; then a CONTROL play on the stream's voice and gain; and only then the rest of the lead, up to `STREAM_LEAD_MAX_MS`, in DATA records of at most `STREAM_PUSH_BLOCKS` blocks, numbered on from 1 in the generation and wrapping at 65,536. The order is required because the receiver joins a live sound at its newest block (the engine's `Receiver::try_start`, right for a broadcast live sound): a play given after the whole lead joins the stream at the lead's last block, and every block before it is never heard (DEC-7934 choice 1; measured as 0.45 seconds lost at the start, TODO-7928). In a page context the play is bound to the open page, as every script sound's is; in the channel context it is a play for the whole service (the profile's `SERVICE_SCOPE`), bound to no page, so that it plays on across pages (work package B3 confirms that the receiver keeps such a play across a page change).
- **Pacing.** It holds the lead, the blocks pushed ahead of the position, at `STREAM_LEAD_MS` on average, the mixer's `STREAM_TARGET_MS`: when the lead falls to `STREAM_LEAD_MIN_MS` it pushes `STREAM_PUSH_BLOCKS` blocks, which bring it to `STREAM_LEAD_MAX_MS`, so the lead moves between 350 and 450 milliseconds about 400, below the receiver's ring of `LIVE_RING_BLOCKS`. A lead held at another average than the mixer's target is not neutral: the mixer trims a live sound's playing rate in proportion to its distance from the target, so the stream would be played faster or slower than its rate until it had moved by the difference (DEC-7934 choice 2). **The wake is timed:** the decoder's loop is woken at the moment the lead will fall to the least (the generation's play time, plus the blocks pushed × 20 milliseconds, less `STREAM_LEAD_MIN_MS`), so a push is made on time wherever the loop's other wakes fall, and a wake for another reason pushes nothing early. A push that is due and cannot be made, because its bytes have not come, is looked at again after one push's length (DEC-7934 choice 3). The decoder never polls (DEVELOPMENT.md section 6). A stream that waited (below) starts again only when it holds `STREAM_LEAD_MIN_MS` of blocks or the rest of the stream, whichever is less.
- **Pause** is a CONTROL stop on the voice. The position is kept, and so are the bytes the buffer holds; no further credit is granted while paused.
- **Play after a pause, and seek,** start a new generation from the block wanted, because the receiver joins a live sound at its newest block: from the buffer when it holds that block and what follows, otherwise by closing the request and opening a ranged one at the record's byte. A seek reports state 5 (`seeked`).
- **The end.** After pushing the last block the feeder calls `Receiver::end_live(sound, last_block)` (work package E3), which tells the sink that the stream ends there; the sink plays out what it holds, and the decoder's voice sink notes the end exactly. The state is then 7 (`ended`) with the position equal to the duration.
- **Underrun.** When the lead falls to nothing and no bytes are waiting, the state is 3 (`waiting`). When blocks come again the feeder starts a new generation from the position heard, because the receiver fades a live sound out after `LIVE_STALL_MS` with no new block. A short gap is heard.
- **Position.** The generation's start block plus the whole blocks of 20 milliseconds elapsed since its play was given (with its first block, as above), at most the blocks pushed, × 20 milliseconds; while paused or waiting, the block the stream will resume from. Nothing is subtracted for the mixer's buffer: since the play is given with the first block, the receiver joins the stream there and the sound helper begins it at once, so the time since the play is the time heard. (Version 2 subtracted `STREAM_TARGET_MS`, which described a play given after the lead; DEC-7934 withdrew that order.) It is an estimate on the decoder's clock: measured in the page runner's render (DEC-7934's result), the stream was heard 7.8 milliseconds after its play, besides the source's own Opus pre-skip, and stayed within 2.4 milliseconds of that over 300 seconds; in the browser the decoder's clock and the audio device's differ by the device's drift, which the mixer's trim follows. An exact form, a report from the sound helper of what it has played, comes in a later work package (B7), and the feeder can then pace on it.
- **Reports** (event 24): state 1 once the first record is read; 2 when sound starts; 3 while waiting; 4 on a pause; 5 after a seek; 6 every `STREAM_REPORT_TICKS` ticks while playing; 7 at the end; 8 on a failure; 9 when stopped.
- **Memory** for one stream: `STREAM_BUFFER_BYTES` in the decoder, the receiver's ring of `LIVE_RING_BLOCKS` blocks of at most `OPUS_MAX_PACKET` bytes (5,120 bytes at most), and the sink's ring of `STREAM_RING_MS` (1,600 milliseconds) of samples.

**The fetcher's rules for a stream request** (work package B4).
- The address is built only from the name, by `sounds::sound_url(folder, name)`, and judged by `ChannelPolicy` (P9, then P7 and P8 on every resolved address and redirect; a redirect is followed only as a script's is).
- A GET, with `Range: bytes=N-` when the place N is above 0, and `Accept-Encoding: identity`, because a byte place in a compressed body means nothing. The channel's cookie jar goes with it as with any request of the channel's files.
- A `206` answer is accepted only when its `Content-Range` starts at N. A `200` answer is accepted when N is 0; when N is above 0 (a server that ignores `Range`), the fetcher reads and discards N bytes if N is at most `MAX_STREAM_DISCARD_BYTES`, and otherwise fails the request. Any other status fails it. The media type is checked as section 12.2 says.
- The answer is never stored in the HTTP cache, whatever its headers say (`no-store`).
- Bytes are sent to the decoder only within the credit it granted, so a slow decoder holds the server back and not the reverse.
- The usual timeouts apply (`REQUEST_SECONDS` for the head), and the fetcher holds the authoritative counts of stream opens a second.

---

## 13. What a host does that the API does not show

For the code sessions, the points the earlier sections imply:

1. **Two realms, one runtime.** The shim creates a context for each level, runs the prelude in each, and never passes a value of one to the other. Ending a page context frees its realm and runs the collector. A container's first context is restored from a snapshot of the module's memory taken when the browser is built, after the prelude ran with every part; the host gives it its level and seeds its `Math.random` afresh before any page code runs, and the prelude reads nothing of its page at its top level (the browser's TODO-7704 step 3). The network's globals (section 9.1) are left out of the prelude a context without the network runs, and taken off a restored one.
2. **Things belong to a context and a scope.** Every table entry records its context and scope; ending either removes its entries and stages their removal in the renderer.
3. **ReGIS bytes are fed and forgotten.** The decoder feeds a batch's REGIS records to the page's `regis::Terminal` and keeps none of them; there is one stream generation for the life of the page context and no restart. The host keeps each drawing's attributes and the byte count of its contents, and its `Validator` keeps what the renderer keeps.
4. **NAPLPS generations.** A page context's backdrop is one generation until `repaint`. A new generation is a new `naplps::Terminal` in the decoder, so the host sends the colour map, definitions and cast again.
5. **Teletext frames.** The host keeps the 23 by 40 plane, the overlay table, the sprite and control tables and the 16 colours, and writes each step's changes as packets between FRAME records.
6. **Paused** means the decoder sends no STEP; on resume the first STEP carries `resumed` and the tick continues from where it stopped.
7. **The seed.** The trusted core draws 32 bytes for each context from the operating system. The host derives two independent values from it with a key-derivation function under distinct labels (HKDF-SHA-256 from `ring`): the state of `Math.random`, and the key of a cryptographic generator (ChaCha20) for `crypto.getRandomValues` and `crypto.randomUUID`. QuickJS's `Math.random` is a small generator whose state a script can recover from a few outputs, so nothing else may depend on it. No two contexts share a seed. The runner's command-line seed exists only in the runner; D15's determinism is `Math.random`'s alone, and in the runner the cryptographic generator is keyed from the same command-line seed only so that runs repeat.

---

## 14. What changes in today's requirements

The build contradicts or outgrows the requirements below. Each is revised in rdm at integration (work package Q1), on the owner's word, with DEC-7246, DEC-7262 and the decision named as its reason, except the rows marked "Revised": those name the files a channel holds and the messages that fetch them, which version 2's sound work needs stated before it is built, so work package C1 of TODO-7650 revised them in rdm on 3 December 2026, taking in the script parts already built so that each record states every name and message the code accepts. Their sound parts rest on DEC-7649, decided under DEC-7854 on 6 December 2026. The rows of REQ-661 and REQ-745 are also marked "Revised": the engine's change to wasmtime (DEC-7693 version 2) needed them stated as built, and TODO-7707 revised them in rdm on 6 December 2026. "Engine" is neoteletext-renderer-teletext; "common" is neoteletext-common.

| Requirement | Says today | Proposed new wording, in one line |
|---|---|---|
| REQ-417 (engine REQ-SEC-004) | No received content is executed; only the owner's recorded decision may add scripting | Received content is never executed, with two exceptions: a page's rule table, and a channel's JavaScript run in QuickJS compiled to WebAssembly in a confined process with only the capabilities its host gives (DEC-7246, DEC-7266); HTML, plugins and every other interpreter stay forbidden |
| REQ-661 (browser 1.3) | No code from a page, channel, server or file is executed; no interpreter reachable from outside data | Revised (version 5, 6 December 2026): two exceptions, the decoder's rule table and a channel's JavaScript in the script-host program alone, in QuickJS compiled to WebAssembly and, when the browser is built, to machine code that wasmtime's runtime runs from the program's own code; the conditions the owner accepted on 22 November 2026 (TODO-7286), with no compiler in any shipped program and no memory made executable; wasmtime's runtime the one engine, in the script packages' trees alone |
| REQ-668 (browser 3.2) | The gate fails if any program's tree holds a script engine or interpreter | The gate fails if any program's tree but the script packages' holds one, if a script package's holds anything but wasmtime, or if a program a release ships links a WebAssembly compiler (`check_dependency_trees`) |
| REQ-745 (browser 10.12) | The crates allowed unsafe code | Revised (version 9, 6 December 2026): adds `script-code`, whose `src/image.rs` places the module's machine code in the program's code section and loads it with wasmtime's unsafe `Module::deserialize_raw` (DEC-7709 answer 1) |
| REQ-667 (browser 3.1) | The closed list of processes | Adds one script-host process for each (tab, channel) that runs a script, and one web-client process for each partition (which may be the channel's fetcher) |
| REQ-4848, REQ-714 with REQ-667 | "One decoder per channel" against "each tab its own decoder" | State one rule: each tab has its own decoder and its own script host for the channel it shows |
| REQ-2946 | The fetcher takes only a closed list of messages, each for a file of its own channel named by numbers | Revised (version 6, 3 December 2026): the closed list gains `FetchScript`, `FetchSound`, `StreamOpen`, `StreamMore` and `StreamClose`, each carrying a file name of the fixed form or numbers, never an address. Still owed at integration: the web-client messages of section 11.3 as the web client's own closed list, each typed and bounded |
| REQ-2948 | The fetcher takes no address from the trusted core | Kept for page loads; a script's request carries an address, relayed unread by the trusted core from the script host, and is held by `ChannelPolicy` |
| REQ-689 (5.1), REQ-2668, REQ-678 (3.12) | Fetches are only a channel's own resources; a fetcher's requests reach only its own channel's server | A partition's process makes its channel's page loads and its scripts' requests; a script's request may reach another origin under CORS as the Fetch standard and `ChannelPolicy` allow; no process serves two partitions. REQ-689 version 5 (3 December 2026) already adds a channel's scripts, sound files and stream files to its roles, and leaves the scripts' own requests to this row |
| REQ-717 (7.7) | No request carries a credential or identifier to another origin; no cookie is sent | A request carries only its own channel's jar; to another origin or another channel's folder only under `credentials: "include"` and the server's CORS permission, and then only cookies that server set in this channel's jar |
| REQ-702 (5.14) | A fixed `User-Agent` on every request, resting on the cancelled REQ-503 | The browser's own page loads send the fixed, non-identifying header set; a script's request sends the same `User-Agent` unless the script sets one, as the Fetch standard allows |
| REQ-699 (5.11), REQ-3391; engine REQ-424 | Compressed responses are refused; `Accept-Encoding: identity` | The web client accepts `gzip`, `deflate` and `br`, with the decompressed size bounded by `MAX_DECOMPRESSED_RATIO` and the body bounds; the engine's own minimal client keeps `identity` |
| REQ-889 (21.11), REQ-879 (21.1) | No `Cookie` sent; no `Set-Cookie` acted on; a fetcher holds no cookie | In the request/response system cookies follow RFC 6265bis with the listed departures, one jar for each partition, held by that partition's process and kept by the trusted core; the push system keeps no cookie while it exists |
| REQ-3698 | No HTTP/2 push or server-sent events | Server-sent events are supported for scripts by `EventSource`; HTTP/2 server push stays unsupported |
| REQ-490 (engine REQ-WEB-001) | The web module holds HTTP/1.1 and keeps no cookies | Scoped to the engine's own minimal client (its tools and small devices); the browser's web client is the fetcher's, on hyper with HTTP/1.1 and HTTP/2 |
| REQ-501 (engine REQ-WEB-012), REQ-3669, REQ-4670, REQ-426 | Page servers rely on no cookie; no receiver sends one | True of the push system and of the engine's own client; a request/response channel's server may use standard cookies (DEC-7250) |
| REQ-508 (engine REQ-WEB-019), REQ-1884 (common), REQ-1693 | A channel's files have a closed list of names | Revised (REQ-508 version 6, REQ-1884 version 6, REQ-1693 version 15, 3 December 2026): the list gains `NAME.js`, a script named by the channel file or by a page file, and `NAME.ttau`, a sound file or stream file a script names (sections 12.2 and 12.8), both in the channel's own folder only. Still owed at integration: DOC-2034 and the URL map's documentation items list them |
| REQ-513 (engine REQ-WEB-024), REQ-1894 (common), DOC-1865 | `channel.ttx`'s members; unknown members refuse the file; 16 KiB | Adds the member `scripts` (`channel`, `pages`); the file's bound becomes 64 KiB; unknown members still refuse it |
| REQ-3253 (engine), REQ-516 (engine) | Any other media type is refused | Revised (REQ-3253 version 2, REQ-516 version 7, 3 December 2026): a script file is accepted only with a JavaScript media type and is never sniffed; a sound file or stream file is accepted as `application/x-teletext-audio` or `application/octet-stream` and then checked whole (section 12.8) |
| REQ-2838 (engine; the file part of REQ-AUD-008, now REQ-41) | The `.ttau` file is records back to back | Revised (version 2, 3 December 2026): the reader unchanged, with its reason, and its two new uses stated: the sound file and the stream file with tag 10, `TAG_STREAM_BLOCKS`, whose stricter rules are the browser's loader's and stream feeder's. REQ-41 itself, now the WebSocket carriage alone, is unchanged |
| REQ-3783 (engine) | The push WebSocket is a channel's only live connection | A channel's scripts may also hold event streams and WebSockets within their named bounds |
| REQ-5329 (engine) | No web-specific content such as a script reaches the decoder | A script's bytes reach the decoder only to have their manifest read and to be passed to the script host; the decoder never runs them |
| REQ-1337 (common) | Fetches use HTTP/1.1 | Scoped to the push system; the web client uses HTTP/1.1 and HTTP/2 |
| REQ-3984 (common) | A WebSocket upgrade carrying `Origin` is answered 403 | Scoped to the push WebSocket at `<channel>push`; a channel's own WebSocket endpoints for scripts receive `Origin` as the standard sends it and decide by it |
| REQ-419 (engine) | The local-network refusal names descriptors, pages and push connections | Widened to every request a script causes and every redirect of one (`ChannelPolicy` P7) |
| REQ-7037 (browser), DEC-7157 | A named key is the page's and no key goes both ways | For a script's page a claimed key goes to the script first and then takes its default action unless a handler cancelled it; no "any key" claim exists for scripts |
| DOC-1794 (common) | Only a live channel can take a viewer's keys | A static channel's page takes the keys, text and pointer its script's manifest claims |
| REQ-712, REQ-1883, REQ-515 | The channel identity is the unit of isolation | Unchanged, and now cited as the reason for departures D1 to D4 |
| REQ-2196 | Teletext DRCS is banned; "no form of bitmap graphics" in its reason | The ban stands; its reason is reworded so that the sixel bitmap of DEC-7245, which is mosaic characters, is plainly not what it forbids |
| REQ-6774 (PAR-42) | Every component renders from one tree to all three renderers | DEC-7205's rule: one vocabulary, each component implemented for its renderer (already decided; revised with the component requirements) |
| REQ-1474 | The server keeps no channel content | Unchanged: DEC-7208's third exception (view state in the server) is withdrawn by DEC-7246, since component state is the client's |
| DOC-2302 | The cancelled minimal profile: GET only, no cookies, no scripting, no cross-origin | Replaced by the web client profile TODO-7251 writes |
| DEVELOPMENT.md sections 7 and 14 | The licence list; "no script engine, web engine or interpreter in the browser (its requirement 1.3)" | Names Unicode-3.0 as accepted for the `url` crate's data (DEC-7261); section 14 says what REQ-661 now says |
| The engine's `records.rs` module comment | "PAINT (34)" | PAINT is 35; 36 is unassigned (the spikes'); 37 is SCRIPT_REF |

New requirements are written at integration from sections 2 to 12 of this document, one for each numbered rule, each linked from the decision that made it.

**The revisions of 3 December 2026.** Eight records were revised in rdm by work package C1 of TODO-7650, each linked from DEC-7649 and to TODO-7650: the engine's REQ-508 (version 6), REQ-516 (version 7), REQ-3253 (version 2) and REQ-2838 (version 2); the browser's REQ-2946 (version 6) and REQ-689 (version 5); and common's REQ-1884 (version 6) and REQ-1693 (version 15). Each states what is built (the script rows, on the engine's and the browser's request/response branches) and what is not (the sound rows, TODO-7650). The documentation items that state them are left for Q1 to revise with the rest: DOC-1864, DOC-1867, DOC-1870, DOC-1873, DOC-1874, DOC-1875, DOC-1909, DOC-2034, DOC-2265, DOC-2271, DOC-1753 and DOC-1907 to DOC-1915.

---

**What version 3's sound changes** (DEC-7830), each revised when the work that needs it is built (TODO-7831):
- **RULE-60** (the local sound; REQ-6527 and REQ-6535): it admits the synth6581 family, codec 12, as a local sound played by ASID register data messages (section 3.5.13, N1). Revised in `page-rules.md` on 6 December 2026, with the documentation item DOC-6592.
- **RULE-21** (`LOCAL_MIDI`; REQ-6612): `LOCAL_MIDI` stays a channel voice message, now admitting key pressure (`0xAn`) and channel pressure (`0xDn`) beside the five it took (DEC-7904 item 8; amended in `page-rules.md` on 6 December 2026, branch `audio-model`); a page's script gives a local sound one system exclusive message of its family's interface, the bytes after its `0xF0`, by the browser's own carriage, RULE-63's `LocalSystemExclusive` (N2), at most the family's `MOST_MESSAGE_BYTES` once gap M7 is built.
- **RULE-33** (metering; REQ-6534): the page's one watch list carries the rule table's metered values and its scripts' together, at most `MAX_WATCHED` whole; tracked values are not counted (DEC-7904 item 14).
- **RULE-60** and **RULE-62** (the local sound's count and overrun): `MOST_LOCAL_SOUNDS` gives way to DEC-7888's render budget, and the overrun stop is measured on the audio thread's total (DEC-7904 item 7; gap M6). RULE-60's text names the measure as the destination; the engine's constant stays until gap M6 is built.
- **Appendix A**: synth303's and synth808's field `accent` is renamed `accent_level` (DEC-7904 item 1), here and in the instruments' and server's tables together (TODO-7908).
- **The family documents** (6 December 2026, branch `audio-model`): synth80.md S80-7 and the new S80-48 restore the ribbon beside the bend (DEC-7904 item 2); synth808.md S808-4 notes the accent per step on the script's surface (item 3); synth6581-synth8580.md S6581-52 allows the chip's own vocabulary (item 9); hallreverb.md HR-5 notes that `size` describes itself as inert.
- **effects.md EFX-15** (the `effect` namespace of `nt` it first proposed; REQ-7815): replaced by section 3.5.7. There is no such namespace, no table of units and no presets in the host; an effect is started on its channel, set by field name in the field's own scale or by controller, and its settings are listed by `nt.sound.kinds`. EFX-15 is rewritten to point here (`docs/audio/effects.md`), the `effects` branch having been merged into this one.

## 15. The build plan

Each work package is one code session's work (architecture and code by Fable sessions; every test, measurement and review by Opus sessions, DEC-7021), is an rdm to-do, and is built in rapid iteration on a branch beside the present system (DEC-7262 item 2). Nothing merges to a working branch for release before the security review is done (DEC-7262 item 3). Branch `reqresp` in each repository unless another is named; the browser's script work is on `reqresp-script`, cut from `livedevelopment`, taking the spike's crate `native/script` from `spike-qjs` as its starting point, and the web client's on `reqresp-fetcher`.

| Id | Repository and branch | Builds | Depends on | Tested by |
|---|---|---|---|---|
| F1 | browser, `reqresp-script` | The messages of sections 11.2 and 11.3 in `native/protocol`: types, encoders, strict decoders, bounds, a fuzz target for each direction | none | Round-trip and refusal tests; fuzzing |
| F2 | browser, `reqresp-script` | The library `neoteletext-script`'s core: the container with two contexts, the flat boundary's rules 1 to 7, operations 1 to 21 and 30 to 35, events, the prelude's `EventTarget`, timers and standard globals, the time budget with the watchdog, host memory accounting, per-step rates | none | Unit tests; the review's three overrun cases as regression tests; a fuzz target over the host call |
| F3 | browser, `reqresp-script` | The program `neoteletext-script-host`, `Role::Script` on Linux, macOS and Windows, started by the broker for the trusted core; the core's relay by kind | F1, F2 | Confinement tests on each platform; a kill test for an unanswered step |
| F4 | browser, `reqresp-script` | The decoder's side: manifest reader, contexts' lifecycle, STEPs on its clock, BATCH turned into the open page's packets and records, the authoritative rates, picking to handles, painted and bounds reports | F1, F3, C1 | A fuzz target over BATCH application; lifecycle tests |
| F5 | browser, `reqresp-script` | The trusted core and interface: key claims from manifests, default actions and verdicts, input for static channels' script pages, `navigate`, the stopped indication, the badge | F4 | Key-routing tests; the never-claimable keys |
| T1 | browser, `reqresp-script` | Teletext: page plane, overlay, Colour Map, settings, controls, text through the engine's encoder, languages | F2 | Golden pictures in the runner |
| T2 | browser, `reqresp-script` | Teletext sprites: blocks compiled to Passive objects on the host's object page, the sprite list, animation operations, labels | T1 | Golden pictures; triplet budget tests |
| T3 | engine `reqresp`; browser `reqresp-script` | The sixel bitmap: the indexed-raster entry point and colour rule in `neoteletext-picture`, frame differences; the host's buffers and `present` | T1 | The colour rule's cases; a timed full-page animation |
| R1 | browser, `reqresp-script` | ReGIS: drawings and their fourteen attributes, commit with the `Validator`, colours, animation operations, the painted report, tracked bounds, picking | F2 | Golden pictures; each `CommitError` refused at the host |
| R2 | browser, `reqresp-script` | The ReGIS painter in full, macrographs, text in the provided sets, measuring | R1 | Encoder tests against the renderer; golden pictures |
| N1 | browser, `reqresp-script` | The NAPLPS painter in full (absolute and relative forms, textures, text and the 55 sets), the backdrop, the colour map and BLINK, WAIT, repaint | F2 | Encoder tests against the renderer; golden pictures |
| N2 | browser, `reqresp-script` | NAPLPS definitions (symbols in relative forms, DRCS, textures) and the cast (objects, regions, `ONE`, animation operations), picking | N1 | Golden pictures; the 64-object and macro bounds |
| U1 | browser, `reqresp-script` | `nt.ui`: the vocabulary, options reader, focus, events with defaults; the thirteen kinds on teletext | T1, T2 | Golden pictures; event tests |
| U2 | browser, `reqresp-script` | The thirteen kinds on ReGIS | U1, R2 | the same |
| U3 | browser, `reqresp-script` | The thirteen kinds on NAPLPS | U1, N2 | the same |
| W1 | browser, `reqresp-fetcher` (in progress) | The web client: hyper, h2, tokio; one process for each partition; `ChannelPolicy`; CORS, redirects, referrer, cache, integrity, the local-network refusal; cookies by the cookie crates; event streams; WebSockets; the messages of 11.3 with the marked changes | F1 for the final message set | TODO-7265's five tests; a fuzz target over `relation`; a local test server |
| W2 | browser, `reqresp-script` | The script-side web APIs in the prelude over operations 40 to 49, with the streams polyfill bundled and pinned | F2 | The spike's 23 checks, extended; a mock web client |
| W3 | browser, `reqresp-script` | The web-platform-tests harness for fetch, URL, encoding, streams, cookies and WebSockets, run in the runner; the per-case expectations that are the published departures | W1, W2, H1 | It is itself the test |
| C1 | engine, `reqresp` | `channel.ttx`'s `scripts` member and bound; the `NAME.js` file name and media type check; the TTI `JS` line; the `SCRIPT_REF` record, type 37; the agent's fetch of scripts | none | Reader tests; fuzz targets extended |
| C2 | browser, `reqresp-script` | Loading: the pin moved to C1; `FromFetcher::Script`, `ScriptWanted`, `FetchScript`; the page file's reference winning; a file from disk as section 12.7 | C1, F4 | End-to-end tests against a static channel |
| H1 | browser, `reqresp-script` | The standalone runner (section 16) | F2; grows with T1 to N2, W2 | Its own golden runs |
| X1 | neoteletext-server-channel-scriptdemo, `reqresp`; carried on 3 December 2026, with its history, to neoteletext-channel-scriptdemo, where the channel now lives | The example channel: this document's six worked examples, a channel-level script, a component page for each renderer, a fetch, event-stream and WebSocket page | C2, U3, W2 | The runner's golden runs in the gates; the browser on Xvfb |
| D1 | browser, `reqresp-script`; naplps renderer `reqresp` | The decoder's authoritative limits measured and set: a per-second NAPLPS work budget, the colour-change rate, output bytes a second, and the starred bounds of 10.6 confirmed by measurement | F4, N2, R2 | Timed tests that print their numbers |
| Q1 | common, `reqresp` | Integration: the requirements of section 14 revised and the new ones written in rdm, the documentation items, the security review's findings closed, this document carried into rdm and deleted | everything; the owner's word | The linking phase; every reference resolves |

**The rdm to-dos.** F1 TODO-7288, F2 TODO-7289, F3 TODO-7292, F4 TODO-7293, F5 TODO-7294, T1 TODO-7295, T2 TODO-7296, T3 TODO-7297, R1 TODO-7298, R2 TODO-7300, N1 TODO-7299, N2 TODO-7301, U1 TODO-7302, U2 TODO-7306, U3 TODO-7307, W1 TODO-7291, W2 TODO-7303, W3 TODO-7308, C1 TODO-7290, C2 TODO-7304, H1 TODO-7305, X1 TODO-7310, D1 TODO-7309, Q1 TODO-7311. For the owner: TODO-7312 (a file opened from disk), TODO-7313 (which script wins), TODO-7314 (the strip's wording and cancelling navigation). The document's own choices are DEC-7287.

**Order.** Wave 1, in parallel from the start: F1, F2, C1, and W1 (running). Wave 2, in parallel once F2 stands: F3, T1, R1, N1, W2, H1. Wave 3: F4, T2, T3, R2, N2, then F5 and C2. Wave 4: U1, then U2 and U3 in parallel; W3; D1. Wave 5: X1, then Q1. The renderer packages (T, R, N) never touch one another's files and run in parallel throughout; they are testable in the runner before F3 to F5 exist, because the runner needs only the library.

**F1 comes first for the web client's sake.** The session on `reqresp-fetcher` has a message set already; F1 fixes section 11.3's marked changes with it on the first day, so that W1 and W2 build to one set.

**Version 2's sound work** is one rdm to-do, TODO-7650, under DEC-7649, with work packages of its own; its letters are its own, so its C1 is not the table's C1. In the engine: E1, sound-file names, addresses, the media type and the agent's sound fetch (sections 12.2 and 12.5 item 4); E2, the handles reserved for scripts in the receiver (`Receiver::reserve` and `push_reserved_record`, section 12.8); E3, ending a live sound at its last block (`Receiver::end_live`); E4, tag 10 and `neottx sound pack`, `stream` and `check`; later, E5, time stretching in the mixer. In the browser: B1, the messages of section 11.2 and of the fetcher; B2, the script host's operations 36 to 39, the `play` flags, `SoundFile`, `SoundStream`, the manifest members and API version 2; B3, the decoder's loader with its rewrite and the stream feeder of section 12.8; B4, the fetcher's sound loads and ranged streams and the trusted core's relay; B5, the three faults found (a script's play always using generation 1, a stored sound over the browser's bound ending the decoder, and no total bound on decoded sound in the sound helper), each with a regression test that fails on the old code; B6, the standalone runner reading sound files and streams, with kept WAVE results; later, B7, speed and an exact position report. In neoteletext-common: C1, this version of this document and the revisions of section 14. In the component library and the channels, after TODO-7648's foundation: L1, the build step for `sounds.ttau`; L2, the audio player on `SoundStream`; L3, the Hackaday podcast's stream files and pages. **Order:** E1 to E4 with B1, B5 and C1; then B2, B3 and B4; then B6; then L1 to L3; E5 and B7 later. The engine pin moves in the browser after E1 to E4. The design report, with every finding behind this version, is `neoteletext-browser/tmp/script-sound-2026-12/design.md`.

---

**Version 3's sound work** is one rdm to-do, TODO-7831, under DEC-7830, after the browser's builds of synth303, synth808 and the effects (TODO-7155, TODO-7785, TODO-7796). Its packages close section 3.5.13's gaps N1 to N7: in the engine, the local synth6581 (N1), the carriage of a system exclusive message to a local sound (N2) and the effects' public field-to-controller table (N4); in the browser, the script host's operations 22 to 24 and 30 to 35, the decoder's local ids, trackers, merged watch list and event 25 (N3, N5, N6), the batch's section SOUND, the fuzz targets 29 and 30 and the standalone runner; and every caller of versions 1 and 2's sound moved to version 3 in the same work (DEC-7748). The demonstration pages are a to-do of their own, TODO-7832. **The central model** (DEC-7904, 6 December 2026) is built after it in the order of the audio API review's build plan (SYNTHESIS.md section 11): this specification first (TODO-7907); then the gaps M1 to M9 of section 3.5.13, pressure end to end and `at` with its byte-bounded queue first, then the settings and descriptions from one table and the declarations generated from them (TODO-7908), the packers, the devices' missing controls, the render budget, the long messages and the other measured bounds; the browser's device layer in `sound.js` rewritten per kind over its port; and the demonstration pages last.

## 16. The standalone runner

`neoteletext-script-run` is a first-class deliverable (the owner's question of 22 November 2026: can JavaScript drive the renderers standalone, for testing): for the project's gates and for channel authors. It links the same library, `neoteletext-script`, as the browser's script host, behind the same `ScriptLink` trait, so that a script's behaviour cannot differ between them; and it draws with the decoder's own engine and the sound helper's own mixer, so that a picture is what the browser would show.

It has two commands. **`run`** is the test harness, for a page's developer and the project's gates, below. **`render`** (section 16.1) is for a person who wants a page's sound, pictures or video with no browser; its options are whole words, and it keeps every one of `run`'s rules of confinement.

| `run` does | How |
|---|---|
| Runs a channel folder, one page of it, or one script | `run CHANNEL_OR_FILE --page NNN[/SSSS]`; the channel file and page files are read by the engine's own readers. `--query TEXT` opens the page at an address with that query (without its `?`), which the page reads as `nt.page.query` (section 3.3) |
| Steps time deterministically | No real clock: `--ticks N` steps N ticks as fast as they run; `--pace` runs them on the wall clock for watching. The seed is `--seed`, fixed by default, so two runs are identical (D15) |
| Injects every event of section 4.2 | A script of input, `--input FILE`: lines of `TICK kind fields` for keys, text, pointer (mouse, touch and pen, with pointer ids), wheel, focus, visibility, navigation and close. A wheel line is `wheel DX DY [thing=H] [at=X,Y] [local=X,Y]`: the amounts in 1/120ths of a wheel step (`WHEEL_UNITS_PER_LINE`), as the browser sends them, so that a smooth device's fractions can be given, and the pointer's place in the renderer's coordinates and within the thing (the browser's branch `audit-fixes`, commit 41f69eb1; TODO-8025 item 8). Recorded from a browser session by its developer view, in the same form |
| Answers the network | `--network none` (every request fails), `--network folder` (the page's same-origin GET and HEAD requests for its own channel's files answered from the channel's files, with the media type a channel's server gives each, so that a page that fetches its own data runs with no server and its script stays confined; `render`'s default), `--network mock FILE` (a table of request to answer, with body pieces and event-stream and socket messages placed on ticks), `--network replay FILE` (a recording made by `--network record FILE`), or `--network live` through the real web client against a local server it starts from `--serve DIR`. Mock and replay are deterministic and need no socket |
| Snapshots pictures and sound | `--png-every N` and `--png-at TICK,…` write PNG files from the decoder's snapshot of the page's renderer; `--wav FILE` writes the mixer's output |
| Compares with kept results | `--expect DIR` compares every snapshot, the WAV, the log and the budget with the files kept there and fails on any difference; `--bless` writes them. A kept set carries a format version in `expect.json`; a change to pixels raises it and regenerates the set in the same commit (DEVELOPMENT.md section 8) |
| Reports | The budget (`nt.budget()` at the end and its maxima), time for each step (median, ninth decile, worst), bytes of output for each renderer, requests made, events dropped, as text and with `--report FILE` as JSON |
| Tells a caller the result | Exit status 0: ran and matched. 1: a snapshot, log or budget differed. 2: the script was stopped (limit, trap, failures). 3: the script or manifest was refused. 4: bad arguments or files. Usable in continuous integration and in the local gates |
| Reloads | `--watch` restarts the page when its file changes; the runner only |

It reads untrusted scripts like the browser does and so confines itself the same way unless `--network live` is given, which needs the network role.

### 16.1 `render`: a page's sound, pictures and video (DEC-7927)

**The runner is how a page's music is rendered offline** (DEC-7891 version 2; TODO-7650 step B6; its choices are the browser's DEC-7927). Outside the browser's window there is no separate sound tool and no second form of the sound API: the audio devices are the engine's (neoteletext-renderer-teletext, DEC-7940), and a page is rendered by this runner, faster than real time and identically every run. Section 3.5.11 says what differs for sound.

```text
neoteletext-script-run render WHERE [--keys "Enter, 2, 6" | --input FILE] [--query TEXT]
    [--length TIME] [--until-silent | --until-end]
    [--audio FILE.wav|FILE.flac] [--frames DIR] [--frame-rate N] [--video FILE]
    [--sounds DIR] [--network live] [--unconfined]
```

`render --help`, `--help` and `render` alone print the command's help, which is written for a person who is not a NeoTeletext developer.

- **WHERE** is a channel's folder; a page of it by its three-hexadecimal-digit number as the last part of the path (`~/channels/hackaday/127`); a page file or a script; or a channel on the web or one of its pages (`https://example.com/hackaday/127`). With no page number, the channel's first page. A channel on the web is read through the browser's own web client (`neoteletext-fetcher --web-client`), started confined and granted by the broker's rules exactly as the browser's live network starts it, so that the browser's protections hold: `channel.ttx` and the page file before the run, then each script, sound file and stream range the page asks for, each request same-origin, without credentials, uncached, unredirected and with a `Range` header. A server that answers a range with the whole file has the file kept whole, up to the bound of any file passed between the runner's processes, so that it is fetched once. A channel at a loopback address is treated as a local channel, as a developer's browser treats one (DEC-7466 item 2).
- **What happens on the page.** `--keys` presses keys in turn, named as the browser names them (the values of W3C UI Events, with `Space` for the space bar), each held `KEY_HOLD_TICKS` (a tenth of a second, so that an instrument a key plays is heard) and `KEY_SPACING_TICKS` (half a second) apart, the first half a second after the page opens; at most `MAX_KEYS` (256). *Amended on 12 December 2026 under DEC-7854 (TODO-7967):* each key is given to the page's scripts as the browser gives a viewer's key, by what the page's and the channel's manifests claim (section 4.6): its `keydown` and `keyup` only when a manifest names the key, as the decoder gives a key; and what it types, as a `text` event on the same tick after its `keydown`, when a manifest claims text, whether or not a manifest names the key, as the trusted core's gate gives it. A key types its own name when that name is one character that is not a control character (`Space` types one space); a named key such as `ArrowLeft`, `Enter` or `F2` types nothing. So a focused field is typed into as in the browser, and a key no manifest names reaches no script. Until then every key was given as a `keydown` and a `keyup` and nothing as text. `--input FILE` is `run`'s timed input script instead, for pointer moves and anything else of section 4.2, whose events are given exactly as written; the two are not given together. `--query TEXT` gives the page's address query (section 3.3).
- **A page's sound files and stream** are given to it as the browser gives them. The runner drives the decoder's own sound keeper, the code the decoder runs, and answers its asks as the browser's fetcher and trusted core answer them: a load with the whole file, a stream with a head from the byte asked for and then pieces within the room the keeper grants, all within the step it was asked in, so that a render is the same every time. A name is taken only by the engine's rule for a sound file's name (`neoteletext_web::sounds::may_load`, section 12.2): a file directly in the channel's folder. `--sounds DIR` names a second folder in which the channel's sound files and streams are looked for, for a channel whose build keeps its stream files apart from its pages (on the web they are served together).
- **A page with no script** runs as well, shown and heard as the decoder shows and plays it, with its own sound records.
- **Confinement.** The page's own requests for its channel's files are answered from the channel's files (`--network folder`, above), wherever those are, so a channel's script runs confined in the runner's worker process, which cannot open a file: the worker asks the unconfined parent for each file over the pipe between them, and the parent checks every name (visible ASCII only, no backslash or colon, no empty part and no part that starts with a dot) and reads only from the channel's folder and the `--sounds` folder. `--network live` lets the page reach the rest of the web as well; its script then runs unconfined, in the runner's process and in real time, as `run --network live` does. `--unconfined` runs a trusted script in the runner's process for a system that refuses the sandbox.
- **When it stops.** `--until-silent`, the default, stops once the page has been heard (a sample louder than `SILENCE_PEAK`, 32 of 32,767, -60 dBFS) and has then stayed below it for `SILENCE_HOLD_TICKS`, three seconds, with no stream busy (the keeper has no feed due). `--until-end` stops once the keys or the input script have all been given. `--length TIME` (`90s`, `3m`, `1h30m` or seconds alone) stops after that long; given with either of the others it is their most. With no `--length`, a render runs for at most `MAX_RENDER_TICKS`, four hours, the longest stream a page may play (`MAX_STREAM_SECONDS`), so that a page that never falls silent still ends.
- **Offline rendering** (section 3.5.11) is `render`'s alone: `run` keeps the browser's behaviour, so that its kept results show what the browser does. No device waits on a sound card, so an instrument is waited for, with a ceiling of 60 seconds against a hung instrument rather than a budget, and never stops a view for overrunning; a script's instruments are not held to the bound on the audio thread's time (the browser's count `MOST_LOCAL_SOUNDS`, which stands in for that time until DEC-7888's measured render budget is built), since an offline render has no audio thread to keep up. The devices' own checks, the view's channels and the receiver's bounds on a page's own sound records still bind.
- **What it keeps** (at least one, or the render is refused). `--audio FILE` writes the sound, mono, 16-bit, 48 kilohertz, as WAV or as FLAC (lossless, RFC 9639), by the file's extension; sound is written as it is made, so a four-hour render does not hold its sound in memory. `--frames DIR` writes the screen as numbered pictures, `frame-000000.png` onward, taken on the runner's own clock so that pictures and sound share one time line, at `--frame-rate` pictures a second, which must divide the page's 60 steps a second (1, 2, 3, 4, 5, 6, 10, 12, 15, 20, 30 or 60; 30 if not given). `--video FILE` joins the pictures and the sound with `ffmpeg`, run as an external program when it is installed (H.264 and AAC, the picture doubled with nearest-neighbour scaling so that teletext cells stay sharp); without it, the pictures and the sound are kept and the command that joins them is printed. Nothing is installed and no video library is linked.
- **Exit status:** 0 done, 2 the page's script was stopped, 3 it was refused, 4 bad arguments or files.

**Not yet built.** The runner has no sound helper to meter, so metered values (section 3.5.8: a level, an envelope's stage or level, the voices sounding) read 0 in both commands (TODO-7831 step 7).

---

## 17. Choices this document made

Recorded in rdm as one decision, DEC-7287, since decided. Each was low-stakes or forced by a decision already made; the alternatives are named where there was a real one.

1. **Version 1 has no raw-bytes escape** for ReGIS or NAPLPS (DEC-7247 item 6 left it open). Alternative: raw contents of one drawing or one macro, which needs a framing check neither renderer offers. Version 2 adds one (REQ-7711), with its own choices in DEC-7713: each renderer gains a public reader for the check, a ReGIS fragment is printable ASCII after a host-written `;`, outside fills and macrographs, with no alphabet selection; a NAPLPS fragment is seven-bit, framed by the power-up designations and SUB, with no definitions, RESET, BLINK or clear screen, and SET COLOR and WAIT in the backdrop only.
2. **The manifest is a leading comment in the script file,** `/*! nt {json} */`, read before run. Alternatives: in the channel file (but a script named by a page file has no channel file entry); a first call in code (code can change its mind).
3. **Two realms in one container,** a channel context and a page context, sharing only `nt.shared`. DEC-7258 proposed one realm with scopes; two realms keep a sub-page exactly a page and cost about 0.3 MB.
4. **Events are DOM events** (`addEventListener`, `preventDefault`), with W3C names, replacing the spike's `onKey` on `nt` and "return true". Timers are the standard `setTimeout` family; the spike's `after` and `every` on `nt` are dropped.
5. **A claimed key takes its default unless cancelled** (section 4.6), which amends REQ-7037 for script pages.
6. **A handler's changes before it threw are kept,** as on the web; RPT section 8.1 proposed discarding them.
7. **The channel context draws only in the overlay layer,** with a reserved share of each table.
8. **No `report` on `nt` and no value events:** under request/response a script tells its server things with `fetch`.
9. **The channel file is `channel.ttx` with a `scripts` member; keys are exact with no inheritance; script names are file names in the channel's folder,** not addresses.
10. **`JS,<name>` for TTI and record type 37, `SCRIPT_REF`, for T42,** leaving 36 unassigned; the page file's reference wins over the channel file's.
11. **The batch is typed drawing commands for the open page only,** which the decoder turns into packets and records (the security review's finding); the encoders for ReGIS and NAPLPS text run in the script host.
12. **The trusted core relays script messages by kind and length without reading them,** rather than a direct pipe between confined processes.
13. **`EventSource` is parsed in the web client,** as the fetcher session built it, rather than in the container over a streaming fetch.
14. **Components are Rust in the script host,** with no layout engine in version 1 and a first set of thirteen.
15. **The sixel bitmap is 80 by 69 over the whole width,** with the colour rule of section 5.7, in place of the spike's 76 by 69 with two reserved columns.
16. **The time budgets and every starred bound of section 10.6.**
17. **Departures D5, D7 to D26.** D1 to D4 and D6 follow decisions already made.

Version 2's choices are not on this list and are not DEC-7287's: they are DEC-7649's (sound files and stream files, their names, their checks, the handles they take, the stream's rules, departure D28 and the starred bounds of section 10.6's version 2 table), decided under DEC-7854 on 6 December 2026. Its five choices that were put to the owner are questions 9 to 13 of section 18, settled by that ruling.

Version 3's choices for the picture APIs and the graphics functions are not on this list either. They are DEC-7834's, recorded as decided under DEC-7824 by the session that built TODO-7733: version 3 as the one number for the picture APIs, the graphics functions and the audio API, with no compatibility (DEC-7748); the schemas, the generated declarations, the limits cards and the gate's checks (section 3.11); the text tools' units (section 3.10); ids, refused listeners, `click` and the pointer fields (sections 3.9 and 4); the budget's groups (section 3.7); the strict JSON operations, the shared animation ids, operation 410 and event 50 (section 10); fuzz targets 31 to 38 (section 11.4, after the sound API's 29 and 30); and TODO-7733's three open points: NAPLPS macro bodies are whole instructions (section 7.2), `page.put`'s column rules (section 5.1) and the sixel bitmap's quantisation (section 5.11). The design they rest on is the owner's (REQ-7784, REQ-7791, DEC-7732 version 5, DEC-7818, DEC-7800).

The engine's choices are not on this list either: wasmtime and the module compiled when the browser is built are the owner's (DEC-7693 version 2); how they are built is DEC-7699, with DEC-7709's answers to its three questions and DEC-7822's departures in the build (wasmtime 51.0.1, reference types off, `MAX_WASM_STACK_BYTES` 1 MiB, the epoch callback that asks each store's own deadline, a watchdog for a container made without one). DEC-7822's cutting of an entry's deadline to what was left of the second's budget is withdrawn by DEC-8021, since it stopped scripts for passing a budget, which REQ-7744 forbids; an entry's deadline is `RUNAWAY_TIME_LIMIT` alone (section 3.2 rule 5).

Version 3's sound choices are DEC-7830's as the owner's DEC-7904 revises them, not DEC-7287's: the mixer by audio channel in place of version 1's `synth` namespace; the program protocol's kind names; one central model (devices, capabilities, settings by name in each device's own scale, patches both ways, time in milliseconds with `at` and the clock, the port) with each device's surface in its own words, in place of version 3's first draft's one MIDI surface with controllers by number; synth6581 by its own vocabulary; effects set by name in the field's own scale; watching through the page's one watch list, metered values alone counted; the mixer's fades and ducking, without the master volume; one rate bound, the trusted core's `SOUND_COMMAND_BUDGET`, and the measured render budget of DEC-7888 in place of counts; and the operation and event numbers. The browser's build's departures are DEC-7894's, with this specification's rulings, decided under DEC-7854.

---

## 18. Questions for the owner, and what is not settled

**Questions only the owner can answer** (each an rdm to-do for the owner):

1. **A file opened from disk:** settled by the owner in DEC-7315 (version 3, 23 November 2026): it runs the script it names at once, from its own folder, with the network its manifest claims, the origin `null`, and the public address space for local-network access (section 12.7).
2. **When the channel file and a page file both name a script for one page:** confirm that the page file's wins (section 12.6).
3. **DEC-7268, one web-client process for each partition:** specified here as the safe form, which the owner accepted on 22 November 2026; it costs one process for each channel partition that uses the network.
4. **`mode: "no-cors"` refused (D5), and local-network requests refused (D6):** confirm both departures; they are the two that remove something a web page can do.
5. **The wording of the trusted strip** while a script holds keys (with and without the network), and when a page's program has stopped: settled by the owner's DEC-8064 of 13 December 2026, as section 4.6 gives it.
6. **Whether a channel-level script may cancel navigation** that a page's own link or key caused (section 4.2 allows it; the browser's own controls are never cancellable).
7. **Scripts of a channel served over plain HTTP:** whether their requests are held to the channel itself (P8, the security review's DEC-7282 item 3), which this document specifies pending the ruling.
8. **The rest of DEC-7282** (section 2.1): each of its eleven rules is specified as proposed, which the owner accepted on 22 November 2026, with local file opening and local network access allowed as Chrome allows them.

Questions 9 to 13 are version 2's, the choices DEC-7649 made; they were decided under DEC-7854 on 6 December 2026, confirmed as proposed, and each is specified here in that form.

9. **The media types of a sound file and a stream file** (DEC-7649 choice (a); section 12.2): `application/x-teletext-audio` or `application/octet-stream`, because static hosts send the second for an extension they do not know and every byte is checked whole anyway (section 12.8). The alternative is NeoTeletext's own type alone, which would refuse such files on most static hosts until each host is configured.
10. **Handles 192 to 255 reserved for scripts** (DEC-7649 choice (b); section 12.8, "The scripts' handles"): reserved in a channel whose `channel.ttx` names scripts, and in any channel from when a script context of it first opens, so that its page files, its `index.t42` and its push carriage cannot write them. The cost is that such a channel's page-file sounds on those handles are refused and fall silent. The alternatives are to reserve them in every channel, which silences them in channels with no script too, or only while a script holds a load, which keeps them until a script loads and lets a page's sound replace a script's or a script's a page's when the two arrive in the other order.
11. **Answered by the owner's DEC-7746 item 2:** a hidden tab's stream plays on, as a radio or a podcast player in a web browser does, and its scripts keep running with throttled timers (section 3.5.9). The question stays numbered so that the others keep their numbers.
12. **The Hackaday podcast's clips re-encoded** (DEC-7649 choice (d)): the clips exist only as variable-rate Opus, and a stream file needs constant-rate packets so that a position is found by arithmetic (section 12.8), so the build re-encodes them to constant-rate Opus at 16 kilobits a second, mono, 48 kHz, with some loss of quality from the second encoding.
13. **The script API's version becomes 2** (DEC-7649 choice (e)), with a script whose manifest names `api: 1` seeing exactly version 1 and refused if it names `sounds` or `stream` (section 3.1).
14. **Sound files and stream files of a page opened from disk** (section 12.7): whether they are read by the broker from the page file's folder as its script is; until this is answered a page from disk has none (section 12.7).

Question 15 is version 3's sound's. The owner answered its shape on 6 December 2026 by DEC-7904, which revises DEC-7830 around the central model; the departures of the browser's build that DEC-7904 does not settle are DEC-7894's, revised with this specification's rulings and decided under DEC-7854.

15. **Version 3's sound** (section 3.5; DEC-7830): **answered by DEC-7904** (the central model: devices, capabilities, settings by name in each device's own scale with their descriptions, patches both ways, time and the clock, the port, and each device in its own words). DEC-7894's rulings on the build's departures (items 1, 4, 5, 10 to 15) are decided under DEC-7854.

**Not settled by this document:**

- **The raw escape's NAPLPS rules 3 and 5** (section 7.12) still refuse CS and CAN, and SET COLOR and WAIT in a raw macro body, though version 3 offers each typed; whether to relax them, as DEC-7732 proposes for BLINK, waits for the owner's ruling, because it would loosen a rule of the raw escape's security framing, a high-importance question under DEC-7854 (DEC-7713 itself was decided under DEC-7854 on 6 December 2026).
- **Values the constraint clean-up changes:** the cycle period stands as version 2 had it until TODO-7759 corrects this document. *Settled on 13 December 2026:* the browser built TODO-7754 (DEC-8020), so the ReGIS host's drawing and contents bounds are the renderer's by name (`MOST_DRAWINGS`, 12,157, and `MAX_DRAWING_CONTENT_BYTES`, 4,194,304) and `MAX_POINTS` is 4,096 (section 10.6), and the ReGIS limits card gives them so (TODO-8071); the channel shares are withdrawn (DEC-8009 item 4).
- **The ReGIS and NAPLPS screens in the renderers:** the limits cards take 960 by 540 from DEC-7789 and DEC-7715 until the renderers' constants carry them (TODO-7718 for NAPLPS), and the expected outputs of the worked examples are to be proved by TODO-7734's round-trip tests through the renderers' readers.
- **Sections 8, 13 and 15** still speak of version 2's painters, overlay, backdrop and actors where they describe the components' drawing, the host's internals and the build plan's packages; the components are rewritten onto the new APIs by TODO-7741 and the host by TODO-7734, which correct those sections as they build.

- **Sounds of a JavaScript page with no page file:** settled in version 2. A script loads sound files by name with `nt.sound.load` and streams long sound with `nt.sound.stream` (section 3.5); what the files hold, how they are checked and how a stream seeks are section 12.8. DEC-7649 makes the design, decided under DEC-7854 on 6 December 2026, which settles questions 9 to 13.
- **Version 2's measurements not made:** every starred bound of section 10.6's version 2 table, which are starting values for work packages B3 and B6 of TODO-7650 to measure; the accuracy of a stream's `currentTime`, believed to be within about 100 milliseconds either way without a report from the sound helper (B7 would make it exact); whether Python's standard `http.server`, which channel authors use to try a channel, answers `Range` requests, believed not and unchecked (a stream then seeks by reading and discarding, within `MAX_STREAM_DISCARD_BYTES`); where the Hackaday podcast's stream files, about 2.4 GB at 16 kilobits a second, are hosted, since a typical static host's site limit is smaller (GitHub Pages' is believed to be about 1 GB); and whether the engine's receiver keeps a play for the whole service (`SERVICE_SCOPE`) across a page change, on which the channel context's stream rests (B3 confirms it).
- **The page number of the host's teletext object page,** against the engine's reserved numbers (work package T2).
- **Whether other tools that read TTI files ignore an unknown `JS` line,** and whether other T42 readers ignore packets 4/31 they do not know: to be checked against the tools themselves (C1).
- **Measurements not made:** a commit a tick on a ReGIS scene of thousands of drawings; the cost of a bitmap `present` at Level 2.5 with X/26 colours; NAPLPS work a second under the byte caps (D1); the memory of one web-client process for each partition; every starred bound.
- **The web client's HTTP cache:** whether version 1 ships one (RFC 9111, partitioned) or treats every script request as `no-store` at first, with `only-if-cached` failing; W1 decides and the departure list records it if so.
- **Where the browser shows a script's log and budget** to a channel's developer.
- **macOS and Windows confinement of `Role::Script`** is specified as the decoder's; that the container runs unchanged under each is unverified until F3.
- **ReGIS text measuring and NAPLPS proportional measuring** are computed by the host from cell sizes because neither renderer has a measuring call; adding one to each renderer would make them exact.
- **The trusted indications** (a script holds the keys; a page's program has stopped): the browser's spoofing review (its `docs/security-analysis.md` section 7) must cover both, and full-screen page-only mode must end or show the indication when a script starts holding keys (TODO-7285 item 6; work package F5).
- **Accessibility:** the decoder has no accessibility-tree message today; labels are specified and carried, and what reads them is outside this document.
