# Creating a channel

This guide takes a programmer who has never heard of teletext from nothing to a published channel. You will write pages by hand and put them on a web host, then give pages scripts that the browser runs, draw pages with the component library, add pictures and sound, test the scripts with no browser, and deploy the channel. [`getting-started.md`](getting-started.md) is the same road in half an hour. [`teletext-reference.md`](teletext-reference.md) covers everything a teletext page can hold, [`script-api.md`](../docs/script-api.md) everything a script can do, and [`backends.md`](backends.md) the servers a channel's pages may talk to.

Sections 3 to 11, the static pages, were run against `neottx` at `fecedf4` on 1 and 2 November 2026, and the output shown is what the tools printed, with the local port written as `8000`. Sections 12 to 22 were written on 13 December 2026 from the code of the browser's integration branch `integrate-2026-12-06b`, the engine's `integrate-2026-12-12`, the component library at `67e0657` and the channels of that day. Each says what in it was run and what was only read.

## 1. What you are making

Teletext was the text service of analogue television. A broadcaster sent a set of numbered pages round and round in the spare lines of the picture, and a television caught the page you asked for by number. The pages were 40 characters by 25 rows, in eight colours, with blocky graphics made of characters.

NeoTeletext keeps the pages and replaces the broadcast. A **channel** is a teletext service on the web: a folder of files on a web server. A **receiver** opens it: the NeoTeletext browser, or the `neottx` command. The folder holds:

| File | What it is |
|---|---|
| `channel.ttx` | The channel's settings, as JSON |
| `NNN.tti`, `NNN.t42` | Page files: a page as text (TTI) or as packets (T42) |
| `NNN/SSSS.t42`, `NNN/P.sub` | A large page's sub-pages, each in a file of its own, and the lists of them |
| `index.t42` | Pages bundled, so the channel opens with one request |
| `contents.txt` | The channel's table of contents |
| `NAME.js` | Scripts: JavaScript the browser runs to draw a page or answer the viewer |
| `NAME.ttau` | Sound files and stream files a script plays |

A page is a page file, a page file and a script, or a script alone. A script runs in the viewer's browser, confined, and can draw, take the viewer's keys and pointer, play sound, and reach the network through the web's own `fetch`, `EventSource` and `WebSocket`. So any page can answer the viewer, and a channel needs no program of its own on the server. A channel whose pages keep shared state, such as a guestbook or a poll, adds an app on one of the two generic back ends ([`backends.md`](backends.md)).

The Rust server and its TypeScript and Python kits, which once ran a channel as a program speaking a push protocol, are retired (DEC-7644), and nothing new is built on them.

Start with static pages even if you want scripts. A script page is drawn on the same grid, and it is quicker to learn with a file.

The words used in this guide:

| Word | Meaning |
|---|---|
| Page | One screen, with a number such as `100` |
| Sub-page | One of several screens that share a page number |
| Row | A line of a page, 0 to 24 |
| Packet | The 42 bytes that carry one row. You will rarely see one |
| TTI | The text file format pages are written in |
| T42 | The binary format of packets, 42 bytes each |
| Fastext | The four coloured keys that lead to other pages |
| Script | A JavaScript file the browser runs for a page, or for the whole channel |
| Manifest | The comment a script begins with, saying what it asks for |

## 2. Get the tools

**`neottx`** is the command-line receiver and page tool. Every section uses it. Build it from `neoteletext-renderer-teletext`, with the Rust the repository pins:

```
cd neoteletext-renderer-teletext
cargo build --release -p neoteletext-cli
```

The program is `target/release/neottx`. Put it on your path. On macOS it prints a note on standard error that its sandbox is not built there; the output below leaves that note out. Its picture converter, `neottx-picture`, is a program of its own: `cargo build --release -p neoteletext-picture-cli`.

**For scripts you also need:**

- **Node 22.18 or later.** It runs `.ts` files itself, so a channel's build is TypeScript with no compile step of its own.
- **TypeScript,** from npm by the channel's `package.json`, and the script API's declarations, `types/nt.d.ts` of the component library `neoteletext-ui-components` (section 14).
- **`neoteletext-script-run`,** which runs a script page with no browser (section 19). Build it in the browser's repository: `cd native && cargo build --release -p neoteletext-script-run`.
- **The NeoTeletext browser,** built from the same repository; [`getting-started.md`](getting-started.md) section 8 says how to open a channel in it.
- **`ffmpeg` with libopus,** for sound.

## 3. What a page is

A page is a grid of 40 columns by 25 rows. Each cell holds one 7-bit code. There are 8 colours, and no fonts or sizes to choose beyond double height. Pages are drawn in Noto Teletext, the one font, and neither a page nor a channel can name another.

**A cell is either a character or a control code.** A control code changes the colour or the style for the rest of the row, and it takes up a cell, which shows as a space. So a colour change costs a column, and a row is at most 39 characters if it starts with a colour. Every row starts white on black.

**The rows have jobs.**

| Row | What it is |
|---|---|
| 0 | The header. Columns 0 to 7 are the receiver's. Columns 8 to 39 are yours |
| 1 to 23 | Your page |
| 24 | The prompts for the coloured keys |

**Row 0, columns 0 to 7, belong to the receiver.** Nothing a page sends can write there. The receiver shows the page number and its security marks in them, so a page can never forge them. `P100` is page 100. `P1--` is a number being typed. `P100/02` is a sub-page's place. A red `100 !` means the page came over plain `http`, and `LEAVE?` means a link is about to leave the channel. Text you put in those eight columns is thrown away, so start your header text at column 8.

**Page numbers are three hexadecimal digits**, `100` to `8FF`. The first digit is the **magazine**, 1 to 8, which is only a way of grouping pages. A viewer types digits, so the 800 pages from `100` to `899` can be typed. A page such as `1A0` can be reached only by a link. Do not use `mFD`, `mFE` or `mFF` in any magazine, or `1BE` or `1F0`: the standard reserves them. A channel opens at page 100 unless it says otherwise.

**A page can have sub-pages:** several screens under one number, up to 8,190. Each has a four-digit hexadecimal sub-code, `0000` to `3F7E`. `3F7F` means "no particular sub-page". A page with one screen normally has sub-code `0000`. On television sub-pages rotated by themselves. In NeoTeletext a sub-page is exactly a page, with an address of its own, and the viewer steps through them.


## 4. A static channel in five minutes

Make a folder and one page. A page file is named by its page number, with capital letters for any hexadecimal digits.

```sh
mkdir news
cd news
cat > 100.tti <<'EOF'
PN,10000
SC,0000
PS,8000
OL,0,        EXAMPLE NEWS
OL,1,Hello, teletext
OL,3,This is page 100.
EOF
```

Look at it:

```sh
neottx text 100.tti 100
```

```text
P100    EXAMPLE NEWS
Hello, teletext

This is page 100.
```

The rest of the output is blank rows. Put it on a web server. Any server will do, so for now use Python's, from the folder above:

```sh
cd ..
python3 -m http.server 8000
```

In another terminal, open it as a receiver does. `--allow-local` is needed because receivers refuse addresses on the local network unless told otherwise.

```sh
neottx probe http://127.0.0.1:8000/news/ --allow-local 127.0.0.1
```

```text
channel     http://127.0.0.1:8000/news/
entry file  read: "127.0.0.1/news"
initial     page 100
protocol    no push connection: a static channel, read by its files
selection   100: a page in 9 ms
result      no fault
```

That folder is a channel. The address must end in `/`. `probe` waits 10 seconds for a push connection, which only a channel of the retired server had, before it says a channel is static, so give it a moment.

To look at it properly, in a terminal:

```
neottx view http://127.0.0.1:8000/news/ --allow-local 127.0.0.1
```

Everything else is optional. The rest of this part makes the page worth reading.

## 5. Writing a page in TTI

Leave the web server running, and work in the `news` folder from here to section 11.

```sh
cd news
```

