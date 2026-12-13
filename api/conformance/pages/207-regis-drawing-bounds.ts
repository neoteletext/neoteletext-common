/*! nt { "api": 3, "renderer": "regis" } */
// ReGIS: MAX_DRAWING_DEPTH and MOST_DRAWINGS, and the budget's drawings entry (script-api.md sections 3.7, 6.4 and 10.6)
// Ticks: 90
const g = nt.regis;
/** Section 10.6: the chain of parents at most, and the drawings the renderer's records hold (DEC-8020). */
const MAX_DRAWING_DEPTH = 1000;
const MOST_DRAWINGS = 12157;
/** Drawings made a step while filling to MOST_DRAWINGS, so that no step's batch nears MAX_BATCH_BYTES. */
const PER_STEP = 500;
const DRAWING = "Regis.drawing";
const ENTRY = "Budget.renderer,BudgetEntry.used,BudgetEntry.limit";

const drawings = (): BudgetEntry | undefined => nt.budget().renderer["drawings"];
conformance.equal("regis.bounds.budget-start", ENTRY, "a fresh page holds no drawings, against MOST_DRAWINGS (section 3.7)", [drawings()?.used, drawings()?.limit], [0, MOST_DRAWINGS]);
conformance.equal("regis.bounds.budget-unit", "Budget.renderer,BudgetEntry.unit,BudgetEntry.source,NtBudgetSource.kind,NtBudgetSource.reference", "the entry counts drawings, against the host's MOST_DRAWINGS (section 3.7)", [drawings()?.unit, drawings()?.source.kind, drawings()?.source.reference], ["drawings", "host", "MOST_DRAWINGS"]);

// ---------------------------------------------------------------- MAX_DRAWING_DEPTH (section 6.4, parent)

conformance.returns("regis.bounds.depth-max", DRAWING, "a chain of MAX_DRAWING_DEPTH drawings, each the parent of the next", () => {
  g.drawing("chain-0");
  for (let level = 1; level < MAX_DRAWING_DEPTH; level++) g.drawing(`chain-${level}`, { parent: `chain-${level - 1}` });
});
conformance.throws("regis.bounds.depth-past", DRAWING, "one more below it is a RangeError naming MAX_DRAWING_DEPTH", "RangeError", () => g.drawing(`chain-${MAX_DRAWING_DEPTH}`, { parent: `chain-${MAX_DRAWING_DEPTH - 1}` }), "MAX_DRAWING_DEPTH");
g.drawing("chain-top");
conformance.equal("regis.bounds.budget-chain", ENTRY, "the budget counts each drawing of the chain", drawings()?.used, MAX_DRAWING_DEPTH + 1);

// A set that hangs the chain below another drawing makes it one too deep through what is already below the drawing set.
// Section 6.4 lets the host refuse it at the call (section 3.8: a RangeError naming the bound) or leave it to the
// step's commit ("Commit": a depth failure refuses the step whole, and an `error` event carries a RangeError naming
// the code); either names MAX_DRAWING_DEPTH. The set is made in a step of its own, after the chain's step has
// committed, so that a refused commit discards only the set.
let commitRefused = "";
/** The worker global's `error` event (section 4.2's table), which the declarations do not declare yet (TODO-8073). */
interface GlobalErrorEvent {
  readonly error: unknown;
  readonly message: string;
  preventDefault(): void;
}
const scope = globalThis as unknown as { addEventListener(type: "error", listener: (event: GlobalErrorEvent) => void): void };
scope.addEventListener("error", (event) => {
  const message = event.error instanceof Error ? `${event.error.name}: ${event.error.message}` : String(event.message);
  if (!message.includes("MAX_DRAWING_DEPTH")) return;
  commitRefused = message;
  event.preventDefault();
});
/** Ticks for a step's commit to be refused and its `error` event to reach the page. */
const COMMIT_TICKS = 3;
conformance.after(1, "regis.bounds.depth-set", () => {
  let atCall = "";
  try {
    g.set("chain-0", { parent: "chain-top" });
  } catch (error) {
    atCall = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  }
  const DESCRIPTION = "set making a chain one too deep is a RangeError naming MAX_DRAWING_DEPTH";
  if (atCall !== "") {
    conformance.ok("regis.bounds.depth-set-past", "Regis.set", `${DESCRIPTION}: at the call`, atCall.startsWith("RangeError: MAX_DRAWING_DEPTH"), atCall);
    chainDone();
    return;
  }
  conformance.after(COMMIT_TICKS, "regis.bounds.depth-set-commit", () => {
    conformance.ok("regis.bounds.depth-set-past", "Regis.set", `${DESCRIPTION}: the step's commit is refused (section 6.4)`, commitRefused.startsWith("RangeError: MAX_DRAWING_DEPTH"), commitRefused === "" ? "no error event" : commitRefused);
    chainDone();
  });
});
const chainDone = (): void => {
  conformance.returns("regis.bounds.chain-remove", "Regis.remove", "remove of the chain's top", () => g.remove("chain-0"));
  conformance.equal("regis.bounds.budget-removed", `${ENTRY},Regis.remove`, "removing the top removes the whole chain below it (section 6.4)", drawings()?.used, 1);
  g.removeAll();
  conformance.after(1, "regis.bounds.fill-start", fill);
};

// ---------------------------------------------------------------- MOST_DRAWINGS (section 10.6; DEC-8020)

let made = 0;
let failed = "";
const fill = (): void => {
  const room = (drawings()?.limit ?? MOST_DRAWINGS) - made;
  try {
    for (let index = 0; index < Math.min(PER_STEP, room); index++) {
      g.drawing(`many-${made}`);
      made += 1;
    }
  } catch (error) {
    failed = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  }
  if (failed === "" && made < (drawings()?.limit ?? MOST_DRAWINGS)) conformance.after(1, `regis.bounds.fill-${made}`, fill);
  else finishFill();
};
const finishFill = (): void => {
  conformance.equal("regis.bounds.most-made", DRAWING, "MOST_DRAWINGS drawings are made, a step at a time", [made, failed], [MOST_DRAWINGS, ""]);
  conformance.equal("regis.bounds.budget-full", ENTRY, "the budget counts them all", drawings()?.used, made);
  conformance.throws("regis.bounds.most-past", DRAWING, "one more is a RangeError naming MOST_DRAWINGS", "RangeError", () => g.drawing("many-past"), "MOST_DRAWINGS");
  conformance.returns("regis.bounds.most-free", "Regis.removeAll", "removeAll frees them", () => g.removeAll());
  conformance.equal("regis.bounds.budget-freed", ENTRY, "and the budget counts none", drawings()?.used, 0);
  conformance.returns("regis.bounds.most-again", DRAWING, "a drawing may be made again", () => g.drawing("many-again"));
};
conformance.finish();
