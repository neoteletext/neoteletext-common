/*! nt { "api": 3, "renderer": "teletext", "pointer": "press", "wheel": true } */
// Teletext: controls, MAX_CONTROLS, and pointer and wheel events through on (script-api.md sections 5.7, 4.2 to 4.4)
// Ticks: 80
// The pointer and wheel come from runs/408/input.txt: a click on the control at column 6 row 10, a press and release
// on the sprite at column 21 row 15, a press on an empty cell, and a wheel over the wheel sprite. The runner's
// teletext pointer is in cells, x the column and y the row (section 4.4).
const tt = nt.teletext;
const limits = tt.limits;
const used = (): number => tt.enhancement.cost().used;
/** The tick by which runs/408/input.txt has given every event. */
const INPUT_DONE_TICKS = 50;

tt.defineObject("mark", { type: "passive", triplets: [{ function: "g0Character", column: 0, code: 0x2a }] });

// control (section 5.7): one local triplet a control row. A control triplet is a column address triplet, which acts on
// the row the Active Position is on (clause 12.3.2), so a control on a row holding no other triplet of the page also
// costs that row's Set Active Position (Table 28), as a bitmap row's triplets do (section 5.11).
const ROW_ADDRESS = 1;
let before = used();
conformance.returns("teletext.control", "Teletext.control", "a control of 8 columns is taken", () => tt.control("go", 10, 5, 8, { label: "Go", class: "btn" }));
conformance.equal("teletext.control.cost", "Teletext.control,TeletextTripletCost.used", "a control costs one local triplet, and its row's Set Active Position", used() - before, 1 + ROW_ADDRESS);
before = used();
// A joined row continues the control of the same id, "as one more row of one target" (section 5.7).
conformance.returns("teletext.control.joined", "Teletext.control", "a joined control row on the row below, by the same id, is taken", () => tt.control("go", 11, 5, 8, { joined: true }));
conformance.equal("teletext.control.joined.cost", "Teletext.control,TeletextTripletCost.used", "the joined row costs one local triplet, and its row's Set Active Position", used() - before, 1 + ROW_ADDRESS);
conformance.throws("teletext.control.row-0", "Teletext.control", "row 0 is refused", "RangeError", () => tt.control("bad", 0, 0, 1));
conformance.throws("teletext.control.row-24", "Teletext.control", "row 24 is refused", "RangeError", () => tt.control("bad", limits.lastRow + 1, 0, 1));
conformance.throws("teletext.control.column-40", "Teletext.control", "column 40 is refused", "RangeError", () => tt.control("bad", 2, limits.columns, 1));
conformance.throws("teletext.control.columns-0", "Teletext.control", "a control of 0 columns is refused", "RangeError", () => tt.control("bad", 2, 0, 0));
conformance.throws("teletext.control.columns-41", "Teletext.control", "a control of 41 columns is refused", "RangeError", () => tt.control("bad", 2, 0, limits.columns + 1));
conformance.throws("teletext.control.wrong-type", "Teletext.control", "a string for the row is a TypeError", "TypeError", () => conformance.call(tt, "control", "bad", "2", 0, 1));

// MAX_CONTROLS (section 5.7): 202, every control the 208 local triplets can declare beside each row's Set Active
// Position (the engine's DEC-8349). This page's Local Object and "go" take local triplets too, so here the triplets
// run out first: controls of one column, forty a row from row 2, clear of the pointer's cells, are taken until one is refused naming
// LOCAL_TRIPLETS, each costing one triplet and its row's Set Active Position. Page 4F0 reaches MAX_CONTROLS itself.
const FIRST_FILL_ROW = 2;
const A_ROW = limits.columns;
before = used();
let filled = 0;
let refusal = "";
try {
  for (; filled < limits.maxControls; filled += 1) tt.control(`fill-${filled}`, FIRST_FILL_ROW + Math.floor(filled / A_ROW), filled % A_ROW, 1, { class: "fill" });
} catch (error) {
  refusal = `${(error as Error).name}: ${(error as Error).message}`;
}
const fillRows = Math.ceil(filled / A_ROW);
conformance.ok("teletext.control.max", "Teletext.control", "controls are taken until the local triplets run out, and the next is a RangeError naming LOCAL_TRIPLETS",
  filled > 0 && filled < limits.maxControls && refusal.startsWith("RangeError") && refusal.includes("LOCAL_TRIPLETS"), { filled, refusal });
// Each control costs one local triplet and each row they take its Set Active Position; the closing Termination Marker
// after the Local Object, written only where there is room (section 5.3), gives its place to the last control, so the
// fill ends at the page's 208.
conformance.equal("teletext.control.max.cost", "Teletext.control,TeletextTripletCost.used", "the controls take the page's local triplets to the last, one each and each row its Set Active Position, the closing marker's place the last's", [used() - before, used()], [filled + fillRows * ROW_ADDRESS - 1, limits.localEnhancementTriplets]);

// A detectable sprite and a wheel sprite (section 4.3), which take no place of MAX_CONTROLS.
conformance.returns("teletext.control.sprites-apart", "Teletext.sprite", "sprites are counted apart from controls", () => tt.sprite("spr", { frames: ["mark"], row: 15, column: 20, rows: 1, columns: 2, detectable: true }));
tt.sprite("wheeler", { frames: ["mark"], row: 18, column: 30, rows: 2, columns: 4, wheel: true, detectable: true });
conformance.throws("teletext.on.wheel-not-set", "Teletext.on", "a wheel listener on a sprite whose wheel is not set is refused (section 4.3)", "TypeError", () => tt.on("wheel", "spr", () => undefined));

