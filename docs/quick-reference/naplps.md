# NAPLPS quick reference: `nt.naplps`, version 3

NAPLPS as ANSI X3.110-1983 (CSA T500-1983) defines it, written as typed data. Each call below sits beside the instruction it writes, its opcode in the standard's column/row notation and its clause. The declarations are `api/generated/nt-naplps.d.ts`; the full text is `docs/script-api.md` section 7. The examples are `api/examples/*.naplps.ts`, type-checked by the gate.

## The model in five lines

- A picture is a **stream** of instructions: `nt.naplps.paint([...])` appends, in order, over what is there (clause 4.2.3). Nothing painted has an identity.
- **Coordinates are the unit screen** (clause 4.2.2): origin lower left, **y up**, each value from -1 to just under 1. The display area is x 0 to 1, y 0 to 0.5625 (`n.displayArea`), on 960 by 540 dots (DEC-7715).
- **Precision is DOMAIN's** (Table 5): a value is truncated to 1/256 at the default three-byte operands, the state an object's macro runs in. Multiples of 1/256 are exact.
- **Colours are colour-map entries** 0 to 15 (clause 5.3.2.6), set from `{ green, red, blue }` intensities 0 to 1 (clause 5.3.2.5.1). The default map: 0 nominal black to 7 nominal white, then 8 hues.
- **Things with identity** are NeoTeletext's objects record: macro objects and regions (`object`, `region`), moved by ANIMATE.

```ts
const n = nt.naplps;
const sun = n.colorMap.define("sun", { green: 1, red: 1, blue: 0 }); // SELECT COLOR + SET COLOR
n.paint([
  { op: "selectColor", entry: sun },
  { op: "setArc", start: [0.375, 0.28125], steps: [[0.25, 0]], filled: true }, // a disc: one step is the diameter
]);
```

## Attribute instructions (clause 5.3.2)

| Instruction, opcode | Typed form | Clause |
|---|---|---|
| RESET 2/0 | `{ op: "reset", domain?, colorMode?: "mode-0" \| "mode-1" \| "mode-1-white", screen?: "nominal-black" \| "drawing-color", text?, blinks?, texture?, macros?, drcs? }` | 5.3.2.9, Tables 14, 15 |
| DOMAIN 2/1 | `{ op: "domain", multiValueBytes?: 1..8, singleValueBytes?: 1..4, pel?: [w, h] }` | 5.3.2.2, Tables 4, 5 |
| TEXT 2/2 | `{ op: "text", field?: [w, h], rotation?: 0 \| 90 \| 180 \| 270, path?: "right" \| "left" \| "up" \| "down", spacing?: 1 \| 1.25 \| 1.5 \| "proportional", rowSpacing?: 1 \| 1.25 \| 1.5 \| 2, move?: "together" \| "cursor-leads" \| "drawing-point-leads" \| "independently" }` | 5.3.2.3, Table 10 |
| TEXTURE 2/3 | `{ op: "texture", line?: "solid" \| "dotted" \| "dashed" \| "dotted-dashed", fill?: "solid" \| "vertical-hatching" \| "horizontal-hatching" \| "cross-hatching" \| "mask-A".."mask-D", highlight?, mask?: [w, h] }` | 5.3.2.4, Tables 12, 13 |
| SET COLOR 3/12 | `{ op: "setColor", colors: [{ green, red, blue }, ...] }`; `[]` is the transparent colour | 5.3.2.5 |
| WAIT 3/13 | `{ op: "wait", tenths }`; picture stream only | 5.3.2.8 |
| SELECT COLOR 3/14 | `{ op: "selectColor" }` mode 0; `{ entry }` mode 1; `{ entry, background }` mode 2; `{ background }` mode 2, drawing colour kept | 5.3.2.6 |
| BLINK 3/15 | `{ op: "blink", groups?: [{ to, on, off, delay }, ..., { to, on, off, delay? }] }`; tenths 0 to 63 | 5.3.2.7 |

`reset.screen: "drawing-color"` fills the whole display area, the usual way to paint a background (no operand reaches 1).

