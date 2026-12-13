/*! nt { "api": 3, "renderer": "regis" } */
// ReGIS: the output map, define, set and get, and animateColor (script-api.md sections 3.9, 6.3 and 6.10)
// Ticks: 90
const map = nt.regis.outputMap;
/** Section 6.3: 16 locations; define allocates 8 to 14, seven of them. */
const LOCATIONS = 16;
const FIRST_DEFINABLE = 8;
const DEFINABLE_LOCATIONS = 7;
/** Section 6.3 (VT 2.4.4.2): hue 0 to 360, lightness and saturation 0 to 100 per cent. */
const MAX_HUE = 360;
const MAX_PERCENT = 100;
/** Ticks of the 60-tick clock in a millisecond's animation timing (section 3.9). */
const MS_PER_TICK = 1000 / 60;
const ANIMATION_TICKS = 6;
const DEFINE = "RegisOutputMap.define";
const SET = "RegisOutputMap.set";
const GET = "RegisOutputMap.get";
const HLS = "RegisHls.h,RegisHls.l,RegisHls.s";

/** Passes when `run` throws a TypeError or a RangeError: the specification says the call is refused, not which. */
function refused(id: string, members: string, description: string, run: () => unknown): void {
  let seen: unknown = "returned";
  try {
    run();
  } catch (error) {
    seen = error instanceof Error ? error.name : String(error);
  }
  conformance.ok(id, members, description, seen === "TypeError" || seen === "RangeError", seen);
}

// ---------------------------------------------------------------- the default map (section 6.3, VT table 2-3)

conformance.ok("regis.map.object", "Regis.outputMap", "nt.regis.outputMap is the output map", typeof nt.regis.outputMap === "object" && nt.regis.outputMap === map);
{
  const black = map.get(0);
  conformance.equal("regis.map.default-black", `${GET},${HLS}`, "location 0 is black: lightness 0", black.l, 0);
  const greys = [7, 8, 15].map((location) => map.get(location));
  conformance.ok("regis.map.default-greys", `${GET},RegisHls.s`, "locations 7, 8 and 15 are greys: saturation 0", greys.every((grey) => grey.s === 0), greys);
  const [fifty, quarter, threeQuarters] = greys;
  conformance.ok("regis.map.default-grey-order", `${GET},RegisHls.l`, "grey 25 per cent (8) is darker than grey 50 (7), which is darker than grey 75 (15)", quarter !== undefined && fifty !== undefined && threeQuarters !== undefined && quarter.l < fifty.l && fifty.l < threeQuarters.l, greys);
  const blue = map.get(1);
  const red = map.get(2);
  const green = map.get(3);
  conformance.equal("regis.map.default-hues", `${GET},RegisHls.h`, "1 blue, 2 red and 3 green, at hues 0, 120 and 240 (VT 2.4.4.2)", [blue.h, red.h, green.h], [0, 120, 240]);
}
conformance.throws("regis.map.get-past", GET, "get of location 16 is a RangeError", "RangeError", () => map.get(LOCATIONS));
conformance.throws("regis.map.get-negative", GET, "get of location -1 is a RangeError", "RangeError", () => map.get(-1));
conformance.throws("regis.map.get-type", GET, "get of a string is a TypeError", "TypeError", () => conformance.call(map, "get", "1"));

// ---------------------------------------------------------------- set (section 6.3)

conformance.returns("regis.map.set", SET, "set location 2 in HLS", () => map.set(2, { h: 120, l: 50, s: 100 }));
conformance.equal("regis.map.set-get", `${SET},${GET},${HLS}`, "get gives the colour set", map.get(2), { h: 120, l: 50, s: 100 });
conformance.returns("regis.map.set-shade", SET, "set a location to lightness alone (VT 2.4.3)", () => map.set(3, { l: 40 }));
{
  const shade = map.get(3);
  conformance.equal("regis.map.set-shade-get", `${SET},${GET},RegisHls.l,RegisHls.s`, "a shade is a grey of that lightness", [shade.l, shade.s], [40, 0]);
}
conformance.returns("regis.map.set-letter", SET, "set a location to an RGB letter (VT 2.4.4.1)", () => map.set(4, "M"));
conformance.returns("regis.map.set-zero", SET, "set location 0", () => map.set(0, { h: 0, l: 0, s: 0 }));
conformance.returns("regis.map.set-greatest", SET, "set location 15 to the greatest values", () => map.set(15, { h: MAX_HUE, l: MAX_PERCENT, s: MAX_PERCENT }));
conformance.throws("regis.map.set-past", SET, "set location 16 is a RangeError", "RangeError", () => map.set(LOCATIONS, "R"));
conformance.throws("regis.map.set-negative", SET, "set location -1 is a RangeError", "RangeError", () => map.set(-1, "R"));
conformance.throws("regis.map.hue-past", SET, "a hue of 361 is a RangeError", "RangeError", () => map.set(5, { h: MAX_HUE + 1, l: 50, s: 50 }));
conformance.throws("regis.map.hue-negative", SET, "a hue of -1 is a RangeError", "RangeError", () => map.set(5, { h: -1, l: 50, s: 50 }));
conformance.throws("regis.map.lightness-past", SET, "a lightness of 101 is a RangeError", "RangeError", () => map.set(5, { h: 0, l: MAX_PERCENT + 1, s: 50 }));
conformance.throws("regis.map.saturation-past", SET, "a saturation of 101 is a RangeError", "RangeError", () => map.set(5, { h: 0, l: 50, s: MAX_PERCENT + 1 }));
conformance.throws("regis.map.letter-unknown", SET, "a letter the RGB system does not have is a TypeError", "TypeError", () => conformance.call(map, "set", 5, "X"));
conformance.throws("regis.map.hexadecimal", SET, "a hexadecimal colour is not the manual's form (section 6.3)", "TypeError", () => conformance.call(map, "set", 5, "#ff0000"));

