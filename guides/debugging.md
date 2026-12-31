# Debugging a channel

When a page does not appear, a script misbehaves, a sound stays silent or a request fails, these are the places to look. This guide was written on 13 December 2026 from the code of the browser's integration branch `integrate-2026-12-06b` and the engine's `integrate-2026-12-12`. The runner's commands in section 5 were run for [`getting-started.md`](getting-started.md); the browser was not run, and what this guide says of it is what its code does.

## 1. Where to look first

| Trouble | Look at |
|---|---|
| A page file is refused or shows wrong | `neottx check FILE` and `neottx list FILE -v` (section 7) |
| The channel does not open | `channel.ttx`: an unknown or repeated member refuses the whole file. `neottx probe ADDRESS` says why (section 7) |
| A script does not run | The console's Log tab (section 3): a refused manifest, a script that could not be fetched or read, a script stopped |
| A script throws | The Log tab's `uncaught:` lines, or the runner's `log.txt` (section 5) |
| A page draws wrongly | The runner's pictures at chosen ticks (section 5) |
| A sound is silent | The runner's `sound.wav` and its report's `sound:` line; `NEOTELETEXT_AUDIO_TRACE` in the browser (section 8) |
| A request fails | The back end's own log line for each request ([`backends.md`](backends.md) section 4); the runner's `network:` line and a mock table (section 6) |
| A page is slow or near a limit | The runner's report of the script's budget (section 5); the console's Stats tab (section 3) |

## 2. Opening a channel from your own machine

The browser's program is `neoteletext`, built from its repository (`native/`), with its other processes beside it. On Linux it needs the AppArmor profile that `scripts/apparmor-development.sh` installs. Its command line:

```sh
neoteletext [--allow-local-ips=LIST]... [--no-keychain | --keychain] [--input-trace] [ADDRESS]...
```

| Option | What it does |
|---|---|
| `ADDRESS` | A channel's folder, `http://host/folder/` or `https://...`; a `file://` address; or an absolute path to a page file or a folder of page files. A `#302` after a file's address opens page 302 |
| `--allow-local-ips=LIST` | Lets the browser reach this computer or the local network, which it otherwise never does. LIST is `localhost` (the loopback addresses), `all`, or addresses and ranges, with commas between, at most 64; the option may be repeated. A bare `--allow-local-ips` with no list is an error |
| `--no-keychain`, `--keychain` | Whether the browser uses the system's keychain; off by default on macOS and on elsewhere |
| `--input-trace` | Shows on row 0 each input event sent to a channel of the retired push protocol; it shows nothing of a script's events |
| `--version` | Prints the version, alone |

To try a channel served by a local back end or `python3 -m http.server`:

```sh
neoteletext --allow-local-ips=localhost http://127.0.0.1:8000/hello/
```

A script's requests to your own server need the same option.

**A folder from disk.** Open Folder (Option-Command-O on macOS, Control-Alt-O elsewhere), Open File (Command-O or Control-O), a file dropped on the window, a path typed in the address field (it must be absolute; `~` is expanded) or one given on the command line. The browser reads only the page files there, TTI and T42, in name order, at most 4,096 files and 64 MiB; `channel.ttx` is not one, so a channel-level script and JavaScript pages do not run from disk. A page file's `JS` line runs its script, read from the page file's own folder. If it cannot be read, the Log says `the script NAME a file names could not be read from its folder (REASON); the page runs without it`. A page from disk has no sound files: its loads fail.

## 3. The developer console

Open it with Option-Command-I on macOS, or Control-Shift-I elsewhere, or the menu's Developer Console. It docks at the bottom of the window. Its tabs are Network, Packets, Pages, Log and Stats, each with its count; each keeps its last 1,000 entries, and each entry shows its time in seconds since the browser's trusted core started. The Log has filters for Errors, Warnings and Info, a search field, and Pause, Resume and Clear.

**A script's log.** A script's `console.debug`, `log`, `info`, `warn` and `error`, and `nt.log`, reach the Log tab:

```text
channel: page script: the text
channel: channel script: the text
```

