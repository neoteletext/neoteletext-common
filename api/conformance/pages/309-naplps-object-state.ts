/*! nt { "api": 3, "renderer": "naplps" } */
// NAPLPS: the objects' state bound, MAX_OBJECT_STATE_BYTES (script-api.md sections 7.10 and 10.6)
// Ticks: 60
const n = nt.naplps;
/** Section 7.10: "96 objects of one frame and no label fit" MAX_OBJECT_STATE_BYTES (DEC-7745). */
const OBJECTS_THAT_FIT = 96;
/** More than any reading of the bound lets fit: the card's 65,360 bytes hold 300 such objects (DEC-8027). */
const TRIED = 400;
n.defineMacro("frame", [{ op: "pointSet", to: [0, 0] }, { op: "point", to: [[0, 0]] }]);

let refused: { index: number; error: string } | undefined;
for (let index = 0; index < TRIED; index += 1) {
  try {
    n.object(`object-${index}`, { frames: ["frame"], x: (index % 80) / 80, y: 0.1, width: 0.01, height: 0.01 });
  } catch (error) {
    refused = { index, error: `${(error as Error).name}: ${(error as Error).message}` };
    break;
  }
}
conformance.ok("naplps.state.fit", "Naplps.object", "at least 96 objects of one frame and no label fit, as section 7.10 says", refused === undefined || refused.index >= OBJECTS_THAT_FIT, refused);
conformance.ok("naplps.state.past", "Naplps.object", "the object that would pass the bound is a RangeError naming MAX_OBJECT_STATE_BYTES", refused !== undefined && refused.error.startsWith("RangeError: MAX_OBJECT_STATE_BYTES"), refused);
// Section 7.10: remove frees the object's share.
conformance.returns("naplps.state.freed", "Naplps.remove,Naplps.object", "after one is removed another is taken", () => {
  n.remove("object-0");
  n.object("object-again", { frames: ["frame"], x: 0, y: 0.2, width: 0.01, height: 0.01 });
});
conformance.finish();
