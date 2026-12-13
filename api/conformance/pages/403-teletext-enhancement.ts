/*! nt { "api": 3, "renderer": "teletext" } */
// Teletext: the local enhancement data, its triplet program, the convenience encoders and the triplet-cost report (script-api.md sections 5.2 and 5.3)
// Ticks: 60
const tt = nt.teletext;
const en = tt.enhancement;
const LOCAL_TRIPLETS = tt.limits.localEnhancementTriplets;
/** Triplets a packet X/26 carries (clause 12.3.1). */
const TRIPLETS_PER_PACKET = 13;
const used = (): number => en.cost().used;
const sum = (counts: Readonly<Record<string, number>>): number => Object.values(counts).reduce((total, count) => total + count, 0);

// A Local Object defined first, to show that clear() keeps it (section 5.3).
tt.defineObject("kept", { type: "passive", triplets: [{ function: "g0Character", column: 0, code: 0x41 }] });

// program (section 5.2) returns the triplets it used.
conformance.returns("teletext.enhancement.program", "TeletextEnhancement.program", "program appends one triplet and returns 1", () => en.program([{ function: "fullScreenColour", colour: "blue" }]), (count) => count === 1);
const report = en.cost();
// Section 5.3, the triplet-cost report.
conformance.equal("teletext.cost.limit", "TeletextEnhancement.cost,TeletextTripletCost.limit", "limit is LOCAL_TRIPLETS, 208", report.limit, LOCAL_TRIPLETS);
conformance.equal("teletext.cost.packets", "TeletextTripletCost.packets,TeletextTripletCost.used", "packets is the packets X/26 the triplets fill, 13 a packet", report.packets, Math.ceil(report.used / TRIPLETS_PER_PACKET));
conformance.equal("teletext.cost.by-function", "TeletextTripletCost.byFunction", "byFunction counts the Full Screen Colour triplet by its Table 27 name", report.byFunction["fullScreenColour"], 1);
// Two Termination Markers while a Local Object is defined and the 208 leave room: the one after the local enhancement
// data, before the first Object Definition triplet (clause 13.1), and the one that ends the last object ("Local Object
// definitions. End of last object on this page", clause 12.3.3, mode 11111). Section 5.3 counts "the Termination
// Markers" in byFunction.
const MARKERS_WITH_OBJECTS = 2;
conformance.equal("teletext.cost.marker", "TeletextTripletCost.byFunction", "the Termination Markers before the Local Objects and after the last are counted as terminationMarker", report.byFunction["terminationMarker"], MARKERS_WITH_OBJECTS);
conformance.equal("teletext.cost.by-object", "TeletextTripletCost.byObject", "byObject counts a Local Object's triplets with its Object Definition triplet", report.byObject["kept"], 2);
conformance.equal("teletext.cost.used", "TeletextTripletCost.used,TeletextTripletCost.byFunction", "used counts every triplet byFunction counts", report.used, sum(report.byFunction));

// The convenience encoders (section 5.3) return the triplets they wrote, and the report counts them.
let before = used();
const rowColour = en.fullRowColour(5, "red", { toBottom: true });
conformance.equal("teletext.fullRowColour", "TeletextEnhancement.fullRowColour", "Full Row Colour is one triplet", rowColour.map((one) => one.function), ["fullRowColour"]);
conformance.equal("teletext.fullRowColour.cost", "TeletextEnhancement.fullRowColour,TeletextTripletCost.used", "it costs the one triplet", used() - before, 1);
before = used();
const screenColour = en.fullScreenColour(16);
conformance.equal("teletext.fullScreenColour", "TeletextEnhancement.fullScreenColour", "Full Screen Colour is one triplet", screenColour.map((one) => one.function), ["fullScreenColour"]);
conformance.equal("teletext.fullScreenColour.cost", "TeletextEnhancement.fullScreenColour,TeletextTripletCost.used", "it costs the one triplet", used() - before, 1);
before = used();
const run = en.put(3, 2, "A", { foreground: "red" });
conformance.equal("teletext.enhancement.put.first", "TeletextEnhancement.put", "put begins with Set Active Position at its row and column", run[0], { function: "setActivePosition", row: 3, column: 2 });
conformance.ok("teletext.enhancement.put.colour", "TeletextEnhancement.put", "put writes a Foreground Colour triplet for the style", run.some((one) => one.function === "foregroundColour"), run);
conformance.equal("teletext.enhancement.put.cost", "TeletextEnhancement.put,TeletextTripletCost.used", "the report counts every triplet put returned", used() - before, run.length);
en.put(4, 2, "é", { fallback: "e" });
conformance.equal("teletext.enhancement.put.fallback", "TeletextEnhancement.put,TeletextPagePlane.at", "fallback writes the Level 1 character in the same cell (Table 25)", tt.page.at(4, 2), "e".charCodeAt(0));
before = used();
const filled = en.fill(6, 0, 2, 10, { background: "blue" });
conformance.equal(
  "teletext.enhancement.fill.rows",
  "TeletextEnhancement.fill",
  "fill writes Set Active Position for each row at its first column",
  filled.filter((one) => one.function === "setActivePosition"),
  [
    { function: "setActivePosition", row: 6, column: 0 },
    { function: "setActivePosition", row: 7, column: 0 },
  ],
);
conformance.equal("teletext.enhancement.fill.cost", "TeletextEnhancement.fill,TeletextTripletCost.used", "the report counts every triplet fill returned", used() - before, filled.length);

