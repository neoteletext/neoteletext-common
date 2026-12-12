# Getting started

In about half an hour this tutorial makes a small NeoTeletext channel of five pages: a static page, a page whose script draws over it, a page that is a script alone, a ReGIS picture and a page that plays a sound. You build it into a folder, test its scripts with no browser, open it in the browser and learn how it is deployed. [`creating-a-channel.md`](creating-a-channel.md) goes deeper into each step, and [`teletext-reference.md`](teletext-reference.md) covers everything a teletext page can hold.

Every file below was built and every command run for this guide on 13 December 2026, on Linux, except the browser itself (section 8) and the deployment (section 9), which say so. The tools were `neottx` from `neoteletext-renderer-teletext` and `neoteletext-script-run` from the browser's integration branch `integrate-2026-12-06b`.

## 1. What a channel is

A **channel** is a folder of files on a web server. Its address is the folder's address, ending in `/`, such as `https://app.neottx.com/hello/`. The browser reads the files it needs from the folder:

| File | What it is |
|---|---|
| `channel.ttx` | The channel's settings, as JSON: its name, its first page, and which pages have scripts |
| `NNN.tti` or `NNN.t42` | A page file: page `NNN` as teletext, in text (TTI) or as packets (T42) |
| `NAME.js` | A script: JavaScript the browser runs, confined, to draw a page or answer the viewer |
| `NAME.ttau` | A sound file of short sounds a script plays |

A page is 40 columns by 25 rows, with page numbers from `100` to `8FF`. A script page is written against the browser's script API, `nt`, version 3, which [`script-api.md`](../docs/script-api.md) defines. There is no server program to write: a channel that needs one of its own uses one of the two generic back ends ([`backends.md`](backends.md)).

## 2. The tools

| Tool | Where it comes from | Used for |
|---|---|---|
| `neottx` | `neoteletext-renderer-teletext`: `cargo build --release -p neoteletext-cli`, giving `target/release/neottx` | Checking and drawing pages, writing pictures and sound files |
| Node 22.18 or later | Your system | Running the build; it runs `.ts` files itself |
| TypeScript | npm, by the channel's `package.json` | Compiling the pages' scripts |
| `neoteletext-ui-components` | `npm pack` in its repository | Its `types/nt.d.ts`, the declarations of the script API |
| `ffmpeg` with libopus | Your system | Encoding the sound |
| `neoteletext-script-run` | The browser's repository: `cd native && cargo build --release -p neoteletext-script-run`, giving `native/target/release/neoteletext-script-run` | Running a script page with no browser (section 7) |
| The NeoTeletext browser | The browser's repository (section 8) | Looking at the channel |

Put `neottx` on your path. Both Rust repositories pin their toolchain in `rust-toolchain.toml`, so `cargo` fetches the right one. The browser's build reads the teletext engine from a checkout of `neoteletext-renderer-teletext` at a path its `native/Cargo.toml` names, so keep the repositories side by side as that file expects.

## 3. The folder and the static page

Make the channel's repository, with a folder for the files that are copied as they are:

```sh
mkdir -p hello/channel hello/pages hello/pictures hello/sounds hello/vendor
cd hello
```

`channel/channel.ttx` names the channel, the page it opens at and the two pages that are scripts alone:

```json
{
  "name": "Hello",
  "initial_page": "100",
  "scripts": {
    "pages": { "120": "clock.js", "300": "chime.js" }
  }
}
```

The reader of `channel.ttx` is strict: an unknown member, a repeated one or a value of the wrong form refuses the whole file, and the channel does not open. A key of `scripts.pages` is a page, `NNN`, or one sub-page, `NNN/SSSS`, and names that page alone.

`channel/100.tti` is the first page, a static page:

```text
DE,Hello
PN,10000
SC,0000
PS,8000
OL,1,Hello, teletext
OL,3,This is a static page: a page file in
OL,4,the channel's folder, shown as it is.
OL,6,110 A page file with a script
OL,7,120 A JavaScript page
OL,8,200 A ReGIS picture
OL,9,300 A sound
FL,110,120,200,300,100,100
```

`PN,10000` starts page 100, `SC,0000` gives its sub-code, `PS,8000` its status, `OL,n,text` writes row `n`, and `FL` links the four coloured keys to pages 110, 120, 200 and 300. `DE` is the page's title. Look at it:

```sh
neottx text channel/100.tti 100
neottx check channel/100.tti
```