// ---------------------------------------------------------------- define (section 6.3)

{
  const given: number[] = [];
  for (let index = 0; index < DEFINABLE_LOCATIONS; index++) {
    const location = conformance.returns(`regis.map.define-${index}`, DEFINE, `define colour ${index + 1} of ${DEFINABLE_LOCATIONS}`, () => map.define(`colour-${index}`, { h: index * 40, l: 50, s: 80 }));
    if (location !== undefined) given.push(location);
  }
  conformance.equal("regis.map.define-locations", DEFINE, "define allocates locations 8 to 14", [...given].sort((a, b) => a - b), Array.from({ length: DEFINABLE_LOCATIONS }, (_, index) => FIRST_DEFINABLE + index));
  conformance.throws("regis.map.define-past", DEFINE, "an eighth is a RangeError naming the rule", "RangeError", () => map.define("one-too-many", "R"));
  const first = given[0] ?? FIRST_DEFINABLE;
  conformance.equal("regis.map.define-get", `${DEFINE},${GET},${HLS}`, "get gives a defined colour", map.get(first), { h: 0, l: 50, s: 80 });
}
conformance.throws("regis.map.define-name-type", DEFINE, "a name that is not a string is a TypeError", "TypeError", () => conformance.call(map, "define", 5, "R"));
refused("regis.map.define-colour-bad", DEFINE, "a colour that is no colour is refused", () => conformance.call(map, "define", "bad", { r: 1 }));

// ---------------------------------------------------------------- animateColor (sections 3.9 and 6.10)

const ANIMATE = "Regis.animateColor";
const duration = ANIMATION_TICKS * MS_PER_TICK;
const done = conformance.returns("regis.color.start", `${ANIMATE},NtAnimation.playState`, "animateColor starts an animation, running", () => nt.regis.animateColor(6, [{ color: { h: 0, l: 0, s: 0 } }, { color: { h: 0, l: 100, s: 0 } }], { duration }), (animation) => animation.playState === "running");
if (done !== undefined) {
  conformance.resolves("regis.color.finished", `${ANIMATE},NtAnimation.finished`, "finished resolves with completed true at its end", () => done.finished, (end) => end.completed);
  conformance.until(ANIMATION_TICKS * 4, "regis.color.until-finished", () => done.playState !== "running", () => {
    conformance.equal("regis.color.finished-state", "NtAnimation.playState", "playState is finished after its end", done.playState, "finished");
    conformance.equal("regis.color.end-value", `${GET},${ANIMATE},RegisHls.l`, "the location holds the last keyframe's colour", map.get(6).l, MAX_PERCENT);
  });
}
const cancelled = nt.regis.animateColor(9, [{ color: "R" }, { color: "G" }], { duration: duration * 10 });
conformance.returns("regis.color.cancel", "NtAnimation.cancel", "cancel ends it where it stands", () => cancelled.cancel());
conformance.equal("regis.color.cancel-state", "NtAnimation.playState", "a cancelled animation's playState is cancelled", cancelled.playState, "cancelled");
conformance.resolves("regis.color.cancel-finished", "NtAnimation.cancel,NtAnimation.finished", "finished resolves with completed false when cancelled", () => cancelled.finished, (end) => !end.completed);
const replaced = nt.regis.animateColor(10, [{ color: "R" }, { color: "G" }], { duration: duration * 10, iterations: Infinity });
map.set(10, "B");
conformance.resolves("regis.color.replaced", `${ANIMATE},${SET},NtAnimation.finished`, "a set of the same location ends it, completed false (one writer, section 3.9)", () => replaced.finished, (end) => !end.completed);
conformance.throws("regis.color.location-past", ANIMATE, "animateColor of location 16 is a RangeError", "RangeError", () => nt.regis.animateColor(LOCATIONS, [{ color: "R" }], { duration }));
refused("regis.color.bad-timing", ANIMATE, "a timing with no duration is refused", () => conformance.call(nt.regis, "animateColor", 11, [{ color: "R" }], {}));
conformance.finish();
