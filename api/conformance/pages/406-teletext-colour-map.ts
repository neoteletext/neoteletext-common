/*! nt { "api": 3, "renderer": "teletext" } */
// Teletext: the Colour Map, define and set, entry 8 and TELETEXT_DEFINABLE_COLOURS (script-api.md section 5.6; EN 300 706 clause 12.4, Table 30)
// Ticks: 60
const tt = nt.teletext;
const map = tt.colourMap;
/** CLUTs 2 and 3, the entries define allocates at Level 2.5 (Table 30): 16 to 31. */
const FIRST_DEFINABLE = 16;
const DEFINABLE = tt.limits.definableColours;
const ENTRIES = tt.limits.colourMapEntries;
/** CLUT 1 entry 0, fixed transparent (Table 30; Table 10). */
const TRANSPARENT = 8;

// define (section 5.6) allocates the next free entry of CLUTs 2 and 3, 16 to 31.
const entries: number[] = [];
for (let index = 0; index < DEFINABLE; index += 1) {
  const entry = conformance.returns(`teletext.colourMap.define.${index}`, "TeletextColourMap.define", `definition ${index + 1} of ${DEFINABLE} is taken`, () => map.define(`colour-${index}`, "#f80"));
  if (entry !== undefined) entries.push(entry);
}
conformance.equal("teletext.colourMap.define.entries", "TeletextColourMap.define", "the sixteen definitions take entries 16 to 31 in turn", entries, Array.from({ length: DEFINABLE }, (_, index) => FIRST_DEFINABLE + index));
conformance.throws("teletext.colourMap.define.past", "TeletextColourMap.define", "a seventeenth at Level 2.5 is refused", "RangeError", () => map.define("one-too-many", "#0f0"), "TELETEXT_DEFINABLE_COLOURS");
// With level35, define allocates in CLUTs 0 and 1 too, never entry 8.
const deeper: number[] = [];
let refusedAt: number | undefined;
for (let index = 0; index < DEFINABLE; index += 1) {
  try {
    deeper.push(map.define(`deep-${index}`, "#08f", { level35: true }));
  } catch (error) {
    refusedAt = error instanceof RangeError ? index : -1;
    break;
  }
}
conformance.ok("teletext.colourMap.define.level35", "TeletextColourMap.define", "with level35 the next entries come from CLUTs 0 and 1, never entry 8", deeper.length > 0 && deeper.every((entry) => entry >= 0 && entry < FIRST_DEFINABLE && entry !== TRANSPARENT), deeper);
conformance.equal("teletext.colourMap.define.level35.all", "TeletextColourMap.define", "CLUTs 0 and 1 give 15 entries, then a RangeError", [deeper.length, refusedAt], [FIRST_DEFINABLE - 1, FIRST_DEFINABLE - 1]);
// Section 5, "Units": a colour value is "#rgb"; nothing finer exists.
conformance.throws("teletext.colourMap.define.rrggbb", "TeletextColourMap.define", "#rrggbb is refused", "TypeError", () => conformance.call(map, "define", "fine", "#ff8800"));
conformance.throws("teletext.colourMap.define.name", "TeletextColourMap.define", "a colour name is not a colour value", "TypeError", () => conformance.call(map, "define", "named", "red"));
conformance.throws("teletext.colourMap.define.digit", "TeletextColourMap.define", "#g00 is not a 12-bit word", "TypeError", () => conformance.call(map, "define", "bad", "#g00"));

// set (section 5.6): any entry but 8; 0 to 31.
conformance.returns("teletext.colourMap.set.16", "TeletextColourMap.set", "entry 16 is redefined", () => map.set(FIRST_DEFINABLE, "#0f0"));
conformance.returns("teletext.colourMap.set.31", "TeletextColourMap.set", "entry 31, the last, is redefined", () => map.set(ENTRIES - 1, "#00f"));
conformance.returns("teletext.colourMap.set.0", "TeletextColourMap.set", "entry 0 is redefined (X/28/4; every call succeeds at every level, section 5)", () => map.set(0, "#123"));
conformance.returns("teletext.colourMap.set.15", "TeletextColourMap.set", "entry 15 is redefined", () => map.set(FIRST_DEFINABLE - 1, "#321"));
conformance.throws("teletext.colourMap.set.8", "TeletextColourMap.set", "entry 8 is refused", "RangeError", () => map.set(TRANSPARENT, "#000"));
let entry8 = "";
try {
  map.set(TRANSPARENT, "#000");
} catch (error) {
  entry8 = error instanceof Error ? error.message : String(error);
}
conformance.ok("teletext.colourMap.set.8.table", "TeletextColourMap.set", "the refusal names Table 30", entry8.includes("Table 30"), entry8);
conformance.throws("teletext.colourMap.set.32", "TeletextColourMap.set", "entry 32 is past the 32 entries", "RangeError", () => map.set(ENTRIES, "#000"));
conformance.throws("teletext.colourMap.set.negative", "TeletextColourMap.set", "entry -1 is refused", "RangeError", () => map.set(-1, "#000"));
conformance.throws("teletext.colourMap.set.rrggbb", "TeletextColourMap.set", "#rrggbb is refused", "TypeError", () => conformance.call(map, "set", FIRST_DEFINABLE, "#00ff00"));
conformance.finish();
