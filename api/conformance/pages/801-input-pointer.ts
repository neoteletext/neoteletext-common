/*! nt { "api": 3, "renderer": "teletext", "pointer": "move" } */
// The pointer: events on a teletext control and on nt, their fields, propagation, cancelling, and the pointer state (script-api.md sections 3.4, 4.1 to 4.5)
// Ticks: 40

// runs/801/input.txt: a move over the control at tick 3; a mouse press and release on it at 5 and 6 (column 12,
// row 5); a press and release over nothing at 8 and 9; a touch press and release on it at 12 and 13, pointer 7,
// not primary.
const ROW = 5;
const COLUMN = 10;
const COLUMNS = 6;
nt.teletext.control("core-button", ROW, COLUMN, COLUMNS, { label: "Conformance" });

interface Seen {
  readonly where: "thing" | "nt";
  readonly type: string;
  readonly id: unknown;
  readonly path: unknown;
  readonly x: number;
  readonly y: number;
  readonly localX: number;
  readonly localY: number;
  readonly pointerId: number;
  readonly isPrimary: boolean;
  readonly button: number;
  readonly buttons: number;
  readonly pointerType: string;
  readonly cancelable: boolean;
  readonly prevented: boolean;
  readonly pointer: { x: number; y: number; buttons: number; inside: boolean; targetIsEventTarget: boolean };
}
const seen: Seen[] = [];
function record(where: "thing" | "nt", event: NtPointerEvent): void {
  const target: unknown = conformance.read(event, "target");
  const state = nt.pointer;
  seen.push({
    where, type: event.type, id: where === "thing" ? event.id : undefined, path: where === "thing" ? event.path : undefined,
    x: event.x, y: event.y, localX: event.localX, localY: event.localY, pointerId: event.pointerId, isPrimary: event.isPrimary,
    button: event.button, buttons: event.buttons, pointerType: event.pointerType,
    cancelable: conformance.read(event, "cancelable") === true, prevented: conformance.read(event, "defaultPrevented") === true,
    pointer: { x: state.x, y: state.y, buttons: state.buttons, inside: state.inside, targetIsEventTarget: target !== null && state.target === target },
  });
}

// The control's own listeners (section 4.3), each an NtListener.
const downListener = nt.teletext.on("pointerdown", "core-button", (event) => {
  record("thing", event);
  event.preventDefault();
  // The touch press stops here: nt does not hear it (section 4.1, DOM's stopPropagation).
  if (event.pointerType === "touch") event.stopPropagation();
});
const upListener = nt.teletext.on("pointerup", "core-button", (event) => {
  record("thing", event);
  // Removed after the first release: the touch release is not heard here.
  upListener.remove();
});
nt.addEventListener("pointerdown", (event) => record("nt", event));
nt.addEventListener("pointerup", (event) => record("nt", event));
nt.addEventListener("pointermove", (event) => record("nt", event));

const END_TICK = 20;
conformance.until(END_TICK + 10, "input.pointer.wait", () => nt.now() >= END_TICK, () => {
  const thingDowns = seen.filter((one) => one.where === "thing" && one.type === "pointerdown");
  const ntDowns = seen.filter((one) => one.where === "nt" && one.type === "pointerdown");
  const press = thingDowns[0];
  conformance.equal("input.pointer.thing-down", "NtPointerEventFields.type,NtPointerEventFields.id,NtPointerEventFields.path", "a press on the control reaches its listener, naming it, its path the control alone",
    [press?.type, press?.id, press?.path], ["pointerdown", "core-button", ["core-button"]]);
  // Section 4.4: teletext x is the column and y the row; local is the cell relative to the control's top-left cell.
  conformance.equal("input.pointer.place", "NtPointerEventFields.x,NtPointerEventFields.y,NtPointerEventFields.localX,NtPointerEventFields.localY",
    "x and y are the cell's column and row, localX and localY relative to the control", [press?.x, press?.y, press?.localX, press?.localY], [12, ROW, 12 - COLUMN, 0]);
  conformance.equal("input.pointer.device", "NtPointerEventFields.pointerId,NtPointerEventFields.isPrimary,NtPointerEventFields.button,NtPointerEventFields.buttons,NtPointerEventFields.pointerType",
    "the mouse press: pointer 1, primary, button 0, buttons 1, a mouse", [press?.pointerId, press?.isPrimary, press?.button, press?.buttons, press?.pointerType], [1, true, 0, 1, "mouse"]);
  // Section 4.1: a renderer's `on` handler is given preventDefault alone, so whether it cancelled is read on nt's side,
  // the DOM event of the same press, which nt hears after the control (section 4.4) with cancelable and
  // defaultPrevented as DOM defines them; section 4.2 makes pointerdown cancelable.
  const ntPress = ntDowns[0];
  conformance.equal("input.pointer.cancel", "NtPointerEvent.preventDefault", "pointerdown is cancelable and the control's preventDefault cancels it, as nt then sees",
    [ntPress?.cancelable, ntPress?.prevented], [true, true]);
  conformance.equal("input.pointer.state", "Nt.pointer,NtPointerState.x,NtPointerState.y,NtPointerState.buttons,NtPointerState.inside",
    "the pointer state of the press's step: its cell, button 1 down, inside", press?.pointer === undefined ? undefined : [press.pointer.x, press.pointer.y, press.pointer.buttons, press.pointer.inside], [12, ROW, 1, true]);
  // Section 4.1: on nt's side the same press bubbles up, its target the object that stands for the control, which
  // nt.pointer.target also is (section 3.4).
  conformance.equal("input.pointer.nt-down", "NtEventMap.pointerdown", "nt hears the mouse press after the control, and the press over nothing",
    ntDowns.map((one) => [one.x, one.y]), [[12, ROW], [30, 15]]);
  conformance.ok("input.pointer.state-target", "NtPointerState.target", "nt.pointer.target is the event's target on nt's side", ntDowns[0]?.pointer.targetIsEventTarget === true, ntDowns[0]?.pointer);
  conformance.equal("input.pointer.nothing", "NtPointerState.target,NtPointerState.inside", "over nothing detectable the state's target is null and the pointer is inside the page",
    ntDowns[1]?.pointer === undefined ? undefined : [ntDowns[1].pointer.targetIsEventTarget, ntDowns[1].pointer.inside], [false, true]);
  const touch = thingDowns[1];
  conformance.equal("input.pointer.touch", "NtPointerEventFields.pointerType,NtPointerEventFields.pointerId,NtPointerEventFields.isPrimary",
    "the touch press: a touch, pointer 7, not primary", [touch?.pointerType, touch?.pointerId, touch?.isPrimary], ["touch", 7, false]);
  conformance.equal("input.pointer.stop", "NtPointerEvent.stopPropagation", "stopPropagation on the control keeps the touch press from nt", ntDowns.length, 2);
  const thingUps = seen.filter((one) => one.where === "thing" && one.type === "pointerup");
  conformance.equal("input.pointer.listener-removed", "NtListener.remove,NtEventMap.pointerup", "a removed listener on the control hears only the first release", thingUps.length, 1);
  conformance.equal("input.pointer.nt-up", "NtEventMap.pointerup", "nt hears every release", seen.filter((one) => one.where === "nt" && one.type === "pointerup").length, 3);
  const moves = seen.filter((one) => one.type === "pointermove");
  conformance.equal("input.pointer.move", "NtEventMap.pointermove", "with the manifest's pointer move, nt hears the move at its cell", moves.map((one) => [one.x, one.y]).slice(0, 1), [[12, ROW]]);
  downListener.remove();
});

conformance.finish();
