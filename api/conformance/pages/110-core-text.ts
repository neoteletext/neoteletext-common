/*! nt { "api": 3, "renderer": "teletext" } */
// The text tools, nt.text: runs, measure and wrap on a teletext page, with their bounds (script-api.md section 3.10)
// Ticks: 30

// Section 10.6.
const MAX_TEXT_CHARS = 1_000;
const MAX_HOST_BYTES = 262_144;
/** `MAX_MEASURE_STRINGS`, `MAX_WRAP_LINES`: set by the time one call takes (section 10.6; DEC-8338). */
const MAX_MEASURE_STRINGS = 16_384;
const MAX_WRAP_LINES = 16_384;
/** Section 3.10: a teletext width is 1 to 80 cells, the widest grid of cells (NAPLPS's 80 columns). */
const WIDEST_CELLS = 80;
const text = nt.text;

/** The runs as triples, and whether they cover `source` in order with neighbours in different sets (section 3.10). */
function covers(runs: Int32Array, source: string): boolean {
  const triples = Array.from({ length: runs.length / 3 }, (_, index) => [runs[index * 3] ?? -1, runs[index * 3 + 1] ?? -1, runs[index * 3 + 2] ?? -1] as const);
  if (runs.length % 3 !== 0 || triples.length === 0) return source.length === 0 && runs.length === 0;
  return triples[0]?.[0] === 0 && triples[triples.length - 1]?.[1] === source.length && triples.every(([start, end, set], index) => {
    const before = triples[index - 1];
    return end > start && (before === undefined || (before[1] === start && before[2] !== set));
  });
}

// Section 3.10, operation 400: an Int32Array of triples, start, end, set, covering the text in order.
conformance.returns("core.text.runs-latin", "NtText.runs", "plain Latin text is one run over the whole text", () => text.runs("Hello"),
  (runs) => runs instanceof Int32Array && runs.length === 3 && runs[0] === 0 && runs[1] === 5);
// The page's language is the manifest's, which shows no Cyrillic, and a character its sets cannot show is a TypeError
// (section 5.8), so the text is given its language, "ru", from the engine's list (section 3.10's options). In Russian
// the encoder writes a Latin word through Latin English (DEC-2473), so its runs change set there and back: three runs
// of three numbers each (section 3.10).
const mixed = "Привет world Привет";
const RUSSIAN = { language: "ru" };
const THREE_RUNS = 3 * 3;
conformance.returns("core.text.runs-mixed", "NtText.runs", "Cyrillic, a Latin word, Cyrillic in Russian: runs cover the text in order and neighbours differ in set", () => text.runs(mixed, RUSSIAN),
  (runs) => covers(runs, mixed) && runs.length >= THREE_RUNS);
conformance.returns("core.text.runs-empty", "NtText.runs", "the empty text has no runs", () => Array.from(text.runs("")), (runs) => runs.length === 0);
conformance.returns("core.text.runs-bound", "NtText.runs", "a text of MAX_TEXT_CHARS characters is taken", () => text.runs("a".repeat(MAX_TEXT_CHARS)), (runs) => covers(runs, "a".repeat(MAX_TEXT_CHARS)));
conformance.throws("core.text.runs-past", "NtText.runs", "a text one past MAX_TEXT_CHARS is a RangeError naming it", "RangeError", () => text.runs("a".repeat(MAX_TEXT_CHARS + 1)), "MAX_TEXT_CHARS");
conformance.throws("core.text.runs-option", "NtText.runs", "runs' options have language alone: another member is a TypeError", "TypeError", () => conformance.call(text, "runs", "a", { lang: "en" }));
conformance.throws("core.text.runs-type", "NtText.runs", "runs of a number is a wrong type, a TypeError", "TypeError", () => conformance.call(text, "runs", 12345));

// Operation 401: one width a string, in teletext cells, each character one cell (clause 12.2).
conformance.returns("core.text.measure-cells", "NtText.measure", "widths in teletext cells: each character one cell", () => Array.from(text.measure(["", "abc", "Hello, world"])),
  (widths) => JSON.stringify(widths) === JSON.stringify([0, 3, 12]));
conformance.returns("core.text.measure-none", "NtText.measure", "no strings give no widths", () => Array.from(text.measure([])), (widths) => widths.length === 0);
conformance.returns("core.text.measure-type", "NtText.measure", "measure gives a Float64Array", () => text.measure(["a"]), (widths) => widths instanceof Float64Array);
conformance.throws("core.text.measure-bytes", "NtText.measure", "strings past MAX_HOST_BYTES together are a RangeError naming it", "RangeError",
  () => text.measure(["a".repeat(MAX_HOST_BYTES + 1)]), "MAX_HOST_BYTES");
conformance.throws("core.text.measure-string-type", "NtText.measure", "a number among the strings is a wrong type, a TypeError", "TypeError", () => conformance.call(text, "measure", [1, 2]));

/** The lines of a wrap as [start, end] pairs. */
function lines(wrapped: Int32Array): [number, number][] {
  return Array.from({ length: wrapped.length / 2 }, (_, index) => [wrapped[index * 2] ?? -1, wrapped[index * 2 + 1] ?? -1]);
}

// Operation 402: pairs of line starts and ends. A word longer than the width is cut at the width.
conformance.returns("core.text.wrap-cut", "NtText.wrap", "a word longer than the width is cut at the width", () => lines(text.wrap("abcdefghij", 4)),
  (pairs) => JSON.stringify(pairs) === JSON.stringify([[0, 4], [4, 8], [8, 10]]));
