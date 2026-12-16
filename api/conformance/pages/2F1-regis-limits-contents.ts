/*! nt { "api": 3, "renderer": "regis" } */
// ReGIS: the limits card's byte bounds on contents, at each bound and one past it: all drawings'; and what bounds one drawing's and one step's staged bytes first (script-api.md sections 6.4, 6.12 and 10.6; DEC-8112 item 3; DEC-8343)
// Ticks: 450
const g = nt.regis;
/**
 * Section 10.6: MAX_DRAWING_CONTENT_BYTES, the renderer's bound on all drawings' contents together, which the card
 * gives as maxContentsBytes, hostMaxTotalContentsBytes and, for one drawing, hostMaxContentsBytes (DEC-8020), which
 * the card marks informative: one call's MAX_HOST_BYTES holds one drawing first (DEC-8343).
 */
const MAX_DRAWING_CONTENT_BYTES = 4194304;
/**
 * Section 10.6: MAX_STAGED_BYTES, the bytes of D operations and definitions one commit may stage (section 6.4,
 * "Commit"), which the card marks informative: a script's step is held to MAX_BATCH_BYTES first (DEC-8343).
 */
const MAX_STAGED_BYTES = 8388608;
/** Section 10.6: extents a raw fragment holds at most (section 6.12 rule 7); the fragments below keep to it. */
const MAX_POINTS = 4096;
/**
 * Fragments a drawing a step while filling the contents: each about 16 KiB, so that no step's batch nears
 * MAX_BATCH_BYTES (262,144, section 10.6).
 */
const FRAGMENTS_PER_STEP = 12;
/**
 * Ticks between two steps of the fill, so that the drawings keep under MAX_SCRIPT_OUTPUT_BYTES_PER_SECOND (1,048,576
 * bytes in any 60 ticks, section 10.6): a step's 12 fragments are about 196,700 bytes, and one step every 15 ticks
 * puts 4 steps, about 786,800 bytes, in any second (as page 208 paces it). This runner stops a page past the rate.
 */
const STEP_TICKS = 15;
/** Ticks of the 60-tick clock in one second (section 3.2): the rate's window, waited after the staged step. */
const TICKS_PER_SECOND = 60;
const DRAWING = "Regis.drawing";
const ENTRY = "Budget.renderer,BudgetEntry.used,BudgetEntry.limit";
const limit = (entry: string): string => `RegisLimits.${entry}`;
const message = (error: unknown): string => (error instanceof Error ? `${error.name}: ${error.message}` : String(error));

const contents = (): BudgetEntry | undefined => nt.budget().renderer["contentsBytes"];
const staged = (): number => nt.budget().renderer["stagedBytes"]?.used ?? 0;

// Position moves there and back, which draw nothing and leave the position where it was (VT 4.1.2).
const fragment = (extents: number): string => `P${"[+1][-1]".repeat(extents / 2)}`;
/** A raw fragment of exactly `bytes` bytes: a move there and back, then spaces, ReGIS's own separators (VT 1.3.1). */
const sized = (bytes: number): RegisContents => {
  const text = fragment(2);
  return [{ raw: text + " ".repeat(bytes - text.length) }];
};

// What a raw fragment costs beyond its own bytes (the host's separator, section 6.12), from the budget.
const PROBE_BYTES = 9;
g.drawing("probe", { contents: sized(PROBE_BYTES) });
const overhead = (contents()?.used ?? 0) - PROBE_BYTES;
conformance.ok("regis.limit.contents-counted", `${DRAWING},${ENTRY}`, "the budget counts a raw fragment as its bytes and a few of the host's", overhead >= 0 && overhead < PROBE_BYTES, overhead);
g.remove("probe");

// ---------------------------------------------------------------- one drawing's contents: hostMaxContentsBytes, informative (DEC-8343)

// One drawing's contents come whole in one call, drawing or define, so one call's MAX_HOST_BYTES (262,144, section
// 10.1) refuses MAX_DRAWING_CONTENT_BYTES of them, and the refused call changes nothing (section 3.8).
{
  const ONE = `${limit("hostMaxContentsBytes")},${DRAWING}`;
  conformance.throws("regis.limit.hostMaxContentsBytes.one-call", ONE, "one drawing's MAX_DRAWING_CONTENT_BYTES of contents in one call is a RangeError naming MAX_HOST_BYTES", "RangeError", () => g.drawing("whole", { contents: sized(MAX_DRAWING_CONTENT_BYTES - overhead) }), "MAX_HOST_BYTES");
  conformance.equal("regis.limit.hostMaxContentsBytes.one-call-unchanged", `${ONE},${ENTRY}`, "the refused call left the contents as they were", contents()?.used, 0);
}

