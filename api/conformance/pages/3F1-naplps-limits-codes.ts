/*! nt { "api": 3, "renderer": "naplps" } */
// NAPLPS limits card at and one past the counted definitions: macro nesting, the 96 macro codes and the 96 DRCS codes (script-api.md sections 7.5, 7.6 and 10.6; DEC-8112 item 3)
// Ticks: 30
const n = nt.naplps;
// Every figure is the limits card's (api/limits/nt-naplps.limits.json) and section 10.6's, never read from
// nt.naplps.limits, which lacks several entries (TODO-8070).
/** maxMacroDepth: macros expanding inside one another at once (section 7.6; section 10.6, MAX_MACRO_DEPTH). */
const MAX_MACRO_DEPTH = 16;
/**
 * macroCodes and drcsCodes: the 96 codes 2/0 to 7/15 of the macro set and of the DRCS G-set (section 10.6,
 * DEFINABLE_CODES; X3.110 clauses 5.5 and 5.6): six columns of sixteen codes.
 */
const DEFINABLE_CODES = 96;
const CODE_COLUMNS = 6;
const CODES_A_COLUMN = 16;
if (DEFINABLE_CODES !== CODE_COLUMNS * CODES_A_COLUMN) throw new Error("DEFINABLE_CODES is not the codes 2/0 to 7/15");
const MACRO_CODES = DEFINABLE_CODES;
const DRCS_CODES = DEFINABLE_CODES;
const U = 1 / 256;
const BODY: NaplpsInstruction[] = [{ op: "pointSet", to: [0, 0] }, { op: "line", to: [[2 * U, 2 * U]], relative: true }];
const failure = (error: unknown): string => `${(error as Error).name}: ${(error as Error).message}`;
/** Runs `define` for each index from `first` to `count` - 1; the first refused, with its error, if one was. */
const defineEach = (first: number, count: number, define: (index: number) => void): { index: number; error: string } | undefined => {
  for (let index = first; index < count; index += 1) {
    try {
      define(index);
    } catch (error) {
      return { index, error: failure(error) };
    }
  }
  return undefined;
};
const used = (name: string): number | undefined => nt.budget().renderer[name]?.used;

// maxMacroDepth (section 7.6): macro d0 draws; each dK calls d(K-1), so a call of dK from the stream nests K + 1 deep.
// d0 to d15 nest 1 to 16 deep and are taken; d16 would nest 17 deep and is a RangeError naming MAX_MACRO_DEPTH where
// it is defined, which defines nothing.
const nested = (depth: number): string => `depth-${depth}`;
const chain = defineEach(0, MAX_MACRO_DEPTH, (index) => n.defineMacro(nested(index), index === 0 ? BODY : [{ op: "macro", id: nested(index - 1) }]));
conformance.ok("naplps.limit.maxMacroDepth.at-limit", "NaplpsLimits.maxMacroDepth,Naplps.defineMacro,Naplps.paint", "macros nesting 1 to MAX_MACRO_DEPTH deep are defined, and a call of the deepest from the stream is taken",
  chain === undefined && (() => { try { n.paint([{ op: "macro", id: nested(MAX_MACRO_DEPTH - 1) }]); return true; } catch { return false; } })(), chain);
conformance.throws("naplps.limit.maxMacroDepth.past-limit", "NaplpsLimits.maxMacroDepth,Naplps.defineMacro", "a macro whose call would nest MAX_MACRO_DEPTH + 1 deep is a RangeError naming MAX_MACRO_DEPTH", "RangeError",
  () => n.defineMacro(nested(MAX_MACRO_DEPTH), [{ op: "macro", id: nested(MAX_MACRO_DEPTH - 1) }]), "MAX_MACRO_DEPTH");
conformance.throws("naplps.limit.maxMacroDepth.refused-kept", "Naplps.paint", "the refused macro was not defined: a call of it is a TypeError", "TypeError",
  () => n.paint([{ op: "macro", id: nested(MAX_MACRO_DEPTH) }]));

// macroCodes (section 7.6): the chain holds MAX_MACRO_DEPTH codes; the rest of the 96 are filled, and a 97th macro is
// a RangeError naming DEFINABLE_CODES, which takes no code.
const filler = (index: number): string => `code-${index}`;
const codes = defineEach(MAX_MACRO_DEPTH, MACRO_CODES, (index) => n.defineMacro(filler(index), BODY));
conformance.ok("naplps.limit.macroCodes.at-limit", "NaplpsLimits.macroCodes,Naplps.defineMacro,Budget.renderer,BudgetEntry.used", "96 macros are defined, one a code, and the budget counts 96 codes used",
  codes === undefined && used("definableCodes") === MACRO_CODES, { refused: codes, used: used("definableCodes") });
conformance.throws("naplps.limit.macroCodes.past-limit", "NaplpsLimits.macroCodes,Naplps.defineMacro", "a 97th macro is a RangeError naming DEFINABLE_CODES", "RangeError",
  () => n.defineMacro("code-past", BODY), "DEFINABLE_CODES");
conformance.ok("naplps.limit.macroCodes.refused-kept", "Naplps.paint,Budget.renderer,BudgetEntry.used", "after the refusal 96 codes are still used, the last macro is called, and the refused one is a TypeError to call",
  (() => {
    try {
      n.paint([{ op: "macro", id: filler(MACRO_CODES - 1) }]);
    } catch {
      return false;
    }
    try {
      n.paint([{ op: "macro", id: "code-past" }]);
      return false;
    } catch (error) {
      return (error as Error).name === "TypeError" && used("definableCodes") === MACRO_CODES;
    }
  })(), used("definableCodes"));

// drcsCodes (sections 7.5 and 7.6, defineCharacter; DEC-7800 version 2 keeps DEF DRCS in NAPLPS): 96 characters are
// defined and drawn; a 97th is a RangeError naming DEFINABLE_CODES, and it is not defined.
const character = (index: number): string => `character-${index}`;
const characters = defineEach(0, DRCS_CODES, (index) => n.defineCharacter(character(index), BODY));
conformance.ok("naplps.limit.drcsCodes.at-limit", "NaplpsLimits.drcsCodes,Naplps.defineCharacter,Naplps.paint,Budget.renderer,BudgetEntry.used", "96 DRCS characters are defined and the first and last drawn, and the budget counts 96 codes used",
  characters === undefined && used("drcsCodes") === DRCS_CODES && (() => { try { n.paint([{ op: "drcs", characters: [character(0), character(DRCS_CODES - 1)] }]); return true; } catch { return false; } })(),
  { refused: characters, used: used("drcsCodes") });
conformance.throws("naplps.limit.drcsCodes.past-limit", "NaplpsLimits.drcsCodes,Naplps.defineCharacter", "a 97th DRCS character is a RangeError naming DEFINABLE_CODES", "RangeError",
  () => n.defineCharacter("character-past", BODY), "DEFINABLE_CODES");
conformance.throws("naplps.limit.drcsCodes.refused-kept", "Naplps.paint", "the refused character was not defined: drawing it is a TypeError", "TypeError",
  () => n.paint([{ op: "drcs", characters: ["character-past"] }]));
conformance.finish();
