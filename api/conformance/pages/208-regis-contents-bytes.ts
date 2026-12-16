/*! nt { "api": 3, "renderer": "regis" } */
// ReGIS: every drawing's contents together held to MAX_DRAWING_CONTENT_BYTES (script-api.md sections 3.7, 6.4 and 6.12)
// Ticks: 420
const g = nt.regis;
/** Section 10.6: the contents of all drawings together, the renderer's MAX_DRAWING_CONTENT_BYTES. */
const MAX_DRAWING_CONTENT_BYTES = 4194304;
/** Section 10.6: extents a raw fragment holds at most; the fragments below keep to it. */
const MAX_POINTS = 4096;
/** Fragments a drawing a step: each about 16 KiB, so that no step's batch nears MAX_BATCH_BYTES (262,144). */
const FRAGMENTS_PER_STEP = 12;
/**
 * Ticks between two steps of fragments, so that the drawings keep under the decoder's
 * MAX_SCRIPT_OUTPUT_BYTES_PER_SECOND (1,048,576 bytes in any 60 ticks, section 10.6): a step's 12 fragments are about
 * 196,700 bytes, and one step every 15 ticks puts 4 steps, about 786,800 bytes, in any second. This page tests the
 * contents' bound, not the rate's; a runner without REQ-7744's slowing stops a page past the rate, where the browser
 * slows it.
 */
const STEP_TICKS = 15;
const DRAWING = "Regis.drawing";
const ENTRY = "Budget.renderer,BudgetEntry.used,BudgetEntry.limit";

const contents = (): BudgetEntry | undefined => nt.budget().renderer["contentsBytes"];
const limit = contents()?.limit ?? MAX_DRAWING_CONTENT_BYTES;
conformance.equal("regis.contents.budget-start", ENTRY, "contentsBytes starts at 0 against MAX_DRAWING_CONTENT_BYTES (section 3.7)", [contents()?.used, limit], [0, MAX_DRAWING_CONTENT_BYTES]);

// Position moves there and back, which draw nothing and leave the position where it was (VT 4.1.2).
const fragment = (extents: number): string => `P${"[+1][-1]".repeat(extents / 2)}`;
/** A raw fragment of exactly `bytes` bytes: moves, then spaces, ReGIS's own separators (VT 1.3.1). */
const sized = (bytes: number): RegisContents => {
  const extents = Math.min(MAX_POINTS, 2 * Math.floor((bytes - 1) / 8));
  const text = fragment(extents);
  return [{ raw: text + " ".repeat(bytes - text.length) }];
};

// What a raw fragment costs beyond its own bytes (the host's separator, section 6.12), from the budget.
const PROBE_BYTES = 9;
g.drawing("probe", { contents: sized(PROBE_BYTES) });
const overhead = (contents()?.used ?? 0) - PROBE_BYTES;
conformance.ok("regis.contents.counted", `${DRAWING},${ENTRY}`, "the budget counts a drawing's contents as its bytes and a few of the host's", overhead >= 0 && overhead < PROBE_BYTES, overhead);
// The fill's fragments are one move there and back padded with spaces to a full fragment's bytes. The commit's
// MAX_REBUILD_WORK (section 6.4, "Commit") charges each byte of every drawing's contents 64 units (the renderer's
// DRAWING_BYTE_COST), hidden or shown, so a commit is refused at about 2.1 MB, before MAX_DRAWING_CONTENT_BYTES
// (TODO-8113): the refusal is an `error` event a step later, which the page takes, stopping the fill.
const FILL_FRAGMENT = fragment(2).padEnd(fragment(MAX_POINTS).length, " ");
const step = Array.from({ length: FRAGMENTS_PER_STEP }, () => ({ raw: FILL_FRAGMENT }));
const stepBytes = FRAGMENTS_PER_STEP * (FILL_FRAGMENT.length + overhead);

let made = 0;
let failed = "";
let commitRefused = "";
/**
 * The steps of growth the host must still have room for before the next step: the step itself and the harness's own
 * records after it. While the host held a drawing's contents about twice, MAX_HOST_STATE_BYTES (section 10.1 rule 7,
 * the budget's hostBytes) was reached before MAX_DRAWING_CONTENT_BYTES, and past it even the harness's timer was
 * refused, so the page could not report; the guard keeps the page reporting should the host's bound ever bind first.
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
  const message = event.error instanceof Error ? `${event.error.name}: ${event.error.message}` : String(event.message);
  if (!message.includes("MAX_REBUILD_WORK")) return;
  commitRefused = message;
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
    conformance.ok("regis.contents.reachable", `${DRAWING},${ENTRY},Budget.hostBytes`, "the drawings can hold MAX_DRAWING_CONTENT_BYTES together: no commit and no host bound refuses them on the way", false, { used: contents()?.used, refused: commitRefused || hostRefused });
    return;
  }
  const used = contents()?.used ?? 0;
  // Stopping with more than a step and two probes left keeps the last fragment at 18 bytes or more and under a batch.
  if (limit - used > stepBytes + 2 * PROBE_BYTES) {
    try {
      g.drawing(`big-${made++}`, { contents: step });
    } catch (error) {
      failed = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    }
    if (failed === "") {
      conformance.after(STEP_TICKS, `regis.contents.fill-${made}`, fill);
      return;
    }
  }
  conformance.equal("regis.contents.filled", DRAWING, "the drawings take the contents a step at a time", failed, "");
  const room = limit - (contents()?.used ?? 0);
  // The last drawing's one fragment takes exactly the room left, or one byte more.
  conformance.throws("regis.contents.past", DRAWING, "one byte past MAX_DRAWING_CONTENT_BYTES is a RangeError naming it", "RangeError", () => g.drawing("last", { contents: sized(room - overhead + 1) }), "MAX_DRAWING_CONTENT_BYTES");
  conformance.returns("regis.contents.max", DRAWING, "the drawings may hold MAX_DRAWING_CONTENT_BYTES together", () => g.drawing("last", { contents: sized(room - overhead) }));
  conformance.equal("regis.contents.budget-full", ENTRY, "the budget's contentsBytes is at its limit", contents()?.used, limit);
  conformance.throws("regis.contents.define-past", "Regis.define", "a define that would grow them by one byte is a RangeError naming it", "RangeError", () => g.define("probe", sized(PROBE_BYTES + 1)), "MAX_DRAWING_CONTENT_BYTES");
  conformance.returns("regis.contents.remove", "Regis.remove", "remove frees a drawing's contents bytes (section 6.4)", () => g.remove("last"));
  conformance.equal("regis.contents.budget-freed", `${ENTRY},Regis.remove`, "the budget counts them freed", contents()?.used, limit - room);
};
conformance.after(1, "regis.contents.fill-start", fill);
conformance.finish();
