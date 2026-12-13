/*! nt { "api": 3, "renderer": "regis" } */
// ReGIS: every drawing's contents together held to MAX_DRAWING_CONTENT_BYTES (script-api.md sections 3.7, 6.4 and 6.12)
// Ticks: 120
const g = nt.regis;
/** Section 10.6: the contents of all drawings together, the renderer's MAX_DRAWING_CONTENT_BYTES. */
const MAX_DRAWING_CONTENT_BYTES = 4194304;
/** Section 10.6: extents a raw fragment holds at most; the fragments below keep to it. */
const MAX_POINTS = 4096;
/** Fragments a drawing a step: each about 16 KiB, so that no step's batch nears MAX_BATCH_BYTES (262,144). */
const FRAGMENTS_PER_STEP = 12;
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
const step = Array.from({ length: FRAGMENTS_PER_STEP }, () => ({ raw: fragment(MAX_POINTS) }));
const stepBytes = FRAGMENTS_PER_STEP * (fragment(MAX_POINTS).length + overhead);

let made = 0;
let failed = "";
const fill = (): void => {
  const used = contents()?.used ?? 0;
  // Stopping with more than a step and two probes left keeps the last fragment at 18 bytes or more and under a batch.
  if (limit - used > stepBytes + 2 * PROBE_BYTES) {
    try {
      g.drawing(`big-${made++}`, { contents: step });
    } catch (error) {
      failed = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    }
    if (failed === "") {
      conformance.after(1, `regis.contents.fill-${made}`, fill);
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