// A break is allowed after a space: no line's text, its spaces at the end left out, is wider than the width, and the
// words come out whole and in order.
const sentence = "the quick brown fox jumps";
conformance.returns("core.text.wrap-space", "NtText.wrap", "text wraps after spaces into lines no wider than the width, words whole", () => lines(text.wrap(sentence, 10)),
  (pairs) => pairs.length >= 3 && pairs.every(([start, end]) => sentence.slice(start, end).trimEnd().length <= 10) &&
    pairs.map(([start, end]) => sentence.slice(start, end).trim()).join(" ") === sentence);
conformance.returns("core.text.wrap-hyphen", "NtText.wrap", "a break is allowed after a hyphen", () => lines(text.wrap("well-known", 6)),
  (pairs) => pairs.length === 2 && pairs[0]?.[1] === 5);
conformance.returns("core.text.wrap-feed", "NtText.wrap", "a line feed forces a break even where the text would fit", () => lines(text.wrap("ab\ncd", 40)),
  (pairs) => pairs.length === 2 && pairs[0]?.[0] === 0 && pairs[1]?.[1] === 5);
conformance.returns("core.text.wrap-widest", "NtText.wrap", "a width of 80 cells is taken", () => lines(text.wrap("a".repeat(100), WIDEST_CELLS)),
  (pairs) => JSON.stringify(pairs) === JSON.stringify([[0, 80], [80, 100]]));
conformance.throws("core.text.wrap-zero", "NtText.wrap", "a width of 0 cells is a RangeError", "RangeError", () => text.wrap("abc", 0));
conformance.throws("core.text.wrap-past", "NtText.wrap", "a width of 81 cells, one past the widest grid, is a RangeError", "RangeError", () => text.wrap("abc", WIDEST_CELLS + 1));
conformance.throws("core.text.wrap-width-type", "NtText.wrap", "a width that is no number is a wrong type, a TypeError", "TypeError", () => conformance.call(text, "wrap", "abc", "5"));
conformance.throws("core.text.wrap-bytes", "NtText.wrap", "a text past MAX_HOST_BYTES is a RangeError naming it", "RangeError", () => text.wrap("a".repeat(MAX_HOST_BYTES + 1), 40), "MAX_HOST_BYTES");

// Section 8: nt.ui.grid on teletext is { 40, 23, 1, 23 }, frozen; nt.ui.keys(kind) gives the keys a kind uses.
const grid = nt.ui.grid;
conformance.equal("core.ui.grid-teletext", "NtUi.grid,NtUiGrid.columns,NtUiGrid.rows,NtUiGrid.firstRow,NtUiGrid.lastRow", "the teletext grid is 40 columns by 23 rows, 1 to 23",
  [grid.columns, grid.rows, grid.firstRow, grid.lastRow], [40, 23, 1, 23]);
conformance.ok("core.ui.grid-frozen", "NtUi.grid", "nt.ui.grid is frozen", Object.isFrozen(grid));
// Section 8's first set, the Keys column; the order of the names is not specified, so they are compared sorted.
const sorted = (names: readonly string[]): string => JSON.stringify([...names].sort());
const KEYS: readonly [string, readonly string[]][] = [
  ["frame", []],
  ["link", ["Enter"]],
  ["button", ["Enter", " "]],
  ["menu", ["ArrowUp", "ArrowDown", "Home", "End", "Enter"]],
  ["table", ["ArrowUp", "ArrowDown", "Home", "End", "Enter", "PageUp", "PageDown"]],
  ["slider", ["ArrowLeft", "ArrowRight"]],
  ["paragraph", [" ", "PageDown", "PageUp"]],
];
for (const [kind, names] of KEYS) {
  conformance.returns(`core.ui.keys-${kind}`, "NtUi.keys", `nt.ui.keys("${kind}") names section 8's keys for it`, () => nt.ui.keys(kind), (got) => sorted(got) === sorted(names));
}
conformance.throws("core.ui.keys-unknown", "NtUi.keys", "a kind section 8 does not have is a TypeError", "TypeError", () => nt.ui.keys("no-such-kind"));

// The bounds of a call's count each take a step of their own: a call at its bound is the most work one call does
// (section 10.6), so no entry holds two.
conformance.after(2, "core.text.measure-bound", () => {
  conformance.returns("core.text.measure-bound", "NtText.measure", "MAX_MEASURE_STRINGS strings are taken", () => text.measure(new Array<string>(MAX_MEASURE_STRINGS).fill("a")).length,
    (count) => count === MAX_MEASURE_STRINGS);
});
conformance.after(4, "core.text.measure-past", () => {
  conformance.throws("core.text.measure-past", "NtText.measure", "one string past MAX_MEASURE_STRINGS is a RangeError naming it", "RangeError",
    () => text.measure(new Array<string>(MAX_MEASURE_STRINGS + 1).fill("a")), "MAX_MEASURE_STRINGS");
});
conformance.after(6, "core.text.wrap-lines-bound", () => {
  conformance.returns("core.text.wrap-lines-bound", "NtText.wrap", "MAX_WRAP_LINES lines are taken: a character a line at one cell", () => text.wrap("a".repeat(MAX_WRAP_LINES), 1).length / 2,
    (count) => count === MAX_WRAP_LINES);
});
conformance.after(8, "core.text.wrap-lines-past", () => {
  conformance.throws("core.text.wrap-lines-past", "NtText.wrap", "one line past MAX_WRAP_LINES is a RangeError naming it", "RangeError", () => text.wrap("a".repeat(MAX_WRAP_LINES + 1), 1), "MAX_WRAP_LINES");
});
conformance.finish();
