/*! nt { "api": 3, "renderer": "teletext" } */
// Teletext: Local Objects, their invocation and blocks to build them in (script-api.md section 5.4; EN 300 706 clause 13)
// Ticks: 60
const tt = nt.teletext;
const en = tt.enhancement;
/** The object number's bits, N8 to N0 (Table 28): 0 to 511. */
const OBJECT_NUMBERS = 2 ** tt.limits.objectNumberBits;
/** A G1 block mosaic's code from its six sixels (clause 15.6.1; Table 47); see page 402. */
const mosaic = (sixels: number): number => 0x20 | (sixels & 0x1f) | ((sixels & 0x20) << 1);
const used = (): number => en.cost().used;
/** A definition's triplets, read by their function's name. */
const tripletsOf = (definition: TeletextObjectDefinition): readonly { readonly function: string }[] => definition.triplets;
const letter = (code: number): TeletextPassiveObjectTriplet => ({ function: "g0Character", column: 0, code });

// defineObject (section 5.4): returns the triplets it spends; byObject counts the definition triplet as well.
let before = used();
const spent = conformance.returns("teletext.defineObject", "Teletext.defineObject", "defining a Passive Object of one triplet is taken", () => tt.defineObject("p1", { type: "passive", triplets: [letter(0x41)] }));
// What it spends is the object's own: its triplet and its Object Definition triplet, as byObject counts them (sections
// 5.3 and 5.4). The first Local Object also brings the page's Termination Markers (clause 13.1; one after the data,
// one ending the last object), which are the page's, counted as terminationMarker, not the object's.
const MARKERS_WITH_OBJECTS = 2;
conformance.equal("teletext.defineObject.spent", "Teletext.defineObject,TeletextTripletCost.used,TeletextTripletCost.byObject", "it returns the triplets it spent, as byObject counts them; used also gains the page's two Termination Markers", [spent, used() - before], [en.cost().byObject["p1"], (en.cost().byObject["p1"] ?? 0) + MARKERS_WITH_OBJECTS]);
conformance.equal("teletext.defineObject.by-object", "Teletext.defineObject,TeletextTripletCost.byObject", "byObject counts its triplet and its Object Definition triplet", en.cost().byObject["p1"], 2);
before = used();
tt.defineObject("p1", { type: "passive", triplets: [letter(0x41)] });
conformance.equal("teletext.defineObject.same", "Teletext.defineObject,TeletextTripletCost.used", "defined again with the same triplets it spends nothing more", used(), before);
tt.defineObject("p1", { type: "passive", triplets: [letter(0x41), { function: "g0Character", column: 1, code: 0x42 }] });
conformance.equal("teletext.defineObject.replace", "Teletext.defineObject,TeletextTripletCost.byObject", "defined with other triplets it replaces the definition", en.cost().byObject["p1"], 3);
conformance.throws("teletext.defineObject.passive-invokes", "Teletext.defineObject", "a Passive Object holding an invocation is refused (clause 13.5)", "RangeError", () => conformance.call(tt, "defineObject", "p-bad", { type: "passive", triplets: [{ function: "passiveObjectInvocation", object: { source: "local", id: "p1" } }] }));
conformance.returns("teletext.defineObject.adaptive", "Teletext.defineObject", "an Adaptive Object may invoke a Passive one", () => tt.defineObject("a1", { type: "adaptive", triplets: [{ function: "passiveObjectInvocation", object: { source: "local", id: "p1" } }] }));
conformance.returns("teletext.defineObject.active", "Teletext.defineObject", "an Active Object with a colour is taken", () => tt.defineObject("act", { type: "active", triplets: [{ function: "backgroundColour", column: 0, colour: "blue" }] }));
conformance.returns("teletext.defineObject.usage", "Teletext.defineObject", "usage 3.5 is taken", () => tt.defineObject("u35", { type: "passive", usage: "3.5", triplets: [letter(0x43)] }));
conformance.throws("teletext.defineObject.usage-unknown", "Teletext.defineObject", "a usage not of the three is a TypeError", "TypeError", () => conformance.call(tt, "defineObject", "u-bad", { type: "passive", usage: "1.5", triplets: [letter(0x43)] }));
conformance.throws("teletext.defineObject.type-unknown", "Teletext.defineObject", "a type not of the three is a TypeError", "TypeError", () => conformance.call(tt, "defineObject", "t-bad", { type: "global", triplets: [letter(0x43)] }));

