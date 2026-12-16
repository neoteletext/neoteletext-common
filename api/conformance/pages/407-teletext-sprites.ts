/*! nt { "api": 3, "renderer": "teletext" } */
// Teletext: sprites by id, set, remove, bounds, overlaps, hits, the ANIMATE operations and their bounds (script-api.md sections 5.7 and 3.9)
// Ticks: 120
const tt = nt.teletext;
const anim = tt.animation;
const limits = tt.limits;
/** The SPRITES record's place bounds (section 5.7): origin row -24 to 24 and column -39 to 39. */
const ORIGIN_ROWS = 24;
const ORIGIN_COLUMNS = 39;
/** Layer 1 to 3 and order -128 to 127 (section 5.7). */
const ORDER_LEAST = -128;
const ORDER_GREATEST = 127;
/** The SPRITES record's one-byte frame number (section 5.7): frames 0 to 255. */
const FRAME_GREATEST = 255;
/** A label's bound in bytes, `MAX_LABEL_BYTES` (section 10.6). */
const LABEL_BYTES = 255;

tt.defineObject("ship", { type: "passive", triplets: [{ function: "g0Character", column: 0, code: 0x41 }] });
const base: TeletextSprite = { frames: ["ship"], row: 5, column: 5, rows: 2, columns: 3, detectable: true, class: "rock" };

conformance.returns("teletext.sprite", "Teletext.sprite", "a sprite of one Local Object frame is taken", () => tt.sprite("s1", base));
tt.sprite("s2", { ...base, row: 6, column: 7, rows: 1, columns: 2 });
tt.sprite("s3", { ...base, row: 20, column: 30, rows: 1, columns: 1, class: "far", detectable: false });
tt.sprite("s4", { ...base, row: 5, column: 5, rows: 1, columns: 1, layer: 3 });
tt.sprite("hidden", { ...base, row: 1, column: 1, rows: 1, columns: 1, shown: false, class: "far" });