A TTI file is plain text, one command a line: two letters, a comma, then the arguments. Lines end in LF or CR LF.

| Line | What it does |
|---|---|
| `PN,mppss` | Starts a page or sub-page. `mpp` is the page number. `ss` is a decimal count that only numbers sub-pages in the file |
| `SC,ssss` | The sub-code, four hexadecimal digits. Without it the sub-code is 0000 |
| `PS,xxxx` | Page status, hexadecimal. Use `8000`, and section 7 says how it picks a language |
| `DE,text` | A description, which is the page's title. Before the first `PN` it applies to the whole file |
| `OL,n,text` | Row `n` |
| `FL,r,g,y,c,5,i` | The Fastext links, section 8 |
| `LN`, `LK`, `LT` | Links, section 8 |
| `RE,x` | The character set group, section 7 |
| `LG,level,text` | A log line for you, not the viewer. `level` is `E`, `W` or `I`. `neottx list FILE -v` prints it |
| `CK,considered,name` | Silences one `neottx check` warning on this page. `name` is `page-number-not-shown`, `no-other-route` or `hidden-content` |

Only `PN` and `OL` are needed: `PN,10100` and `OL,1,Hello` make a whole page. A row need not be 40 characters long, as the reader fills the rest with spaces. Keep every row within 40 codes: the reader cuts a longer one.

Each byte of `OL` text is one cell. Most characters are themselves, but a few ASCII codes show something else in the English set: `#` shows `£`, `_` shows `#`, `[` shows `←`, `]` shows `→`, `^` shows `↑`, `\` shows `½`, `` ` `` shows `—`, `{` shows `¼`, `|` shows `‖`, `}` shows `¾` and `~` shows `÷`.

### Control codes

A control code in `OL` text is the escape byte, 0x1B, followed by a letter: the code plus 0x40. A real escape byte is awkward to type, so set one in a shell variable and write pages in an unquoted here-document. In one, `$`, a backtick and `\` in your text need a backslash.

```sh
E=$(printf '\033')
```

| Write | Code | Effect |
|---|---|---|
| `${E}A` to `${E}G` | 0x01 to 0x07 | Text in red, green, yellow, blue, magenta, cyan, white |
| `${E}H` / `${E}I` | 0x08, 0x09 | Flash on / off |
| `${E}L` / `${E}M` | 0x0C, 0x0D | Normal height / double height |
| `${E}Q` to `${E}W` | 0x11 to 0x17 | Mosaics in red, green, yellow, blue, magenta, cyan, white |
| `${E}X` | 0x18 | Conceal, until the viewer reveals it |
| `${E}Y` / `${E}Z` | 0x19, 0x1A | Contiguous / separated mosaics |
| `${E}\\` | 0x1C | Black background. The here-document needs the second backslash |
| `${E}]` | 0x1D | New background: the current colour becomes the background |
| `${E}^` / `${E}_` | 0x1E, 0x1F | Hold / release mosaics |

`${E}@` and `${E}P` are black text and black mosaics. Double width and double size, `${E}N` and `${E}O`, are Level 2.5 codes. Reference section 3 has them all, with boxes.

A background takes two cells: the colour, then `${E}]`. After that you give the text its own colour:

```sh
cat > 100.tti <<EOF
DE,Front page
PN,10000
SC,0000
PS,8000
OL,0,        EXAMPLE NEWS
OL,1,${E}D${E}]${E}C${E}M Example News
OL,4,${E}AHeadlines ${E}G101
OL,5,${E}BSport     ${E}G102
OL,6,${E}FPictures  ${E}G300
OL,8,${E}C${E}HFlashing yellow${E}I steady now
OL,10,${E}T${E}]${E}GWhite on blue, all the way across
OL,12,${E}R${E}?${E}?${E}?${E}?${E}?${E}? ${E}Ggreen blocks
LN,R,101,Headlines
LN,G,102,Sport
LN,Y,300,Pictures
LN,I,100,
EOF
```

**Double height** covers the row below, which is not shown, so leave it empty. That is why there is no `OL,2`.

### Mosaics

After a mosaic colour, each cell is a block of six **sixels**, two across and three down. A code is 0x20 plus the bits of the sixels that are on:

| | Left | Right |
|---|---|---|
| Top | 0x01 | 0x02 |
| Middle | 0x04 | 0x08 |
| Bottom | 0x10 | 0x40 |

`#` (0x23) is the top two. `,` (0x2C) is the middle two. `p` (0x70) is the bottom two. `5` (0x35) is the left column, and `j` (0x6A) the right. A full block is 0x7F, which the escape form writes as `${E}?`. Capital letters, 0x40 to 0x5F, stay letters in mosaic mode.

Text after mosaics needs a text colour, or it comes out as blocks.

```sh
cat > 300.tti <<EOF
DE,Pictures
PN,30000
SC,0000
PS,8000
OL,0,        EXAMPLE NEWS
OL,1,${E}CMosaics
OL,3,${E}V${E}Y7#k${E}Z7#k${E}G contiguous, then separated
OL,5,${E}Q${E}?${E}R${E}?${E}S${E}?${E}T${E}?${E}U${E}?${E}V${E}?${E}W${E}?${E}G the seven colours
OL,7,${E}C${E}XThe answer is 42${E}G press reveal
EOF
```

To see a page as a picture, not as text:

```sh
neottx render 300.tti 300 -o 300.png --scale 2
```

`neottx qr TEXT --page PAGE OUT.tti` writes a QR code as mosaics. `neottx-picture photo.jpg page.tti` turns a photograph into a page of mosaics, and the engine's `scripts/image-to-teletext.py` does the same. A picture drawn in lines and fills rather than mosaics is a ReGIS or NAPLPS page (section 16).

### Sub-pages

Put each sub-page in the one file, each with its own `PN` and `SC`. Give every one an `SC`: without it they all share sub-code 0000, and the last replaces the others.

```sh
cat > 102.tti <<EOF
DE,Sport
PN,10201
SC,0001
PS,8000
OL,0,        EXAMPLE NEWS
OL,1,${E}CSport, page 1 of 3
OL,3,Football
PN,10202
SC,0002
PS,8000
OL,0,        EXAMPLE NEWS
OL,1,${E}CSport, page 2 of 3
OL,3,Cricket
PN,10203
SC,0003
PS,8000
OL,0,        EXAMPLE NEWS
OL,1,${E}CSport, page 3 of 3
OL,3,Tennis
EOF
neottx list 102.tti | head -1
neottx text 102.tti 102/0002 | head -4
```

```text
102  sub-pages   3  receptions     3  errors     0  [0001 0002 0003]
P102    EXAMPLE NEWS
 Sport, page 2 of 3

Cricket
```

Sub-codes are hexadecimal, but the code of practice numbers sub-pages in decimal, so use `0001` to `0079`, skipping `000A`, in ascending order. `neottx view` steps through them with Left and Right. In the runs for this guide it opened such a page at the file's last sub-page, and Right went on to the first.

## 6. Writing a page with `neottx write-text`

`neottx write-text` turns a UTF-8 text file into a page. It breaks lines at 40 columns, at spaces where it can, and chooses every code for you. You choose the set.

```sh
cat > bonjour.txt <<'EOF'
Bonjour à tous
Ça coûte 5 €, déjà vu
EOF
neottx write-text --set french --page 200 bonjour.txt 200.tti
neottx text 200.tti 200 | head -3
```

```text
200.tti: 2 rows, 3 X/26 triplets
P200
Bonjour à tous
Ça coûte 5 €, déjà vu
```

The first line is on standard error. It fills rows 1 to 23 and leaves row 0 and row 24 for you, so a file of more than 23 rows is refused. A character the set cannot write is refused, naming it. Nothing is dropped or replaced silently:

```text
neottx: bad.txt: line 1: the set has no 'П' (U+041F)
```