// What a program may not do (section 5.2): each refused whole, nothing appended.
before = used();
conformance.throws("teletext.enhancement.origin-alone", "TeletextEnhancement.program", "an Origin Modifier not followed at once by an invocation is refused", "RangeError", () => en.program([{ function: "setActivePosition", row: 2, column: 0 }, { function: "originModifier", rowOffset: 0, columnOffset: 40 }]));
conformance.throws("teletext.enhancement.undefined-object", "TeletextEnhancement.program", "a local invocation of an id never defined is refused", "RangeError", () => en.program([{ function: "setActivePosition", row: 2, column: 0 }, { function: "activeObjectInvocation", object: { source: "local", id: "never-defined" } }]));
conformance.throws("teletext.enhancement.font-style", "TeletextEnhancement.program", "Font Style has no form (section 5.12): a triplet of no form is a TypeError", "TypeError", () => conformance.call(en, "program", [{ function: "fontStyle", column: 0 }]));
conformance.throws("teletext.enhancement.row-24", "TeletextEnhancement.program", "Set Active Position on row 24 is past rows 1 to 23", "RangeError", () => en.program([{ function: "setActivePosition", row: 24, column: 0 }]));
conformance.throws("teletext.enhancement.column-40", "TeletextEnhancement.program", "a column triplet's column is 0 to 39", "RangeError", () => en.program([{ function: "foregroundColour", column: 40, colour: 1 }]));
conformance.throws("teletext.enhancement.colour-32", "TeletextEnhancement.program", "a colour is a Colour Map entry, 0 to 31", "RangeError", () => en.program([{ function: "foregroundColour", column: 0, colour: 32 }]));
conformance.throws("teletext.enhancement.wrong-type", "TeletextEnhancement.program", "a string for the program is a TypeError", "TypeError", () => conformance.call(en, "program", "triplets"));
conformance.throws("teletext.enhancement.put.row-24", "TeletextEnhancement.put", "put on row 24 is refused", "RangeError", () => en.put(24, 0, "A"));
conformance.equal("teletext.enhancement.refused.unchanged", "TeletextEnhancement.program,TeletextTripletCost.used", "the refused programs appended nothing", used(), before);

// LOCAL_TRIPLETS (section 5.3): the page reaches 208 exactly, its closing marker gives way, and then one more is
// refused and changes nothing.
const room = LOCAL_TRIPLETS - used();
const colours = (count: number): TeletextTriplet[] => Array.from({ length: count }, (_, index): TeletextTriplet => ({ function: "foregroundColour", column: index % 40, colour: 1 }));
conformance.returns("teletext.enhancement.local-triplets.bound", "TeletextEnhancement.program", "a program that takes the page to LOCAL_TRIPLETS is taken", () => en.program(colours(room)), (count) => count === room);
conformance.equal("teletext.enhancement.local-triplets.used", "TeletextEnhancement.cost,TeletextTripletCost.used", "used is then LOCAL_TRIPLETS", used(), LOCAL_TRIPLETS);
// The marker that ends the last Local Object is written only where the 208 leave room for it, as section 5.4's 206
// triplets of a Local Object's own assume (208 less the first marker and the definition triplet, no closing marker).
// So one more triplet takes its place and used stays at the bound (section 5.3: only a call that would take used past
// 208 is refused).
conformance.returns("teletext.enhancement.local-triplets.closing-marker", "TeletextEnhancement.program,TeletextTripletCost.used,TeletextTripletCost.byFunction", "one triplet more takes the closing Termination Marker's place: used stays LOCAL_TRIPLETS, one marker left", () => en.program(colours(1)), (count) => count === 1 && used() === LOCAL_TRIPLETS && en.cost().byFunction["terminationMarker"] === 1);
conformance.throws("teletext.enhancement.local-triplets.past", "TeletextEnhancement.program", "one triplet more is refused", "RangeError", () => en.program(colours(1)), "LOCAL_TRIPLETS");
conformance.throws("teletext.enhancement.local-triplets.encoder", "TeletextEnhancement.fullScreenColour", "an encoder that would pass the bound is refused too", "RangeError", () => en.fullScreenColour(1), "LOCAL_TRIPLETS");
conformance.equal("teletext.enhancement.local-triplets.unchanged", "TeletextTripletCost.used", "the refusals changed nothing", used(), LOCAL_TRIPLETS);

// clear (section 5.3): the data goes, the Local Object definitions stay.
en.clear();
const cleared = en.cost();
conformance.equal("teletext.enhancement.clear", "TeletextEnhancement.clear,TeletextTripletCost.byFunction", "clear empties the data: no colour triplet is left", [cleared.byFunction["foregroundColour"] ?? 0, cleared.byFunction["fullScreenColour"] ?? 0], [0, 0]);
conformance.equal("teletext.enhancement.clear.objects", "TeletextEnhancement.clear,TeletextTripletCost.byObject", "the Local Object's definition stays", cleared.byObject["kept"], 2);
conformance.finish();
