/*! nt { "api": 3, "renderer": "naplps" } */
// NAPLPS: the 96 macro codes and the 96 DRCS codes (script-api.md sections 7.5, 7.6 and 10.6, DEFINABLE_CODES)
// Ticks: 60
const n = nt.naplps;
/** Section 10.6: DEFINABLE_CODES, 96 (X3.110 clauses 5.5 and 5.6). */
const DEFINABLE_CODES = 96;
const U = 1 / 256;
const BODY: NaplpsInstruction[] = [{ op: "pointSet", to: [0, 0] }, { op: "line", to: [[2 * U, 2 * U]], relative: true }];

/** Defines `count` things with `define`, and returns the index of the first refused with its error, if one was. */
const defineMany = (count: number, define: (index: number) => void): { index: number; error: string } | undefined => {
  for (let index = 0; index < count; index += 1) {
    try {
      define(index);
    } catch (error) {
      return { index, error: `${(error as Error).name}: ${(error as Error).message}` };
    }
  }
  return undefined;
};

// Section 7.6 and 10.6: the host names macros from the 96 codes of the macro set.
const macros = defineMany(DEFINABLE_CODES, (index) => n.defineMacro(`macro-${index}`, BODY));
conformance.equal("naplps.codes.macros-all", "Naplps.defineMacro", "96 macros are taken, one a code", macros, undefined);
conformance.throws("naplps.codes.macros-past", "Naplps.defineMacro", "a 97th macro is a RangeError naming DEFINABLE_CODES", "RangeError", () => n.defineMacro("macro-past", BODY), "DEFINABLE_CODES");
conformance.returns("naplps.codes.macros-redefine", "Naplps.defineMacro", "redefining a macro that has a code is still taken", () => n.defineMacro("macro-0", [{ op: "pointSet", to: [0, 0] }]));

// Section 7.5: DRCS characters by the ids defineCharacter gave them, from the 96 codes of the DRCS G-set.
const characters = defineMany(DEFINABLE_CODES, (index) => n.defineCharacter(`character-${index}`, BODY));
conformance.equal("naplps.codes.characters-all", "Naplps.defineCharacter", "96 DRCS characters are taken, one a code", characters, undefined);
conformance.throws("naplps.codes.characters-past", "Naplps.defineCharacter", "a 97th DRCS character is a RangeError naming DEFINABLE_CODES", "RangeError", () => n.defineCharacter("character-past", BODY), "DEFINABLE_CODES");
conformance.returns("naplps.codes.drcs-draw", "Naplps.paint", "drawing defined DRCS characters is taken", () => n.paint([{ op: "drcs", characters: ["character-0", "character-95"] }]));
conformance.throws("naplps.codes.drcs-undefined", "Naplps.paint", "drawing a DRCS character never defined is a TypeError", "TypeError", () => n.paint([{ op: "drcs", characters: ["no-such-character"] }]));
// Section 7.6: an empty definition frees the character, which then shows as SPACE.
conformance.returns("naplps.codes.character-free", "Naplps.defineCharacter", "an empty DRCS definition is taken", () => n.defineCharacter("character-1", []));
conformance.throws("naplps.codes.character-type", "Naplps.defineCharacter", "a DRCS definition that is not a list is a TypeError", "TypeError", () => conformance.call(n, "defineCharacter", "bad", 7));
conformance.finish();
