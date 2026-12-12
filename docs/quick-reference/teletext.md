# Teletext quick reference: `nt.teletext`, API version 3

`nt.teletext` writes ETSI EN 300 706 V1.2.1 teletext, Levels 1 to 3.5, in the standard's own terms. Every call below sits beside what it writes and the clause or table that defines it. The full text is [script-api.md section 5](../script-api.md#5-the-teletext-api-ntteletext). The types are `api/generated/nt-teletext.d.ts`, generated from `api/schemas/nt-teletext.schema.json`. The examples named here are in `api/examples/`.

## Units and levels

| Thing | Unit |
|---|---|
| Rows | 1 to 23. Row 0 (the header) and row 24 are the receiver's (clause 9.3). |
| Columns | 0 to 39. The side panels are 40 to 71, reached through objects only (clause 12.5.3). |
| Colours | Colour Map entries 0 to 31, where CLUT n entry m is 8n + m (Table 30), or a CLUT 0 name: `black`, `red`, `green`, `yellow`, `blue`, `magenta`, `cyan`, `white`. A spacing attribute names only those eight. Entry 8 is fixed transparent. |
| Colour values | `"#rgb"`: 4 bits a primary (clause 9.4.2.2). Nothing finer exists. |
| `nt.teletext.level` | 1, 1.5, 2.5 or 3.5 (clauses 10.1 and 10.2). Below 2.5, X/26 colours, objects, sprites and X/28 are ignored, as on any Level 1 receiver. |

The page is built in three planes (clause 12): the Level 1 page, the local enhancement data (X/26) and objects.

## 1. The Level 1 page: `page` (clause 12.2, Table 26)

`page.put(row, column, text, style?)` writes the spacing attributes `style` needs in the cells just before `column`, one cell each, in this order, then the text. It returns the cells written. An attribute cell that holds anything but a space, or that same attribute, is `RangeError TELETEXT_ATTRIBUTE_CELL`, and nothing is written.

| Order | `style` member | Code (Table 26) | Acts | Cells |
|---|---|---|---|---|
| 1 | `background: "black"` | Black Background 1/12 | set-at | 1 |
| 1 | `background: c` | Alpha c (0/c), then New Background 1/13, then the foreground again | set-after, set-at | 3 (2 with `foreground`) |
| 2 | `box: true` or `false` | Start Box 0/11 twice, or End Box 0/10 twice | set-after | 2 |
| 3 | `size` | Normal Size 0/12 (set-at); Double Height 0/13, Double Width 0/14, Double Size 0/15 (set-after) | | 1 |
| 4 | `flash` | Flash 0/8 (set-after) or Steady 0/9 (set-at) | | 1 |
| 5 | `mosaic` | Contiguous 1/9 or Separated 1/10 | set-at | 1 |
| 6 | `holdMosaics` | Hold 1/14 (set-at) or Release 1/15 (set-after) | | 1 |
| 7 | `foreground` | Alpha colour 0/0 to 0/7, or Mosaic colour 1/0 to 1/7 with `mosaic` | set-after | 1 |
| 8 | `conceal` | Conceal 1/8, last, since a colour code ends it | set-at | 1 |

- **Set-at** acts in its own cell; **set-after** from the next one. Every attribute lies before the text, so all are in force at its first character. Each runs to the end of the row unless another changes it: `put` restores nothing after the text.
- **Level 2.5 only:** Alpha Black (0/0), Mosaics Black (1/0), Double Width and Double Size. Levels 1 and 1.5 give them no response.
- **Footprints:**
  - double height covers the row below, so it starts on rows 1 to 22. At Levels 1 and 1.5 the row below is not displayed at all; at 2.5 and up only the covered cells (Annex C.3).
  - double width covers the next column, so `put` writes each character then a space, and the text takes twice its length.
  - double size does both.
- `language` switches set with ESC (1/11, set-after) inside the text.