The command's help lists only some sets. The whole list is in section 7. It takes no colours: for those, edit the `OL` lines it wrote.

## 7. Languages and character sets

A G0 set is the 96 characters a page's rows can show. Each language has one. A page says which by a **designation**, a seven-bit number made of a four-bit **group** and a three-bit **option**, in EN 300 706 Table 32. NeoTeletext adds its own groups, in values the standard reserves. Pages in those sets are unreadable on any other teletext decoder.

The numbers travel two ways:

- **The option alone,** in the header: control bits C12 to C14. This is all that very old sets used. The receiver has to supply the group, from its own region setting.
- **The whole designation,** in **packet X/28/0**, which a TTI file writes as an `OL,28` line. Use this every time.

`write-text` writes both. You will see a line like this in its output, here as `cat -v` prints it. It is packed binary, and is not for writing by hand:

```text
OL,28,@@H|gpCu_@|w^?KpZA`UB_wLs_w}w^?w]^?_^?}_wM@@
```

**By hand, use `RE` and `PS`.** `RE` gives the group, and `PS` the option. A page with `RE` needs no `OL,28`, because the reader builds X/28/0 from those two lines. The row text is then the set's own codes, which is why this Russian page reads as Latin letters in the file:

```sh
cat > 201.tti <<EOF
DE,By hand in Russian
PN,20100
SC,0000
PS,8080
RE,4
OL,1,Priwet, mir
EOF
neottx text 201.tti 201 | sed -n 2p
```

```text
Привет, мир
```

For sets in group 0, where the page's codes are mostly ASCII, `PS` alone does it: `PS,8200` with `OL,1,Gr}~e aus Berlin` is German, `Grüße aus Berlin`. `write-text` is easier for anything else, and is the only sensible way for Arabic and Hebrew, which it lays out for you in visual order, right to left.

This table is `crates/neoteletext-app/src/write_text/sets.rs` in the engine. For every row, a page written by hand with this `RE` and `PS` was drawn the same as `write-text`'s.

| `--set` | Group | Option | `RE` | `PS` |
|---|---|---|---|---|
| `english` | 0000 | 000 | `0` | `8000` |
| `german` | 0000 | 001 | `0` | `8200` |
| `swedish-finnish-hungarian` | 0000 | 010 | `0` | `8100` |
| `italian` | 0000 | 011 | `0` | `8300` |
| `french` | 0000 | 100 | `0` | `8080` |
| `portuguese-spanish` | 0000 | 101 | `0` | `8280` |
| `czech-slovak` | 0000 | 110 | `0` | `8180` |
| `polish` | 0001 | 000 | `1` | `8000` |
| `turkish` | 0010 | 110 | `2` | `8180` |
| `serbian-croatian-slovenian` | 0011 | 101 | `3` | `8280` |
| `romanian` | 0011 | 111 | `3` | `8380` |
| `estonian` | 0100 | 010 | `4` | `8100` |
| `lettish-lithuanian` | 0100 | 011 | `4` | `8300` |
| `cyrillic-serbian-croatian` | 0100 | 000 | `4` | `8000` |
| `russian-bulgarian` | 0100 | 100 | `4` | `8080` |
| `cyrillic-ukrainian` | 0100 | 101 | `4` | `8280` |
| `greek` | 0110 | 111 | `6` | `8380` |
| `hebrew` | 1010 | 101 | `A` | `8280` |
| `hausa-fula` | 0101 | 000 | `5` | `8000` |
| `west-african` | 0101 | 001 | `5` | `8200` |
| `ewe` | 0101 | 010 | `5` | `8100` |
| `kabyle-tamazight` | 0101 | 011 | `5` | `8300` |
| `azerbaijani` | 0101 | 100 | `5` | `8080` |
| `kanuri-mossi` | 0101 | 101 | `5` | `8280` |
| `igbo` | 0101 | 110 | `5` | `8180` |
| `vietnamese` | 0101 | 111 | `5` | `8380` |
| `ukrainian` | 0111 | 000 | `7` | `8000` |
| `belarusian` | 0111 | 001 | `7` | `8200` |
| `macedonian` | 0111 | 010 | `7` | `8100` |
| `serbian` | 0111 | 011 | `7` | `8300` |
| `kyrgyz-mongolian` | 0111 | 101 | `7` | `8280` |
| `tatar` | 0111 | 110 | `7` | `8180` |
| `tajik` | 0111 | 111 | `7` | `8380` |
| `georgian` | 1011 | 000 | `B` | `8000` |
| `armenian` | 1011 | 001 | `B` | `8200` |
| `tifinagh` | 1011 | 010 | `B` | `8100` |
| `persian` | 1001 | 000 | `9` | `8000` |
| `urdu` | 1001 | 001 | `9` | `8200` |
| `pashto` | 1001 | 010 | `9` | `8100` |
| `sindhi` | 1001 | 011 | `9` | `8300` |
| `sorani` | 1001 | 100 | `9` | `8080` |
| `uyghur` | 1001 | 101 | `9` | `8280` |
| `balochi` | 1001 | 110 | `9` | `8180` |
| `arabic` | 1001 | 111 | `9` | `8380` |

The `PS` value is 0x8000 with C12 (0x0080), C13 (0x0100) and C14 (0x0200) set from the option, whose bits are C12, C13 and C14 in that order. Sets in the groups NeoTeletext added have Latin English as a second set, which row text reaches with the code 0x1B. `write-text` does this for you when a line mixes the two. In the sets that place a letter's marks by packet X/26, a page has room for about 16 packets of them, so a very dense page of Vietnamese can be refused. `write-text` says so.

**A channel cannot choose a font.** Every page is drawn in Noto Teletext. A `TF` line is an error in `neottx check`, and a `font` member refuses `channel.ttx`. A character the font lacks is drawn as a hollow box. A viewer can load another font in their own receiver, and that does not change what the page says.

## 8. Links and Fastext

Row 24 and the coloured keys are how people move around. There are two ways to write them.

**`LN` lines are the better way.** The receiver draws row 24 for you from the labels. `key` is `R`, `G`, `Y`, `C` for the four colours, or `I` for the Index key, which has no label. A label is at most 9 characters, or 8 for a link that leaves the channel.

```
LN,R,101,Headlines
LN,G,102,Sport
LN,Y,300,Pictures
LN,I,100,
```

**`FL` is the older way.** It gives six page numbers, red, green, yellow, cyan, a fifth link, and Index, with `8FF` for none. It draws nothing, so you write the prompts yourself in row 24:

```sh
cat > 101.tti <<EOF
DE,Headlines
PN,10100
SC,0000
PS,8000
OL,0,        EXAMPLE NEWS
OL,1,${E}CHeadlines
OL,3,Teletext returns to the web.
OL,5,${E}F100${E}G Front page
FL,100,102,300,8FF,8FF,100
OL,24,${E}A Front ${E}B Sport ${E}C Pictures
EOF
```

When a page has both, `LN` wins. Do not put text in row 24 of a page with `LN` lines: it is hidden, and `neottx check` warns you.

A link's **target** has one of these forms:

| Target | Leads to |
|---|---|
| `102` or `102:0002` | A page or sub-page of this channel |
| `news:101` or `news:101:0002` | A page of a channel named in `channel.ttx`'s `services` |
| `https://example.org/other/` | Another channel's folder, or a page file in one |
| `web:https://example.org/story` | A web page, for the receiver to open outside teletext |

Two more lines link the page's own content. A page may have eight of each:

| Line | Meaning |
|---|---|
| `LK,150,news:102` | Typing 150 on this page, or choosing the number printed on it, follows the link. The number should appear on the page. Never `web:` |
| `LT,2,0,8,news:300` | Row 2, from column 0, for 8 characters, is a link. Rows 1 to 23 |

`neottx view` follows `LN` and `FL` links. It did not follow an `LK` line when the number was typed, inside a channel or out of one, and it did not follow an alias. The browser's code handles both, and that was not run.

