/*! nt { "api": 3, "renderer": "naplps" } */
// The budget report's renderer group on a NAPLPS page, and the UI grid there (script-api.md sections 3.7 and 8)
// Ticks: 30

interface Expected {
  readonly unit: NtBudgetUnit;
  readonly limit: number | null;
  readonly kind: NtBudgetSource["kind"];
  readonly reference: string;
}

// Section 3.7's NAPLPS rows, in order, with section 10.6's values. objectStateBytes's limit is MAX_OBJECT_STATE_BYTES,
// 3,080,256 since the renderer's DEC-8363 (65,360 under DEC-8027, which replaced DEC-7745's 21,088), and macroBytes is the
// host's MAX_REPAINT_DEFINITION_BYTES, the definitions a repaint sends again (sections 3.7, 7.6, 7.10 and 10.6; DEC-8338).
const NAPLPS: readonly [string, Expected][] = [
  ["definableCodes", { unit: "codes", limit: 96, kind: "standard", reference: "ANSI X3.110 clause 5.5" }],
  ["macroBytes", { unit: "bytes", limit: 131_072, kind: "host", reference: "MAX_REPAINT_DEFINITION_BYTES" }],
  ["drcsCodes", { unit: "codes", limit: 96, kind: "standard", reference: "ANSI X3.110 clause 5.5" }],
  ["textures", { unit: "entries", limit: 4, kind: "receiver", reference: "naplps::limits::TEXTURE_MASKS" }],
  ["objectStateBytes", { unit: "bytes", limit: 3_080_256, kind: "receiver", reference: "naplps::limits::MAX_OBJECT_STATE_BYTES" }],
  ["waitTicks", { unit: "ticks", limit: null, kind: "receiver", reference: "none: the renderer withdrew its WAIT budget" }],
  ["colorMapNames", { unit: "entries", limit: 16, kind: "receiver", reference: "the colour map's 16 entries" }],
];

// One macro, so that the renderer has entries of its own.
nt.naplps.defineMacro("core-budget", [{ op: "selectColor", entry: 1 }]);
const renderer = nt.budget().renderer;
conformance.equal("core.budget.naplps-names", "Budget.renderer", "the NAPLPS renderer group's entries, in section 3.7's order", Object.keys(renderer), NAPLPS.map(([name]) => name));
for (const [name, expected] of NAPLPS) {
  const entry = renderer[name];
  conformance.equal(`core.budget.naplps.${name}`, "Budget.renderer,BudgetEntry.limit,BudgetEntry.unit,BudgetEntry.source,NtBudgetSource.kind,NtBudgetSource.reference",
    `${name}'s unit, limit and source are section 3.7's`,
    entry === undefined ? undefined : { unit: entry.unit, limit: entry.limit, kind: entry.source.kind, reference: entry.source.reference }, expected);
}
conformance.equal("core.budget.naplps-codes-used", "Budget.renderer,BudgetEntry.used", "definableCodes counts the one macro", renderer["definableCodes"]?.used, 1);

// Section 8: nt.ui.grid on NAPLPS is { 80, 27, 0, 26 }.
const grid = nt.ui.grid;
conformance.equal("core.ui.grid-naplps", "NtUi.grid,NtUiGrid.columns,NtUiGrid.rows,NtUiGrid.firstRow,NtUiGrid.lastRow", "the NAPLPS grid is 80 columns by 27 rows, 0 to 26",
  [grid.columns, grid.rows, grid.firstRow, grid.lastRow], [80, 27, 0, 26]);
// Section 3.10: measure is in the unit screen here, a width above 0 and at most 1 for a short string.
conformance.returns("core.text.measure-naplps", "NtText.measure", "on a NAPLPS page measure gives the unit screen: an empty string 0, a letter above 0 and at most 1",
  () => Array.from(nt.text.measure(["", "a"])), (widths) => widths[0] === 0 && (widths[1] ?? 0) > 0 && (widths[1] ?? 0) <= 1);
conformance.finish();