Other plane calls: `codes(row, column, bytes)` writes 0x00 to 0x7F; `blit(bytes)` writes all 920 cells; `at`, `clear` and `scroll` work on the host's copy.

`page.settings({...})` writes X/28/0 Format 1 (clause 9.4.2.2, Table 4):

| Field | Table 4 |
|---|---|
| `defaultScreenColour`, `defaultRowColour` | triplet 13 bits 5 to 9 and 10 to 14 |
| `blackBackgroundColourSubstitution` | triplet 13 bit 15: a black Level 1 background shows the full row colour |
| `colourTableRemapping: { foregroundClut, backgroundClut }` | triplet 13 bits 16 to 18: only 0/0, 0/1, 0/2, 1/1, 1/2, 2/1, 2/2, 2/3 |
| `sidePanels: { leftSidePanel, rightSidePanel, sidePanelStatusFlag, numberOfColumnsInSidePanels }` | triplet 2 bits 4 to 10; the flag is required |

## 2. The local enhancement data: `enhancement` (clause 12.3, Tables 27 to 29)

`enhancement.program(triplets)` appends triplets in order. Each triplet is an address, a mode and data (clause 12.3.1). The host writes the Termination Marker (row mode 11111) itself.

**The row address group (Table 28).** The address is 40 + row, except where the table says otherwise.

| `function` | Mode | Data | Level |
|---|---|---|---|
| `setActivePosition` `{ row, column? }` | 00100 | the column | row 1.5, column 2.5 |
| `fullRowColour` `{ row, colour, toBottom? }` | 00001 | colour in D4 to D0; D6 D5 = 11 to the bottom; no column | 2.5 |
| `fullScreenColour` `{ colour }` | 00000 | colour; the address is reserved, written 41 (Annex A.5 note 1) | 2.5 |
| `originModifier` `{ rowOffset, columnOffset }` | 10000 | column offset 0 to 71; the address is 40 + row offset | 2.5 |
| `activeObjectInvocation` `{ object }` | 10001 | N6 to N0; the address carries S1 S0 (the source) and N8 N7 | 2.5 |
| `adaptiveObjectInvocation` `{ object }` | 10010 | as Active | 2.5 |
| `passiveObjectInvocation` `{ object }` | 10011 | as Active | 2.5 |

**The column address group (Table 29).** The address is the column, 0 to 39.

| `function` | Mode | Data | Level |
|---|---|---|---|
| `foregroundColour` `{ colour }` | 00000 | entry 0 to 31 | 2.5 |
| `blockMosaicCharacterFromG1Set` `{ code }` | 00001 | G1 code (Table 47) | 2.5 |
| `g3CharacterAtLevel15` `{ code }` | 00010 | G3 code (Table 48); also read at 2.5 | 1.5 |
| `backgroundColour` `{ colour }` | 00011 | entry 0 to 31 | 2.5 |
| `additionalFlashFunctions` `{ flash: { mode, rate? } }` | 00111 | D1 D0 mode, D4 to D2 rate and phase | 2.5 |
| `modifiedG0AndG2CharacterSetDesignation` `{ designation }` | 01000 | Table 34 pair | 2.5 |
| `g0Character` `{ code }` | 01001 | G0 code | 2.5 |
| `g3Character` `{ code }` | 01011 | G3 code; Level 1.5 ignores it | 2.5 |
| `displayAttributes` `{ attributes }` | 01100 | D0 doubleHeight, D1 boxingWindow, D2 conceal, D4 invertColour, D5 underlineSeparatedMosaics, D6 doubleWidth | 2.5 |
| `g2Character` `{ code }` | 01111 | G2 code | 1.5 |
| `g0CharacterWithDiacriticalMark` `{ code, diacriticalMark }` | 1 then the mark in 4 bits | G0 code | 1.5 |

X/26 characters overwrite the Level 1 page's (Table 1). Put a fallback character on the Level 1 page for Level 1 receivers (Table 25).