`check` prints nothing and exits with status 0 when the page is well made. Colours, mosaics and double height are control codes in the row text: [`creating-a-channel.md`](creating-a-channel.md) section 5 shows how to write them.

## 4. A script page

A script is a classic script, not a module, run in strict mode. It must begin, at its first byte, with its **manifest**: a comment that opens with exactly `/*! nt` and holds one JSON object. The manifest says which API version the script is written for (3, the only one the browser runs), which renderer it draws on, and what it asks for: keys, ticks, sound files, the network.

`pages/clock.ts` writes the time on row 6 once a second:

```ts
/*! nt
{ "api": 3, "renderer": "teletext", "tick": 60 }
*/
// The time on row 6, written again once a second: the manifest's "tick"
// asks for one tick event in 60, and the clock runs at 60 ticks a second.

const TIME_ROW = 6;
const TIME_COLUMN = 2;

const tt = nt.teletext;

function showTime(): void {
  const time = new Date().toTimeString().slice(0, 8);
  tt.page.put(TIME_ROW, TIME_COLUMN, time, { foreground: "yellow", size: "double-height" });
}

nt.page.title = "A clock";
showTime();
nt.addEventListener("tick", showTime);
```

The script is used twice. Page 120 has no page file, so `channel.ttx`'s entry makes it a **JavaScript page**: it opens blank and the script draws all of it. Page 110 is a page file that names the script itself, with a `JS` line after its `PN` line. The page file is shown first, exactly as it would be with no script, and the script then draws over it. `channel/110.tti`:

```text
DE,The clock over a page file
PN,11000
SC,0000
PS,8000
JS,clock.js
OL,1,A clock
OL,3,These rows are the page file's. The
OL,4,script writes the time on row 6.
OL,22,Type 100 for the index.
```

When a page file's `JS` line and `channel.ttx` both name a script for one page, the page file's wins and the other is not fetched.

`pages/chime.ts`, page 300, plays a sound when the viewer presses Enter. Its manifest claims the Enter key, which the page hears only because it is named, and names the sound file it loads:

```ts
/*! nt
{ "api": 3, "renderer": "teletext", "keys": ["Enter"], "sounds": ["chime.ttau"] }
*/
// Enter plays the sound labelled "chime" from chime.ttau, a sound file in
// the channel's folder that the manifest names.

const tt = nt.teletext;
const GAIN = 80;

nt.page.title = "A chime";
tt.page.put(1, 2, "A chime", { foreground: "cyan", size: "double-height" });
tt.page.put(4, 2, "Press Enter to hear it.", { foreground: "white" });

void (async () => {
  const file = await nt.sound.load("chime.ttau");
  const chime = file.handle("chime");
  if (chime === undefined) {
    console.error("chime.ttau has no sound labelled chime");
    return;
  }
  nt.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.repeat) return;
    event.preventDefault();
    nt.sound.channels[0].play(chime, { gain: GAIN });
  });
})();
```

A classic script has no top-level `await`, so the load is inside an asynchronous function. `nt.sound.channels` are the mixer's four channels.

## 5. A picture and a sound

**The picture.** A page can be a ReGIS or NAPLPS picture of 960 by 540 instead of teletext. A page file carries one in its T42 records, and `neottx convert --to channel` writes it. `pictures/harbour.regis` is a ReGIS picture: a blue screen, a yellow sun and a caption.

```text
S(E)
W(I(B))P[0,0]V(W(S1[,539]))[959]
W(I(Y))P[720,145]F(C[+50])
W(I(W))P[40,40]T(S3)'Harbour'
```

`pictures/200.tti` is the teletext page that carries it. Its row 1 is what a receiver with no ReGIS shows.

```text
DE,A picture
PN,20000
SC,0000
PS,8000
OL,1,A ReGIS picture
```

Check the picture and draw it:

```sh
neottx check pictures/harbour.regis
neottx render pictures/harbour.regis 100 -o harbour.png
```

**The sound.** A sound file holds short sounds in Opus, mono, at 48 kHz, in 20-millisecond packets at a constant rate. Make a chime and encode it:

```sh
ffmpeg -f lavfi -i "sine=frequency=880:duration=0.6" -ac 1 -ar 48000 -c:a libopus -b:a 16k -vbr off -frame_duration 20 sounds/chime.opus
```

For a recording of your own, put `-i yours.wav` in place of the generated tone. The build packs it into `chime.ttau` with the label `chime`, which the script asks for.

## 6. The build

The build writes the whole channel to `dist/hello/`: the files of `channel/` as they are, each page of `pages/` compiled to `NAME.js`, page 200's file with its picture, and the sound file.

