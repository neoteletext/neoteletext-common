/*! nt { "api": 3, "renderer": "naplps" } */
// NAPLPS: the objects' state, and the step's output that holds a script's objects first (script-api.md sections 7.10 and 10.6; DEC-8338)
// Ticks: 60
const n = nt.naplps;
/** Section 7.10: "96 objects of one frame and no label fit" MAX_OBJECT_STATE_BYTES (DEC-7745). */
const OBJECTS_THAT_FIT = 96;
/**
 * More than one step's output carries: every object is sent again whole when more than one changes in a step, so
 * MAX_BATCH_BYTES (262,144) holds a script's objects first, about 4,000 of these, long before the 13,937 that
 * MAX_OBJECT_STATE_BYTES (3,080,256 since DEC-8363) holds.
 */
const TRIED = 20000;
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
conformance.ok("naplps.state.past", "Naplps.object", "the object that would pass the step's output is a RangeError naming MAX_BATCH_BYTES", refused !== undefined && refused.error.startsWith("RangeError: MAX_BATCH_BYTES"), refused);
// Section 7.10: remove frees the object's share.
conformance.returns("naplps.state.freed", "Naplps.remove,Naplps.object", "after one is removed another is taken", () => {
  n.remove("object-0");
  n.object("object-again", { frames: ["frame"], x: 0, y: 0.2, width: 0.01, height: 0.01 });
});
conformance.finish();
