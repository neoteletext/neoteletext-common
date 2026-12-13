/*! nt { "api": 3, "renderer": "teletext" } */
// The log's bounds: MAX_LOG_LINES (64) lines between two steps, more dropped, and lines of MAX_LOG_CHARS (400) (script-api.md section 3.8)
// Ticks: 30

// This page writes its check lines itself, in conformance.d.ts's form, and not through the harness, because what it
// checks is which of one step's lines the log keeps. In one step it logs MAX_LOG_LINES lines and then one more:
// - the 62nd, a check line of 450 characters, must be kept (cut to MAX_LOG_CHARS, section 3.8, not dropped);
// - the 63rd is a passing check and the 64th the page's END: when the log keeps fewer than MAX_LOG_LINES lines, the
//   END is lost and api/tools/conformance.mts fails the page for a check with no END;
// - the 65th, one past MAX_LOG_LINES, is a failing check: when the log keeps it, the page fails.
// What the log does with the characters past MAX_LOG_CHARS cannot be seen in a check line, whose verdict comes first.
const MAX_LOG_LINES = 64;
const MAX_LOG_CHARS = 400;
const LONG_LINE_CHARS = MAX_LOG_CHARS + 50;
const FILLER_LINES = MAX_LOG_LINES - 3;
const STEP_DELAY_MS = 50;

setTimeout(() => {
  for (let line = 1; line <= FILLER_LINES; line += 1) nt.log(`core.log filler line ${line} of one step`);
  const long = "CONFORMANCE PASS core.log.long-kept Nt.log a line longer than MAX_LOG_CHARS is kept, cut, as the 62nd line of a step ";
  nt.log(long + "x".repeat(LONG_LINE_CHARS - long.length));
  nt.log("CONFORMANCE PASS core.log.lines-kept Nt.log the 63rd and 64th lines of a step are kept: this line and the END after it");
  nt.log("CONFORMANCE END 2 0");
  nt.log("CONFORMANCE FAIL core.log.line-dropped Nt.log the 65th line of a step, one past MAX_LOG_LINES, is dropped -- it was kept");
}, STEP_DELAY_MS);
