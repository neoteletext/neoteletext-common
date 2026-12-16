/*! nt { "api": 3, "renderer": "teletext", "tick": 1 } */
// The budget report on a teletext page: every entry's unit, limit and source, and the figures that move (script-api.md section 3.7)
// Ticks: 60

// One expected entry of section 3.7's tables. A reference left undefined is one the section does not write out.
interface Expected {
  readonly unit: NtBudgetUnit;
  readonly limit: number | null;
  readonly kind: NtBudgetSource["kind"];
  readonly reference?: string;
}

const MEBIBYTE = 1024 * 1024;
// Section 3.7's top level, in its order, every source of kind "host" (with section 10.6's values).
const TOP: readonly [keyof Budget, Expected][] = [
  ["scriptBytes", { unit: "bytes", limit: 1_048_576, kind: "host", reference: "MAX_SCRIPT_BYTES" }],
  ["heapBytes", { unit: "bytes", limit: 48 * MEBIBYTE, kind: "host", reference: "QUICKJS_HEAP_BYTES" }],
  ["timers", { unit: "timers", limit: null, kind: "host", reference: "MAX_HOST_STATE_BYTES" }],
  ["listeners", { unit: "listeners", limit: null, kind: "host", reference: "MAX_HOST_STATE_BYTES" }],
  // MAX_REQUESTS_IN_FLIGHT (8) and MAX_REQUESTS_QUEUED (32) together.
  ["requests", { unit: "requests", limit: 40, kind: "host" }],
  // MAX_SOCKETS (4) and MAX_EVENT_STREAMS (4) together.
  ["sockets", { unit: "sockets", limit: 8, kind: "host" }],
  ["callbackPercent", { unit: "per cent", limit: 100, kind: "host", reference: "CALLBACK_TIME_LIMIT" }],
  ["callbackPercentMax", { unit: "per cent", limit: 100, kind: "host", reference: "CALLBACK_TIME_LIMIT" }],
  ["stepPercentMax", { unit: "per cent", limit: 100, kind: "host", reference: "STEP_TIME_BUDGET" }],
  ["secondPercent", { unit: "per cent", limit: 100, kind: "host", reference: "SECOND_TIME_BUDGET" }],
  ["slowedSteps", { unit: "steps", limit: null, kind: "host" }],
  ["batchBytes", { unit: "bytes", limit: 262_144, kind: "host", reference: "MAX_BATCH_BYTES" }],
  ["hostBytes", { unit: "bytes", limit: 67_108_864, kind: "host", reference: "MAX_HOST_STATE_BYTES" }],
  ["failures", { unit: "failures", limit: 16, kind: "host", reference: "MAX_CONSECUTIVE_FAILURES" }],
];
// Section 3.7's sound group, kind "host"; renderShare's limit is null until the sound helper has told a share.
const SOUND: readonly [string, Expected][] = [
  ["soundCommands", { unit: "operations", limit: 512, kind: "host", reference: "SOUND_COMMAND_BUDGET" }],
  ["meteredValues", { unit: "entries", limit: 32, kind: "host", reference: "MAX_WATCHED" }],
  ["scheduledBytes", { unit: "bytes", limit: 1_048_576, kind: "host", reference: "MOST_SCHEDULED_BYTES" }],
  ["renderShare", { unit: "per cent", limit: null, kind: "host", reference: "the sound helper's fair share, protocol::sound::RenderShare" }],
];
// Section 3.7's renderer group for teletext.
const TELETEXT: readonly [string, Expected][] = [
  ["localEnhancementTriplets", { unit: "triplets", limit: 208, kind: "standard", reference: "EN 300 706 clause 12.3" }],
  ["colourMapEntries", { unit: "entries", limit: 16, kind: "standard", reference: "EN 300 706 Table 30" }],
  ["controls", { unit: "controls", limit: 202, kind: "receiver", reference: "neoteletext_core::controls::MAX_CONTROLS" }],
  ["sprites", { unit: "sprites", limit: 127, kind: "record", reference: "ANIM-7" }],
  ["bitmapCellsLossy", { unit: "cells", limit: 920, kind: "standard", reference: "EN 300 706 clause 12.2" }],
];
const COMPONENTS: readonly [string, Expected][] = [
  ["components", { unit: "entries", limit: 64, kind: "host", reference: "MAX_COMPONENTS" }],
  ["uiNodes", { unit: "entries", limit: 16_384, kind: "host", reference: "MAX_UI_NODES" }],
];