`console.error` is an error, `console.warn` a warning, and the others information. The text is cleaned of control characters, newlines among them, so a stack's frames run together on one line, and is cut to 200 bytes; the script host also keeps a line to 400 characters and a step to 64 lines. These lines go to the console alone, not to the terminal. A page file's `LG` lines reach the console too.

**Uncaught errors.** An error a handler throws, or a promise rejected with no handler, is logged at error level as `uncaught: Name: message` with its stack, or `unhandled rejection: ...`. Stack places are named by the script's address, the channel's folder and the script's name. A `globalThis` `error` listener that cancels the event stops the line, not the count: 16 failures in a row stop the script, and the Log says `MAX_CONSECUTIVE_FAILURES: the context failed too many times in a row and was stopped`.

**A stopped script.** A script that passes a time, memory or stack limit is stopped for good, with its last picture left on screen. The Log says, at error level and on the browser's standard error too:

```text
the scripts of channel N were stopped: REASON
```

The strip shows "Page program stopped · Command-R reloads" ("Control-R" on Linux and Windows). Reload starts it again. While a script runs the strip shows "Page program", and "Command-. stops it" ("Control-." elsewhere) beside it while the script runs long. While a script claims keys or text the strip shows "Page takes keys", with "can send them to" and the host when a script has the network, and "Not secure" when such a script is on a plain `http:` channel. A script that claims only the pointer or the wheel shows nothing about keys.

A manifest naming a key no page may claim is not refused: the name is ignored and logged.

**Stats.** What the channel's tab has sent and received since it opened: bytes received, packets received and those discarded as invalid, audio received, input events and bytes sent, pages arrived, page changes; then the page's cost, the decoder's processor time and the sound helper's. A tab whose decoder averages more than half a core over ten seconds is marked, and its tip points here.

**Network, Packets, Pages.** The exchanges with the channel's server, each teletext packet received, and the pages the decoder holds.

The console does not show a script's budget: a script reads its own with `nt.budget()`, and the runner reports it (section 5).

## 4. Traffic recordings

The console's Record button writes everything that passes between one tab's fetcher and the browser's trusted core to a file, until it is stopped, the console closes or another tab becomes active; Pause and Resume hold it. A private tab is never recorded. A script's own requests, its `fetch`, `EventSource` and `WebSocket` traffic, are not recorded.

The file is `recordings/STAMP-HOST.ntrec` in the browser's data folder: `~/Library/Application Support/NeoTeletext` on macOS, `%APPDATA%\NeoTeletext` on Windows, and `$XDG_CONFIG_HOME/neoteletext` or `~/.config/neoteletext` on Linux. The last 20 are kept, each at most 64 MiB. The Log says where it went when one starts, and warns that what is typed into the page is in the file.

