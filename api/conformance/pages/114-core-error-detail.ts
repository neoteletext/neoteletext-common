/*! nt { "api": 3, "renderer": "teletext" } */
// Every error the API throws carries detail, NtErrorDetail (script-api.md section 3.8; DEC-7732 version 5 item 2)
// Ticks: 30

// Section 3.8 says the browser does not build detail yet (TODO-8014 item 2); these checks hold the specification's
// contract until it does.
function caught(run: () => unknown): Error | undefined {
  try {
    run();
  } catch (error) {
    return error instanceof Error ? error : undefined;
  }
  return undefined;
}

const MAX_TITLE_BYTES = 255;
const ranged = caught(() => {
  nt.page.title = "t".repeat(MAX_TITLE_BYTES + 1);
});
conformance.equal("core.error.range-name", "Nt.page.title", "a title past MAX_TITLE_BYTES throws a RangeError", ranged?.name, "RangeError");
const detail = ranged?.detail;
conformance.ok("core.error.detail", "Error.detail", "the RangeError carries detail", typeof detail === "object" && detail !== null, detail);
conformance.ok("core.error.detail-strings", "NtErrorDetail.call,NtErrorDetail.path,NtErrorDetail.expected,NtErrorDetail.received,NtErrorDetail.doc",
  "detail's call, path, expected, received and doc are strings", [detail?.call, detail?.path, detail?.expected, detail?.received, detail?.doc].every((one) => typeof one === "string"), detail);
conformance.equal("core.error.detail-bound", "NtErrorDetail.bound,NtErrorDetail.limit,NtErrorDetail.used", "for a bound, detail names it with its limit and the length used",
  [detail?.bound, detail?.limit, detail?.used], ["MAX_TITLE_BYTES", MAX_TITLE_BYTES, MAX_TITLE_BYTES + 1]);
conformance.ok("core.error.detail-hint", "NtErrorDetail.hint", "detail gives one concrete fix as hint", typeof detail?.hint === "string" && detail.hint !== "", detail?.hint);
const RECEIVED_CHARS = 64;
conformance.ok("core.error.detail-received", "NtErrorDetail.received", "received is shortened to 64 characters", (detail?.received.length ?? Infinity) <= RECEIVED_CHARS, detail?.received);

// An unknown option: didYouMean is the nearest valid name.
const typed = caught(() => conformance.call(nt.text, "runs", "a", { langauge: "en" }));
conformance.equal("core.error.type-name", "NtText.runs", "an unknown option is a TypeError", typed?.name, "TypeError");
conformance.equal("core.error.detail-call", "NtErrorDetail.call,Error.detail", "call is the call as the script writes it", typed?.detail?.call, "nt.text.runs");
conformance.equal("core.error.detail-did-you-mean", "NtErrorDetail.didYouMean", "didYouMean is the nearest valid name", typed?.detail?.didYouMean, "language");

// A rule of a standard: detail names the chapter, clause or table it comes from. A row outside the Level 1 page's
// rows is EN 300 706 clause 12.2's.
const standard = caught(() => nt.teletext.page.put(30, 0, "x"));
conformance.ok("core.error.detail-standard", "NtErrorDetail.standard", "an error of a standard's rule names the standard in detail", typeof standard?.detail?.standard === "string" && standard.detail.standard.includes("EN 300 706"),
  standard?.detail ?? standard?.message);

conformance.finish();