/** The entry's unit, limit and source as section 3.7 gives them, and a whole `used`. */
function entryCheck(id: string, member: string, name: string, entry: BudgetEntry | undefined, expected: Expected): void {
  const members = `${member},BudgetEntry.used,BudgetEntry.limit,BudgetEntry.unit,BudgetEntry.source,NtBudgetSource.kind,NtBudgetSource.reference`;
  if (entry === undefined) {
    conformance.ok(id, members, `the report has the entry ${name}`, false, "absent");
    return;
  }
  const got = { unit: entry.unit, limit: entry.limit, kind: entry.source.kind, reference: expected.reference === undefined ? undefined : entry.source.reference };
  const want = { unit: expected.unit, limit: expected.limit, kind: expected.kind, reference: expected.reference };
  conformance.equal(id, members, `${name}'s unit, limit and source are section 3.7's`, got, want);
  conformance.ok(`${id}.used`, `${member},BudgetEntry.used`, `${name}'s used is a whole number, 0 or more`, Number.isInteger(entry.used) && entry.used >= 0, entry.used);
  conformance.ok(`${id}.reference`, "NtBudgetSource.reference", `${name}'s reference is a string that is not empty`, typeof entry.source.reference === "string" && entry.source.reference !== "", entry.source.reference);
}

// A control, so that the renderer has entries of its own ("empty before it has any").
nt.teletext.control("core-budget", 3, 2, 4);
const budget = nt.budget();
conformance.ok("core.budget.fresh", "Nt.budget", "nt.budget() builds a fresh plain object each call", budget !== nt.budget() && Object.getPrototypeOf(budget) === Object.prototype);
conformance.equal("core.budget.order", "Nt.budget", "the top level's entries in section 3.7's order, then sound, renderer and components",
  Object.keys(budget), [...TOP.map(([name]) => name), "sound", "renderer", "components"]);
for (const [name, expected] of TOP) entryCheck(`core.budget.${name}`, `Budget.${name}`, name, budget[name] as BudgetEntry | undefined, expected);
conformance.equal("core.budget.sound-names", "Budget.sound", "the sound group's entries, in section 3.7's order", Object.keys(budget.sound), SOUND.map(([name]) => name));
for (const [name, expected] of SOUND) entryCheck(`core.budget.sound.${name}`, "Budget.sound", name, budget.sound[name], expected);
conformance.equal("core.budget.renderer-names", "Budget.renderer", "the teletext renderer group's entries, in section 3.7's order", Object.keys(budget.renderer), TELETEXT.map(([name]) => name));
for (const [name, expected] of TELETEXT) entryCheck(`core.budget.renderer.${name}`, "Budget.renderer", name, budget.renderer[name], expected);
conformance.equal("core.budget.components-names", "Budget.components", "the components group's entries, in section 3.7's order", Object.keys(budget.components), COMPONENTS.map(([name]) => name));
for (const [name, expected] of COMPONENTS) entryCheck(`core.budget.components.${name}`, "Budget.components", name, budget.components[name], expected);