Take the component library's release for its declarations of `nt`. In `neoteletext-ui-components`:

```sh
npm pack --pack-destination ../hello/vendor
```

That runs its own build first and writes `neoteletext-ui-components-0.1.0.tgz`. Then `package.json`:

```json
{
  "name": "neoteletext-channel-hello",
  "private": true,
  "type": "module",
  "scripts": { "build": "node build.ts" },
  "devDependencies": {
    "neoteletext-ui-components": "file:vendor/neoteletext-ui-components-0.1.0.tgz",
    "typescript": "7.0.2"
  }
}
```

`tsconfig.json` checks and compiles the pages as the script host runs them: ES2023, no DOM and no Node, with the API's declarations. `"moduleDetection": "force"` checks each page in a scope of its own, as each runs in its own context, so two pages may both have a `tt`; with `"module": "preserve"` the compiler writes neither an `export` nor a `"use strict"` line, and `"removeComments": false` keeps the manifest.

```json
{
  "compilerOptions": {
    "target": "es2023",
    "lib": ["es2023"],
    "types": ["neoteletext-ui-components/nt"],
    "strict": true,
    "module": "preserve",
    "moduleDetection": "force",
    "removeComments": false,
    "newLine": "lf",
    "rootDir": "pages"
  },
  "include": ["pages"]
}
```

`build.ts`:

```ts
// `npm run build`: the channel's folder, dist/hello/, made from channel/
// (copied as it is), pages/ (compiled), pictures/ and sounds/ (by neottx).

import { execFileSync } from "node:child_process";
import { cpSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";

const NAME = "hello";
const OUTPUT = join("dist", NAME);
const NEOTTX = process.env["NEOTTX"] ?? "neottx";
// A script begins with its manifest, at its first byte.
const MANIFEST_OPENS = "/*! nt";

function run(program: string, ...args: string[]): void {
  execFileSync(program, args, { stdio: "inherit" });
}

rmSync("dist", { recursive: true, force: true });
rmSync("tmp", { recursive: true, force: true });
cpSync("channel", OUTPUT, { recursive: true });

// The pages: checked, then compiled to dist/hello/NAME.js.
run(join("node_modules", ".bin", "tsc"), "-p", "tsconfig.json", "--outDir", OUTPUT);
for (const name of readdirSync(OUTPUT).filter((file) => file.endsWith(".js"))) {
  if (!readFileSync(join(OUTPUT, name), "utf8").startsWith(MANIFEST_OPENS)) {
    throw new Error(`${name} does not begin with its manifest`);
  }
}

// The picture: neottx writes a whole channel folder, of which page 200's
// file is the one kept.
run(NEOTTX, "convert", "pictures/200.tti", "--to", "channel", "-o", "tmp/picture", "--page", "200/0000", "--regis", "pictures/harbour.regis");
cpSync(join("tmp", "picture", "200.t42"), join(OUTPUT, "200.t42"));

// The sound file the chime page loads.
run(NEOTTX, "sound", "pack", join(OUTPUT, "chime.ttau"), "--opus", "chime=sounds/chime.opus");

console.log(`${OUTPUT}: ${readdirSync(OUTPUT).join(" ")}`);
```

Install and build:

```sh
npm install --ignore-scripts
npm run build
```

```text
dist/hello/chime.ttau: chime: opus, 0.60 s, 1240 bytes
dist/hello/chime.ttau: 1 sounds, 1298 bytes
dist/hello: 100.tti 110.tti 200.t42 channel.ttx chime.js chime.ttau clock.js
```

`neottx convert` never writes over a folder that is there, which is why the build clears `tmp/` first. Check what was built:

```sh
neottx render dist/hello/200.t42 200 -o 200.png
neottx sound check dist/hello/chime.ttau
```

## 7. Testing without a browser

`neoteletext-script-run` runs a page of a channel's folder as the browser would, as fast as the computer allows, and keeps what it drew and played. Its date is fixed at 1 January 2027, 00:00 UTC, so a run is the same every time.

```sh
neoteletext-script-run run dist/hello --page 110 --ticks 120 --out tmp/run-110
```

It prints the script's log, then a report: whether the script ran, its steps, its output, its requests, its sound and its use of every bounded resource. `tmp/run-110/` holds `tick-000119.png`, the screen at the last of the 120 ticks (two seconds), with the page file's rows and the time, `00:00:01`, in yellow; `log.txt`; `budget.json`; and `sound.wav`. `--page` takes a sub-page too, `110/0001`; `--png-at 0,60,119` keeps the screen at those ticks.