// ---------------------------------------------------------------- one commit's staged bytes: maxStagedBytes (section 6.4, "Commit")

// One step stages drawings until a call is refused or MAX_STAGED_BYTES is staged: the card's bound is one commit's,
// and a step has one commit, whose output MAX_BATCH_BYTES (262,144) refuses first (section 6.4, "Commit").
const STAGE_FRAGMENT = fragment(MAX_POINTS);
conformance.after(1, "regis.limit.staged-step", () => {
  let stagedDrawings = 0;
  let refused = "";
  let before = 0;
  while (refused === "" && staged() < MAX_STAGED_BYTES) {
    before = staged();
    const room = MAX_STAGED_BYTES - before;
    try {
      g.drawing(`staged-${stagedDrawings}`, { contents: [{ raw: room > STAGE_FRAGMENT.length ? STAGE_FRAGMENT : fragment(2).padEnd(room, " ") }] });
      stagedDrawings += 1;
    } catch (error) {
      refused = message(error);
    }
  }
  const STAGED = `${limit("maxStagedBytes")},${DRAWING},Budget.renderer,BudgetEntry.used`;
  conformance.ok("regis.limit.maxStagedBytes.batch-first", STAGED, "a step's staging is refused naming MAX_BATCH_BYTES before MAX_STAGED_BYTES is staged", refused.startsWith("RangeError: MAX_BATCH_BYTES") && staged() < MAX_STAGED_BYTES, { staged: staged(), drawings: stagedDrawings, refused });
  // Section 3.8 and section 10.1 rule 3: a refused call changes nothing, so the refused drawings neither stage bytes
  // nor exist.
  const stagedAfter = staged();
  const exists = (id: string): boolean => {
    try {
      g.set(id, {});
      return true;
    } catch {
      return false;
    }
  };
  conformance.equal("regis.limit.maxStagedBytes.past-unchanged", `${STAGED},Regis.set`, "the refused drawing call staged nothing and made no drawing (section 3.8)", [stagedAfter, exists(`staged-${stagedDrawings}`)], [refused === "" ? stagedAfter : before, false]);
  // The staged drawings go once their step has committed; the fill waits out the rate's window.
  conformance.after(1, "regis.limit.staged-removed", () => {
    for (let index = 0; index < stagedDrawings; index++) g.remove(`staged-${index}`);
  });
  conformance.after(TICKS_PER_SECOND, "regis.limit.fill-start", fill);
});

// ---------------------------------------------------------------- all drawings' contents: maxContentsBytes and hostMaxTotalContentsBytes

// The fill's fragments are one move there and back padded with spaces to a full fragment's bytes, as page 208's.
const FILL_FRAGMENT = fragment(2).padEnd(fragment(MAX_POINTS).length, " ");
const fillStep = Array.from({ length: FRAGMENTS_PER_STEP }, () => ({ raw: FILL_FRAGMENT }));
const fillStepBytes = (): number => FRAGMENTS_PER_STEP * (FILL_FRAGMENT.length + overhead);
const TOTAL = `${limit("maxContentsBytes")},${limit("hostMaxTotalContentsBytes")},${DRAWING}`;

let filled = 0;
let fillRefused = "";
let commitRefused = "";
/**
 * The steps of growth the host must still have room for before the next step of the fill: the step itself and the
 * harness's own records after it. While the host held a drawing's contents about twice, MAX_HOST_STATE_BYTES (section
 * 10.1 rule 7, the budget's hostBytes) was reached before MAX_DRAWING_CONTENT_BYTES, and past it even the harness's
 * timer was refused, so the page could not report; the guard keeps the page reporting should the host's bound ever
 * bind first.
 * Since the browser's b02a60c1 the host holds them once (TODO-8235, DEC-8305): the fill reaches the bound with the
 * host at about 5.4 MB, of the 8 MiB the bound then was (64 MiB since TODO-8142 and DEC-8338 item 4).
 * Measured in the runner on 15 December 2026: each step grew hostBytes by 396,204 bytes, and the harness's timer
 * was refused after the step that left 552,695 bytes of room, so two steps' room was too few and three is kept.
 */
