// ---------------------------------------------------------------- signatures: events (script-api.md section 4)

/** A pointer event on a renderer's thing (section 4.2): its fields and the DOM's two methods. */
interface NtPointerEvent extends NtPointerEventFields {
  /** Cancels the event's default action (section 4.1). */
  preventDefault(): void;
  /** Ends the event's propagation outwards (section 4.4). */
  stopPropagation(): void;
}

/**
 * The `cycleend` event: thing `id`'s cycle started with `once` showed its last frame (sections 3.9 and 4.2). The
 * teletext and NAPLPS renderers' `on` give it, with no default action and no propagation.
 */
interface NtCycleEndEvent {
  readonly type: "cycleend";
  /** The thing whose cycle ended. */
  readonly id: string;
}

/** A wheel event over a thing whose `wheel` attribute is set (section 4.2; DEC-7732 version 5 item 2). */
interface NtWheelEvent extends NtPointerEvent, NtWheelEventFields {
  readonly type: "wheel";
}

/** A key event (section 4.2). */
interface NtKeyboardEvent extends NtKeyboardEventFields {
  preventDefault(): void;
}

/** What `on` returns: removing it removes the listener (section 4.3). */
interface NtListener {
  remove(): void;
}

/** The events on `nt` itself (section 4.2). */
interface NtEventMap {
  tick: NtTickEvent;
  keydown: NtKeyboardEvent;
  keyup: NtKeyboardEvent;
  pointerdown: NtPointerEvent;
  pointermove: NtPointerEvent;
  pointerup: NtPointerEvent;
  wheel: NtWheelEvent;
}

// ---------------------------------------------------------------- signatures: host-run animation (section 3.9)

/**
 * A host-run animation. The host evaluates it each tick as a pure function of the tick and sends only the
 * format's own operations (ANIMATE move, show, hide, frame; a colour change), with no script running. A later
 * animation or change of the same property of the same thing ends it (DEC-7732 version 5 item 6).
 */
interface NtAnimation {
  readonly playState: "running" | "finished" | "cancelled";
  /** Resolves when it ends; `completed` is false when it was cancelled or replaced. Never rejects. */
  readonly finished: Promise<{ readonly completed: boolean }>;
  cancel(): void;
}

/**
 * The operations of NeoTeletext's ANIMATE record (type 23, ANIM-6): values that stand in for a thing's own while
 * set, one record for all three renderers. `Look` is the renderer's look names and `Layer` its layers. `move` is
 * not here: each renderer declares it in its own coordinates and order (ReGIS x then y in pixels; NAPLPS x then y
 * in the unit screen; teletext row then column), and each renderer's interface says which operations each kind of
 * thing takes (DEC-7732 version 5 item 2).
 */
interface NtAnimateOperations<Look extends string, Layer extends number> {
  /** Operation 5. */
  show(id: NtId): void;
  /** Operation 6. */
  hide(id: NtId): void;
  /** Operation 16: the layer (the renderer's range) and the order within it, -128 to 127. */
  order(id: NtId, layer: Layer, order: NtOrder): void;
  /** Operation 17: shows one entry of the frame list, 0 to 65,535. */
  frame(id: NtId, frame: number): void;
  /** Operation 18: the receiver steps through the frames by itself. Period 1 to 65,535 ticks (ANIM-14). */
  cycle(id: NtId, first: number, last: number, periodTicks: number, options?: { readonly once?: boolean }): void;
  /** Operation 19. */
  stopCycle(id: NtId): void;
  /** Operation 7: forces a look, or null for none. */
  look(id: NtId, look: Look | null): void;
  /** Forgets every value the script set, so the thing's own attributes apply again. */
  reset(id: NtId): void;
}

// ---------------------------------------------------------------- signatures: the text tools (section 3.10)

/**
 * The text tools (section 3.10; DEC-7699 item 10's G3, operations 400 to 402): renderer-independent, allowed in
 * either context, each one host call doing in Rust what a script would loop over. Offsets are UTF-16 code units,
 * so that JavaScript can slice with them.
 */
interface NtText {
  /**
   * Operation 400 `TEXT_RUNS`: how the engine's encoder (`write_runs`, DEC-2199) splits the text into runs of one
   * character set: an Int32Array of triples, start, end and the set's number. At most `MAX_TEXT_CHARS`.
   */
  runs(text: string, options?: { readonly language?: string }): Int32Array;
  /**
   * Operation 401 `TEXT_MEASURE`: the width of each string, in one call, in the renderer's own unit: teletext
   * cells, ReGIS pixels of the 960 by 540 screen, or the NAPLPS unit screen (ANSI X3.110 clause 4.2.2), a binary
   * fraction that a Float64Array holds exactly. At most `MAX_MEASURE_STRINGS` strings and `MAX_HOST_BYTES` in all.
   */
  measure(strings: readonly string[], options?: NtTextOptions): Float64Array;
  /**
   * Operation 402 `TEXT_WRAP`: line starts and ends as pairs of UTF-16 offsets. A break is allowed after a space or
   * a hyphen; a line feed forces one; a word longer than the width is cut at the width. The width is in the unit
   * `measure` gives: 1 to 80 cells (the widest grid, NAPLPS's 80 columns, since the tools serve every renderer),
   * 1 to 960 pixels, or a unit-screen width above 0 and at most 1 (section 3.10). At most `MAX_WRAP_LINES` lines.
   */
  wrap(text: string, width: number, options?: NtTextOptions): Int32Array;
}