// The looks (section 5.7): hover, pressed or null, on controls.
conformance.returns("teletext.animation.look", "NtAnimateOperations.look", "look hover, pressed and null are taken on a control", () => {
  tt.animation.look("go", "hover");
  tt.animation.look("go", "pressed");
  tt.animation.look("go", null);
});
conformance.throws("teletext.animation.look-unknown", "NtAnimateOperations.look", "a look not hover or pressed is a TypeError", "TypeError", () => conformance.call(tt.animation, "look", "go", "glowing"));

// The listeners.
const heard: NtPointerEvent[] = [];
const heardUp: NtPointerEvent[] = [];
const clicks: string[] = [];
const sprite: NtPointerEvent[] = [];
const spriteUp: NtPointerEvent[] = [];
const wheels: NtWheelEvent[] = [];
const cycleEnds: NtCycleEndEvent[] = [];
conformance.returns("teletext.on.control", "Teletext.on", "a pointerdown listener on a control is taken", () =>
  tt.on("pointerdown", "go", (event) => {
    heard.push(event);
    event.preventDefault();
    event.stopPropagation();
  }),
);
tt.on("pointerup", ".btn", (event) => heardUp.push(event));
tt.on("click", "go", (event) => clicks.push(event.id));
tt.on("pointerdown", "spr", (event) => sprite.push(event));
const upListener = tt.on("pointerup", "spr", (event) => spriteUp.push(event));
upListener.remove();
tt.on("wheel", "wheeler", (event) => wheels.push(event));
// A once cycle ends with a cycleend carrying the sprite's id (sections 3.9 and 4.2; DEC-8114). runs/408/input.txt gives
// it where the browser's decoder would, as the runner draws no sprite.
conformance.returns("teletext.on.cycleend", "Teletext.on", "a cycleend listener on a sprite is taken", () => tt.on("cycleend", "spr", (event) => cycleEnds.push(event)));
tt.animation.cycle("spr", 0, 0, 1, { once: true });

conformance.after(1, "teletext.control.queries", () => {
  conformance.equal("teletext.control.bounds", "Teletext.bounds,TeletextBounds.x,TeletextBounds.y,TeletextBounds.width,TeletextBounds.height", "a control's bounds are its cells, its joined row included", tt.bounds("go"), { x: 5, y: 10, width: 8, height: 2 });
});

conformance.after(INPUT_DONE_TICKS, "teletext.events", () => {
  const down = heard[0];
  conformance.equal("teletext.event.down.count", "Teletext.on", "the control heard one press", heard.length, 1);
  if (down !== undefined) {
    conformance.equal(
      "teletext.event.down.fields",
      "NtPointerEventFields.type,NtPointerEventFields.id,NtPointerEventFields.path,NtPointerEventFields.x,NtPointerEventFields.y,NtPointerEventFields.localX,NtPointerEventFields.localY",
      "type, id, path, x the column, y the row, and the cell within the control",
      [down.type, down.id, down.path, down.x, down.y, down.localX, down.localY],
      ["pointerdown", "go", ["go"], 6, 10, 1, 0],
    );
    conformance.equal(
      "teletext.event.down.pointer",
      "NtPointerEventFields.pointerType,NtPointerEventFields.isPrimary,NtPointerEventFields.button,NtPointerEventFields.buttons,NtPointerEventFields.pointerId",
      "a mouse's primary press of button 0 with buttons 1",
      [down.pointerType, down.isPrimary, down.button, down.buttons, Number.isInteger(down.pointerId)],
      ["mouse", true, 0, 1, true],
    );
    conformance.ok("teletext.event.down.methods", "NtPointerEvent.preventDefault,NtPointerEvent.stopPropagation", "the handler called preventDefault and stopPropagation", typeof down.preventDefault === "function" && typeof down.stopPropagation === "function");
  }
  conformance.equal("teletext.event.up.class", "Teletext.on,NtPointerEventFields.id", "a listener on the class heard the release on the control", heardUp.map((event) => [event.type, event.id]), [["pointerup", "go"]]);
  conformance.equal("teletext.event.click", "Teletext.on", "the release on the control that took the press is a click", clicks, ["go"]);
  conformance.equal("teletext.event.sprite", "Teletext.on,NtPointerEventFields.localX", "the sprite heard its press, one cell in", sprite.map((event) => [event.id, event.x, event.y, event.localX, event.localY]), [["spr", 21, 15, 1, 0]]);
  conformance.equal("teletext.event.removed", "NtListener.remove", "a removed listener hears nothing", spriteUp.length, 0);
  conformance.equal(
    "teletext.event.wheel",
    "Teletext.on,NtWheelEventFields.deltaX,NtWheelEventFields.deltaY",
    "the wheel sprite heard one wheel, in wheel steps (120ths divided down)",
    wheels.map((event) => [event.type, event.id, event.deltaX, event.deltaY]),
    [["wheel", "wheeler", 1, -2]],
  );
  conformance.equal("teletext.event.cycleend", "Teletext.on,NtCycleEndEvent.type,NtCycleEndEvent.id", "the once cycle's end is heard once, with type \"cycleend\" and the sprite's id", cycleEnds.map((event) => [event.type, event.id]), [["cycleend", "spr"]]);
  conformance.equal("teletext.remove.control", "Teletext.remove", "remove takes a control away, its joined row with it", tt.remove("go"), 1);
  conformance.equal("teletext.remove.controls-class", "Teletext.remove", "remove by class takes every control of it", tt.remove(".fill"), filled);
});
conformance.finish();