**BLINK.** The drawing colour shows entry `to` for `on`, then itself for `off`. Only the last group may leave out its delay. No groups ends every blink of the drawing colour. Processes expiring together run newest first on the map the previous one left, so two entries blinking to each other do not swap: blink each to a copy (example 06).

```ts
{ op: "selectColor", entry: lamp }, { op: "blink", groups: [{ to: yellow, on: 5, off: 5 }] },
```

## Geometric instructions (clause 5.3.3)

Each has an absolute and a relative form (`relative: true`), or an outlined and a filled form (`filled: true`). The SET & forms start from a given point; the others start at the drawing point.

| Instruction, opcodes | Typed form | Clause |
|---|---|---|
| POINT SET 2/4, 2/5 | `{ op: "pointSet", to: [x, y], relative? }` | 5.3.3.1 |
| POINT 2/6, 2/7 | `{ op: "point", to: [[x, y], ...], relative? }`: the logical pel at each | 5.3.3.1 |
| LINE 2/8, 2/9 | `{ op: "line", to: [[x, y], ...], relative? }` | 5.3.3.2 |
| SET & LINE 2/10, 2/11 | `{ op: "setLine", pairs: [[start, end], ...], relative? }`: start always absolute | 5.3.3.2.4, 5.3.3.2.5 |
| ARC 2/12, 2/13 | `{ op: "arc", steps: [[dx, dy], ...], filled? }` | 5.3.3.3 |
| SET & ARC 2/14, 2/15 | `{ op: "setArc", start: [x, y], steps, filled? }` | 5.3.3.3 |
| RECTANGLE 3/0, 3/1 | `{ op: "rectangle", sizes: [[w, h], ...], filled? }` | 5.3.3.4 |
| SET & RECTANGLE 3/2, 3/3 | `{ op: "setRectangle", pairs: [[corner, size], ...], filled? }` | 5.3.3.4.4 |
| POLYGON 3/4, 3/5 | `{ op: "polygon", steps: [[dx, dy], ...], filled? }` | 5.3.3.5 |
| SET & POLYGON 3/6, 3/7 | `{ op: "setPolygon", first: [x, y], steps, filled? }` | 5.3.3.5 |
| FIELD 3/8 | `{ op: "field" }` the unit screen; `{ size }` at the drawing point; `{ origin, size }` any corner | 5.3.3.6.2 |
| INCREMENTAL POINT 3/9 | `{ op: "incrementalPoint", packingCounter: 1..48, rows: [[v, ...], ...] }` or `{ ..., data: [0..63, ...] }` | 5.3.3.6.3 |
| INCREMENTAL LINE 3/10 | `{ op: "incrementalLine", step: [dx, dy], moves: "xyd f<^%" letters }` | 5.3.3.6.4, Tables 16, 17 |
| INCREMENTAL POLYGON 3/11 | `{ op: "incrementalPolygon", step, moves }`: no `f`, always filled | 5.3.3.6.5 |

**ARC's steps** (clause 5.3.3.3.1): one step, the full circle on that diameter; two, through the intermediate point to the end point; more, a curve through every point. Filled is the area between arc and chord.

**RECTANGLE moves the drawing point** "in x only, by the amount of the dx displacement" (clause 5.3.3.4.1): further sizes adjoin, as bars of a chart do (example 03). A full-width band is SET & RECTANGLE then RECTANGLE, two halves:

```ts
{ op: "setRectangle", pairs: [[[0, 0], [0.5, 0.25]]], filled: true }, { op: "rectangle", sizes: [[0.5, 0.25]], filled: true },
```

**INCREMENTAL LINE moves**: `x` advance dx, `y` advance dy, `d` both; `f` toggles the draw flag; `<`, `^` and `%` change the sign of dx, dy or both.

```ts
{ op: "pointSet", to: [0, 2 * U] }, { op: "incrementalLine", step: [2 * U, -2 * U], moves: "d^d^d^d" }, // a zigzag
```

**INCREMENTAL POINT** scans the active field from the drawing point by the logical pel: place a FIELD, set the pel with DOMAIN, then give one array a row. The host packs six bits a byte and starts each row on a new byte (example 18).

