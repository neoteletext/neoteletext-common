/*! nt { "api": 3, "renderer": "teletext", "tick": 30 } */
// A scrolling list as one cell program a step (DEC-7699 item 10's G1, operation 120 TT_PROGRAM; script-api.md
// section 5.9): COPY moves rows 5 to 20 up one row as `memmove` would, FILL blanks row 20, and RUNS writes the new
// line with its spacing attribute, Alpha Cyan (0/6, set-after) in column 0 before the text at column 1 (Table 26).
// The host compares every sub-operation with its copy of the plane and sends only the rows that changed.
// Expected after the first step: rows 4 to 19 hold rows 5 to 20 as they were; row 20 holds 0x06 at column 0,
// then "Ferry 2 departs 06:35" from column 1, spaces after. `commit` returns the cells that changed.
const tt = nt.teletext;
const FIRST = 4;
const LAST = 20;
const SPACE = 0x20;
const DEPARTURES = ["Ferry 1 departs 06:10", "Ferry 2 departs 06:35", "Ferry 3 departs 07:00", "Ferry 4 departs 07:25"];
tt.page.put(1, 2, "DEPARTURES", { foreground: "yellow", size: "double-height" }); // attributes in columns 0-1
let next = 0;
nt.addEventListener("tick", () => {
  const changed = tt.page
    .program()
    .copy(FIRST + 1, 0, LAST - FIRST, 40, FIRST, 0)
    .fill(LAST, 0, 1, 40, SPACE)
    .runs(LAST, [{ column: 1, text: DEPARTURES[next % DEPARTURES.length], style: { foreground: "cyan" } }])
    .commit();
  next++;
  nt.log(`CELLS ${changed}`);
});