// Field bounds (section 5.7), each a RangeError, the frames' count naming MAX_OBJECT_FRAMES and the label MAX_LABEL_BYTES.
conformance.returns("teletext.sprite.origin-greatest", "Teletext.sprite", "row 24 and column 39 as the origin are taken", () => tt.sprite("edge", { ...base, row: ORIGIN_ROWS, column: ORIGIN_COLUMNS, class: "edge" }));
conformance.returns("teletext.sprite.origin-least", "Teletext.sprite", "row -24 and column -39 as the origin are taken", () => tt.sprite("edge", { ...base, row: -ORIGIN_ROWS, column: -ORIGIN_COLUMNS, class: "edge" }));
conformance.throws("teletext.sprite.row-25", "Teletext.sprite", "row 25 is refused", "RangeError", () => tt.sprite("bad", { ...base, row: ORIGIN_ROWS + 1 }));
conformance.throws("teletext.sprite.row--25", "Teletext.sprite", "row -25 is refused", "RangeError", () => tt.sprite("bad", { ...base, row: -ORIGIN_ROWS - 1 }));
conformance.throws("teletext.sprite.column-40", "Teletext.sprite", "column 40 is refused", "RangeError", () => tt.sprite("bad", { ...base, column: ORIGIN_COLUMNS + 1 }));
conformance.throws("teletext.sprite.column--40", "Teletext.sprite", "column -40 is refused", "RangeError", () => tt.sprite("bad", { ...base, column: -ORIGIN_COLUMNS - 1 }));
conformance.throws("teletext.sprite.rows-0", "Teletext.sprite", "rows 0 is refused (1 to 23)", "RangeError", () => tt.sprite("bad", { ...base, rows: 0 }));
conformance.throws("teletext.sprite.rows-24", "Teletext.sprite", "rows 24 is refused", "RangeError", () => tt.sprite("bad", { ...base, rows: limits.lastRow + 1 }));
conformance.throws("teletext.sprite.columns-0", "Teletext.sprite", "columns 0 is refused (1 to 40)", "RangeError", () => tt.sprite("bad", { ...base, columns: 0 }));
conformance.throws("teletext.sprite.columns-41", "Teletext.sprite", "columns 41 is refused", "RangeError", () => tt.sprite("bad", { ...base, columns: limits.columns + 1 }));
conformance.throws("teletext.sprite.layer-0", "Teletext.sprite", "layer 0 is refused (1 to 3)", "RangeError", () => conformance.call(tt, "sprite", "bad", { ...base, layer: 0 }));
conformance.throws("teletext.sprite.layer-4", "Teletext.sprite", "layer 4 is refused", "RangeError", () => conformance.call(tt, "sprite", "bad", { ...base, layer: 4 }));
conformance.throws("teletext.sprite.order-128", "Teletext.sprite", "order 128 is refused", "RangeError", () => tt.sprite("bad", { ...base, order: ORDER_GREATEST + 1 }));
conformance.throws("teletext.sprite.order--129", "Teletext.sprite", "order -129 is refused", "RangeError", () => tt.sprite("bad", { ...base, order: ORDER_LEAST - 1 }));
conformance.throws("teletext.sprite.frames-0", "Teletext.sprite", "no frames is refused (1 to MAX_OBJECT_FRAMES)", "RangeError", () => tt.sprite("bad", { ...base, frames: [] }));
// MAX_OBJECT_FRAMES is the whole frame pool since DEC-8346 item 3: the six sprites above hold a frame each, and the
// labelled sprite below takes one more while this one is still held.
const HELD_FRAMES = 7;
conformance.returns("teletext.sprite.frames-bound", "Teletext.sprite", "a sprite of every frame the pool has left is taken", () => tt.sprite("many", { ...base, class: "many", frames: Array.from({ length: limits.maxObjectFrames - HELD_FRAMES }, () => "ship") }));
conformance.throws("teletext.sprite.frames-past", "Teletext.sprite", "MAX_OBJECT_FRAMES + 1 frames are refused", "RangeError", () => tt.sprite("bad", { ...base, frames: Array.from({ length: limits.maxObjectFrames + 1 }, () => "ship") }), "MAX_OBJECT_FRAMES");
conformance.returns("teletext.sprite.label-bound", "Teletext.sprite", "a label of MAX_LABEL_BYTES bytes is taken", () => tt.sprite("labelled", { ...base, class: "labelled", label: "L".repeat(LABEL_BYTES) }));
conformance.throws("teletext.sprite.label-past", "Teletext.sprite", "a label of MAX_LABEL_BYTES + 1 bytes is refused", "RangeError", () => tt.sprite("bad", { ...base, label: "L".repeat(LABEL_BYTES + 1) }), "MAX_LABEL_BYTES");
conformance.throws("teletext.sprite.wrong-type", "Teletext.sprite", "a string for the row is a TypeError", "TypeError", () => conformance.call(tt, "sprite", "bad", { ...base, row: "5" }));
tt.remove("many");
tt.remove("labelled");
tt.remove("edge");

// Section 4.3: a pointer listener on a sprite that is not detectable, or an id that names nothing, is a TypeError.
conformance.throws("teletext.on.not-detectable", "Teletext.on", "a listener on a sprite that is not detectable is refused", "TypeError", () => tt.on("pointerdown", "s3", () => undefined));
conformance.throws("teletext.on.nothing", "Teletext.on", "a listener on an id that names nothing is refused", "TypeError", () => tt.on("pointerdown", "never-made", () => undefined));

