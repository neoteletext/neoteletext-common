/*! nt { "api": 3, "renderer": "teletext", "tick": 6, "keys": ["ArrowLeft", "ArrowRight", " "] } */
// script-api.md section 5.8's small game on the revised teletext API: the boat and rocks are Local Objects
// (clause 13), defined once and invoked by NeoTeletext's SPRITES record (ANIM-7), moved by ANIMATE operations.
// The sea is one Full Row Colour triplet down to the bottom with Black Background Colour Substitution, not a
// fill of every cell: 1 triplet where `enhancement.fill(3, 0, 20, 40, …)` writes at least two a row.
const tt = nt.teletext;
const sea = tt.colourMap.define("sea", "#024"); // CLUT 2 or 3, entries 16 to 31 (X/28/0 Format 1)
tt.page.settings({ blackBackgroundColourSubstitution: true });
tt.enhancement.fullRowColour(3, sea, { toBottom: true }); // (43, 00001, S1 S0 = 11 and the entry)
// The boat is Passive and the rocks Adaptive, so the boat lies over a rock whatever their layers (clause 13.2, ANIM-8).
tt.defineObject("hull", tt.block(3, 2).sixels(["011110", "111111", "111111", "100001", "100001", "000000"], { foreground: 7 }).definition());
tt.defineObject("rock", tt.block(2, 1).sixels(["0110", "1111", "1111"], { foreground: 3 }).definition("adaptive"));
tt.sprite("boat", { frames: ["hull"], row: 21, column: 18, rows: 2, columns: 3, layer: 2, label: "Boat" });
let boatColumn = 18;
let rocks: { id: string; row: number; column: number }[] = [];
let next = 0;
let score = 0;
let over = false;
nt.addEventListener("tick", () => {
  if (over) return;
  if (nt.keys.down("ArrowLeft") && boatColumn > 0) boatColumn--;
  if (nt.keys.down("ArrowRight") && boatColumn < 37) boatColumn++;
  tt.animation.move("boat", 21, boatColumn); // row, then column, as every teletext call takes them
  if (Math.random() < 0.2 && rocks.length < 12) {
    const id = `rock-${next++}`;
    const column = Math.floor(Math.random() * 38);
    tt.sprite(id, { class: "rock", frames: ["rock"], row: 3, column, rows: 1, columns: 2, layer: 1 });
    rocks.push({ id, row: 3, column });
  }
  if (tt.hits("boat", ".rock").length > 0) {
    over = true;
    tt.colourMap.set(sea, "#400");
  }
  rocks = rocks.filter((rock) => {
    if (rock.row >= 22) {
      tt.remove(rock.id); // frees its place of the 32 and its ANIMATE state
      score++;
      return false;
    }
    rock.row++;
    tt.animation.move(rock.id, rock.row, rock.column);
    return true;
  });
  tt.page.put(1, 30, "SCORE " + String(score).padStart(3, "0"), { foreground: "white" });
});