## Characters (clauses 4.3, 5.1 to 5.6)

| Typed form | What | Clause |
|---|---|---|
| `{ op: "characters", text, language? }` | text at the cursor; the host designates and shifts the provided sets | 5.1, 5.2, 4.3 |
| `{ op: "mosaics", codes: [...] }` | the mosaic set's codes 2/0 to 3/15, 5/15, 6/0 to 7/15 | 5.4 |
| `{ op: "drcs", characters: [id, ...] }` | DRCS characters by id | 5.6 |
| `{ op: "macro", id }` | a macro call, run in the state in force | 5.5, 6.2.2 |
| `{ op: "gridText", row: 0..26, column: 0..79, text, size?, language? }` | NeoTeletext's 80 by 27 grid, row 0 at the top; restores DOMAIN, TEXT and the drawing point | DEC-7716 item 4 |

## Controls (clause 6)

| Control, code | Typed form | Clause |
|---|---|---|
| APB 0/8, APF 0/9, APD 0/10, APU 0/11, APR 0/13, APH 1/14 | `{ op: "cursor", move: "back" \| "forward" \| "down" \| "up" \| "return" \| "home" }` | 6.1.2 |
| APS 1/12 | `{ op: "cursorTo", row, column }`, row 0 at the bottom | 6.1.2.4 |
| CS 0/12 | `{ op: "clearScreen" }` | 6.1.2.6 |
| CAN 1/8 | `{ op: "cancel" }` | 6.1.6.3 |
| NSR 1/15 | `{ op: "nonSelectiveReset", row?, column? }`, both or neither | 6.1.6.5 |
| SMALL TEXT 8/10, MEDIUM TEXT 8/11, NORMAL TEXT 8/12, DOUBLE HEIGHT 8/13, DOUBLE SIZE 8/15 | `{ op: "size", size }` | 6.2.7.6 to 6.2.7.10 |
| REVERSE VIDEO 8/8, NORMAL VIDEO 8/9 | `{ op: "reverseVideo", on }` | 6.2.7.4, 6.2.7.5 |
| UNDERLINE START 9/9, STOP 9/10 | `{ op: "underline", on }` | 6.2.7.15, 6.2.7.16 |
| WORD WRAP ON 9/5, OFF 9/6 | `{ op: "wordWrap", on }` | 6.2.7.11, 6.2.7.12 |
| SCROLL ON 9/7, OFF 9/8 | `{ op: "scroll", on }` | 6.2.7.13, 6.2.7.14 |
| REPEAT 8/6, REPEAT TO EOL 8/7 | `{ op: "repeat", count: 0..63 }`, `{ op: "repeatToEndOfLine" }` | 6.2.7.2, 6.2.7.3 |
| BLINK START 8/14, BLINK STOP 9/14 | `{ op: "blinkStart" }`, `{ op: "blinkStop" }` | 6.2.8 |
| (any) | `{ op: "raw", bytes: Uint8Array }`, checked by the renderer's reader | REQ-7711 |

```ts
{ op: "selectColor", entry: gold, background: navy }, // colour mode 2: gold characters on navy cells
{ op: "size", size: "double-size" }, { op: "cursorTo", row: 6, column: 1 }, { op: "characters", text: "Harbour" },
```

## Definitions (clause 6.2)

| Call | Writes | Clause |
|---|---|---|
| `defineMacro(id, instructions, { execute?, domain? })` | DEF MACRO 8/0, or DEFP MACRO 8/1 with `execute`; END 8/5 | 6.2.2.1, 6.2.2.2 |
| `defineCharacter(id, instructions)` | DEF DRCS 8/3; the field's longer side is 1 inside | 6.2.3, 5.6 |
| `defineTexture("A" \| "B" \| "C" \| "D", [w, h], instructions)` | TEXTURE's mask size, DEF TEXTURE 8/4 | 6.2.4 |

A macro body is whole instructions, encoded at the DOMAIN lengths in force where it will be called (the defaults unless `domain` says otherwise); calling it at other lengths is a TypeError. An unchanged DEF MACRO body sends nothing, so redefine freely; an empty body deletes the macro. DEF DRCS draws a page's own characters, never another script's text (DEC-6669).

