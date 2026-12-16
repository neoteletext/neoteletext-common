// ---------------------------------------------------------------- signatures: the NAPLPS API (script-api.md section 7)
//
// The stream-order contract is at the head of this file, from the schema. Every call below names the instructions or
// records it writes, the clause it implements and its unit.

/**
 * The ANIMATE record on NAPLPS objects and regions (ANIM-6; DEC-7732 version 5 item 2): `show`, `hide`, `move`,
 * `order` (layers 1 to 3, order -128 to 127) and `reset` take both; `frame`, `cycle` and `stopCycle` take a macro
 * object (frames 0 to 65,535 of its 1 to 8,150 macros); `look` takes an object with looks (hover, pressed, alternative
 * macros) or a region (hover and pressed).
 */
interface NaplpsAnimation extends NtAnimateOperations<NaplpsLook, NaplpsLayer> {
  /** Operation 15: the rectangle's lower-left corner to (x, y) in the unit screen (clause 4.2.2); the host writes whole dots. */
  move(id: NtId, x: number, y: number): void;
}

/**
 * The colour map (clause 5.3.2.5): SELECT COLOR with the entry, then SET COLOR (colour mode 1), then SELECT COLOR back
 * to the colour mode and entries in force before, appended to the stream: the next instruction draws as it would have.
 */
interface NaplpsColorMap {
  /**
   * Allocates the lowest entry not yet used since the last colour-map reset that is neither nominal black (0) nor
   * nominal white (7), as colour mode 0 allocates (clause 5.3.2.5.1), and sets it. `name` is kept for the budget
   * report. Returns the entry. A RangeError when none is left.
   */
  define(name: string, color: NaplpsColor): NaplpsEntry;
  /** Redefines any entry 0 to 15: everything painted in it changes and no pixel is repainted (clause 5.3.2.5.1). */
  set(entry: NaplpsEntry, color: NaplpsColor): void;
}

interface Naplps {
  /** The part of the unit screen the display area shows (clause 4.2.2; DEC-7715 item 4): x 0 to 1, y 0 to 0.5625. */
  readonly displayArea: { readonly width: 1; readonly height: 0.5625 };
  /** Every bound as a constant, generated from the renderer's and the host's Rust limits (TODO-7733 step 4). */
  readonly limits: NaplpsLimits;

  /**
   * Appends to the picture stream (layer 0), in order, over what is there (clause 4.2.3): the stream NAPLPS paints and
   * forgets. The first paint of a page starts from the power-up state. What is painted has no identity; to change it,
   * paint over it, clear it (`clearScreen`, `reset`), or `repaint`.
   */
  paint(instructions: readonly NaplpsInstruction[]): void;
  /**
   * NeoTeletext's generation: RESET with both bytes 7/15 (clause 5.3.2.9: DOMAIN to its defaults; colour mode 1, the
   * default colour map, drawing in white; display and border to nominal black; the cursor home and the text parameters
   * and active field to their defaults; every blink ended; textures to their defaults; every macro and DRCS character
   * cleared), then the definitions again (macros as DEF MACRO, stored without executing, since what a DEFP MACRO drew
   * belonged to the old generation; DRCS characters; textures), then SELECT COLOR and SET COLOR for each entry the
   * script changed, then NSR (clause 6.1.6.5), which returns the sets, DOMAIN, text, textures and colour mode 0 in
   * white to their defaults and keeps the colour map. So the first of `instructions` sees the power-up state with the
   * script's colour map and definitions. The objects are sent again. Deferred and merged to what the decoder's repaint
   * meter allows (REQ-7617); it never throws for rate.
   */
  repaint(instructions: readonly NaplpsInstruction[]): void;
  /** Fires when everything appended has been painted and every WAIT has passed (`Player::idle`; clause 5.3.2.8). */
  onPainted(handler: () => void): NtListener;

  /** The colour map (clauses 5.3.2.5, 5.3.2.6). */
  readonly colorMap: NaplpsColorMap;

