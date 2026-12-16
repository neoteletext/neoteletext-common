/*! nt { "api": 3, "renderer": "regis" } */
// ReGIS: the regis template, the base's S command and the raw escape's rules (script-api.md sections 6.2, 6.5, 6.12)
// Ticks: 60
const g = nt.regis;
/** Bounds of section 10.6, by name: each quoted string, and the extents and pixel-vector digits of one fragment. */
const MAX_STRING_BYTES = 1024;
const MAX_POINTS = 4096;
/** Section 6.6: an absolute coordinate is 0 to MAX_COORDINATE (section 10.6). */
const MAX_COORDINATE = 32767;

// ---------------------------------------------------------------- the template (section 6.5; DEC-7818)

const TEMPLATE = "global.regis,RegisText.regisText";
conformance.equal("regis.template.plain", TEMPLATE, "the template's text is the ReGIS as written", regis`P[480,270]W(I(Y))`.regisText, "P[480,270]W(I(Y))");
conformance.equal("regis.template.number", TEMPLATE, "a whole number is written in decimal", regis`P[${480},${270}]`.regisText, "P[480,270]");
conformance.equal("regis.template.zero", TEMPLATE, "zero is written 0", regis`P[${0},${0}]`.regisText, "P[0,0]");
conformance.throws("regis.template.fraction", "global.regis", "a fraction is a RangeError: ReGIS takes whole numbers (VT 1.3.3)", "RangeError", () => regis`P[${1.5},0]`);
conformance.equal("regis.template.string", TEMPLATE, "a string is quoted, a quote inside it doubled (VT 1.3.2.3)", regis`T${"it's"}`.regisText, "T'it''s'");
conformance.equal("regis.template.empty-string", TEMPLATE, "an empty string is an empty quoted string", regis`T${""}`.regisText, "T''");
conformance.throws("regis.template.non-ascii", "global.regis", "a string beyond printable ASCII is refused (section 6.12 rule 2)", "TypeError", () => regis`T${"café"}`);
conformance.throws("regis.template.control", "global.regis", "a string holding a control character is refused (section 6.12 rule 2)", "TypeError", () => regis`T${"a\u0007b"}`);
conformance.equal("regis.template.extent", TEMPLATE, "an extent is written [x,y]", regis`P${[10, 20] as const}`.regisText, "P[10,20]");
conformance.equal("regis.template.extent-relative", TEMPLATE, "relative parts are written as given (VT 4.1.2)", regis`P${["+5", "-5"] as const}`.regisText, "P[+5,-5]");
conformance.equal("regis.template.extent-null-x", TEMPLATE, "[null, 200] is ReGIS's [,200] (section 6.6; VT 4.1.3)", regis`P${[null, 200] as const}`.regisText, "P[,200]");
conformance.equal("regis.template.extent-empty", TEMPLATE, "[null, null] is ReGIS's [] (section 6.6)", regis`V${[null, null] as const}`.regisText, "V[]");
conformance.equal("regis.template.extents", TEMPLATE, "an array of extents is each in turn", regis`V${[[1, 2], [3, 4]] as const}`.regisText, "V[1,2][3,4]");
conformance.equal("regis.template.text", TEMPLATE, "ReGIS text is written as its text", regis`${regis`P[1,1]`}V[]`.regisText, "P[1,1]V[]");
conformance.equal("regis.template.texts", TEMPLATE, "an array of ReGIS text is each in turn", regis`${[regis`P[1,1]`, regis`V[2,2]`]}`.regisText, "P[1,1]V[2,2]");
conformance.throws("regis.template.negative", "global.regis", "a negative absolute coordinate is a RangeError (section 6.6, VT 2.1.2)", "RangeError", () => regis`P${[-1, 0] as const}`);
conformance.equal("regis.template.max-coordinate", TEMPLATE, "MAX_COORDINATE is written as given", regis`P${[MAX_COORDINATE, 0] as const}`.regisText, `P[${MAX_COORDINATE},0]`);

// ---------------------------------------------------------------- the base, S (section 6.2)