It is text: a header (`# NeoTeletext recording 1`, the browser's version, the address, the start), then a line for each message, its milliseconds, `<` received or `>` sent, its kind and its bytes in hexadecimal, and `#` lines marking a pause or the stop. Nothing reads a recording back yet.

## 5. The runner, `neoteletext-script-run`

The runner plays a page with no browser, through the same script host, the same drawing and the same sound mixer as the browser, as fast as the computer allows, and keeps what the page drew and played. Build it in the browser's repository:

```sh
cd native
cargo build --release -p neoteletext-script-run
# native/target/release/neoteletext-script-run
```

It has two commands. `run` is for testing:

```text
neoteletext-script-run run CHANNEL_OR_FILE [--page NNN[/SSSS]] [--ticks N] [--pace] [--seed TEXT]
  [--input FILE] [--network none|live|folder | --network mock|replay|record FILE] [--serve DIR]
  [--out DIR] [--png-every N] [--png-at TICK,...] [--wav FILE] [--expect DIR] [--bless] [--report FILE]
  [--sounds DIR] [--channel-url URL] [--query TEXT] [--strict-time] [--watch] [--unconfined]
```

| Option | What it does |
|---|---|
| `CHANNEL_OR_FILE` | A built channel's folder, a page file, or one script |
| `--page NNN[/SSSS]` | The page, 100 to 8FF; 100 when it is left out |
| `--ticks N` | How long, in ticks of the 60-a-second clock: 60 when it is left out, 36,000 (ten minutes) at most |
| `--input FILE` | The viewer's keys, pointer and the rest, below |
| `--network ...` | What the page's requests reach (section 6); `none` when it is left out |
| `--out DIR` | Where the files it keeps go |
| `--png-at T,T,...`, `--png-every N` | The ticks at which the screen is kept, from 0; with neither, the last; 600 at most |
| `--wav FILE` | The sound, as well as `DIR/sound.wav` |
| `--expect DIR`, `--bless` | Compare with the kept files in DIR, or with `--bless` keep these instead |
| `--report FILE` | The report as JSON |
| `--sounds DIR` | Another folder for the page's sound and stream files; may be repeated |
| `--channel-url URL` | The channel's address, ending in `/`; `https://channel.test/` when it is left out |
| `--query TEXT` | The page's query, without its `?` |
| `--seed TEXT` | The seed of `Math.random` and `crypto` |
| `--strict-time` | The browser's own limits on time, and a watchdog; without it the limits allow a slow computer |
| `--pace` | Steps on the wall clock, to watch; not with `--expect` |
| `--watch` | Runs again whenever a file it read changes |
| `--unconfined` | Runs the script in the runner's own process, for a system that refuses the sandbox |

Its date is fixed at 1 January 2027, 00:00 UTC, so a run is the same every time.

`render` plays a page to keep its sound, its pictures or a video, for a person rather than a test: `neoteletext-script-run render --help` prints its whole help. It takes a channel's folder, a page in it (`~/channels/hackaday/127`), a channel on the web, or a page file; `--keys "Enter, 2, 6"` presses keys in turn; it stops after `--length 90s`, once the page has fallen silent (`--until-silent`, the default) or once the keys are given (`--until-end`); and it keeps `--audio FILE.wav` or `.flac`, `--frames DIR` at `--frame-rate N`, or `--video FILE`, which needs ffmpeg.

**Confinement.** The runner confines a script as the browser does. On Ubuntu that needs a user namespace, which only a program the AppArmor profile covers may make; the profile covers the browser checkout's own `native/target/`. When confinement fails it runs nothing:

```text
neoteletext-script-run: the worker could not be confined, so nothing was run: WHY
```

`--unconfined`, `--network live` and `--network record` run the script in the runner's own process, and say so.

**What it writes.** In `--out DIR`: `tick-NNNNNN.png` for each picture kept, `sound.wav` (48 kHz, mono), `log.txt`, `budget.json`, and `report.json` and `report.txt`. The pictures, the sound, the log and the budget are what `--expect` compares; the reports hold times, so they are never compared. On standard output it prints the log, the report, and then `matched the N kept files in DIR` or `kept N files in DIR`; each difference goes to standard error as `neoteletext-script-run: differs: ...`.

`log.txt` has a line for each log line of the script and each note of the runner's own: the tick, who (`channel`, `page` or `runner`), the level, the text.

```text
000000 runner note sound file chime.ttau loaded
000000 runner note title A chime
000030 runner note verdicts C-
```

The report says whether the script ran, the renderer and ticks, the steps' times, the output, the requests (`network: N requests, N unanswered, N answers`), the events and log lines, the sound (`sound: N operations, peak N`), the memory, and the budget of each context, each resource used against its limit with the most it reached:

```text
status 0: ran
renderer teletext, 120 ticks, seed "neoteletext-script-run"
...
budget of the page context (used / limit, most):
  scriptBytes                   527 / 1048576           527
  requests                        0 / 40                  0
  sockets                         0 / 8                   0
  failures                        0 / 16                  0
```

**Exit status.** 0 it ran, or matched; 1 something differed from the kept files; 2 the script was stopped, by a limit, a trap or too many failures; 3 the script or its manifest was refused; 4 bad arguments or files.

**Input.** `--input FILE` is the viewer's side, one event a line, `TICK kind fields`, the ticks never going down; empty lines and `#` lines are skipped:

| Line | Event |
|---|---|
| `30 key Enter` | A press and release |
| `30 keydown ArrowUp [shift] [ctrl] [alt] [meta] [repeat]`, `40 keyup ArrowUp [lost]` | A press, a release |
| `30 text Hello\sthere` | Typed text; `\s` is a space, `\n`, `\t` and `\\` as usual |
| `10 pointer down 5 5 [button=N] [buttons=N] [type=mouse\|touch\|pen] [thing=H]` | A pointer press at column 5, row 5; also `up`, `move`, `enter`, `leave`, `cancel` |
| `10 wheel DX DY` | A wheel |
| `focus`, `blur`, `hide`, `show`, `close` | The page gaining or losing the keyboard, the tab hidden or shown, the page closing |
| `navigate script\|link\|key\|browser DESTINATION` | A navigation to answer |

The page hears a key only when its manifest claims it, as in the browser. The browser cannot yet record a session in this form.

## 6. The network in the runner

`--network` says what a page's requests reach:

| Mode | The requests |
|---|---|
| `none` | Fail; the default for `run` |
| `folder` | Same-origin GET and HEAD of the channel's own files are answered from its folder; the default for `render` |
| `mock FILE` | Answered from a table; when its entries are used up, the last is used again |
| `replay FILE` | Answered from a table, and fail when its entries are used up |
| `record FILE` | Reach the network, and are written to FILE as a table |
| `live` | Reach the network |

`live` and `record` run the script unconfined and in real time; `--serve DIR` serves a folder locally for them. To try a page against your own back end, give its address too: `--channel-url http://127.0.0.1:8090/regisdemo/ --network live`.

A table lists each request and what answers it, step by step, each step a number of ticks after the request:

```text
# A server that offers the socket: it opens, greets, and closes.
request socket GET wss://channel.test/socket
+2 opened
+10 message text welcome aboard
+70 closed 1000 clean bye
```

| Line | Meaning |
|---|---|
| `request fetch\|events\|socket METHOD URL` | A request of `fetch`, `EventSource` or `WebSocket` |
| `head STATUS [type=basic\|cors\|opaqueredirect] [url=URL] [redirected]`, then `header NAME: VALUE` lines | A response's head |
| `body BYTES`, `end` | Its body, and its end |
| `fail network\|abort\|timeout [REASON]` | A failure |
| `opened [PROTOCOL]`, `event TYPE ID DATA`, `retrying` | An event stream's opening, an event (`-` for none), a retry |
| `message text\|binary BYTES`, `closed CODE clean\|unclean [REASON]` | A socket's message and closing |

In BYTES, `\n`, `\t`, `\\` and `\xHH` are escapes. A mock's addresses are on the run's channel address, `https://channel.test/` unless `--channel-url` names another. neoteletext-channel-scriptdemo's `runs/141/` and `runs/142/` keep an event stream and a socket so.

## 7. Checking files with `neottx`

| Command | Answers |
|---|---|
| `neottx check FILE...` | Whether page files, ReGIS and NAPLPS pictures are well made; exit status 4 on an error |
| `neottx check --descriptor channel.ttx FILE...` | The same, and whether links to other services name one the file lists |
| `neottx list FILE -v` | What the reader made of a page file, line by line, with its diagnostics and `LG` lines |
| `neottx text FILE PAGE`, `neottx render FILE PAGE -o OUT.png` | What a page says, and how it looks; a `.t42` with a picture draws the picture |
| `neottx sound check FILE` | Whether a sound file or stream file reads as the browser reads it |
| `neottx probe ADDRESS --select PAGE` | Whether a channel answers as a receiver expects, page by page; `--allow-local 127.0.0.1` for a local one |

## 8. Diagnostic environment variables

| Variable | What it does |
|---|---|
| `NEOTELETEXT_AUDIO_TRACE` | The sound helper traces what it does to standard error, and the decoder reports a script's sound plays that started nothing |
| `NEOTELETEXT_FRAME_TRACE` | The interface reports every frame and its cost |
| `NEOTELETEXT_SCRIPT_RUN` | Not the browser's: the channels' scripts that run kept runs find the runner by it |

A debug build also reads `NEOTELETEXT_BACKGROUND`, which opens the window without taking the focus. The browser reads other `NEOTELETEXT_` variables for its own processes; they are not for authors.

## 9. What there is not

- No script debugger, no breakpoints and no view of a script's source in the browser. The log, the runner's pictures at chosen ticks and `--watch` are the tools.
- No overlay of a script's budget in the browser.
- No way to play a traffic recording back.
- No recording of a session in the browser for the runner's `--input`.