  /**
   * DEF MACRO (clause 6.2.2.1), or DEFP MACRO (clause 6.2.2.2) with `execute`: a macro the host names from the 96
   * codes. Redefining it changes every object drawn by it. Call it every tick if you like: an unchanged DEF MACRO body
   * sends nothing; DEFP MACRO is sent every time, even unchanged, because it executes as it is stored. An empty body
   * sends the null definition, which "causes that macro to be deleted" (clause 6.2.2.1): the id keeps its code, and an
   * object or a `macro` call naming it draws nothing until it is defined again. The host encodes the body's operands
   * at the DOMAIN lengths in force on entry: the defaults (clause 5.3.2.2), the state an object's macro runs in, unless
   * `domain` gives others; a `domain` instruction inside changes them from there on. A `macro` call where other lengths
   * are in force is a TypeError, because the macro's bytes would be read at the lengths in force (clause 6.2.2). A body
   * is whole instructions: it never ends inside one (script-api.md section 7.2). DEFT MACRO (clause 6.2.2.3) is not
   * offered.
   */
  defineMacro(id: NtId, instructions: readonly NaplpsInstruction[], options?: NaplpsMacroOptions): void;
  /**
   * DEF DRCS (clauses 6.2.3, 5.6): a character drawn by the instructions into a storage buffer whose aspect is the
   * character field's "when the DEF DRCS character is received". Coordinates inside run from (0, 0) at the field's
   * lower left, the field's longer side being 1. Every change the instructions make to the receiver's state persists
   * (the colour map included); at the end the drawing point is (0,0). An empty definition frees the character, which
   * then shows as SPACE (clause 5.6).
   * Offered as ANSI X3.110 defines it by the owner's DEC-7800 version 2, while DRCS of every kind is ruled out in
   * teletext and ReGIS. DEC-6669 item 2 still holds: a page's own characters, never a means of writing text in
   * another script, for which the provided sets are used.
   */
  defineCharacter(id: NtId, instructions: readonly NaplpsInstruction[]): void;
  /**
   * DEF TEXTURE (clause 6.2.4): programmable mask A to D, drawn into a bitmap of the mask size (TEXTURE's `mask`,
   * clause 5.3.2.4.5, which the host writes first and which stays in force), tiled from the unit screen's origin. As
   * with DEF DRCS, state changes persist and the drawing point is (0,0) at the end; an empty definition leaves the mask
   * cleared.
   */
  defineTexture(pattern: NaplpsTextureMask, mask: NaplpsSize, instructions: readonly NaplpsInstruction[]): void;

  /** A macro object of the objects record (ANIM-11), written in whole dots (DEC-7716 item 1). */
  object(id: NtId, object: NaplpsMacroObject): void;
  /** A region of the objects record (ANIM-11). */
  region(id: NtId, region: NaplpsRegion): void;
  /**
   * Sends the object again (the record's MERGE flag, ANIM-11) with these fields changed: one object (an id) or a class.
   * Returns how many were changed.
   */
  set(target: NtTarget, changes: Partial<NaplpsMacroObject> | Partial<NaplpsRegion>): number;
  /** Removes objects and regions, freeing their share of `MAX_OBJECT_STATE_BYTES` and their ANIMATE states (ANIM-11). */
  remove(target: NtTarget): number;

  /** The ANIMATE record's operations on objects and regions (ANIM-6). */
  readonly animation: NaplpsAnimation;
  /** Host-run: sends ANIMATE moves, shows, hides and frames each tick, with no script running (DEC-7732 version 5 item 6). */
  animate(id: NtId, keyframes: readonly NaplpsKeyframe[], timing: NtAnimationTiming): NtAnimation;
  /**
   * Host-run: sends SELECT COLOR and SET COLOR (clauses 5.3.2.6, 5.3.2.5) for the entry each tick its value changes.
   * The receiver's own alternation is BLINK (clause 5.3.2.7), an instruction.
   */
  animateColor(entry: NaplpsEntry, keyframes: readonly NaplpsColorKeyframe[], timing: NtAnimationTiming): NtAnimation;

  /**
   * Pointer events on detectable objects and regions (an id or a class), picked by their rectangles (section 4.4). The
   * event's x and y are the unit-screen point of the dot under the pointer, y up; localX and localY are from the
   * rectangle's lower-left corner.
   */
  on(type: NtPointerType, target: NtTarget, handler: (event: NtPointerEvent) => void): NtListener;
  on(type: "wheel", target: NtTarget, handler: (event: NtWheelEvent) => void): NtListener;
  /** The end of a thing's cycle started with `once` (section 3.9); on a thing detectable or not. */
  on(type: "cycleend", target: NtTarget, handler: (event: NtCycleEndEvent) => void): NtListener;
  /** The object's rectangle at this tick in the unit screen, lower-left corner and size; null while hidden. */
  bounds(id: NtId): NaplpsBounds | null;
  /** Whether the two rectangles overlap at this tick. */
  overlaps(a: NtId, b: NtId): boolean;
  /** Objects matching `target` whose rectangles overlap object `id`'s, topmost first. */
  hits(id: NtId, target: NtTarget): NtId[];
  /** The width and height a string takes in the unit screen with these TEXT attributes (clauses 5.3.2.3.4, 5.3.2.3.9). */
  measure(text: string, attributes?: NaplpsTextFields): { readonly width: number; readonly height: number };
  /** A cell of the 80 by 27 grid (DEC-7716 item 4), row 0 at the top: its lower-left corner and size in the unit screen. */
  cell(row: number, column: number): NaplpsBounds;
}
