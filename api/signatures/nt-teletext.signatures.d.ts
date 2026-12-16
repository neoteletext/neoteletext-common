// ---------------------------------------------------------------- signatures: the Level 1 page (section 5.1)

/** The Level 1 page plane (EN 300 706 clause 12.2): the host's copy of rows 1 to 23, one seven-bit code a cell. */
interface TeletextPagePlane {
  /**
   * Writes `text` so that its first character is at (`row`, `column`), with the spacing attributes `style` needs in
   * the cells immediately before it, one cell each, in Table 26's codes (section 5.1 gives the order, the Set-At and
   * Set-After rules and each size's footprint). Every attribute cell must hold a space or that very attribute;
   * otherwise `RangeError TELETEXT_ATTRIBUTE_CELL` and nothing is written. Returns the cells written, attributes
   * included. At most `MAX_TEXT_CHARS` characters, encoded by the engine's encoder (section 5.8).
   */
  put(row: TeletextRow, column: TeletextColumn, text: string, style?: TeletextSpacingStyle): number;
  /** Writes seven-bit codes 0x00 to 0x7F from (`row`, `column`) along the row (clause 12.2, Tables 26 and 35 to 47). */
  codes(row: TeletextRow, column: TeletextColumn, codes: Uint8Array): void;
  /** Replaces rows 1 to 23: exactly 23 × 40 codes, row by row (clause 12.2). The array is copied. */
  blit(codes: Uint8Array): void;
  /** The code in the host's own copy of the plane; nothing the renderer drew is read back (section 5.1). */
  at(row: TeletextRow, column: TeletextColumn): number;
  /** Fills rows with spaces (2/0), rows 1 to 23 when left out (clause 12.2). */
  clear(firstRow?: TeletextRow, lastRow?: TeletextRow): void;
  /** Moves the rows of the band up (negative) or down by whole rows; vacated rows are spaces (section 5.1). */
  scroll(firstRow: TeletextRow, lastRow: TeletextRow, rows: number): void;
  /** Writes the page's packet X/28/0 Format 1 (clause 9.4.2.2, Table 4); read at Levels 2.5 and 3.5 only. */
  settings(settings: TeletextPageSettings): void;
  /**
   * A cell program (DEC-7699 item 10's G1, operation 120 `TT_PROGRAM`; section 5.9): FILL, COPY, CODES, RUNS and BOX
   * built by chained calls and sent by `commit`, checked whole, then applied with the host's differencing.
   */
  program(): TeletextCellProgram;
}

/**
 * A cell program under construction (section 5.9). Each call adds one sub-operation and returns the program; nothing
 * is sent until `commit`. Rectangles lie within rows 1 to 23 and columns 0 to 39, never on rows the sixel bitmap owns
 * or cells a mosaic surface owns (a `TypeError`). At most `MAX_PROGRAM_WORDS` words, with as many sub-operations
 * as they hold.
 */
interface TeletextCellProgram {
  /** FILL: every cell of the rectangle takes `code`, 0x00 to 0x7F (clause 12.2). */
  fill(row: TeletextRow, column: TeletextColumn, rows: number, columns: number, code: number): TeletextCellProgram;
  /** COPY: moves a rectangle as `memmove` does, so overlapping moves are safe; a scroll is a COPY and a FILL. */
  copy(row: TeletextRow, column: TeletextColumn, rows: number, columns: number, toRow: TeletextRow, toColumn: TeletextColumn): TeletextCellProgram;
  /** CODES: a rectangle of seven-bit codes, `rows × columns` bytes row by row (clause 12.2). */
  codes(row: TeletextRow, column: TeletextColumn, rows: number, columns: number, codes: Uint8Array): TeletextCellProgram;
  /** RUNS: several `put`s on one row, with `put`'s attribute rules (Table 26; section 5.1). */
  runs(row: TeletextRow, runs: readonly TeletextCellRun[]): TeletextCellProgram;
  /**
   * BOX: a frame of G1 mosaics (Table 47) around a rectangle, with its Mosaic colour (Table 26, 1/1 to 1/7) in the
   * cell before each row, as `put` places attributes.
   */
  box(row: TeletextRow, column: TeletextColumn, rows: number, columns: number, foreground: TeletextLevel1Colour, separated?: boolean): TeletextCellProgram;
  /** Sends the program; returns the number of cells changed, so a script never compares frames itself. */
  commit(): number;
}

