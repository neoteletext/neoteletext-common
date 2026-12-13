/*! nt { "api": 3, "renderer": "teletext" } */
// Teletext: nt.teletext's level and planes, and the encoder's languages and measure (script-api.md sections 5 and 5.8)
// Ticks: 60
const tt = nt.teletext;
/** The bound on one text a script gives, `MAX_TEXT_CHARS` (section 10.6; the limits card's maxTextChars). */
const TEXT_CHARS = tt.limits.maxTextChars;
/** A character no teletext G0 or G2 set holds (clause 15), so the encoder must refuse it (section 5.8). */
const UNSHOWN = "一";

// Section 5, "The level": the receiver's Presentation Level by the standard's own numbers (clauses 10.1 and 10.2).
conformance.ok("teletext.level", "Teletext.level", "nt.teletext.level is 1, 1.5, 2.5 or 3.5", [1, 1.5, 2.5, 3.5].includes(tt.level), tt.level);
// Section 5: the three planes and the layers beside them are objects of nt.teletext.
conformance.ok(
  "teletext.planes",
  "Teletext.page,Teletext.enhancement,Teletext.bitmap,Teletext.colourMap,Teletext.animation",
  "page, enhancement, bitmap, colourMap and animation are objects",
  [tt.page, tt.enhancement, tt.bitmap, tt.colourMap, tt.animation].every((one) => typeof one === "object" && one !== null),
);

// Section 5.8: languages() lists the engine's languages as { tag, name, direction }.
const languages = conformance.returns("teletext.languages", "Teletext.languages", "languages() lists at least one language", () => tt.languages(), (list) => Array.isArray(list) && list.length > 0);
if (languages !== undefined) {
  conformance.ok(
    "teletext.languages.fields",
    "TeletextLanguage.tag,TeletextLanguage.name,TeletextLanguage.direction",
    "each language has a tag, a name and a direction, ltr or rtl",
    languages.every((one) => typeof one.tag === "string" && one.tag !== "" && typeof one.name === "string" && one.name !== "" && (one.direction === "ltr" || one.direction === "rtl")),
    languages,
  );
  conformance.equal("teletext.languages.unique", "TeletextLanguage.tag", "no tag is listed twice", new Set(languages.map((one) => one.tag)).size, languages.length);
  const first = languages[0];
  if (first !== undefined) {
    conformance.returns("teletext.measure.language", "Teletext.measure", "measure takes a language languages() lists", () => tt.measure("A", { language: first.tag }), (cells) => Number.isInteger(cells) && cells >= 1);
  }
}

// Section 5.8: measure gives the cells the text takes on the page plane.
conformance.equal("teletext.measure.empty", "Teletext.measure", "measure of no text is 0 cells", tt.measure(""), 0);
conformance.equal("teletext.measure.ascii", "Teletext.measure", "measure of HELLO is 5 cells", tt.measure("HELLO"), 5);
conformance.equal("teletext.measure.bound", "Teletext.measure", "measure takes a text of MAX_TEXT_CHARS characters", tt.measure("A".repeat(TEXT_CHARS)), TEXT_CHARS);
// Section 10.6: MAX_TEXT_CHARS bounds every text a script gives; a RangeError names the bound (section 3.8).
conformance.throws("teletext.measure.past-bound", "Teletext.measure", "a text of MAX_TEXT_CHARS + 1 characters is refused", "RangeError", () => tt.measure("A".repeat(TEXT_CHARS + 1)), "MAX_TEXT_CHARS");
// Section 5.8: a character the page's sets cannot show is refused, never substituted, with a TypeError.
conformance.throws("teletext.measure.unshown", "Teletext.measure", "a character no set shows is a TypeError", "TypeError", () => tt.measure(UNSHOWN));
// Section 3.8: an unknown name and a wrong type are TypeErrors.
conformance.throws("teletext.measure.unknown-language", "Teletext.measure", "a language the engine does not list is a TypeError", "TypeError", () => tt.measure("A", { language: "zz-unknown" }));
conformance.throws("teletext.measure.wrong-type", "Teletext.measure", "a number for the text is a TypeError", "TypeError", () => conformance.call(tt, "measure", 42));
conformance.finish();