const SCREEN = "Regis.screen";
conformance.returns("regis.screen.text", SCREEN, "S(I0)S(E) on the base, as ReGIS text", () => g.screen(regis`S(I0)S(E)`));
conformance.returns("regis.screen.typed", SCREEN, "the typed screen command with background intensity and erase", () => g.screen([{ screen: [{ backgroundIntensity: 0 }, { erase: true }] }]));
conformance.returns("regis.screen.addressing", SCREEN, "S(A) with reversed y (VT 2.1.2)", () => g.screen([{ screen: [{ addressing: [[0, 900], [1599, 0]] }] }]));
conformance.returns("regis.screen.addressing-back", SCREEN, "S(A) back to the default addressing", () => g.screen([{ screen: [{ addressing: [[0, 0], [959, 539]] }] }]));
conformance.returns("regis.screen.scroll", SCREEN, "scroll by an extent (VT 2.2)", () => g.screen([{ screen: [{ scroll: ["+8", null] }] }]));
conformance.returns("regis.screen.raw-s", SCREEN, "raw S(E) on the base (section 6.12 rule 3)", () => g.screen([{ raw: "S(E)" }]));
conformance.returns("regis.screen.draw", SCREEN, "drawing commands on the base", () => g.screen([{ write: { foregroundIntensity: 3 } }, { position: [[10, 10]] }, { vector: [[50, 10]] }]));
conformance.throws("regis.screen.raw-other-s", SCREEN, "S with an option the base does not offer (S(T), section 6.14) is refused", "TypeError", () => g.screen([{ raw: "S(T10)" }]));
conformance.throws("regis.screen.load", SCREEN, "L is refused everywhere (section 6.12 rule 3; DEC-7800)", "TypeError", () => g.screen(regis`L(A1)`));
conformance.throws("regis.screen.report", SCREEN, "R is refused (section 6.12 rule 3)", "TypeError", () => g.screen([{ raw: "R(P)" }]));
conformance.throws("regis.screen.wrong-type", SCREEN, "a number is not screen contents", "TypeError", () => conformance.call(g, "screen", 5));

// ---------------------------------------------------------------- the raw escape (section 6.12)

let made = 0;
/** Makes a drawing with these contents, given as data so that the host's own checks are what is tested. */
const draw = (contents: unknown): unknown => conformance.call(g, "drawing", `raw-${made++}`, { contents });
const DRAWING = "Regis.drawing";
conformance.returns("regis.raw.plain", DRAWING, "a raw fragment of W, P and V in a drawing", () => draw([{ raw: "W(I3)P[10,10]V[20,20]" }]));
conformance.throws("regis.raw.control", DRAWING, "a control character is refused (rule 2)", "TypeError", () => draw([{ raw: "P[10,10]\u0007" }]));
conformance.throws("regis.raw.eight-bit", DRAWING, "an eight-bit character is refused (rule 2)", "TypeError", () => draw([{ raw: "T'é'" }]));
conformance.throws("regis.raw.s-in-drawing", DRAWING, "S in a drawing is refused (rule 3)", "TypeError", () => draw([{ raw: "S(E)" }]));
conformance.throws("regis.raw.s-template-in-drawing", DRAWING, "S in ReGIS text in a drawing is refused (section 6.5, rule 3)", "TypeError", () => draw(regis`S(E)`));
conformance.throws("regis.raw.load", DRAWING, "L is refused (rule 3; DEC-7800)", "TypeError", () => draw([{ raw: "L(A1)" }]));
conformance.throws("regis.raw.report", DRAWING, "R is refused (rule 3)", "TypeError", () => draw([{ raw: "R(P)" }]));
conformance.throws("regis.raw.d", DRAWING, "D is refused in contents (rule 3)", "TypeError", () => draw([{ raw: "D(Z)" }]));
conformance.throws("regis.raw.unknown-letter", DRAWING, "a letter that is no command here is refused (rule 3)", "TypeError", () => draw([{ raw: "Q" }]));
conformance.throws("regis.raw.define-macrograph", DRAWING, "a macrograph definition is refused (rule 4)", "TypeError", () => draw([{ raw: "@:AP[1,1]@;" }]));
conformance.throws("regis.raw.clear-macrographs", DRAWING, "@. is refused (rule 4)", "TypeError", () => draw([{ raw: "@." }]));
conformance.throws("regis.raw.undefined-call", DRAWING, "a call of a letter the context did not define is refused (rule 4)", "TypeError", () => draw([{ raw: "@Z" }]));
conformance.throws("regis.raw.alphabet", DRAWING, "selecting an alphabet is refused (rule 5)", "TypeError", () => draw([{ raw: "T(A1)'x'" }]));
conformance.throws("regis.raw.open-extent", DRAWING, "a fragment ending inside an extent is refused (rule 6)", "TypeError", () => draw([{ raw: "P[10" }]));
conformance.throws("regis.raw.open-string", DRAWING, "a fragment ending inside a string is refused (rule 6)", "TypeError", () => draw([{ raw: "T'abc" }]));
conformance.throws("regis.raw.open-parenthesis", DRAWING, "a fragment ending inside a parenthesis is refused (rule 6)", "TypeError", () => draw([{ raw: "W(I3" }]));
conformance.throws("regis.raw.in-fill", DRAWING, "raw inside a typed fill is refused (rule 1)", "TypeError", () => draw([{ fill: [{ raw: "V[10,10]" }] }]));
const extents = (count: number): string => `P${"[+1]".repeat(count)}`;
conformance.returns("regis.raw.max-points", DRAWING, "MAX_POINTS extents in one fragment (rule 7)", () => draw([{ raw: extents(MAX_POINTS) }]));
conformance.throws("regis.raw.max-points-past", DRAWING, "one extent past MAX_POINTS is a RangeError naming it (rule 7)", "RangeError", () => draw([{ raw: extents(MAX_POINTS + 1) }]), "MAX_POINTS");
conformance.returns("regis.raw.max-pixel-vectors", DRAWING, "MAX_POINTS pixel-vector digits in one fragment (rule 7)", () => draw([{ raw: `P<${"04".repeat(MAX_POINTS / 2)}>` }]));
conformance.throws("regis.raw.max-pixel-vectors-past", DRAWING, "one digit past MAX_POINTS is a RangeError naming it (rule 7)", "RangeError", () => draw([{ raw: `P<${"04".repeat(MAX_POINTS / 2)}0>` }]), "MAX_POINTS");
const quoted = (bytes: number): string => `T'${"a".repeat(bytes)}'`;
conformance.returns("regis.raw.max-string", DRAWING, "a quoted string of MAX_STRING_BYTES (rule 7)", () => draw([{ raw: quoted(MAX_STRING_BYTES) }]));
conformance.throws("regis.raw.max-string-past", DRAWING, "one byte past MAX_STRING_BYTES is a RangeError naming it (rule 7)", "RangeError", () => draw([{ raw: quoted(MAX_STRING_BYTES + 1) }]), "MAX_STRING_BYTES");
conformance.throws("regis.raw.wrong-type", DRAWING, "raw that is not a string is refused", "TypeError", () => draw([{ raw: 5 }]));