## The colour map

| Call | Writes | Clause |
|---|---|---|
| `colorMap.define(name, { green, red, blue })` → entry | SELECT COLOR, SET COLOR, SELECT COLOR back; the lowest unused entry that is neither 0 nor 7 | 5.3.2.5.1, 5.3.2.6 |
| `colorMap.set(entry, color)` | the same, any entry 0 to 15: everything painted in it changes at once | 5.3.2.5.1 |
| `animateColor(entry, keyframes, timing)` | SELECT COLOR and SET COLOR each tick the value changes | 5.3.2.5 |

## The stream and generations

| Call | What | Clause |
|---|---|---|
| `paint(instructions)` | appends to the stream | 4.2.3 |
| `repaint(instructions)` | RESET 7/15 7/15, the definitions and colour map again, NSR, then the instructions: a new generation | 5.3.2.9, 6.1.6.5 |
| `onPainted(handler)` | everything painted and every WAIT passed | 5.3.2.8 |

`colorMap` calls and definitions join the same stream in call order; a WAIT delays them too. `gridText` and `colorMap` put back what they change.

## Objects, regions and animation (NeoTeletext's records)

Rectangles are lower-left corner and size in the unit screen; the host writes whole dots.

| Call | What | Record |
|---|---|---|
| `object(id, { frames, x, y, width, height, originX?, originY?, layer?: 1..3, order?, shown?, detectable?, hover?, pressed?, alternative?, label?, class?, wheel? })` | a macro object: its frame's macro drawn in the power-up state, its (originX, originY) at (x, y), clipped | ANIM-11 |
| `region(id, { x, y, width, height, cover, ... })` | a rectangle of the picture; hidden, covered by entry `cover` | ANIM-11 |
| `set(idOrClass, changes)`, `remove(idOrClass)` | send again (MERGE flag); remove | ANIM-11 |
| `animation.move(id, x, y)`, `show`, `hide`, `order`, `frame`, `cycle`, `stopCycle`, `look`, `reset` | the ANIMATE operations | ANIM-6 |
| `animate(id, keyframes, timing)` | host-run moves, shows, hides and frames | DEC-7732 |
| `on(type, idOrClass, handler)`, `bounds`, `overlaps`, `hits`, `measure`, `cell` | picking by rectangle; queries in the unit screen | section 4.4 |

```ts
n.defineMacro("ball", [{ op: "selectColor", entry: 7 }, { op: "setArc", start: [0, R], steps: [[2 * R, 0]], filled: true }]);
n.object("ball", { frames: ["ball"], layer: 2, x: 0, y: 0, width: 2 * R, height: 2 * R });
nt.addEventListener("tick", () => n.animation.move("ball", x, y));
n.region("lighthouse", { x: 107 * U, y: 43 * U, width: 43 * U, height: 21 * U, cover: 0, detectable: true });
n.on("click", "lighthouse", () => nt.log("CLICK Lighthouse"));
```

## Left out, with the reason

DEFT MACRO 8/2 (a page must not make a key send bytes upstream); PROTECT, UNPROTECT, EDC1 to EDC4, the cursor controls and styles, RESET's unprotected-fields bit (a page takes no input); RESET's border codes (the display area has no border); BEL (no effect in the browser); three dimensions (reserved by clause 5.3.2.2.4). DEC-7732 version 5 item 9 records each.

## Limits

`n.limits` holds every bound: `maxMultiValueBytes` 8, `maxSingleValueBytes` 4, `macroCodes` and `drcsCodes` 96, `textures` 4, `maxAllMacroBytes` 1,048,576 (a channel's stream), `maxRepaintDefinitionBytes` 131,072 (a script's macros, characters and textures together), `maxMacroDepth` 96, `maxVertices` 4,096, `maxFrames` 8,150, `maxColorNameBytes` 255, `maxBlinkTenths` 63, `maxPackingCounter` 48, `rasterWidth` 960, `rasterHeight` 540, and the rest.
