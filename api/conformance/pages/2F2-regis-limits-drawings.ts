/*! nt { "api": 3, "renderer": "regis" } */
// ReGIS: the limits card's bounds on how many drawings, MOST_DRAWINGS and MAX_DRAWING_NUMBER, at each bound and one past it (script-api.md sections 6.4 and 10.6; DEC-8112 item 3)
// Ticks: 90
const g = nt.regis;
/**
 * Section 10.6 (DEC-8020): MOST_DRAWINGS, the renderer's drawing record bytes, MAX_DRAWING_RECORD_BYTES (4,194,304),
 * divided by what one drawing costs it, 345 bytes on a 64-bit machine (the card's hostMaxDrawings).
 */
const MAX_DRAWING_RECORD_BYTES = 4194304;
const DRAWING_HELD_BYTES = 345;
const MOST_DRAWINGS = Math.floor(MAX_DRAWING_RECORD_BYTES / DRAWING_HELD_BYTES);
/** Section 10.6: MAX_DRAWING_NUMBER, numbered drawings 1 to 65,535 (section 6.4; regis-v2.md, "The D command"). */
const MAX_DRAWING_NUMBER = 65535;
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
  // MAX_DRAWING_NUMBER drawings would have to exist at once for the numbers to run out (section 6.4).
  const NUMBER = `${limit("maxDrawingNumber")},${DRAWING}`;
  conformance.ok("regis.limit.maxDrawingNumber.at-limit", NUMBER, "MAX_DRAWING_NUMBER drawings exist at once, each with its own number", made >= MAX_DRAWING_NUMBER, { made, refused });
  conformance.throws("regis.limit.maxDrawingNumber.past-limit", NUMBER, "one more is a RangeError naming MAX_DRAWING_NUMBER", "RangeError", () => g.drawing("number-past"), "MAX_DRAWING_NUMBER");
  g.removeAll();
};
conformance.after(1, "regis.limit.fill-start", fill);
conformance.finish();