// Invocation (section 5.4): by a triplet in the local enhancement data, local, public or global.
conformance.returns("teletext.invoke.active", "TeletextEnhancement.program", "an Active Object is invoked from the local enhancement data", () => en.program([{ function: "setActivePosition", row: 3, column: 2 }, { function: "activeObjectInvocation", object: { source: "local", id: "act" } }]), (count) => count === 2);
conformance.returns("teletext.invoke.side-panel", "TeletextEnhancement.program", "an Origin Modifier to column 70 then an invocation of a two-column object reaches a side panel (section 5.5)", () => en.program([{ function: "setActivePosition", row: 4, column: 0 }, { function: "originModifier", rowOffset: 0, columnOffset: 70 }, { function: "passiveObjectInvocation", object: { source: "local", id: "p1" } }]), (count) => count === 3);
conformance.throws("teletext.invoke.side-panel-past", "TeletextEnhancement.program", "a column offset of 72 is past Table 28's 0 to 71", "RangeError", () => en.program([{ function: "setActivePosition", row: 4, column: 0 }, { function: "originModifier", rowOffset: 0, columnOffset: 72 }, { function: "passiveObjectInvocation", object: { source: "local", id: "p1" } }]));
conformance.returns("teletext.invoke.public", "TeletextEnhancement.program", "a public object number 511 is taken", () => en.program([{ function: "setActivePosition", row: 5, column: 0 }, { function: "passiveObjectInvocation", object: { source: "public", objectNumber: OBJECT_NUMBERS - 1 } }]));
conformance.throws("teletext.invoke.object-512", "TeletextEnhancement.program", "object number 512 is past the nine bits", "RangeError", () => en.program([{ function: "setActivePosition", row: 5, column: 0 }, { function: "passiveObjectInvocation", object: { source: "global", objectNumber: OBJECT_NUMBERS } }]));

// removeObject (section 5.4): frees the triplets; an invocation of it is then refused; an id that names nothing is a TypeError.
tt.defineObject("p2", { type: "passive", triplets: [letter(0x44)] });
before = used();
tt.removeObject("p2");
conformance.equal("teletext.removeObject", "Teletext.removeObject,TeletextTripletCost.used", "removing frees its two triplets", before - used(), 2);
conformance.equal("teletext.removeObject.by-object", "Teletext.removeObject,TeletextTripletCost.byObject", "byObject no longer names it", en.cost().byObject["p2"], undefined);
conformance.throws("teletext.removeObject.invoke", "Teletext.removeObject,TeletextEnhancement.program", "an invocation of a removed object is refused", "RangeError", () => en.program([{ function: "setActivePosition", row: 6, column: 0 }, { function: "passiveObjectInvocation", object: { source: "local", id: "p2" } }]));
conformance.throws("teletext.removeObject.unknown", "Teletext.removeObject", "removing an id that names nothing is a TypeError (section 3.8)", "TypeError", () => tt.removeObject("never-defined"));

// block (section 5.4): 1 to 40 columns by 1 to 23 rows.
conformance.returns("teletext.block.least", "Teletext.block", "a block of 1 by 1 is taken", () => tt.block(1, 1));
conformance.returns("teletext.block.greatest", "Teletext.block", "a block of 40 by 23 is taken", () => tt.block(tt.limits.columns, tt.limits.lastRow));
conformance.throws("teletext.block.columns-0", "Teletext.block", "0 columns are refused", "RangeError", () => tt.block(0, 1));
conformance.throws("teletext.block.columns-41", "Teletext.block", "41 columns are refused", "RangeError", () => tt.block(tt.limits.columns + 1, 1));
conformance.throws("teletext.block.rows-0", "Teletext.block", "0 rows are refused", "RangeError", () => tt.block(1, 0));
conformance.throws("teletext.block.rows-24", "Teletext.block", "24 rows are refused", "RangeError", () => tt.block(1, tt.limits.lastRow + 1));
conformance.throws("teletext.block.wrong-type", "Teletext.block", "a string for the columns is a TypeError", "TypeError", () => conformance.call(tt, "block", "3", 1));

