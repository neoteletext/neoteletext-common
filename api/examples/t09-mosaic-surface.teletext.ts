/*! nt { "api": 3, "renderer": "teletext", "tick": 3 } */
// A ball bouncing in a box drawn on a one-bit mosaic surface (DEC-7699 item 10's G2, operations 140 to 143;
// script-api.md section 5.10). The surface covers rows 3 to 20 and columns 2 to 37: 36 by 18 cells, so 72 by 54
// pixels, two across and three down a cell (clause 15.6.1). Its Mosaic Green code (1/2, set-after; Table 26) lies in
// column 1 of each row, the cell before the surface, which must be free.
// Expected on the first present: column 1 of rows 3 to 20 holds 0x12; the cells of the box's top edge between its
// corners hold the G1 code of a full upper pixel row (bits 0 and 1, so 0x23); `present` returns the cells changed.
const tt = nt.teletext;
const ROWS = 18;
const COLUMNS = 36;
const WIDTH = COLUMNS * 2;
const HEIGHT = ROWS * 3;
const BALL = 3;
const surface = tt.mosaic(3, 2, ROWS, COLUMNS, { foreground: "green" });
let x = 10;
let y = 10;
let dx = 1;
let dy = 1;
nt.addEventListener("tick", () => {
  if (x + dx < 1 || x + dx + BALL > WIDTH - 1) dx = -dx;
  if (y + dy < 1 || y + dy + BALL > HEIGHT - 1) dy = -dy;
  x += dx;
  y += dy;
  surface.clear();
  surface.rect(0, 0, WIDTH, HEIGHT);
  surface.rect(x, y, BALL, BALL, { fill: true });
  surface.present();
});