const HOST_STEPS_KEPT = 3;
let hostBefore = nt.budget().hostBytes.used;
let hostRefused = "";
/** The worker global's `error` event (section 4.2's table), which the declarations do not declare yet (TODO-8073). */
interface GlobalErrorEvent {
  readonly error: unknown;
  readonly message: string;
  preventDefault(): void;
}
const scope = globalThis as unknown as { addEventListener(type: "error", listener: (event: GlobalErrorEvent) => void): void };
scope.addEventListener("error", (event) => {
  // Section 6.4, "Commit": a refused commit is an `error` event carrying a RangeError naming the code.
  const seen = event.error instanceof Error ? message(event.error) : String(event.message);
  if (!seen.startsWith("RangeError")) return;
  commitRefused = seen;
  event.preventDefault();
});
const fill = (): void => {
  const host = nt.budget().hostBytes;
  const grew = host.used - hostBefore;
  hostBefore = host.used;
  if (host.limit !== null && host.limit - host.used < HOST_STEPS_KEPT * grew) {
    hostRefused = `MAX_HOST_STATE_BYTES: the host holds ${host.used} of ${host.limit} bytes, ${grew} more than a step before`;
  }
  if (commitRefused !== "" || hostRefused !== "") {
    const seen = { used: contents()?.used, refused: commitRefused || hostRefused };
    conformance.ok("regis.limit.maxContentsBytes.at-limit", `${TOTAL},${ENTRY}`, "the drawings hold MAX_DRAWING_CONTENT_BYTES together, filled a step at a time: no commit is refused on the way", false, seen);
    conformance.ok("regis.limit.hostMaxTotalContentsBytes.at-limit", `${TOTAL},${ENTRY}`, "every drawing's contents together reach MAX_DRAWING_CONTENT_BYTES", false, seen);
    conformance.ok("regis.limit.maxContentsBytes.past-limit", TOTAL, "one byte past MAX_DRAWING_CONTENT_BYTES is a RangeError naming it: not reached", false, seen);
    conformance.ok("regis.limit.hostMaxTotalContentsBytes.past-limit", TOTAL, "one byte past it, all drawings together, is a RangeError naming it: not reached", false, seen);
    return;
  }
  const used = contents()?.used ?? 0;
  // Stopping with more than a step and two probes left keeps the last fragment at 18 bytes or more and under a batch.
  if (MAX_DRAWING_CONTENT_BYTES - used > fillStepBytes() + 2 * PROBE_BYTES) {
    try {
      g.drawing(`big-${filled++}`, { contents: fillStep });
    } catch (error) {
      fillRefused = message(error);
    }
    if (fillRefused === "") {
      conformance.after(STEP_TICKS, `regis.limit.fill-${filled}`, fill);
      return;
    }
  }
  const room = MAX_DRAWING_CONTENT_BYTES - (contents()?.used ?? 0);
  // The last drawing's one fragment takes exactly the room left, or one byte more.
  conformance.throws("regis.limit.maxContentsBytes.past-limit", TOTAL, "a drawing one byte past MAX_DRAWING_CONTENT_BYTES together is a RangeError naming it", "RangeError", () => g.drawing("last", { contents: sized(room - overhead + 1) }), "MAX_DRAWING_CONTENT_BYTES");
  conformance.returns("regis.limit.maxContentsBytes.at-limit", `${TOTAL},${ENTRY}`, "the drawings hold MAX_DRAWING_CONTENT_BYTES together, filled a step at a time", () => {
    if (fillRefused !== "") throw new RangeError(`the fill was refused: ${fillRefused}`);
    g.drawing("last", { contents: sized(room - overhead) });
    return contents()?.used;
  }, (total) => total === MAX_DRAWING_CONTENT_BYTES);
  conformance.equal("regis.limit.hostMaxTotalContentsBytes.at-limit", `${TOTAL},${ENTRY}`, "every drawing's contents together are at MAX_DRAWING_CONTENT_BYTES, the budget's limit", [contents()?.used, contents()?.limit], [MAX_DRAWING_CONTENT_BYTES, MAX_DRAWING_CONTENT_BYTES]);
  conformance.throws("regis.limit.hostMaxTotalContentsBytes.past-limit", `${TOTAL},Regis.define`, "a define growing them by one byte is a RangeError naming MAX_DRAWING_CONTENT_BYTES", "RangeError", () => g.define("last", sized(room - overhead + 1)), "MAX_DRAWING_CONTENT_BYTES");
};
conformance.finish();