// ---------------------------------------------------------------- signatures: the local enhancement data (5.2, 5.3)

/** The page's local enhancement data, packets X/26 (clause 12.3). */
interface TeletextEnhancement {
  /**
   * Appends triplets, in order, to the local enhancement data, as clause 12.3.2 processes them: the Active Position
   * starts at row 0, column 0; a row triplet sets the row; a column triplet sets the column. Returns the triplets
   * used. Characters written here overwrite the Level 1 page's (Table 1): a Level 1 receiver shows the Level 1
   * character, so a page that should read at Level 1 puts a fallback there (Table 25). An Origin Modifier not
   * followed at once by an invocation, or a local invocation of an id not defined, is refused.
   */
  program(triplets: TeletextTripletProgram): number;
  /**
   * A convenience encoder: the text at row and column in non-spacing attributes. The host writes Set Active
   * Position, then the colour, flash and display attribute triplets (Table 29), then a character triplet for each
   * character that differs from the Level 1 page's (G0 with its diacritical mark, or G2), and after the run the
   * triplets that restore the attributes in force beyond it, so that it touches no neighbour; `fallback` writes
   * Level 1 characters in the same cells. Returns the triplets it wrote, in order, so their cost is visible.
   */
  put(row: TeletextRow, column: TeletextColumn, text: string, style?: TeletextNonSpacingStyle): readonly TeletextTriplet[];
  /**
   * A convenience encoder: Foreground and Background Colour triplets (Table 29) over a rectangle, row by row, each
   * row's run followed by the triplets that restore what follows it. Returns the triplets it wrote.
   */
  fill(row: TeletextRow, column: TeletextColumn, rows: number, columns: number, style: TeletextFillStyle): readonly TeletextTriplet[];
  /** Full Row Colour (Table 28, row mode 00001): one triplet. */
  fullRowColour(row: TeletextRow, colour: TeletextColour, options?: TeletextFullRowColourOptions): readonly TeletextTriplet[];
  /** Full Screen Colour (Table 28, row mode 00000): one triplet. */
  fullScreenColour(colour: TeletextColour): readonly TeletextTriplet[];
  /** Empties the local enhancement data; the Local Object definitions stay (clause 13.1). */
  clear(): void;
  /** The triplet-cost report: what the data, the markers and the Local Object definitions spend (section 5.3). */
  cost(): TeletextTripletCost;
}

// ---------------------------------------------------------------- signatures: blocks, a convenience for objects (5.4)

/** A rectangle of cells, written as an object definition's triplets (section 5.4). */
interface TeletextBlock {
  /** One cell: a character or a mosaic (clause 15.6.1) with its colours (Table 29). */
  cell(row: number, column: number, cell: TeletextBlockCell): TeletextBlock;
  /** Mosaics from lines of "0" and "1", two characters a cell across and three lines a cell down (clause 15.6.1). */
  sixels(lines: readonly string[], style?: TeletextBlockStyle): TeletextBlock;
  /** Characters of the page's G0 set (clause 15.2), from a cell of the block. */
  text(row: number, column: number, text: string, style?: TeletextTextColours): TeletextBlock;
  /**
   * The block as a Passive (default) or Adaptive object definition (clauses 13.4 and 13.5): Set Active Position,
   * Foreground and Background Colour, and Block Mosaic Character from the G1 Set or G0 Character triplets (Table 29).
   */
  definition(type?: TeletextBlockType): TeletextObjectDefinition;
}

// ---------------------------------------------------------------- signatures: sprites and controls (5.7)

/**
 * The ANIMATE record on teletext sprites and controls (ANIM-6): a sprite takes every operation (layers 1 to 3,
 * orders -128 to 127, frames 0 to 65,535); a control takes `show`, `hide`, `look` (hover, pressed) and `reset` only.
 */
interface TeletextAnimation extends NtAnimateOperations<"hover" | "pressed", TeletextLayer> {
  /** Operation 15: to a row and a column, in that order, as every teletext call takes them. */
  move(id: NtId, row: number, column: number): void;
}

// ---------------------------------------------------------------- signatures: the Colour Map (5.6)