// ---------------------------------------------------------------- typed contents and their bounds (sections 6.5 and 6.6)

conformance.returns("regis.typed.text-max", DRAWING, "typed text of MAX_STRING_BYTES after encoding (section 6.5)", () => draw([{ text: "a".repeat(MAX_STRING_BYTES) }]));
conformance.returns("regis.typed.text-past", DRAWING, "plain typed text past MAX_STRING_BYTES, and past MAX_TEXT_CHARS, is written as several strings (section 6.5; TODO-8119 option 2)", () => draw([{ text: "a".repeat(4 * MAX_STRING_BYTES + 1) }]));
conformance.returns("regis.typed.quotes-max", DRAWING, "quotes count doubled: MAX_STRING_BYTES / 2 quotes fit (section 6.5, 'after encoding')", () => draw([{ text: "'".repeat(MAX_STRING_BYTES / 2) }]));
conformance.returns("regis.typed.quotes-past", DRAWING, "one quote more is written as a second string, each within MAX_STRING_BYTES after encoding (section 6.5)", () => draw([{ text: "'".repeat(MAX_STRING_BYTES / 2 + 1) }]));
conformance.returns("regis.typed.coordinate-max", DRAWING, "an absolute coordinate of MAX_COORDINATE (section 6.6)", () => draw([{ position: [[MAX_COORDINATE, 0]] }]));
conformance.throws("regis.typed.coordinate-past", DRAWING, "MAX_COORDINATE + 1 is a RangeError naming it (section 6.6)", "RangeError", () => draw([{ position: [[MAX_COORDINATE + 1, 0]] }]), "MAX_COORDINATE");
conformance.returns("regis.typed.coordinate-zero", DRAWING, "an absolute coordinate of 0", () => draw([{ position: [[0, 0]] }]));
conformance.throws("regis.typed.coordinate-negative", DRAWING, "a negative absolute coordinate is a RangeError (section 6.6, VT 2.1.2)", "RangeError", () => draw([{ position: [[-1, 0]] }]));
conformance.returns("regis.typed.relative-negative", DRAWING, "a relative move may reach a negative position (section 6.6)", () => draw([{ position: [["-12", "+0"]] }]));
conformance.throws("regis.typed.fraction", DRAWING, "a fractional coordinate is refused (VT 1.3.3)", "RangeError", () => draw([{ position: [[1.5, 0]] }]));
const stack = (depth: number): unknown[] => [{ position: [...Array.from({ length: depth }, () => ({ begin: "bounded" })), ...Array.from({ length: depth }, () => ({ end: true }))] }];
conformance.returns("regis.typed.stack-max", DRAWING, "the position stack MAX_POSITION_STACK (16) deep (section 6.5)", () => draw(stack(16)));
conformance.throws("regis.typed.stack-past", DRAWING, "17 deep is a RangeError naming MAX_POSITION_STACK", "RangeError", () => draw(stack(17)), "MAX_POSITION_STACK");
conformance.throws("regis.typed.stack-open", DRAWING, "a stack left unbalanced is refused (section 6.5)", "TypeError", () => draw([{ position: [{ begin: "bounded" }, [10, 10]] }]));
const textStack = (depth: number): unknown[] => [...Array.from({ length: depth }, () => ({ textControls: "save" })), ...Array.from({ length: depth }, () => ({ textControls: "restore" }))];
conformance.returns("regis.typed.text-stack-max", DRAWING, "the text controls saved MAX_TEXT_STACK (1,024, the renderer's DEC-8354) deep (section 6.5)", () => draw(textStack(1024)));
conformance.throws("regis.typed.text-stack-past", DRAWING, "1,025 deep is a RangeError naming MAX_TEXT_STACK", "RangeError", () => draw(textStack(1025)), "MAX_TEXT_STACK");
conformance.returns("regis.typed.pattern-multiplier-max", DRAWING, "pattern multiplication MAX_PATTERN_MULTIPLIER (16) (section 6.5)", () => draw([{ write: { patternMultiplication: 16 } }]));
conformance.throws("regis.typed.pattern-multiplier-past", DRAWING, "17 is a RangeError naming MAX_PATTERN_MULTIPLIER", "RangeError", () => draw([{ write: { patternMultiplication: 17 } }]), "MAX_PATTERN_MULTIPLIER");
conformance.throws("regis.typed.pattern-multiplier-zero", DRAWING, "0 is below the range 1 to 16", "RangeError", () => draw([{ write: { patternMultiplication: 0 } }]));
conformance.returns("regis.typed.intensity-max", DRAWING, "foreground intensity location 15 (section 6.5)", () => draw([{ write: { foregroundIntensity: 15 } }]));
conformance.throws("regis.typed.intensity-past", DRAWING, "location 16 is out of the output map's 0 to 15", "RangeError", () => draw([{ write: { foregroundIntensity: 16 } }]));
conformance.throws("regis.typed.intensity-letter", DRAWING, "a letter the RGB system does not have is refused (section 6.3)", "TypeError", () => draw([{ write: { foregroundIntensity: "X" } }]));
conformance.returns("regis.typed.arc-max", DRAWING, "an arc of 360 degrees (section 6.5, curves)", () => draw([{ curve: { arc: 360, center: [100, 100] } }]));
conformance.throws("regis.typed.arc-past", DRAWING, "an arc of 361 degrees is out of -360 to 360", "RangeError", () => draw([{ curve: { arc: 361, center: [100, 100] } }]));
conformance.returns("regis.typed.size-max", DRAWING, "text size 16 (section 6.5, table 7-3)", () => draw([{ textOptions: { size: 16 } }]));
conformance.throws("regis.typed.size-past", DRAWING, "text size 17 is out of 0 to 16", "RangeError", () => draw([{ textOptions: { size: 17 } }]));
conformance.returns("regis.typed.cell-max", DRAWING, "a display cell side of MAX_CELL_SIDE (2,560)", () => draw([{ textOptions: { displayCell: [2560, 2560] } }]));
conformance.throws("regis.typed.cell-past", DRAWING, "2,561 is a RangeError naming MAX_CELL_SIDE", "RangeError", () => draw([{ textOptions: { displayCell: [2561, 10] } }]), "MAX_CELL_SIDE");
conformance.returns("regis.typed.height-max", DRAWING, "height multiplier 256 (section 6.5)", () => draw([{ textOptions: { height: 256 } }]));
conformance.throws("regis.typed.height-past", DRAWING, "height multiplier 257 is out of 1 to 256", "RangeError", () => draw([{ textOptions: { height: 257 } }]));
conformance.returns("regis.typed.multiplier-max", DRAWING, "size multiplier 16 each (section 6.5)", () => draw([{ textOptions: { sizeMultiplier: [16, 16] } }]));
conformance.throws("regis.typed.multiplier-past", DRAWING, "size multiplier 17 is out of 1 to 16", "RangeError", () => draw([{ textOptions: { sizeMultiplier: [17, 1] } }]));
conformance.throws("regis.typed.unknown-command", DRAWING, "an object that is no command is refused", "TypeError", () => draw([{ bogus: true }]));
conformance.finish();
