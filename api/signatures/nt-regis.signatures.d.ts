// ---------------------------------------------------------------- signatures: ReGIS text (DEC-7818)

/**
 * The tagged template of ReGIS's own text (DEC-7818): `` regis`P[480,270]W(I(Y))F(C[+120])` `` is the same
 * contents as the typed commands P, W and F, written as the manual writes them. Each interpolated value is written
 * in ReGIS's syntax: a number in decimal (a whole number, section 1.3.3; a fraction is a RangeError); a string of
 * printable ASCII as a quoted ReGIS string, a quote inside doubled (section 1.3.2.3), so text cannot end the
 * string it is in (text in any other script is the typed `{ text, options: { language } }`, which may sit in the
 * same array); an extent as [x,y], null leaving that part out (section 4.1.3); an array of extents as each in
 * turn; ReGIS text, or an array of it, as its text. The template only builds text: the call that takes it checks
 * it with the renderer's own reader (`regis::Reader`), with the text around it, and reports a fault at that call
 * naming the offset, the command and its chapter.
 */
declare function regis(
  strings: TemplateStringsArray,
  ...values: readonly (number | string | RegisExtent | readonly RegisExtent[] | RegisText | readonly RegisText[])[]
): RegisText;

// ---------------------------------------------------------------- signatures: the output map (chapter 2)

/**
 * The output map (section 2.4, Output Mapping Control): 16 locations, the VT340's default colour map at first
 * (table 2-3: 0 black, 1 to 6 blue, red, green, magenta, cyan, yellow, 7 grey 50 per cent, 8 grey 25 per cent,
 * 9 to 14 less saturated copies of 1 to 6, 15 grey 75 per cent). The map is one for the whole screen, base and
 * drawings (regis-v2.md rule 4). Each change writes S(M n(…)) outside any drawing, held with the step's commit.
 */
interface RegisOutputMap {
  /**
   * Allocates a location from 8 to 14 and sets it: S(M n(…)). Locations 0 to 7 and 15 keep their defaults, so each
   * RGB letter keeps matching the location it matches in table 2-3 (D 0, B 1, R 2, G 3, M 4, C 5, Y 6, W 15), as
   * long as the colours defined are not nearer a letter than its own location is. Seven can be allocated; an
   * eighth is a RangeError naming the rule (DEC-7732 version 5 item 3). `name` is kept for the budget report.
   * Returns the location.
   */
  define(name: string, color: RegisColor): number;
  /**
   * S(M n(…)) on any location 0 to 15 (section 2.4): every pixel drawn in it changes and nothing is replayed.
   * Changing 0 to 6 or 15 changes what the letters match (sections 2.5 and 3.3).
   */
  set(location: number, color: RegisColor): void;
  /** The location's colour as the host holds it, in the HLS system (section 2.4.4.2). */
  get(location: number): RegisHls;
}

// ---------------------------------------------------------------- signatures: animation (ANIM-6)

/**
 * The ANIMATE record on ReGIS drawings (regis-v2.md, "Animation state"; ANIM-6): every operation applies to a
 * drawing; `order` takes layers 0 to 3 and orders -128 to 127 (standing in for G and L); `frame` and `cycle` need
 * a frame list; `look` takes H, A and N.
 */
interface RegisAnimation extends NtAnimateOperations<RegisLook, RegisLayer> {
  /** Operation 15: to x, y in pixels, signed 16-bit, relative to the parent (standing in for X and Y). */
  move(id: NtId, x: number, y: number): void;
}

// ---------------------------------------------------------------- signatures: nt.regis (script-api.md section 6)

interface Regis {
  /** The screen in default addressing (section 2.1; DEC-7789): [0,0] to [959,539], pixels, y down. */
  readonly width: 960;
  readonly height: 540;
  /** Every bound as a constant, from the renderer's and the host's Rust limits (script-api.md section 10.6). */
  readonly limits: RegisLimits;
  /** The output map (section 2.4). */
  readonly outputMap: RegisOutputMap;

  /**
   * Appends to the base stream, in order (regis-v2.md, "Model"): commands outside a numbered drawing, drawn at once
   * on the base bitmap with ReGIS's persistent state (position, write and text controls, S(A)), never replayed. S
   * is offered here and only here: S(A) (section 2.1), scroll (section 2.2), S(I) (section 2.5), S(E) (section 2.7).
   * How the base and the drawings compose:
   * - the screen is the base with the numbered drawings drawn over it, layer by layer, then by order, each from a
   *   fresh context; the base and the drawings of layer 0 make the background raster;
   * - a base command's complement, erase writing and plane select act on the base bitmap's own stored locations,
   *   never on a drawing's pixels; drawings over the area it changed are drawn again over the new base;
   * - a drawing's complement, erase writing and plane select act on the locations beneath it as composed (the base
   *   and every drawing drawn before it) (regis-v2.md rule 2);
   * - S(E) and scroll act on the base only; the output map is one for both (rule 4).
   * A script that wants a picture it can change keeps it in drawings; the base is for what ReGIS draws once.
   */
  screen(commands: RegisScreenContents): void;

