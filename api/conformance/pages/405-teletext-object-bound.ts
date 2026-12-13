/*! nt { "api": 3, "renderer": "teletext" } */
// Teletext: a Local Object at LOCAL_TRIPLETS, 206 triplets of its own and one past (script-api.md sections 5.3 and 5.4)
// Ticks: 60
const tt = nt.teletext;
const en = tt.enhancement;
/**
 * A Local Object's own triplets at most: LOCAL_TRIPLETS less the Termination Marker and its Object Definition triplet
 * (section 5.4).
 */
const MOST_OWN = tt.limits.localEnhancementTriplets - 2;
const own = (count: number): TeletextPassiveObjectTriplet[] => Array.from({ length: count }, (_, index): TeletextPassiveObjectTriplet => ({ function: "g0Character", column: index % 40, code: 0x41 }));

conformance.throws("teletext.object.bound.past", "Teletext.defineObject", "a Local Object of 207 triplets of its own is refused", "RangeError", () => tt.defineObject("big", { type: "passive", triplets: own(MOST_OWN + 1) }), "LOCAL_TRIPLETS");
conformance.equal("teletext.object.bound.past.unchanged", "Teletext.defineObject,TeletextTripletCost.byObject", "the refused definition changed nothing", en.cost().byObject, {});
conformance.returns("teletext.object.bound", "Teletext.defineObject", "a Local Object of 206 triplets of its own is taken", () => tt.defineObject("big", { type: "passive", triplets: own(MOST_OWN) }), (spent) => spent >= MOST_OWN + 1);
conformance.equal("teletext.object.bound.used", "Teletext.defineObject,TeletextTripletCost.used", "the page then uses LOCAL_TRIPLETS", en.cost().used, tt.limits.localEnhancementTriplets);
conformance.throws("teletext.object.bound.program", "TeletextEnhancement.program", "a program triplet beyond it is refused", "RangeError", () => en.program([{ function: "fullScreenColour", colour: 1 }]), "LOCAL_TRIPLETS");
conformance.throws("teletext.object.bound.control", "Teletext.control", "a control, one local triplet, is refused too (section 5.7)", "RangeError", () => tt.control("c", 2, 0, 4), "LOCAL_TRIPLETS");
tt.removeObject("big");
conformance.equal("teletext.object.bound.removed", "Teletext.removeObject,TeletextTripletCost.byObject", "removing it frees its triplets: byObject is empty again", en.cost().byObject, {});
conformance.ok("teletext.object.bound.removed.used", "Teletext.removeObject,TeletextTripletCost.used", "and used falls below the object's own triplets", en.cost().used < MOST_OWN, en.cost().used);
conformance.finish();