**The convenience encoders** each return the triplets they wrote, so their cost is visible:
- `put(row, column, text, style?)` writes non-spacing attributes (Table 29), with `fallback` for Level 1 characters;
- `fill(row, column, rows, columns, { foreground?, background? })`;
- `fullRowColour(row, colour, { toBottom? })` and `fullScreenColour(colour)`.

The `put` encoder writes Set Active Position, the colour, flash and display triplets, a character triplet for each character the Level 1 page lacks, and then the triplets that restore what follows.

**`enhancement.cost()`** returns `{ limit: 208, used, packets, byFunction, byObject }`. The 208 is 16 packets X/26 of 13 triplets (clauses 9.4.1 and 12.3.1); keep to 195 for Level 1.5 decoders that read designation codes 0 to 14 only (clause 10.1). The host keeps the count incrementally (DEC-7699 item 10's G0).

**The cheapest band** is Full Row Colour to the bottom with Black Background Colour Substitution: one triplet, where a fill costs at least two a row (`t03`):

```ts
tt.page.settings({ blackBackgroundColourSubstitution: true });
const body = tt.colourMap.define("body", "#124");        // entry 16
tt.enhancement.fullRowColour(3, body, { toBottom: true }); // (43, 00001, 0x70)
```

## 3. Objects (clause 13)

`defineObject(id, { type, usage?, triplets })` makes a Local Object. Its Object Definition triplet (row mode 10101 Active, 10110 Adaptive, 10111 Passive) goes after the Termination Marker, within the same 208. Defining an object invokes nothing.

| Type | May hold (clauses 13.3 to 13.5) | Attributes act |
|---|---|---|
| `active` | column triplets, Set Active Position, Origin Modifier, Adaptive and Passive invocations, Full Row and Full Screen Colour | as the page's own, to the end of the row, over Level 1 characters too |
| `adaptive` | column triplets, Set Active Position, Origin Modifier, Passive invocations | from the page's attributes, between its first and last cell on a row |
| `passive` | column triplets and Set Active Position, nothing else | from white on black, only where it defines a character |

- **References:** `{ source: "local", id }`, or `{ source: "public" | "global", objectNumber }` with a 9-bit number for a POP or GPOP (Table 28; clause 13.6).
- **Priority** (clause 13.2, highest first): Passive, Adaptive, local enhancement data, Active, the Level 1 page.
- **`block(columns, rows)`** builds a definition from cells and sixels: `.definition("passive" | "adaptive")`.

Example `t05` defines once and invokes where needed:

```ts
tt.defineObject("highlight", { type: "active", triplets: [
  { function: "backgroundColour", column: 0, colour: "blue" },
  { function: "foregroundColour", column: 0, colour: "yellow" } ] });
tt.enhancement.program([
  { function: "setActivePosition", row: 4, column: 2 },                         // (44, 00100, 2)
  { function: "activeObjectInvocation", object: { source: "local", id: "highlight" } } ]); // (…, 10001, …)
```

## 4. Side panels (clause 12.5)

Panel content travels through objects only. Set `page.settings({ sidePanels })`, then invoke an object after an `originModifier` whose column offset is 40 to 71 (example `t06`):

```ts
tt.enhancement.program([
  { function: "setActivePosition", row: 1, column: 0 },
  { function: "originModifier", rowOffset: 0, columnOffset: 40 },   // (40, 10000, 40)
  { function: "passiveObjectInvocation", object: { source: "local", id: "tides" } } ]);
```

## 5. The Colour Map (clause 12.4, Table 30)

| Call | Writes |
|---|---|
| `colourMap.define(name, "#rgb", { level35? })` | The next free entry of 16 to 31 (X/28/0 Format 1, Level 2.5). With `level35`, also 0 to 15 (X/28/4, Level 3.5). Never entry 8. |
| `colourMap.set(entry, "#rgb")` | Redefines the entry; every cell in it changes. Entry 8 is `RangeError` (Table 30: "Transparent ... (fixed)"). |

Colour Table Re-mapping 2/3 makes the Level 1 page's spacing colours take CLUT 2 (foreground) and CLUT 3 (background) at Level 2.5. Levels 1 and 1.5 keep CLUT 0 (example `t07`).

## 6. Sprites, controls and animation (NeoTeletext's own: ANIM-6 to ANIM-8, E.127)

| Call | Writes |
|---|---|
| `sprite(id, { frames, row, column, rows, columns, layer?, order?, shown?, detectable?, wheel?, label?, class? })` | The SPRITES record. Frames are 1 to 16 object ids or references; there is no `kind`, because the type is the object's. |
| `set(target, changes)`, `remove(target)` | The SPRITES record again; `remove` frees places of `MAX_SPRITES` (127, EN 300 706 Annex A.8; controls are counted apart). |
| `animation.move(id, row, column)` | ANIMATE 15, row then column. |
| `show`, `hide`, `order`, `frame`, `cycle`, `stopCycle`, `look`, `reset` | ANIMATE 5, 6, 16, 17, 18, 19, 7. |
| `animate(id, keyframes, timing)` | ANIMATE each tick, run by the host. |
| `control(id, row, column, columns, { joined?, label? })` | One local triplet. The receiver shows hover and pressed itself. |
| `on(type, target, handler)`, `bounds`, `overlaps`, `hits` | Events and queries in cells. |

Clause 13.2 holds whatever the layers: a sprite with a Passive frame lies over one with an Adaptive frame. Layer, order and number decide among sprites of one type (ANIM-8). Sprites show at Levels 2.5 and 3.5 only.

## 7. Cell programs and mosaic surfaces (DEC-7699 item 10's G1 and G2)

- **`page.program()`** is operation 120. Chain `.fill`, `.copy`, `.codes`, `.runs` and `.box`, then `.commit()`. The program is checked whole, applied with differencing, and returns the cells changed (example `t08`):

  ```ts
  tt.page.program().copy(5, 0, 16, 40, 4, 0).fill(20, 0, 1, 40, 0x20)
    .runs(20, [{ column: 1, text: "Ferry 2 departs 06:35", style: { foreground: "cyan" } }]).commit();
  ```

- **`mosaic(row, column, rows, columns, { foreground, background?, separated? })`** is operation 140. It makes a one-bit surface of `columns × 2` by `rows × 3` pixels. Its Mosaic colour code (1/1 to 1/7) sits in the cell before each row. Draw with `clear`, `set`, `line`, `rect` and `bits`; `present()` writes the G1 codes (clause 15.6.1) and returns the cells changed (example `t09`).

## 8. The sixel bitmap: `bitmap` (DEC-7245)

The bitmap is 80 by 69 sixels over rows 1 to 23 and is double-buffered. Draw with `clear`, `set`, `line`, `rect`, `blit` and `text`; nothing shows until `present()`, which returns `{ cells, lossy }`:
- **Each cell:** the commonest colour of its six sixels is the background and the next commonest the foreground. A third colour is drawn in whichever of the two is nearer.
- **At 2.5 and 3.5:** colours are written as X/26 triplets when they fit in what is left of 208; otherwise the row takes the Level 1 rule.
- **At 1 and 1.5:** the eight colours, written as spacing attributes on the row with the least colour error.
- **`lossy`** counts cells that do not show exactly what was asked.

## 9. Left out

| What | Why |
|---|---|
| DRCS of every kind: row mode 11000, column mode 01101 | REQ-2196, DEC-7800 |
| Font Style, column mode 01110 | The engine draws no font style but underline (E.96) |
| PDC, row modes 01000 to 01101 and column mode 00110 | Programme delivery control presents nothing |
| Address Display Row 0, rows 0 and 24, the header's control bits | The receiver's |