/** The Colour Map (clause 12.4, Table 30). */
interface TeletextColourMap {
  /**
   * Allocates the next free entry and sets it: CLUTs 2 and 3 (entries 16 to 31, X/28/0 Format 1) at Level 2.5;
   * with `level35`, CLUTs 0 and 1 too (X/28/4, Level 3.5), never entry 8, CLUT 1 entry 0, which is fixed
   * transparent. `name` is the script's own, kept for the budget report. A seventeenth at Level 2.5 is
   * `RangeError TELETEXT_DEFINABLE_COLOURS`.
   */
  define(name: string, colour: TeletextColourValue, options?: TeletextColourMapOptions): number;
  /**
   * Redefines an entry: every cell drawn in it changes and no cell is rewritten. Entries 16 to 31 by X/28/0 Format 1
   * (Level 2.5); 0 to 7 and 9 to 15 by X/28/4, shown at Level 3.5 only. Entry 8 is a `RangeError` naming Table 30.
   */
  set(entry: number, colour: TeletextColourValue): void;
}

// ---------------------------------------------------------------- signatures: mosaic surfaces (5.10)

/**
 * A one-bit mosaic surface of `columns × 2` by `rows × 3` pixels over a rectangle of cells (DEC-7699 item 10's G2,
 * operations 140 to 143; section 5.10). It owns its rectangle: `put`, `codes`, `blit` and cell programs there are a
 * `TypeError`. A coordinate outside the surface is a `RangeError`; nothing is clipped.
 */
interface TeletextMosaicSurface {
  /** CLEAR: every pixel off. */
  clear(): void;
  /** SET: one pixel on or off. */
  set(x: number, y: number, on: boolean): void;
  /** LINE: a line of pixels from one end to the other, both included. */
  line(x0: number, y0: number, x1: number, y1: number): void;
  /** RECT: an outline, or filled. */
  rect(x: number, y: number, width: number, height: number, options?: TeletextRectangleOptions): void;
  /** BITS: a packed one-bit image, rows from the top, each row starting on a new byte, most significant bit first. */
  bits(x: number, y: number, width: number, height: number, data: Uint8Array): void;
  /**
   * Operation 142: each cell's six pixels become its G1 code (clause 15.6.1's bit order), written through the cell
   * programs' differencing. Returns the cells changed.
   */
  present(): number;
  /** Operation 143: removes the surface; its cells keep what they show. */
  remove(): void;
}

// ---------------------------------------------------------------- signatures: the sixel bitmap (5.11)

/** The double-buffered sixel bitmap of DEC-7245 (section 5.11): `BITMAP_WIDTH` by `BITMAP_HEIGHT`, 80 by 69 sixels. */
interface TeletextBitmap {
  /** The rows the bitmap owns, 1 to 23 by default; `page.put`, `codes`, `blit` and cell programs there throw. */
  rows(first: TeletextRow, last: TeletextRow): void;
  /** Fills the back buffer with a colour, 0 when left out. Colours are 0 to 7 or 16 to 31. */
  clear(colour?: TeletextColour): void;
  set(x: number, y: number, colour: TeletextColour): void;
  /** Reads the back buffer, which is the script's own. */
  get(x: number, y: number): number;
  line(x0: number, y0: number, x1: number, y1: number, colour: TeletextColour): void;
  rect(x: number, y: number, width: number, height: number, colour: TeletextColour, options?: TeletextRectangleOptions): void;
  /** One byte a sixel; a byte equal to `transparent` leaves the sixel as it is. The array is copied. */
  blit(x: number, y: number, width: number, height: number, data: Uint8Array, options?: TeletextBitmapBlitOptions): void;
  /** Reserves cells for characters; those cells hold no sixels until cleared. */
  text(row: TeletextRow, column: TeletextColumn, text: string, style?: TeletextTextColours): void;
  /**
   * Converts the back buffer to Level 1 codes and, at Levels 2.5 and 3.5, X/26 colour triplets, by section 5.11's
   * rule (the engine's converter, DEC-7355), sends only what changed, and says how many cells changed and how many
   * do not show exactly what was asked.
   */
  present(): TeletextPresented;
}

// ---------------------------------------------------------------- signatures: nt.teletext (section 5)