  /**
   * Makes drawing `id`: D(B n) contents D(E), then D(S n(…)) (regis-v2.md, "The D command"). The host allocates n,
   * 1 to `MAX_DRAWING_NUMBER`. A second drawing with an id in use is a TypeError naming both.
   */
  drawing(id: NtId, drawing?: RegisDrawing): void;
  /**
   * D(B n) … D(E): defines the contents again, keeping attributes and children (regis-v2.md, "The D command").
   * Call it every tick if you like: the host compares the encoding with the last one sent and sends nothing when it
   * is the same.
   */
  define(id: NtId, contents: RegisContents): void;
  /** D(S n(…)) on one drawing (an id) or every drawing of a class (".rock"). Returns how many changed. */
  set(target: NtTarget, attributes: RegisAttributes): number;
  /** D(K n): removes drawings and their current children, freeing their numbers and contents bytes. Returns how many. */
  remove(target: NtTarget): number;
  /** D(Z): removes every drawing of the page context (regis-v2.md, "The D command"). */
  removeAll(): void;
  // D(T'…'), the picture's title, is `nt.page.title` (script-api.md section 3.3).

  /**
   * @:x … @; (section 9.2): defines a macrograph under a letter the host allocates (`MACROGRAPHS`, 26 in all,
   * `MAX_MACROGRAPH_BYTES` together), and returns the call: ReGIS text "@x" to place in a template or a command
   * array, with the letter for raw text. Its body is commands or ReGIS text, which may be part of a command:
   * "Macrographs can store parts of commands" (section 9.1); text is checked where it is called, with the text
   * around the call, by the renderer's reader. Macrographs nest `MAX_MACROGRAPH_DEPTH` (16) deep and never call
   * themselves; they may not define or clear macrographs (section 9.1). Drawings use macrographs as they stood at
   * the last commit, so a redefinition reaches every drawing that calls it at the step's commit; the base uses it
   * at once (regis-v2.md rule 4).
   */
  macrograph(id: NtId, contents: RegisContents): RegisMacrograph;
  /** @:x@; (an empty definition clears it, section 9.4), or every macrograph (@., section 9.4). */
  clearMacrograph(id?: NtId): void;

  /** The ANIMATE record's operations on drawings (ANIM-6). */
  readonly animation: RegisAnimation;
  /** Host-run: sends ANIMATE moves, shows, hides and frames each tick, with no script running (section 3.9). */
  animate(id: NtId, keyframes: readonly RegisKeyframe[], timing: NtAnimationTiming): NtAnimation;
  /** Host-run: sends S(M n(…)) for the location each tick its value changes (section 2.4). */
  animateColor(location: number, keyframes: readonly RegisColorKeyframe[], timing: NtAnimationTiming): NtAnimation;

  /**
   * Pointer events on detectable drawings (an id or a class), and "painted" (the painted report): the host wakes
   * the script only for these. The event bubbles up the parent chain, as picking reports it (regis-v2.md,
   * "Picking").
   */
  on(type: NtPointerType, target: NtTarget, handler: (event: NtPointerEvent) => void): NtListener;
  on(type: "wheel", target: NtTarget, handler: (event: NtWheelEvent) => void): NtListener;
  on(type: "painted", target: NtTarget, handler: (event: RegisPaintedEvent) => void): NtListener;

  /** The drawing's rectangle on screen at this tick, computed by the host from the contents it encoded; null when hidden. */
  bounds(id: NtId): RegisBox | null;
  /** Whether the two drawings' rectangles intersect at this tick. */
  overlaps(a: NtId, b: NtId): boolean;
  /** Drawings matching `target` whose rectangles overlap drawing `id`'s, topmost first. */
  hits(id: NtId, target: NtTarget): string[];
  /** The pixels a string takes with these options, from the manual's cell sizes (section 7.5, table 7-3). */
  measure(text: string, options?: RegisTextOptions): RegisMeasure;
  /**
   * Contents turned about `pivot` by `degrees` (positive counterclockwise, as chapter 6 counts) as new ReGIS
   * commands, for frame lists of headings. Each coordinate is turned in exact arithmetic about the pivot and then
   * rounded to the nearest whole pixel, halves away from zero; a relative coordinate is turned as a displacement
   * and rounded the same way, so the rounding never accumulates along a path. The result is exact at multiples of
   * 90 degrees and within half a pixel of each true vertex otherwise. Circles keep their radius; an arc keeps its
   * angle. ReGIS text is read with the renderer's reader first, so both forms turn alike. Refused: text not at
   * multiples of 45 degrees, pixel vectors not at multiples of 45, interpolated curves, macrograph calls and raw.
   */
  rotated(contents: RegisContents, degrees: number, pivot?: readonly [x: number, y: number]): RegisCommand[];

  // L, the Load command (chapter 8), is not offered: the owner's DEC-7800 ("we do not support ANY DRCS in teletext
  // or regis") withdraws it from NeoTeletext's ReGIS and supersedes DEC-6295's exception.
}
