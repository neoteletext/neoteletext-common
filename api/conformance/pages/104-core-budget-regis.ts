/*! nt { "api": 3, "renderer": "regis" } */
// The budget report's renderer group on a ReGIS page, and the UI grid there (script-api.md sections 3.7 and 8)
// Ticks: 30

interface Expected {
  readonly unit: NtBudgetUnit;
  readonly limit: number | null;
  readonly kind: NtBudgetSource["kind"];
  readonly reference: string;
}

// Section 3.7's ReGIS rows, in order. rebuildWork's limit is the renderer's bound, which the section does not write
// out, so its limit is not compared.
const REGIS: readonly [string, Expected | undefined][] = [
  ["drawings", { unit: "drawings", limit: 12_157, kind: "host", reference: "MOST_DRAWINGS" }],
  ["contentsBytes", { unit: "bytes", limit: 4_194_304, kind: "receiver", reference: "regis::limits::MAX_DRAWING_CONTENT_BYTES" }],
  ["stagedBytes", { unit: "bytes", limit: 262_144, kind: "host", reference: "MAX_BATCH_BYTES" }],
  ["animated", { unit: "drawings", limit: null, kind: "receiver", reference: "none: MAX_ANIMATED_DRAWINGS was withdrawn" }],
  ["cycling", { unit: "drawings", limit: null, kind: "receiver", reference: "none: MAX_CYCLING_OBJECTS was withdrawn" }],
  ["watched", { unit: "drawings", limit: 1024, kind: "host", reference: "MAX_WATCHED_PAINTINGS" }],
  ["macrographBytes", { unit: "bytes", limit: 1_048_576, kind: "receiver", reference: "regis::limits::MAX_MACROGRAPH_BYTES" }],
  ["outputMapLocations", { unit: "entries", limit: 7, kind: "host", reference: "DEFINABLE_LOCATIONS" }],
  ["rebuildWork", undefined],
];

// One drawing, so that the renderer has entries of its own.
nt.regis.drawing("core-budget", { contents: [{ position: [[10, 10]] }] });
const renderer = nt.budget().renderer;
conformance.equal("core.budget.regis-names", "Budget.renderer", "the ReGIS renderer group's entries, in section 3.7's order", Object.keys(renderer), REGIS.map(([name]) => name));
for (const [name, expected] of REGIS) {
  const entry = renderer[name];
  const id = `core.budget.regis.${name}`;
  const members = "Budget.renderer,BudgetEntry.limit,BudgetEntry.unit,BudgetEntry.source,NtBudgetSource.kind,NtBudgetSource.reference";
  if (expected === undefined) {
    conformance.equal(id, members, `${name}'s unit and source are section 3.7's`, entry === undefined ? undefined : [entry.unit, entry.source.kind, entry.source.reference],
      ["work units", "receiver", "regis::limits::MAX_REBUILD_WORK"]);
    conformance.equal(`${id}.used`, "Budget.renderer,BudgetEntry.used", "rebuildWork's used is 0, the host not seeing the renderer's work", entry?.used, 0);
    continue;
  }
  conformance.equal(id, members, `${name}'s unit, limit and source are section 3.7's`,
    entry === undefined ? undefined : { unit: entry.unit, limit: entry.limit, kind: entry.source.kind, reference: entry.source.reference }, expected);
}
conformance.equal("core.budget.regis-drawings-used", "Budget.renderer,BudgetEntry.used", "drawings counts the one drawing", renderer["drawings"]?.used, 1);

// Section 8: nt.ui.grid on ReGIS is { 60, 27, 0, 26 }, frozen.
const grid = nt.ui.grid;
conformance.equal("core.ui.grid-regis", "NtUi.grid,NtUiGrid.columns,NtUiGrid.rows,NtUiGrid.firstRow,NtUiGrid.lastRow", "the ReGIS grid is 60 columns by 27 rows, 0 to 26",
  [grid.columns, grid.rows, grid.firstRow, grid.lastRow], [60, 27, 0, 26]);
conformance.ok("core.ui.grid-regis-frozen", "NtUi.grid", "nt.ui.grid is frozen", Object.isFrozen(grid));
// Section 3.10: measure is in ReGIS pixels here, and an empty string is 0 wide.
conformance.returns("core.text.measure-regis", "NtText.measure", "on a ReGIS page measure gives pixels: an empty string 0, a letter more than 0 and at most the screen's 960",
  () => Array.from(nt.text.measure(["", "a"])), (widths) => widths[0] === 0 && (widths[1] ?? 0) > 0 && (widths[1] ?? 0) <= 960);
conformance.finish();