Keep the page number of every link visible in the page's text, such as "Sport 102". Without it, a page has no way to tell a viewer on a plain receiver where to go, and `neottx check` warns. A link that leaves the channel makes the receiver ask first: `neottx view` shows `LEAVE?` and wants the same key again.

## 9. The channel's own files

### `channel.ttx`

The channel's entry file: its settings, as JSON, whatever the extension says. It is optional, and with no such file a channel takes the defaults and has no scripts. It is at most 65,536 bytes.

```sh
cat > channel.ttx <<'EOF'
{
  "name": "Example News",
  "initial_page": "100",
  "refresh": 60
}
EOF
```

| Member | Holds | Default |
|---|---|---|
| `name` | The channel's name, at most 64 bytes | Its host and folder |
| `initial_page` | The page it opens at, `100` to `899` | `"100"` |
| `refresh` | Seconds, 5 to 86,400: how often the page on screen is fetched again | Never |
| `services` | Linked channels, for `name:mpp` targets. At most 16 | None |
| `aliases` | At most 16 page numbers that lead elsewhere on every page | None |
| `region` | The default character set group, 0 to 15 | The receiver's |
| `scripts` | The channel-level script and each page's script (section 12): `{ "channel": "channel.js", "pages": { "110": "clock.js" } }`. At most 800 pages | None |
| `push` | The retired server's live channel. A channel with `push` runs no script: its `scripts` member is ignored | None |

The reader is strict. **An unknown or repeated member refuses the whole file, and the channel does not open.** So does a value of the wrong form. `neottx probe` says why:

```text
said        DescriptorRejected(Unknown)
```

`services` and `aliases` look like this. A `name` is letters, digits and hyphens, at most 32 bytes. A `channel` is a folder's address, ending in `/`. An `https` channel may not name a plain `http` one.

```json
{
  "name": "My portal",
  "services": [
    { "name": "news", "display_name": "Example News", "channel": "https://example.org/news/" }
  ],
  "aliases": { "888": "news:101" }
}
```

`region` gives the group of a page that names none, so a channel in one language need not repeat `RE` on every page. `neottx --region` stands above it. `presentation`, which [DOC-2037](../PROTOCOL.html#DOC-2037) describes, is not built: the reader refuses it as an unknown member.

### `contents.txt`

The channel's table of contents, for the browser's contents view. `neottx contents` writes it from a folder of page files. A page's title is its `DE` line, or else its first row with text. Redirect it to the file, then edit it if you like:

```sh
neottx contents . > contents.txt
cat contents.txt
```

```text
s	Front page
p	100	Front page	2026-11-01
p	101	Headlines	2026-11-01
p	102	Sport	2026-11-01
s	Bonjour tous
p	200	Bonjour tous	2026-11-01
p	201	By hand in Russian	2026-11-01
s	Pictures
p	300	Pictures	2026-11-01
```

Fields are separated by one tab. `s` starts a section, `p` lists a page with a title and an optional date, and `x` lists another channel, as `x`, a target and a title. The tool starts a section at each magazine and names it after the magazine's first page, so `Bonjour tous` above needs editing. Titles are printable ASCII: the `à` of `Bonjour à tous` is gone, so give such a page a `DE` line. Lines starting `#` are comments. The date is the day you ran the tool. `neottx` itself never reads this file: only the browser does, when the contents are shown, and that was not run. The limit is 65,536 bytes and 1,000 lines.

### `index.t42`, to open faster

A reader asks for `index.t42` first, and a 404 is fine. If it exists, it holds pages as T42, so a channel opens with one request and pages appear at once. Make it from your pages:

```sh
mkdir -p ../built
cp channel.ttx ../built/
for page in 100 101 300; do
  neottx convert $page.tti --to t42 -o $page.t42
done
cat 100.t42 101.t42 300.t42 > ../built/index.t42
rm 100.t42 101.t42 300.t42
```

A folder with `channel.ttx` and `index.t42` and nothing else is a whole channel: `neottx probe` found pages 100, 101 and 300 in it with no other request. The limit is 262,144 bytes. Only a page's first sub-page belongs in it if the page has separate sub-page files.

**A bundle holds exactly its pages' own files.** A reader fills every page it finds in `index.t42` from it (DOC-1864) and never asks again for a page that has arrived (the browser's REQ-703), so every page a viewer reaches after the one the channel opened at is shown from the bundle's copy. Each page in it must therefore be the page's own file whole, records and all, once, and the bundle must hold nothing else: the page's `NNN.t42` byte for byte (for a page with sub-page files, the `NNN.t42` that holds its first sub-page), or, where the page's own file is `NNN.tti`, exactly what `neottx convert` makes of that file. A bundle made by converting the pages' text without their pictures, while the page files carry the pictures' records (section 16), shows every page it holds as teletext alone: neoteletext-channel-regisdemo's pages were shown so until its build made the bundle from the page files themselves. Make the bundle by joining the page files, as above, never by converting the pages a second way. `neottx probe` does not yet compare a bundle with the page files (TODO-8063). Until it does, check a built channel yourself: list the pages the bundle holds with `neottx list index.t42`, join those pages' own files in the same order, and compare the result with `index.t42` by `cmp`, as neoteletext-channel-regisdemo's build does (DEC-8062).

### Pages as T42, and sub-pages as separate files

A page file may be `NNN.t42` in place of `NNN.tti`. A reader tries `.tti` first, then `.t42`. `neottx convert` makes one.