const block = tt.block(3, 2);
conformance.ok("teletext.block.cell", "TeletextBlock.cell", "cell returns the block, to chain", block.cell(0, 0, { char: "A", foreground: "red" }) === block);
conformance.throws("teletext.block.cell.row-out", "TeletextBlock.cell", "a cell on row 2 of a two-row block is refused", "RangeError", () => block.cell(2, 0, { char: "B" }));
conformance.throws("teletext.block.cell.column-out", "TeletextBlock.cell", "a cell in column 3 of a three-column block is refused", "RangeError", () => block.cell(0, 3, { char: "B" }));
conformance.throws("teletext.block.cell.sixels-64", "TeletextBlock.cell", "a mosaic is six bits: 64 is refused", "RangeError", () => block.cell(1, 1, { sixels: 64 }));
const single = tt.block(3, 1);
single.cell(0, 1, { char: "X" });
const characters = tripletsOf(single.definition()).filter((one) => one.function === "g0Character" || one.function === "blockMosaicCharacterFromG1Set");
conformance.equal("teletext.block.unset", "TeletextBlock.cell,TeletextBlock.definition", "a cell never set is not written: one cell set gives one character triplet", characters, [{ function: "g0Character", column: 1, code: "X".charCodeAt(0) }]);

const sixels = tt.block(1, 1);
conformance.ok("teletext.block.sixels", "TeletextBlock.sixels", "sixels returns the block", sixels.sixels(["11", "00", "01"]) === sixels);
const sixelsDefinition = sixels.definition();
conformance.equal("teletext.block.definition.passive", "TeletextBlock.definition", "a definition is Passive by default", sixelsDefinition.type, "passive");
conformance.equal(
  "teletext.block.sixels.code",
  "TeletextBlock.sixels,TeletextBlock.definition",
  "lines 11, 00, 01 are sixels 0, 1 and 5, as Block Mosaic Character from the G1 Set",
  tripletsOf(sixelsDefinition).filter((one) => one.function === "blockMosaicCharacterFromG1Set"),
  [{ function: "blockMosaicCharacterFromG1Set", column: 0, code: mosaic(0b100011) }],
);
conformance.throws("teletext.block.sixels.character", "TeletextBlock.sixels", "a line of characters other than 0 and 1 is a TypeError", "TypeError", () => tt.block(1, 1).sixels(["12", "00", "00"]));

const text = tt.block(4, 1);
conformance.ok("teletext.block.text", "TeletextBlock.text", "text returns the block", text.text(0, 1, "AB", { foreground: "yellow" }) === text);
const textDefinition = text.definition("adaptive");
conformance.equal("teletext.block.definition.adaptive", "TeletextBlock.definition", "definition(\"adaptive\") is an Adaptive Object", textDefinition.type, "adaptive");
conformance.equal(
  "teletext.block.text.characters",
  "TeletextBlock.text,TeletextBlock.definition",
  "the text is G0 Character triplets from its column",
  tripletsOf(textDefinition).filter((one) => one.function === "g0Character"),
  [
    { function: "g0Character", column: 1, code: 0x41 },
    { function: "g0Character", column: 2, code: 0x42 },
  ],
);
// Set Active Position is written for a row below the origin: row 0 is the origin's own row, where the Active Position
// starts (clause 13.7), and Table 28's row addresses name rows 1 to 23 only, so a one-row block needs none.
const twoRows = tt.block(2, 2).cell(1, 1, { char: "C" }).definition();
conformance.equal("teletext.block.definition.position", "TeletextBlock.definition", "the definition writes Set Active Position for a cell on the block's row 1", tripletsOf(twoRows).filter((one) => one.function === "setActivePosition"), [{ function: "setActivePosition", row: 1, column: 1 }]);
conformance.throws("teletext.block.definition.type", "TeletextBlock.definition", "a definition type not passive or adaptive is a TypeError", "TypeError", () => conformance.call(tt.block(1, 1), "definition", "active"));
conformance.returns("teletext.block.define", "TeletextBlock.definition,Teletext.defineObject", "a block's definition defines a Local Object", () => tt.defineObject("from-block", textDefinition), (count) => count > 0);
conformance.finish();