interface Teletext {
  /** The receiver's Presentation Level, by the standard's own numbers (clauses 10.1 and 10.2). */
  readonly level: TeletextLevel;
  /** The bounds, each with its source (section 10.6). */
  readonly limits: TeletextLimits;
  readonly page: TeletextPagePlane;
  /** The local enhancement data, packets X/26 (clause 12.3). */
  readonly enhancement: TeletextEnhancement;

  /**
   * Defines a Local Object (clause 13.1): its Object Definition triplet and its triplets, after the local
   * enhancement data's Termination Marker, in the same 208 triplets. Defining it invokes nothing: an invocation
   * triplet in the program, an Active or Adaptive object, or a sprite does. Defined again with the same triplets, it
   * sends nothing. Returns the triplets it spends.
   */
  defineObject(id: NtId, definition: TeletextObjectDefinition): number;
  /** Removes a Local Object's definition, freeing its triplets; an invocation of it is then refused (clause 13.1). */
  removeObject(id: NtId): void;
  /** A rectangle of 1 to 40 columns by 1 to 23 rows to build an object definition in (section 5.4). */
  block(columns: number, rows: number): TeletextBlock;

  /**
   * A sprite (ANIM-7), sent in the page's SPRITES record; an id used again replaces the sprite. The frames of all the
   * page's sprites together are at most `MAX_POOLED_FRAMES` (a `RangeError` naming it).
   */
  sprite(id: NtId, sprite: TeletextSprite): void;
  /** Sends the SPRITES record again with these fields changed: one sprite (an id) or a class. Returns how many. */
  set(target: NtTarget, changes: Partial<TeletextSprite>): number;
  /**
   * Removes sprites and controls: the SPRITES record is sent again without them, which frees their places of
   * `MAX_SPRITES` (127, EN 300 706 Annex A.8) and forgets their ANIMATE states. Their objects stay defined.
   */
  remove(target: NtTarget): number;
  /** The ANIMATE record's operations on sprites and controls (ANIM-6). */
  readonly animation: TeletextAnimation;
  /** Host-run: sends ANIMATE moves, shows, hides and frames each tick, with no script running (section 3.9). */
  animate(id: NtId, keyframes: readonly TeletextKeyframe[], timing: NtAnimationTiming): NtAnimation;

  /**
   * Cells the page answers itself (the engine's decision E.127; triplet mode 00101): the receiver shows the hover
   * and pressed looks with no script running. One local triplet each; at most `MAX_CONTROLS`.
   */
  control(id: NtId, row: TeletextRow, column: TeletextColumn, columns: number, options?: TeletextControlOptions): void;
  /** The Colour Map (clause 12.4, Table 30). */
  readonly colourMap: TeletextColourMap;
  /**
   * Operation 140: a mosaic surface over a rectangle of cells (G2, section 5.10). Its Mosaic colour, and its
   * background (two cells, or one for black), lie in the cells before each row, which must be free, as for `put`.
   * At most `MAX_SURFACES`.
   */
  mosaic(row: TeletextRow, column: TeletextColumn, rows: number, columns: number, style: TeletextMosaicStyle): TeletextMosaicSurface;
  /** The double-buffered sixel bitmap of DEC-7245 (section 5.11). */
  readonly bitmap: TeletextBitmap;

  /** A listener on a sprite or control, or a class of them (section 4.3); not detectable is a `TypeError`. */
  on(type: NtPointerType, target: NtTarget, handler: (event: NtPointerEvent) => void): NtListener;
  on(type: "wheel", target: NtTarget, handler: (event: NtWheelEvent) => void): NtListener;
  /** The end of a thing's cycle started with `once` (section 3.9); on a thing detectable or not. */
  on(type: "cycleend", target: NtTarget, handler: (event: NtCycleEndEvent) => void): NtListener;
  /** A sprite's or control's cells at this tick: x the column, y the row; null while hidden (section 3.9). */
  bounds(id: NtId): TeletextBounds | null;
  /** Whether two sprites' or controls' cells overlap at this tick (section 3.9). */
  overlaps(a: NtId, b: NtId): boolean;
  /** Sprites and controls matching `target` whose cells overlap `id`'s, topmost first (section 3.9). */
  hits(id: NtId, target: NtTarget): string[];
  /** The cells the text takes on the page plane, ESC codes included (section 5.8). */
  measure(text: string, options?: TeletextLanguageOptions): number;
  /** The languages the engine's encoder writes (section 5.8). */
  languages(): readonly TeletextLanguage[];
}