// ---------------------------------------------------------------- signatures: the components (section 8)

/**
 * The components, `nt.ui` (section 8). Only the grid they are placed on is declared here; the thirteen kinds and
 * their options are section 8's, to be declared when the component vocabulary has a schema of its own.
 */
interface NtUi {
  /**
   * The page's renderer's own cell grid, frozen: what a component's `at: { row, column, columns, rows }` is
   * counted on, so that a page lays out against its grid's size rather than a figure (section 8, "Placement").
   * An `at` outside it is a RangeError.
   */
  readonly grid: NtUiGrid;
  /** The key names a kind of component uses, for the author to claim in the manifest (section 8, "Focus and keys"). */
  keys(kind: string): string[];
}

// ---------------------------------------------------------------- signatures: nt (section 3.3)

/** The channel a context belongs to (section 3.3). */
interface NtChannel {
  /** The channel's address: its folder, ending in `/` (section 3.3). */
  readonly url: string;
  /** The title its channel file gives (section 3.3). */
  readonly title: string;
}

/**
 * The store the two contexts of a container share (section 3.6). Values cross as JSON text; keys and values are
 * charged at their size against `MAX_HOST_STATE_BYTES` (REQ-7743 item 2), with no count of keys. A set is one host
 * call, so its key and its value as JSON are together at most `MAX_HOST_BYTES` (sections 10.1 and 10.2).
 */
interface NtShared {
  /** A fresh copy of the value, or `undefined` (section 3.6). */
  get(key: string): unknown;
  /** Anything `JSON.stringify` accepts; the other context hears `sharedchange` (section 3.6). */
  set(key: string, value: unknown): void;
  delete(key: string): void;
  keys(): string[];
}

/** What `nt.scope(fn)` returns: ending it removes everything made during `fn` (section 3.3). */
interface NtScope {
  end(): void;
}

/** The pointer state's thing under the pointer (section 3.4), which JSON cannot carry and the schema so leaves out. */
interface NtPointerState {
  /**
   * The thing under the pointer as the prelude holds it: a component the script made (section 8), or the object that
   * stands for a renderer's thing while it lives; null when the pointer is over nothing detectable (section 3.4).
   */
  readonly target: object | null;
}

interface Nt {
  /** The API version, 3 (section 3.3). */
  readonly version: number;
  /** Which context this is (section 3.3). */
  readonly level: "channel" | "page";
  /** Whether the tab is hidden (section 3.3). */
  readonly hidden: boolean;
  /** The channel (section 3.3). */
  readonly channel: NtChannel;
  /** The store the two contexts share (section 3.6). */
  readonly shared: NtShared;
  now(): number;
  log(...values: unknown[]): void;
  budget(): Budget;
  navigate(target: string): void;
  /** Runs `fn`; everything made during it belongs to the scope that is returned (section 3.3). */
  scope(fn: () => void): NtScope;
  readonly keys: { down(name: string): boolean; pressed(name: string): boolean };
  readonly pointer: NtPointerState;
  /**
   * The page shown (section 3.3): its number as three hexadecimal digits, its sub-page as four or null, its file's
   * address, the query of the address it was opened at (without its `?`), its renderer and its title.
   */
  readonly page: {
    title: string;
    readonly renderer: NtRenderer;
    readonly number: string;
    readonly subpage: string | null;
    readonly url: string;
    readonly query: string;
  };
  addEventListener<K extends keyof NtEventMap>(type: K, listener: (event: NtEventMap[K]) => void): void;
  removeEventListener<K extends keyof NtEventMap>(type: K, listener: (event: NtEventMap[K]) => void): void;
  /** Dispatches a script's own event; a TypeError for a type the host raises (section 3.3). */
  dispatchEvent(event: { readonly type: string }): boolean;
  /** The text tools (section 3.10). */
  readonly text: NtText;
  /** The components (section 8). */
  readonly ui: NtUi;
  /** The ReGIS API of a ReGIS page; a TypeError on any other (nt-regis.d.ts, section 6). */
  readonly regis: Regis;
  /** The NAPLPS API of a NAPLPS page; a TypeError on any other (nt-naplps.d.ts, section 7). */
  readonly naplps: Naplps;
  /** The teletext API of a teletext page (nt-teletext.d.ts, section 5). */
  readonly teletext: Teletext;
}

declare const nt: Nt;

/** Every error the API throws carries its detail (section 3.8; DEC-7732 version 5 item 2). */
interface Error {
  readonly detail?: NtErrorDetail;
}

// The web standards the examples use (section 9 lists every web API a script has), declared minimally.
interface MessageEvent {
  readonly data: string;
}
declare class EventSource {
  constructor(url: string);
  addEventListener(type: string, listener: (event: MessageEvent) => void): void;
  close(): void;
}
declare function setTimeout(handler: () => void, milliseconds?: number): number;
interface Response {
  readonly ok: boolean;
  readonly status: number;
  arrayBuffer(): Promise<ArrayBuffer>;
}
declare function fetch(url: string): Promise<Response>;
