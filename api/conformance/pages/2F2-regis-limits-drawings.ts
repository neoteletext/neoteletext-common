/*! nt { "api": 3, "renderer": "regis" } */
// ReGIS: the limits card's bound on how many drawings, MOST_DRAWINGS, at the bound and one past it (script-api.md sections 6.4 and 10.6; DEC-8112 item 3). MAX_DRAWING_NUMBER is informative: the host allocates the numbers and MOST_DRAWINGS refuses first (DEC-8343)
// Ticks: 90
const g = nt.regis;
/**
 * Section 10.6 (DEC-8020): MOST_DRAWINGS, the renderer's drawing record bytes, MAX_DRAWING_RECORD_BYTES (4,194,304),
 * divided by what one drawing costs it, 345 bytes on a 64-bit machine (the card's hostMaxDrawings).
 */
const MAX_DRAWING_RECORD_BYTES = 4194304;
const DRAWING_HELD_BYTES = 345;
const MOST_DRAWINGS = Math.floor(MAX_DRAWING_RECORD_BYTES / DRAWING_HELD_BYTES);
/** Drawings made a step while filling, so that no step's batch nears MAX_BATCH_BYTES (as page 207 fills). */
const PER_STEP = 500;
const DRAWING = "Regis.drawing";
const ENTRY = "Budget.renderer,BudgetEntry.used,BudgetEntry.limit";
const limit = (entry: string): string => `RegisLimits.${entry}`;

conformance.equal("regis.limit.most-drawings-derived", limit("hostMaxDrawings"), "MOST_DRAWINGS is MAX_DRAWING_RECORD_BYTES / DRAWING_HELD_BYTES, as the card gives it", MOST_DRAWINGS, 12157);
const drawings = (): BudgetEntry | undefined => nt.budget().renderer["drawings"];

let made = 0;
let refused = "";
/** Makes drawings a step at a time until one is refused or MOST_DRAWINGS are made. */
const fill = (): void => {
  try {
    for (let index = 0; index < Math.min(PER_STEP, MOST_DRAWINGS - made); index++) {
      g.drawing(`many-${made}`);
      made += 1;
    }
  } catch (error) {
    refused = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  }
  if (refused === "" && made < MOST_DRAWINGS) conformance.after(1, `regis.limit.fill-${made}`, fill);
  else filled();
};
const filled = (): void => {
  const MOST = `${limit("hostMaxDrawings")},${DRAWING},${ENTRY}`;
  conformance.equal("regis.limit.hostMaxDrawings.at-limit", MOST, "MOST_DRAWINGS drawings are made, a step at a time, and the budget counts them all", [made, refused, drawings()?.used], [MOST_DRAWINGS, "", MOST_DRAWINGS]);
  conformance.throws("regis.limit.hostMaxDrawings.past-limit", MOST, "one more is a RangeError naming MOST_DRAWINGS", "RangeError", () => g.drawing("most-past"), "MOST_DRAWINGS");
  conformance.equal("regis.limit.hostMaxDrawings.past-unchanged", MOST, "the refused drawing was not counted", drawings()?.used, made);
  g.removeAll();
};
conformance.after(1, "regis.limit.fill-start", fill);
conformance.finish();