// The figures that move.
conformance.ok("core.budget.script-used", "Budget.scriptBytes,BudgetEntry.used", "scriptBytes is the context's script, more than 0 bytes", budget.scriptBytes.used > 0, budget.scriptBytes.used);
conformance.ok("core.budget.heap-used", "Budget.heapBytes,BudgetEntry.used", "heapBytes is QuickJS's heap, more than 0 bytes", budget.heapBytes.used > 0, budget.heapBytes.used);
conformance.equal("core.budget.controls-used", "Budget.renderer,BudgetEntry.used", "the teletext controls entry counts the one control", budget.renderer["controls"]?.used, 1);
conformance.equal("core.budget.failures-used", "Budget.failures,BudgetEntry.used", "no handler has failed", budget.failures.used, 0);
const timersBefore = nt.budget().timers.used;
const made = [setTimeout(() => undefined, 1000), setTimeout(() => undefined, 1000), setTimeout(() => undefined, 1000)];
conformance.equal("core.budget.timers-used", "Budget.timers,BudgetEntry.used", "three timers more are counted", nt.budget().timers.used - timersBefore, made.length);
const clear = conformance.read(globalThis, "clearTimeout") as (id: number) => void;
for (const id of made) clear(id);
conformance.equal("core.budget.timers-cleared", "Budget.timers,BudgetEntry.used", "cleared timers are no longer counted", nt.budget().timers.used, timersBefore);
// The listeners the host is told of: the first listener of a kind on nt.
const listenersBefore = nt.budget().listeners.used;
const onTick = (): void => undefined;
nt.addEventListener("tick", onTick);
conformance.equal("core.budget.listeners-used", "Budget.listeners,BudgetEntry.used", "nt's first tick listener is counted", nt.budget().listeners.used - listenersBefore, 1);
nt.removeEventListener("tick", onTick);
conformance.equal("core.budget.listeners-removed", "Budget.listeners,BudgetEntry.used", "a removed listener is no longer counted", nt.budget().listeners.used, listenersBefore);
// hostBytes: a shared value is charged at its size against MAX_HOST_STATE_BYTES (section 3.6).
const VALUE_CHARS = 10_000;
const hostBefore = nt.budget().hostBytes.used;
nt.shared.set("core.budget", "v".repeat(VALUE_CHARS));
const hostAfter = nt.budget().hostBytes.used;
conformance.ok("core.budget.host-used", "Budget.hostBytes,BudgetEntry.used", "a shared value of 10,000 characters adds at least 10,000 bytes to hostBytes", hostAfter - hostBefore >= VALUE_CHARS, hostAfter - hostBefore);
nt.shared.delete("core.budget");

// The time figures: a callback that does real work shows in callbackPercent, read in the callback after it (section
// 3.7: "read inside a callback it describes the one before"), and in stepPercentMax and secondPercent. The work is a
// fixed loop, well under INTERRUPT_TIME_LIMIT on any machine that runs the suite.
const WORK_ITERATIONS = 1_000_000;
let sink = 0;
conformance.after(2, "core.budget.work", () => {
  for (let index = 0; index < WORK_ITERATIONS; index += 1) sink = (sink * 31 + index) % 1_000_003;
});
conformance.after(3, "core.budget.after-work", () => {
  const after = nt.budget();
  conformance.ok("core.budget.callback-measured", "Budget.callbackPercent,Budget.callbackPercentMax,BudgetEntry.used",
    "callbackPercentMax is more than 0 after a callback of a million iterations, and callbackPercent at most it",
    after.callbackPercentMax.used > 0 && after.callbackPercent.used <= after.callbackPercentMax.used,
    { callbackPercent: after.callbackPercent.used, callbackPercentMax: after.callbackPercentMax.used, sink });
  conformance.ok("core.budget.step-measured", "Budget.stepPercentMax,BudgetEntry.used", "stepPercentMax is more than 0 after that step", after.stepPercentMax.used > 0, after.stepPercentMax.used);
  conformance.ok("core.budget.second-measured", "Budget.secondPercent,BudgetEntry.used", "secondPercent is more than 0 within the second of that work", after.secondPercent.used > 0, after.secondPercent.used);
  conformance.equal("core.budget.not-slowed", "Budget.slowedSteps,BudgetEntry.used", "no step was slowed", after.slowedSteps.used, 0);
});

conformance.finish();