// Queries at the next tick (section 3.9: a thing's cells at this tick).
conformance.after(1, "teletext.sprite.queries", () => {
  conformance.equal("teletext.bounds", "Teletext.bounds,TeletextBounds.x,TeletextBounds.y,TeletextBounds.width,TeletextBounds.height", "bounds gives x the column, y the row, width and height", tt.bounds("s1"), { x: 5, y: 5, width: 3, height: 2 });
  conformance.equal("teletext.bounds.hidden", "Teletext.bounds", "a hidden sprite's bounds are null", tt.bounds("hidden"), null);
  conformance.equal("teletext.overlaps", "Teletext.overlaps", "s1 and s2 share cell (6, 7); s1 and s3 share none", [tt.overlaps("s1", "s2"), tt.overlaps("s1", "s3")], [true, false]);
  conformance.equal("teletext.hits", "Teletext.hits", "the rocks over s1, topmost first: s4 on layer 3, then s2", tt.hits("s1", ".rock"), ["s4", "s2"]);
  conformance.equal("teletext.set", "Teletext.set", "set by id changes one sprite", tt.set("s1", { row: 10 }), 1);
  conformance.equal("teletext.set.class", "Teletext.set", "set by class changes each of its sprites", tt.set(".rock", { detectable: true }), 3);
  anim.move("s2", 12, 20);
  anim.hide("s4");
  anim.order("s2", 3, ORDER_GREATEST);
  conformance.returns("teletext.animation.frame", "NtAnimateOperations.frame", "frame 0 is taken", () => anim.frame("s2", 0));
  conformance.returns("teletext.animation.cycle", "NtAnimateOperations.cycle,NtAnimateOperations.stopCycle", "cycle and stopCycle are taken", () => {
    anim.cycle("s2", 0, 0, 10, { once: true });
    anim.stopCycle("s2");
  });
  conformance.throws("teletext.animation.frame-256", "NtAnimateOperations.frame", "frame 256 is past 0 to 255", "RangeError", () => anim.frame("s2", FRAME_GREATEST + 1));
  conformance.throws("teletext.animation.order-layer-4", "NtAnimateOperations.order", "layer 4 is refused", "RangeError", () => conformance.call(anim, "order", "s2", 4, 0));
  conformance.throws("teletext.animation.order-128", "NtAnimateOperations.order", "order 128 is refused", "RangeError", () => anim.order("s2", 1, ORDER_GREATEST + 1));
  conformance.throws("teletext.animation.move-row-25", "TeletextAnimation.move", "a move to row 25 is past the origin's -24 to 24", "RangeError", () => anim.move("s2", ORIGIN_ROWS + 1, 0));
  conformance.after(1, "teletext.sprite.moved", () => {
    conformance.equal("teletext.set.bounds", "Teletext.set,Teletext.bounds", "set's new row shows in bounds", tt.bounds("s1"), { x: 5, y: 10, width: 3, height: 2 });
    conformance.equal("teletext.animation.move", "TeletextAnimation.move,Teletext.bounds", "move(id, row, column) takes row then column", tt.bounds("s2"), { x: 20, y: 12, width: 2, height: 1 });
    conformance.equal("teletext.animation.hide", "NtAnimateOperations.hide,Teletext.bounds", "a hidden sprite's bounds are null", tt.bounds("s4"), null);
    anim.show("s4");
    anim.reset("s2");
    conformance.after(1, "teletext.sprite.shown", () => {
      conformance.equal("teletext.animation.show", "NtAnimateOperations.show,Teletext.bounds", "show brings the bounds back", tt.bounds("s4"), { x: 5, y: 5, width: 1, height: 1 });
      conformance.equal("teletext.animation.reset", "NtAnimateOperations.reset,Teletext.bounds", "reset forgets the move: the sprite is at its own row and column again", tt.bounds("s2"), { x: 7, y: 6, width: 2, height: 1 });
      conformance.equal("teletext.remove", "Teletext.remove", "remove by id removes one", tt.remove("s3"), 1);
      conformance.equal("teletext.remove.class", "Teletext.remove", "remove by class removes each of its sprites", tt.remove(".rock"), 3);
      tt.remove("hidden");
      maxSprites();
    });
  });
});

// MAX_SPRITES (section 5.7): 127 sprites are taken, the 128th refused; an id used again replaces, taking no place.
const maxSprites = (): void => {
  const made = Array.from({ length: limits.maxSprites }, (_, index) => `full-${index}`);
  conformance.returns("teletext.sprite.max", "Teletext.sprite", "MAX_SPRITES sprites are taken", () => {
    for (const id of made) tt.sprite(id, { ...base, class: "full", detectable: false, rows: 1, columns: 1 });
  });
  conformance.returns("teletext.sprite.max.replace", "Teletext.sprite", "an id used again replaces its sprite at the bound", () => tt.sprite("full-0", { ...base, class: "full", detectable: false, row: 3, rows: 1, columns: 1 }));
  conformance.throws("teletext.sprite.max.past", "Teletext.sprite", "one sprite more is refused", "RangeError", () => tt.sprite("one-more", { ...base, rows: 1, columns: 1 }), "MAX_SPRITES");
  conformance.equal("teletext.remove.frees", "Teletext.remove", "remove frees their places", tt.remove(".full"), limits.maxSprites);
  conformance.returns("teletext.sprite.after-remove", "Teletext.sprite", "a sprite is taken again once places are free", () => tt.sprite("one-more", { ...base, rows: 1, columns: 1 }));
};
conformance.finish();
