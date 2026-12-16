# ReGIS quick reference: `nt.regis`, script API version 3

`nt.regis` is ReGIS as the VT330/VT340 Programmer Reference Manual, Volume 2 ("the manual") defines it, plus NeoTeletext's numbered drawings (ReGIS v2, `regis-v2.md`) and the ANIMATE record. Every name is the manual's; every call says the ReGIS it writes. The full text is `script-api.md` section 6; the types are `api/generated/nt-regis.d.ts`; the examples are `api/examples/*.regis.ts` and their twins `*.regis-text.ts`.

## The screen and the two places to draw

- **The screen** is 960 by 540 pixels, [0,0] top left to [959,539], y down (DEC-7789; the manual's own VT340 is 800 by 480).
- **Numbered drawings** (`drawing`, `define`) are replayed by the receiver, each from a fresh context: position [0,0] at the drawing's own origin, default write and text controls, default addressing. Use them for anything that changes, moves or is clicked.
- **The base** (`screen`) is ReGIS as a VT340 runs it: one stream, state kept from call to call, drawn once and never replayed. Only the base takes S: S(A), scroll, S(I), S(E).
- The screen is the base, then the drawings layer by layer (0 background, 1 scene, 2 sprites, 3 overlay), then by `order`. The output map is one for both.

## Two ways to write contents (DEC-7818)

ReGIS's own text, through the `regis` tag, reads as the manual writes; it is the form for a static picture. Typed commands are checked by the type checker; they are the form for contents a program computes. They produce the same commands and mix freely in one array.

```ts
nt.regis.drawing("sun", { contents: regis`P[480,270]W(I(Y))F(C[+120])` });
nt.regis.drawing("sun", { contents: [
  { position: [[480, 270]] }, { write: { foregroundIntensity: "Y" } },
  { fill: [{ curve: { circle: { through: ["+120", null] } } }] },
] });
```

What the tag writes for each value: a number in decimal (whole numbers only, section 1.3.3); a string as a quoted ReGIS string with quotes doubled (section 1.3.2.3); an extent `[x, y]` as `[x,y]`, `null` left out; an array of extents one after another; ReGIS text as itself. So `` regis`T(S2)${name}` `` writes `T(S2)'North'`, and `` regis`P${points[0]}V${points.slice(1)}` `` writes a polyline. The call that takes the text checks it with the renderer's own reader and names the offset and command of a fault.

## Coordinates (chapters 1, 2 and 4)

| Written | Typed | Meaning |
|---|---|---|
| `[200,100]` | `[200, 100]` | absolute (section 4.1.1); never negative: "There is no valid way to specify an absolute negative address" (section 2.1.2) |
| `[+20,-10]` | `["+20", "-10"]` | relative to the current position (section 4.1.2); may reach negative positions |
| `[,300]`, `[+40]` | `[null, 300]`, `["+40", null]` | one part only; the other stays (section 4.1.3) |
| `<0246>` | `{ pixelVectors: "0246" }` | pixel vectors: 0 right, 2 up, 4 left, 6 down, each one PV step (sections 1.11 and 4.1.4) |
| `P(B)…(E)`, `P(S)…(E)` | `{ begin: "bounded" }` … `{ end: true }` | the position stack, 16 deep (section 4.2) |

A shape about its own origin is drawn in relative coordinates, as ReGIS writes it (solution 12). A negative absolute number is a `RangeError` naming section 2.1.2.

## Commands (table 1-1)

| ReGIS | Typed | Chapter | Notes |
|---|---|---|---|
| `P[x,y]` | `{ position: [steps], write? }` | 4 | `write` takes only `pvMultiplication`: `P(W(M100))` (section 1.3.2.1) |
| `V[x,y]…`, `V[]` | `{ vector: [steps], write? }` | 5 | a line to each extent in turn; `[null, null]` is a dot (section 5.2); `V(B)…(E)` closes back to the start |
| `C[x,y]` | `{ curve: { circle: { through } } }` | 6.2.1 | circle about the current position, through the point |
| `C(C)[x,y]` | `{ curve: { circle: { center } } }` | 6.2.2 | circle about the point, through the current position |
| `C(A90)[x,y]` | `{ curve: { arc: 90, start } }` | 6.3.1 | arc about the current position from the point; position returns to the centre |
| `C(A90C)[x,y]` | `{ curve: { arc: 90, center } }` | 6.3.2 | arc about the point from the current position; position ends at the arc's end |
| `C(S)[..](E)`, `C(B)[..](E)` | `{ curve: { open } }`, `{ curve: { closed } }` | 6.4 | interpolated curves |
| several curves in one C | `{ curve: [curve, curve] }` | table 6-1 | |
| `T'text'` | `{ text, options?, write? }` | 7 | the cell's top left at the current position (section 7.1) |
| `T(S2)` | `{ textOptions: { size: 2 } }` | 7 | options kept until changed |
| `T(B)`, `T(E)` | `{ textControls: "save" }`, `"restore"` | 7.10 | |
| `W(…)` | `{ write: { … } }` | 3 | kept until changed |
| `F(…)` | `{ fill: [commands], write? }` | 11 | inside: P, V, C, W and a macrograph call |
| `@A` | `{ call: "petal" }` or the value `macrograph` returned | 9.3 | |
| any checked ReGIS | `{ raw: "…" }` | all | the raw escape, `script-api.md` section 6.12 |

Positive angles are counterclockwise (section 6.3). Angles are whole degrees, -360 to 360.

## Write controls, `W(…)` (chapter 3, table 3-6)

| ReGIS | Typed (`write`) | Section | Values |
|---|---|---|---|
| `W(M n)` | `pvMultiplication` | 3.1 | pixels a pixel-vector digit moves |
| `W(P n)` | `pattern` | 3.2.1, table 3-1 | standard pattern 0 to 9 |
| `W(P11100100)` | `pattern: "11100100"` | 3.2.2 | a binary pattern of 2 to 8 bits |
| `W(P n(M m))` | `patternMultiplication` | 3.2.3 | 1 to 16, default 2 |
| `W(I n)`, `W(I(R))`, `W(I(H120L50S100))` | `foregroundIntensity` | 3.3 | a location 0 to 15, or a colour matched to the closest location |
| `W(F n)` | `planeSelect` | 3.4 | 4-bit mask: only these bits of a pixel's location change |
| `W(V)`, `W(R)`, `W(C)`, `W(E)` | `writingStyle` | 3.5 | `"overlay"`, `"replace"`, `"complement"`, `"erase"` |
| `W(N1)`, `W(N0)` | `negativePattern` | 3.6 | swaps the pattern's 1s and 0s |
| `W(S1)`, `W(S0)` | `shading: true`, `false` | 3.7.1 | shade to the row of the current position |
| `W(S1[,y])`, `W(S1(X)[x])` | `shading: { toY }`, `{ toX }` | 3.7.2 | shade to a line, absolute or relative |
| `W(S'c')`, `W(S'c'[,y])` | `shading: { character }`, `{ toY, character }` | 3.7.3 | shade with a character's top 8 by 8 |

`write` on P, V, C, T or F lasts to the end of that command (sections 5.5, 6.5, 7.12); in F only the last W counts (section 11.4).

**ReGIS has no rectangle.** A filled box is one horizontal line shaded to a reference line: `P[100,100]V(W(S1[,200]))[300]` fills [100,100] to [300,200] (section 3.7.2; solutions 01 and 10).

## Text options, `T(…)` (chapter 7, table 7-4)

| ReGIS | Typed | Section |
|---|---|---|
| `T(S n)` | `size`, 0 to 16 | 7.5.1, table 7-3: size 0 is a 9 by 10 cell, 1 is 9 by 20, 2 is 18 by 30 |
| `T(S[w,h])`, `T(U[w,h])` | `displayCell`, `unitCell` | 7.5.2, 7.5.3 |
| `T(H n)`, `T(M[w,h])` | `height` 1 to 256, `sizeMultiplier` | 7.6, 7.7 |
| `T[dx,dy]` | `characterPositioning` | 7.4 |
| `T(D a)`; `T(D a,S n,D a)` | `stringTilt`; `characterTilt` | 7.8.3, 7.8.4 |
| `T(I a)` | `italic`: 0, ±22, ±45 | 7.9 |
| `T<pv>` | `pvSpacing` | 7.11 |
| `T(A0(L"(B"))`, `T(A0(R")%5"))` | `characterSet: { gl: "(B", gr: ")%5" }` | 7.3: ASCII and DEC Supplemental Graphic only |
| `T(A100)` to `T(A154)` | `language: "ja"` | NeoTeletext's provided sets (DEC-6669); the host chooses |

`nt.regis.measure(text, options)` gives `{ width, height }` in pixels from these cell sizes.

## The base, `screen` (chapter 2)

| ReGIS | Typed (`{ screen: [options] }`) | Section |
|---|---|---|
| `S(A[0,900][1599,0])` | `{ addressing: [[0, 900], [1599, 0]] }` | 2.1: corner coordinates; reversed values reverse an axis |
| `S[+8]`, `S<4>` | `{ scroll: ["+8", null] }`, `{ scroll: { pixelVectors: "4" } }` | 2.2: "Any data scrolled out of the boundaries of the screen is lost" |
| `S(I0)`, `S(I(B))` | `{ backgroundIntensity: 0 }` | 2.5: the location erase, scroll, erase writing and replace's 0-bits use |
| `S(E)` | `{ erase: true }` | 2.7: the base to the background, every plane |

```ts
nt.regis.screen(regis`S(A[0,900][1599,0])S(I0)S(E)W(I(G))`);       // solution 18: y up, then a scrolling trace
nt.regis.screen(regis`S[+8]P[1591,450]V[1599,463]`);
```

S(E) and scroll act on the base only; drawings stay. A base command's complement, erase and plane select act on the base's own locations, never a drawing's pixels.

## The output map (section 2.4, table 2-3)

Sixteen locations: 0 black, 1 blue, 2 red, 3 green, 4 magenta, 5 cyan, 6 yellow, 7 grey 50 per cent, 8 grey 25 per cent, 9 to 14 paler 1 to 6, 15 grey 75 per cent. Colours are HLS `{ h, l, s }` with hue 0 blue, 120 red, 240 green (section 2.4.4.2), the letters `D R G B C Y M W` (section 2.4.4.1), or `{ l }` alone (section 2.4.3). There is no hexadecimal.

| Call | Writes | Notes |
|---|---|---|
| `outputMap.define(name, colour)` | `S(M n(…))` | allocates 8 to 14 only, so the letters keep D 0, B 1, R 2, G 3, M 4, C 5, Y 6, W 15; an eighth is a `RangeError` |
| `outputMap.set(location, colour)` | `S(M n(…))` | any location; every pixel in it changes at once |
| `outputMap.get(location)` | nothing | the host's value, as HLS |

A letter is a colour, not a location: the receiver uses "the closest match" (section 3.3). Where the exact location matters (complement, plane select, solution 17), write the number.

## Numbered drawings (`regis-v2.md`)

| Call | Writes |
|---|---|
| `drawing(id, { contents, …attributes })` | `D(B n)` contents `D(E)` then `D(S n(…))`; the host allocates n |
| `define(id, contents)` | `D(B n)…D(E)`, sent only when the encoding changed |
| `set(".class" or id, attributes)` | `D(S n(…))` |
| `remove(target)`, `removeAll()` | `D(K n)`, `D(Z)` |

| Attribute | v2 letter | Meaning |
|---|---|---|
| `x`, `y` | X, Y | pixels relative to the parent |
| `order` | L | -128 to 127 within its parent or layer; lowest first |
| `shown` | V | |
| `parent`, `source` | P, R | ids; a hidden drawing named as a `source` is a symbol |
| `detectable` | I | picking reports it; listeners need it |
| `hover`, `pressed`, `alternative` | H, A, N | drawings the receiver draws in its place |
| `clip` | C | `{ x, y, width, height }` in its own coordinates |
| `layer` | G | 0 to 3, top-level drawings only |
| `frames` | F | 1 to 256 drawing ids |
| `paintRate` | T | 0 at once, 1 to 32,767 units of 1,200 work units a second (`PAINT_RATE_UNIT`): T1 is a pen of 100 pixels a second |
| `label` | U | what a screen reader speaks |
| `class`, `wheel` | (host) | class names for `set`, `on`, `hits`; wheel events |

S, L, R and D have no effect inside a drawing (`regis-v2.md` rule 3).

## Macrographs (chapter 9)

```ts
const petal = g.macrograph("petal", regis`C[+60]`);              // @:A C[+60] @;
g.drawing("rosette", { contents: regis`P[600,240]${petal}P[+20]${petal}` });
g.drawing("rosette2", { contents: [{ position: [[600, 240]] }, { call: "petal" }] });
```

`macrograph` returns the call: ReGIS text `@A` with `.letter` for raw text. A body may be part of a command (section 9.1), checked where it is called. 26 macrographs, 1,048,576 bytes together, nested 16 deep, never self-calling. Drawings see a redefinition at the step's commit; the base at once. `clearMacrograph(id)` writes `@:A@;`; `clearMacrograph()` writes `@.`.

## Fill (chapter 11)

`F(…)` fills the outline P, V, C and macrograph calls trace, then returns the position. The manual asks for one closed outline that does not cross itself, 3 to 256 vertices (sections 11.5, 11.6). NeoTeletext's receiver also fills any outline by the even-odd rule and takes 4,096 vertices: that is the receiver's behaviour, not the manual's.

## Animation, events and queries

| Call | Sends |
|---|---|
| `animation.move(id, x, y)`, `show`, `hide`, `order(id, layer, order)`, `frame`, `cycle`, `stopCycle`, `look(id, "hover" or "pressed" or "alternative" or null)`, `reset` | ANIMATE operations (ANIM-6) |
| `animate(id, keyframes, timing)` | ANIMATE moves, shows, hides and frames each tick, run by the host |
| `animateColor(location, keyframes, timing)` | `S(M n(…))` each tick the colour changes |
| `on("click" and the pointer types, target, handler)` | nothing: the event bubbles up the parent chain |
| `on("wheel", …)`, `on("painted", …)` | nothing: wheel steps; the painted report |
| `bounds`, `overlaps`, `hits` | nothing: from the contents the host encoded |
| `rotated(contents, degrees, pivot)` | nothing: new commands, each coordinate turned and rounded to the pixel, halves away from zero |

## Not offered

L and the loadable alphabets 1 to 3 (chapter 8), by DEC-7800. S(T) time delay, S(P) and P(P) pages, S(C) cursor, S(H) hard copy and the R reports (chapter 10), by DEC-7732: the receiver performs no delay, v2 has no pages, no read-back reaches a script.