A run is confined as the browser confines a script. On Ubuntu that needs the AppArmor profile the browser's `scripts/apparmor-development.sh` installs, which covers the browser checkout's own build folder; if confinement fails the runner says so and runs nothing. `--unconfined` runs a script you trust in the runner's own process. The runs for this guide were made so, with a runner built outside that folder.

**Input.** The viewer's keys and clicks are a file of timed events, one a line: the tick, then the event. `runs/300/input.txt`:

```text
# Enter, half a second in.
30 key Enter
```

```sh
neoteletext-script-run run dist/hello --page 300 --ticks 120 --input runs/300/input.txt --out tmp/run-300
```

The report's `sound:` line counts what the page played, and `tmp/run-300/sound.wav` holds the chime, 48 kHz mono.

**Keeping a run.** `--expect DIR --bless` keeps a run's pictures, log, budget and sound in `DIR`; `--expect DIR` alone runs again and compares, exiting with status 1 and naming each difference when anything changed:

```sh
neoteletext-script-run run dist/hello --page 110 --ticks 120 --expect runs/110/expect --bless
neoteletext-script-run run dist/hello --page 110 --ticks 120 --expect runs/110/expect
```

```text
kept 4 files in runs/110/expect (version 1 of the set)
matched the 4 kept files in runs/110/expect (version 1 of the set)
```

Commit `runs/` with the channel. [`creating-a-channel.md`](creating-a-channel.md) section 19 shows how the channels keep a list of runs and check them all, and [`debugging.md`](debugging.md) section 5 lists the runner's options.

## 8. Opening it in the browser

Serve the built folder. Any server that does not call the files `text/html` will do for this channel, and Python's does:

```sh
cd dist
python3 -m http.server 8000
```

Open `http://127.0.0.1:8000/hello/` in the browser. The browser reaches nothing on this computer or the local network unless it is started with `--allow-local-ips`:

```sh
neoteletext --allow-local-ips=localhost http://127.0.0.1:8000/hello/
```

Page 100 opens. Type `110`, `120`, `200` or `300`, or press the coloured keys. On page 300, Enter plays the chime. Option-Command-I on macOS, Control-Shift-I elsewhere, opens the developer console, whose Log tab shows each script's `console` lines ([`debugging.md`](debugging.md)).

The browser is built from its repository, `neoteletext-browser`; no release is published yet. Its `CLAUDE.md` lists its commands, and on Linux it needs the AppArmor profile of section 7. Its program, `neoteletext`, is built in `native/target/` and finds its other processes beside itself. This section was not run for this guide: the browser's options and keys are as its code has them.

**Opening the folder from disk.** The browser's Open Folder (Option-Command-O on macOS, Control-Alt-O elsewhere) opens `dist/hello/` with no server, but it reads only the page files there. Page 110, whose page file names its script, runs it; page 120, which only `channel.ttx` names, and the sound of page 300 need the folder served, because a folder opened from disk has no `channel.ttx` and no sound files.

## 9. Deploying

A channel is published by copying its built folder to a web host. Media types matter: the browser refuses a script not served as JavaScript, a page file served as anything but TTI, T42, plain text or `application/octet-stream`, a sound file served as anything but `application/x-teletext-audio` or `application/octet-stream`, and a `channel.ttx` served as `text/html`. Python's server above sends acceptable types; [`backends.md`](backends.md) section 4 gives the full table the back ends use.

NeoTeletext's own channels are served together, each at `https://app.neottx.com/<short name>/`, by `neoteletext-channel-home`'s `deploy/`: every channel's repository is a checkout beside home, named `neoteletext-channel-<short name>`, and its build is in `dist/<short name>/`. To add one, it is listed in home's `src/channels.ts`, built with `npm run build` in its own repository, and gathered with home's `node deploy/assemble.ts`; [`creating-a-channel.md`](creating-a-channel.md) section 21 has the steps. That was not run for this guide, and a deployment to the production server is the owner's to make.

## 10. Where next

- [`creating-a-channel.md`](creating-a-channel.md): the whole of a channel, from TTI to the component library, sub-page files and kept runs.
- [`backends.md`](backends.md): a page that talks to a server of its own.
- [`debugging.md`](debugging.md): the developer console, the runner and the browser's diagnostics.
- [`script-api.md`](../docs/script-api.md): the script API, `nt`.
- [`teletext-reference.md`](teletext-reference.md): everything a teletext page can hold.