A page of many sub-pages keeps them in a folder named for the page: `602/0101.t42` for sub-page 0101, the same path as its address `602/0101`. `602.t42` then holds the first sub-page, and `602/0.sub`, `602/1.sub` and so on list them, 64 to a file, each line with a validator for its sub-page. A sub-page file's teletext packets are at most 3,108 bytes; a picture's records (section 16) come on top. [DOC-2038](../PROTOCOL.html#DOC-2038) gives the format of the lists.

`neottx convert --to channel` writes all of it, from TTI pages or any other input `neottx` reads:

```sh
neottx convert pages.tti --to channel -o site
```

`-o` names a folder, which is created; a file already there is never written over, so write to a fresh folder and copy from it. Each page becomes `NNN.t42`; a page of several sub-pages also becomes `NNN/SSSS.t42` for each and its lists `NNN/P.sub`; and the pages are bundled into `index.t42`. A page with link lines packets cannot carry (`LK`, `LT`, or `LN` to another service, an address or the web) is written as `NNN.tti` instead, with all its sub-pages, and left out of the bundle. It writes no `channel.ttx` and no `contents.txt`. `--page 602` keeps one page and `--page 602/0101` one sub-page. It holds 4,096 pages and sub-pages in memory unless `--pages` says more, as neoteletext-channel-demosite's build does with `--pages 16384`.

## 10. Checking a channel

Each tool answers one question.

| Command | Question |
|---|---|
| `neottx check *.tti` | Are these pages well made? Exit status 4 on an error |
| `neottx list FILE -v` | What did the reader make of this file, line by line? |
| `neottx text FILE PAGE` | What does the page say? `all` for every page |
| `neottx render FILE PAGE -o OUT.png` | What does it look like? |
| `neottx view ADDRESS` | What is it like to use? |
| `neottx probe ADDRESS` | Does the channel answer as a receiver expects? Exit status 0 means no fault |

`check` finds problems with links:

```sh
mkdir -p ../bad
cat > ../bad/100.tti <<'EOF'
PN,10000
OL,1,Nothing here says where to go
LN,R,101,A label far too long
LN,G,weather:400,Weather
LN,G,102,Sport
LK,500,300
TF,somefont
EOF
neottx check ../bad/100.tti
```

```text
../bad/100.tti:5: page 100 sub-page 0: error: TooManyLinks
../bad/100.tti:7: page 100 sub-page 0: error: WithdrawnCommand
../bad/100.tti:3: page 100 sub-page 0: error: LabelTooLong
../bad/100.tti:3: page 100 sub-page 0: warning: Warning(PageNumberNotShown)
../bad/100.tti:4: page 100 sub-page 0: warning: Warning(NoOtherRoute)
../bad/100.tti:5: page 100 sub-page 0: warning: Warning(PageNumberNotShown)
../bad/100.tti:6: page 100 sub-page 0: warning: Warning(PageNumberNotShown)
neottx: 3 error(s)
```

`check` looks at links and at rows longer than the page, and not much else. A row of 50 characters is an error on its line. It passes a line it does not know and an `OL` for a row that does not exist. For those use `list -v`, which reports them as diagnostics and prints your `LG` lines. `check --descriptor channel.ttx` also checks that a link to another service names one the file lists.

`probe` opens a channel and makes each selection you name, then reports how it ended. Use capitals in page numbers.

```sh
neottx probe http://127.0.0.1:8000/news/ --allow-local 127.0.0.1 --select 102 --select 102/0002 --select 300
```

```text
channel     http://127.0.0.1:8000/news/
entry file  read: "Example News"
initial     page 100
protocol    no push connection: a static channel, read by its files
selection   100: a page in 580 ms
selection   102: a page in 296 ms
selection   102/0002: a page in 0 ms
selection   300: a page in 586 ms
result      no fault
```

On a static channel a page that is missing ends the probe with a fault, because nothing tells it the page is not coming: `selection 777: no page and no DENIED within 10 s`, exit status 3. A file whose `PN` disagrees with its name gives the same result, because a page file fills only the page asked for. That is the fault to look for when a page will not appear.

`neottx view` keys: digits for a page number, `r` `g` `y` `c` or F1 to F4 for the coloured keys, `i` for Index, Left and Right for sub-pages, Up and Down for the next and previous page, `?` to reveal concealed text, `q` to quit. The engine's `docs/user-guide.md` has the rest.

## 11. Publishing a channel, and what a web browser sees

Copy the folder to any host that serves files. There is nothing to configure, and no program runs. The folder's address is the channel: `https://example.org/news/`, or the root of a site, `https://example.org/`.

Before you tell anyone, check these:

- **Names.** `100.tti`, not `100.TTI`. Hexadecimal digits in capitals: a receiver asks for `1A0.tti`, and a case-sensitive host does not answer `1a0.tti`. The folder may be any name that is not a page number, `contents` or `wall`.
- **Media types.** A page file may arrive as `text/plain` or `application/octet-stream`, or as `text/x-teletext-tti` for TTI and `application/x-teletext-t42` for T42. `channel.ttx` may arrive as anything but `text/html`. `contents.txt` needs `text/plain` or `application/octet-stream`. A script must arrive with a JavaScript type, such as `text/javascript`, and a sound file as `application/x-teletext-audio` or `application/octet-stream`. Anything served as `text/html` is refused, and nothing is sniffed. Python's server sends `application/octet-stream` for all but `contents.txt` and scripts, and that works. What GitHub Pages and other hosts send was not measured; [`backends.md`](backends.md) section 4 has the types NeoTeletext's own back ends send.
- **`https`.** Plain `http` works, and the receiver marks the page. An `https` channel may not link to an `http` one.
- **Probe it,** from outside your network, with no `--allow-local`.

```
neottx probe https://example.org/news/
```

Then give people the address. Add a page or sub-page to open there: `https://example.org/news/102`, `https://example.org/news/102/0002`. For a link from a web page or another program, put `neottx://` before the whole address. It opens the browser, if it is installed:

```html
<a href="neottx://https://example.org/news/">Open in NeoTeletext</a>
```

### What a web browser sees

Most people who get your address have only a web browser. A static host answers them as it answers anything: a listing or a 404 at the folder, a 404 at `/news/102`, and a download at `100.tti`.

`neottx html` answers them. Give it the folder and the address the channel will have. It writes `index.html`, a small page naming the channel with an "Open in NeoTeletext" link, and `NNN/index.html` for each page. It needs a `channel.ttx`.

```sh
neottx html . --address https://example.org/news/ --public 101
ls index.html 100/index.html 101/index.html
```

Every host serves `index.html` at a folder, and no reader asks for it, so these files change nothing for a receiver. A folder named like a page belongs to the channel and is not a channel of its own, so a receiver still finds `102.tti`. Hosts commonly redirect `/news/102` to `/news/102/` and serve that file. Python's server did. What other hosts do was not measured.

A page's file has `noindex` and shows nothing of the page, unless you name the page with `--public`. A public page's file holds its title, a picture of the page and its text, hidden and declared for search engines. Give `--public` once for each page. Link previews and lists of public pages for search engines are not built (TODO-1992). Without `index.html` a channel still works, and a web visitor gets whatever the host gives.

Nothing on a host can stop `100.tti`, or a script, being read as a file by anyone who asks. A page that only some viewers may see takes what it shows from a back end that decides who may have it ([`backends.md`](backends.md)).

## 12. Script pages

A page may have a script: JavaScript the browser runs for as long as the page is open, in a confined process of its own. It draws on the page, takes the keys and the pointer it asks for, plays sound and may use the network. The script API, `nt`, is version 3, and [`script-api.md`](../docs/script-api.md) is its whole definition. This section is how scripts fit into a channel; it was written from that document and the browser's code, and the examples are from the channels.

**A script is one file in the channel's folder,** named by 1 to 64 letters, digits, `-` and `_`, then `.js`: `clock.js`, `fetch-json.js`. It is never an address and never in a folder, so a channel's scripts are always its own. It is a classic script, not a module, at most 1,048,576 bytes, run in strict mode. It must be served with a JavaScript media type.

**It begins with its manifest,** at its first byte: a comment that opens with exactly `/*! nt` and holds one JSON object, read before any code runs. An unknown member, a repeated one, a wrong type or a value out of range refuses the script whole.

```js
/*! nt
{ "api": 3, "renderer": "teletext", "tick": 6, "keys": ["Enter", " "] }
*/
```

| Member | Says | Default |
|---|---|---|
| `api` | The API version: 3, the only one the browser runs. Required | None |
| `renderer` | `"teletext"`, `"regis"` or `"naplps"`: what the page is drawn in. A script over a page file must name the page file's renderer or leave it out | The page's |
| `keys` | The keys the script claims, by their W3C names: `"Enter"`, `"ArrowUp"`, `"a"`, `" "`. It hears no other key | None |
| `text` | `true`: it takes typed text, pastes and input methods | `false` |
| `pointer` | `"press"`: presses, releases, enters and leaves; `"move"`: moves as well | `"none"` |
| `wheel` | `true`: wheel events over things that ask for them | `false` |
| `tick` | `n`: a `tick` event every `n` ticks of the 60-a-second clock; 0 for none | 0 |
| `language` | The language text is encoded for, such as `"ru"` | The page's |
| `network` | `true`: `fetch`, `EventSource` and `WebSocket` exist for it | `false` |
| `sounds` | The sound files it may load (section 17) | None |
| `stream` | `true`: it may stream sound files (section 17) | `false` |

**A page and its script.** There are two ways to give a page a script, and three kinds of page result:

| The page has | It is |
|---|---|
| A page file and no script | A static page |
| A page file and a script | The page file is shown first, exactly as with no script, and the script then starts and draws over it |
| A script and no page file | A **JavaScript page**: it opens blank in the renderer its manifest names, and the script draws all of it. `contents.txt` lists it as any page |

A page file names its script with a `JS` line after its `PN` line, which names the script of that one sub-page. neoteletext-channel-scriptdemo's `channel/140.tti`:

```text
DE,Fetching a JSON file
PN,14000
SC,0000
PS,8000
JS,fetch-json.js
OL,1,␛M␛CTIDE TABLE
OL,3,␛GFetched from tides.json in this folder
OL,22,␛CType 100 for the index.
```

`␛` stands for the escape byte, as in section 5. A T42 page file carries the same as a record of type 37. Or `channel.ttx` names it, in `scripts.pages`:

```json
{
  "name": "Script demo",
  "initial_page": "100",
  "scripts": {
    "channel": "channel.js",
    "pages": { "101": "teletext-page.js", "150": "typescript-page.js", "200": "regis-page.js" }
  }
}
```

A key is a page, `NNN`, or one sub-page, `NNN/SSSS`, in capitals, and names exactly that: `"1A0"` is page 1A0 shown with no sub-code, and `"1A0/0002"` that sub-page and no other. Nothing is inherited, because a sub-page is a page of its own. When a page file's `JS` line and `channel.ttx` both name a script for one page, the page file's is used and the other is not fetched; the browser logs the difference for you. `scripts.pages` holds at most 800 entries.

**What a script's life is.** A page's script starts when its page opens and ends when the page is left: a sub-page changed is a page left, and nothing is carried across. A hidden tab pauses it. A handler that throws is logged, and a script that fails 16 times in a row is stopped. A script that passes a time, memory or stack limit is stopped for good, with its last picture left on screen, until the viewer reloads. Every bounded resource is counted in the script's budget, which `nt.budget()` reads and the runner reports (section 19).

**Drawing.** `nt.teletext.page.put(row, column, text, style)` writes text with its spacing attributes worked out for it; `nt.teletext` also has the enhancement data, objects, sprites, controls, the Colour Map, mosaic surfaces and an 80 by 69 sixel bitmap ([`script-api.md`](../docs/script-api.md) section 5). A ReGIS page draws through `nt.regis` and a NAPLPS page through `nt.naplps` (sections 6 and 7 there, and section 16 here). Everything one step of the script changed appears together.

## 13. The channel-level script

`scripts.channel` in `channel.ttx` names the **channel-level script**. It starts when a tab opens the channel, before the first page's own script, and lives on while the viewer moves from page to page, until the tab leaves the channel. It is where a channel keeps what outlasts a page: a player that plays on across pages, a count, a mark on every page.

- Its manifest names no renderer: `/*! nt {"api":3,"stream":true} */` is neoteletext-channel-hackaday's.
- It hears `pageshow` and `pagehide` as the viewer moves, and the page's input after the page's own script.
- It draws only in the overlay layer, layer 3, of the page shown, in that page's renderer: teletext sprites and controls, ReGIS drawings, NAPLPS objects. What it drew goes with the page, so it draws again on every `pageshow`.
- It shares state with page scripts only through `nt.shared`.

neoteletext-channel-scriptdemo's `pages/channel.ts` counts the pages opened in `nt.shared` and keeps a clock in the top right corner of every page; neoteletext-channel-hackaday's plays the podcast on across pages.

**A channel with `push` in `channel.ttx` runs no script at all.** `push` made a channel live on the retired server, and its `scripts` member is then ignored and the fact logged. No channel has `push` now; leave it out.

## 14. Building scripts from TypeScript

The channels write their scripts in TypeScript and build them into the channel's folder. Two ways are in use.

**Each page compiled alone,** as neoteletext-channel-scriptdemo does and [`getting-started.md`](getting-started.md) section 6 shows whole: each page is one `.ts` file with no `import`, its manifest the comment it begins with, compiled by `tsc` to `NAME.js`. The compiler keeps a comment that opens with `/*!`. Checking each file as a module of its own (`"moduleDetection": "force"`) keeps two pages' top-level names apart, as each runs in its own context.

**Each page bundled,** for code that imports from other files or packages: the component library's `buildPage` (section 15) bundles a page's entry and what it imports into one classic script with Rolldown, writes its manifest from the options and the components it holds, and checks the script's size. neoteletext-channel-audiodemo, neoteletext-channel-demosite and neoteletext-channel-hackaday bundle with it; neoteletext-channel-naplpsdemo bundles with Rolldown in its own build.

Either way, the pages are compiled against the script API's declarations, `types/nt.d.ts` of `neoteletext-ui-components`, with ES2023 and no DOM or Node:

```json
{ "compilerOptions": { "lib": ["es2023"], "types": ["neoteletext-ui-components/nt"], "strict": true } }
```

Take the library as its release, a tarball kept in the channel's `vendor/`:

```sh
# in neoteletext-ui-components: its build runs first
npm pack --pack-destination ../neoteletext-channel-NAME/vendor
# in the channel's repository
npm install --save-dev ./vendor/neoteletext-ui-components-0.1.0.tgz
```

The build itself is the channel's own: a `build/build.ts` that Node runs, writing `dist/<short name>/` afresh from the channel's sources, so that `dist/` is the whole channel and nothing else. A build that also checks what it wrote, as neoteletext-channel-scriptdemo's `build/check-channel.ts` does (every script named exists and begins with its manifest, every key is a page), catches a broken channel before a viewer does.

## 15. The component library

`neoteletext-ui-components` draws pages from components, as a web page is drawn from elements: frames, text, menus, tables, fields, buttons, charts, clocks, players, polls and more, each drawn on teletext, ReGIS or NAPLPS. A page is a TypeScript file that imports the library; `buildPage` bundles the parts it uses into the page's script. Its README is the full guide; this is how a channel uses it.

A page, from the README:

```ts
import { type Child, Colour, Component, Frame, h, startPage, TextField } from "neoteletext-ui-components";

class Greeting extends Component<object, { readonly name: string }> {
  override state = { name: "" };

  override render(): Child {
    return h(
      Frame,
      { title: "Hello", background: Colour.Blue },
      h(TextField, { label: "Name", longest: 20, autoFocus: true, onSubmit: (name: string) => this.setState({ name }) }),
      this.state.name === "" ? null : `Hello, ${this.state.name}`,
    );
  }
}

startPage(h(Greeting, {}));
```

Built:

```ts
import { writeFileSync } from "node:fs";
import { buildPage } from "neoteletext-ui-components/build";

const page = await buildPage("src/pages/greeting.ts");
writeFileSync("channel/greeting.js", page.code);
```

`buildPage` writes the manifest itself: `"api": 3`, the renderer, and every key, text, pointer, network and stream claim the bundled components make, with the `keys` and `network` its options add for the page's own code. Its other options are `sounds`, the sound files the page loads, `tick`, `language`, and `channel: true` for a channel-level script, whose manifest names no renderer (`startChannelPlayer` is a player for one).

**The `renderer` option.** `buildPage(entry, { renderer: "regis" })` builds the page for ReGIS, and `"naplps"` for NAPLPS; teletext when it is left out. The manifest names it, the page's `startPage` draws in it, and the bundle holds that renderer's drawing code alone, so a teletext page carries no picture code. The same components are laid out on each renderer's own grid: 40 columns by 25 rows on teletext, 60 by 27 cells of 16 by 20 pixels on ReGIS, and 80 by 27 cells of 12 by 20 dots on NAPLPS. `startPage` takes no renderer. The README does not describe this option yet; the library's `build/build-page.ts` and its CHANGELOG do.

**A page file for a component page.** `pageFile(h(Greeting, {}), 0x401)` gives the TTI of the page's first render, with its title, its Fastext links and their prompts, so the page shows before its script runs and a receiver with no scripts sees it. neoteletext-channel-home writes its pages so, with no script at all. Keep `startPage` in an entry file of its own, apart from the component, so the build can import the component without starting a page.

**`nt.ui`.** The browser also has components of its own, `nt.ui` ([`script-api.md`](../docs/script-api.md) section 8). The library's `ui` takes the same calls, so a script written against `nt.ui` moves to the library by calling `ui.menu(...)` where it called `nt.ui.menu(...)`.

**Testing.** `neoteletext-ui-components/fake` gives `FakePage`, a fake `nt` to run a page on in the channel's own tests, with no runner.

How the channels take it: neoteletext-channel-audiodemo, neoteletext-channel-demosite and neoteletext-channel-hackaday bundle it into their scripts; neoteletext-channel-home uses its `pageFile` alone; neoteletext-channel-naplpsdemo, neoteletext-channel-regisdemo and neoteletext-channel-musicplayer take only its declarations.

## 16. Pictures: ReGIS and NAPLPS pages

A page can be a ReGIS or NAPLPS picture in place of teletext: lines, curves, fills and text, on a screen of 960 by 540. ReGIS is the graphics language of DEC's terminals and NAPLPS the North American videotex standard. The browser draws both. There are two ways to make one.

**A picture in a page file.** A page's T42 file carries the picture as records after its teletext packets, and `neottx convert --to channel` writes it:

```sh
neottx convert pages.tti --to channel -o site --page 200/0001 --regis map.regis --links links.json
```

`--regis FILE` or `--naplps FILE` gives the picture, which is at most 1,048,576 bytes. `--links FILE` makes parts of it links, a JSON array such as `[{"drawing": 3, "target": "300"}]` (`"object"` in place of `"drawing"` for NAPLPS); `--cursor N` names the drawing or object that is the sub-page's cursor; and `--objects FILE` gives a NAPLPS picture's objects. The teletext page of the same sub-page goes with it, so a receiver with no ReGIS or NAPLPS shows that. neoteletext-channel-regisdemo's build writes its pictures so, as sub-page files, and [`getting-started.md`](getting-started.md) section 5 makes one.

A picture comes from a file you write or draw, from text, or from a photograph:

```sh
neottx write-text --language el --picture regis --to channel --page 200/0001 news.txt site
neottx-picture photo.jpg photo.regis --to regis --colours 16
neottx check map.regis
neottx render map.regis 100 -o map.png
```

A picture made for the old screens, the VT340's 800 by 480 for ReGIS, or NAPLPS as the old decoder showed it, is converted with `neottx regis-convert` or `neottx naplps-convert`.

**A script page drawn in ReGIS or NAPLPS.** A script whose manifest names `"renderer": "regis"` draws through `nt.regis`, and `"naplps"` through `nt.naplps`: drawings, animation, objects that answer the pointer. The component library builds a ReGIS or NAPLPS page with its `renderer` option (section 15). `api/examples/` in this repository has worked examples of each, and neoteletext-channel-scriptdemo has a page and a game in each.

A JavaScript page with no page file opens blank in the renderer its manifest names. A script over a page file must match the page file's renderer, and a page file with no picture is teletext: so neoteletext-channel-naplpsdemo gives each of its script pages a page file whose picture is one byte, a SHIFT IN, which draws nothing, and its script paints over that.

## 17. Sound

The desktop browser plays sound a script asks for, on a mixer of four channels, `nt.sound.channels[0]` to `[3]`. [`script-api.md`](../docs/script-api.md) section 3.5 is the whole of it, and the generated `api/generated/nt-audio-settings.d.ts` every device's settings.

| Sound | How a script plays it | How it is made |
|---|---|---|
| Short sounds, loaded whole | Name the file in the manifest's `sounds`; `const file = await nt.sound.load("NAME.ttau")`, then `nt.sound.channels[n].play(file.handle("LABEL"))` | `neottx sound pack NAME.ttau --opus LABEL=FILE.opus ...` |
| A synthesizer's bank, instruments and event sounds | Loaded the same way, then played by the device | `neottx sound pack` with `--bank`, `--local` and `--events`, as neoteletext-channel-musicplayer's build does |
| A long sound, streamed | `"stream": true` in the manifest; `nt.sound.stream(channel, "NAME.ttau", { from, gain })` | `neottx sound stream NAME.ttau --label TEXT FILE.opus` |
| A synthesizer or effect, played live | `nt.sound.channels[n].start("synth303")`, then the device's notes and settings | Nothing: sixteen kinds are built in, which `nt.sound.kinds` lists |

Encode with ffmpeg to Opus, mono, 48 kHz, 20-millisecond packets at a constant rate:

```sh
ffmpeg -i in.wav -ac 1 -ar 48000 -c:a libopus -b:a 16k -vbr off -frame_duration 20 out.opus
```

A sound file is at most 1,048,576 bytes and 32 sounds, a label 1 to 64 bytes. A stream file has no bound on its size, and is read in byte ranges, which its server must answer; neoteletext-channel-hackaday streams its podcast so, from stream files built apart from its folder and served in it. Name both as scripts are named, with `.ttau`: `chime.ttau`. `neottx sound check FILE` reads either as the browser does.

The component library has its own way: `startPage(root, { sounds: "sounds.ttau" })` with `buildPage(entry, { sounds: ["sounds.ttau"] })`, its `writeSoundWaves` to write tones as WAVE files to encode, and `startChannelPlayer` for sound that plays on across pages.

**Sound in a page file.** `neottx sound --page 100 IN OUT.t42` writes a sound and the command that plays it as packets to append to a page's `NNN.t42`; `--codec opus` takes an Opus file. The desktop browser plays only Opus: the IMA ADPCM and PCM that `neottx sound` also writes, its default being IMA ADPCM, are for microcontroller receivers. No channel uses this now, and it was not tried in the browser for this guide.

A page opened from a folder on disk has no sound files: its loads fail. Serve the folder to hear them.

## 18. Talking to a server

A script with `"network": true` in its manifest has the web's `fetch`, `EventSource` and `WebSocket`, with cookies kept for the channel alone. It may reach its own channel's address, and any other server whose answers allow it, as on the web. A channel that needs a server of its own, for a guestbook, a poll, a shared wall or a live count, mounts an app on one of NeoTeletext's two generic back ends, in Python or Node, under its own folder's address: `api/wall` beside `100.tti`. [`backends.md`](backends.md) is the guide to writing one, and [`getting-started.md`](getting-started.md) uses none.

## 19. Testing with kept runs

`neoteletext-script-run` runs a page of a built channel's folder with no browser, through the same script host and the same drawing and sound code, and keeps its pictures, sound, log and budget. [`getting-started.md`](getting-started.md) section 7 is a first run, and [`debugging.md`](debugging.md) section 5 lists its options. This section is how neoteletext-channel-scriptdemo and neoteletext-channel-audiodemo keep a run of every page and check them all; it was written from their files.

`runs/runs.txt` lists the runs, one a line: the page, how many ticks it runs, and the ticks at which its screen is kept.

```text
# PAGE TICKS PICTURES
101 30 29
108 150 10,149
142 90 0,40,89
```

`runs/PAGE/` holds what one run needs and what it made:

| File | What it is |
|---|---|
| `input.txt` | Optional: the viewer's keys and pointer, one timed event a line, such as `30 key Enter` or `10 pointer down 5 5 thing=65737` |
| `network.txt` | Optional: what the network answers, for `--network mock`, such as `request events GET https://channel.test/api/listeners`, `+2 opened`, `+10 event message 1 {"listeners":3}` |
| `expect/` | The kept results: `tick-NNNNNN.png`, `sound.wav`, `log.txt`, `budget.json`, and `expect.json`, their digests and a version |

`scripts/run-pages.sh` builds the channel and runs each line:

```sh
neoteletext-script-run run dist/scriptdemo --page "$page" --ticks "$ticks" --png-at "$pictures" \
  --expect "runs/$page/expect" --out "tmp/runs/$page" \
  [--input "runs/$page/input.txt"] [--network mock "runs/$page/network.txt"] [--bless]
```

Without `--bless` it compares, and each difference is named; with it, what the run made is kept, and the version in `expect.json` goes up when any kept file changed. Review the pictures and sound of a run before you keep it, and commit `runs/` with the change that made it. `NEOTELETEXT_SCRIPT_RUN` names the runner.

A run's clock starts on 1 January 2027 at midnight UTC and its randomness from a fixed seed, so it is the same each time. Its address is `https://channel.test/` unless `--channel-url` says otherwise, which is why a mock's requests are written to that host.

## 20. Addresses

A channel has one URL map. It is the same for every channel, and a channel cannot add to it. `<channel>` is an `http` or `https` address ending in `/`. [DOC-1779](../PROTOCOL.html#DOC-1779) is the full text, and `crates/neoteletext-web/src/map/conformance.tsv` in the engine is the table every program tests against.

| Address | Opens |
|---|---|
| `<channel>` | The channel, at its initial page |
| `<channel>302` | Page 302 |
| `<channel>302/0002` | Sub-page 0002 of page 302 |
| `<channel>302?name=value` | Page 302, with a query, which the page's script reads as `nt.page.query` |
| `<channel>contents` | The contents |
| `<channel>wall` | The wall of pages |

The address is normalised to one spelling: `1fe` becomes `1FE`, `302/` becomes `302`, and `302.tti` becomes `302`. It is refused if it is not on the map: `30`, `902`, `302/2`, `302/3F7F`, `WALL`, or anything with a `#`, because a page is never a fragment on an `http` address. `#` works only for `file:` addresses in the browser.

**A receiver asks a static channel for files, never for those addresses.** It goes from `<channel>302` to `302.tti` by rule. Here is what a host saw when a channel opened:

```text
GET /news/channel.ttx    200
GET /news/index.t42      404
GET /news/100.tti        200
```

For each page it tries `NNN.tti`, then `NNN.t42`, and a sub-page's own file when the page lists its sub-pages in `NNN/P.sub`. A script is fetched by its name in the channel's folder, with its page.

**`http`.** Plain `http` works, and the receiver marks it, with the red `!` in row 0, and in the browser "Not secure" in the strip.

**`neottx://`** is a link that opens the receiver. It wraps a whole address and adds nothing: `neottx://https://example.org/news/102`. `neottx` follows it too. The browser registers the scheme with the operating system when it is installed. Inside your own pages, links stay plain addresses.

**A channel's identity** is its origin and folder, compared exactly. A folder inside a channel's folder is a different channel, and shares nothing with it, unless it is named by a page number. Scripts, cookies and `nt.shared` stop at that boundary. Going from one channel to another is "leaving", and the receiver says so.

**A folder on your own computer.** The browser opens a folder of page files, or one page file, from disk: Open Folder, Open File, a dropped file, or an absolute path on its command line. It reads only the page files there, and a page file's `JS` line runs its script; `channel.ttx`, and with it a channel-level script and the JavaScript pages, and the sound files are not read from disk ([`getting-started.md`](getting-started.md) section 8). That was read in its code, not run. `neottx` does not open folders: it takes one file at a time.

## 21. Deploying on NeoTeletext's site

Any web host serves a channel (section 11). NeoTeletext's own channels are served together, each at `https://app.neottx.com/<short name>/` with its apps at `https://app.neottx.com/<short name>/api/`, by `deploy/` in neoteletext-channel-home. This section is from home's README and its code; none of it was run for this guide, and a deployment to the production server is the owner's to make.

- **Where things are.** Every channel's repository is a checkout beside home, named `neoteletext-channel-<short name>`, and its build is in its own `dist/<short name>/`. Home's `src/channels.ts` lists the channels; `deploy/site.ts` finds each built folder from that list; `deploy/python/site.json` and `deploy/node/site.json` are the two back ends' configurations, and `deploy/Caddyfile` the web server's snippet that routes each channel's folder and apps.
- **Adding a channel.** List it in home's `src/channels.ts`, with its name, address and a line about it. A Python app's module goes in `PYTHON_PACKAGES` of `deploy/site.ts` and its mount in `deploy/python/site.json`; a Node app's in `deploy/node/site.json`. Home's `test/deploy.test.ts` checks that the lists, the configurations and the Caddy snippet agree.
- **Building.** `npm run build` in each channel's repository, then, in home, `node deploy/assemble.ts`, which refuses to run unless every channel's `dist/<name>/channel.ttx` and every app's module exist, and writes the site into `site/`: the channels in `site/public/`, the apps beside their configurations, the apps' data in `site/data/` kept.
- **Serving.** The Python back end listens on `127.0.0.1:8301` and the Node back end on `127.0.0.1:8302`, each run from its folder in `site/`; Caddy's `app.neottx.com` site imports the snippet. Home has no service files for the back ends and copies nothing to a server: the design is that every checkout sits on the machine that serves them.
- **Checking.** `node deploy/check-site.ts https://app.neottx.com/` fetches each channel's `channel.ttx` and first page, draws the page with `neottx render`, asks every app for an answer, and checks that stream files are served in byte ranges.

[`backends.md`](backends.md) section 6 has the back ends' part of it.

## 22. Limits

The limits a channel's author meets, from the channel format ([DOC-1786](../PROTOCOL.html#DOC-1786)), [every address is accepted](../PROTOCOL.html#DOC-1807), [reserved and recommended page numbers](../PROTOCOL.html#DOC-1808), [`script-api.md`](../docs/script-api.md) and the engine's code.

| What | Most |
|---|---|
| `channel.ttx` | 65,536 bytes |
| `contents.txt` | 65,536 bytes, 1,000 lines |
| A page file, `index.t42` | 262,144 bytes |
| A sub-page file's teletext packets | 3,108 bytes, and a picture's records beside them |
| A ReGIS or NAPLPS picture | 1,048,576 bytes |
| Pages in a channel | 2,022 numbers, 800 of them typeable |
| Pages in a magazine | 253, or 251 in magazine 1 |
| Sub-pages of a page | 8,190 |
| A title | 120 characters in `contents.txt`; 40 for a sub-page |
| A link label | 9 characters, 8 for a link that leaves the channel |
| `LK` lines, `LT` lines | 8 of each on a sub-page |
| `services`, `aliases` | 16 of each |
| A channel's `name` | 64 bytes |
| An address | 8,000 octets |
| Pages with scripts in `channel.ttx` | 800 |
| A script | 1,048,576 bytes; its name 1 to 64 characters before `.js` |
| A sound file | 1,048,576 bytes and 32 sounds |
| A script's memory, time, timers, requests, sockets and the rest | Its budget: [`script-api.md`](../docs/script-api.md) section 3.7, and the runner's report |

## 23. What is not built yet

| Thing | State on 13 December 2026 |
|---|---|
| `presentation` in `channel.ttx` | [DOC-2037](../PROTOCOL.html#DOC-2037) describes it. The reader refuses it as an unknown member |
| `M.pag`, `NNN.ep1` | [DOC-2034](../PROTOCOL.html#DOC-2034) and [DOC-2039](../PROTOCOL.html#DOC-2039) describe them. There are no magazine lists or EP1 pages in a channel |
| `LK` lines and aliases in `neottx view` | Typing the number did not follow them |
| Logging in | Not built. A channel's own back end may use cookies, which the browser keeps for that channel alone |
| A channel's `channel.ttx` scripts, and its sounds, from a folder on disk | The browser reads only the page files of a folder opened from disk; serve the folder to try them ([`getting-started.md`](getting-started.md) section 8) |
| A released browser | None yet: it is built from its repository |
| Recording a session in the browser for the runner's `--input` | The runner's input form is meant for it; the browser does not record one |

## 24. Where to read next

| To | Read |
|---|---|
| Make a first channel in half an hour | [`getting-started.md`](getting-started.md) |
| Learn everything a teletext page can do, level by level | [`teletext-reference.md`](teletext-reference.md) |
| Program a page | [`script-api.md`](../docs/script-api.md) |
| Give a channel a server of its own | [`backends.md`](backends.md) |
| Find out why a page misbehaves | [`debugging.md`](debugging.md) |
| See the channel format, including what is proposed | [DOC-1786](../PROTOCOL.html#DOC-1786) |
| See the URL map | [DOC-1779](../PROTOCOL.html#DOC-1779) |
| See every `neottx` command | `docs/user-guide.md` in `neoteletext-renderer-teletext` |
| Draw with components | The README of `neoteletext-ui-components` |
