/*! nt { "api": 3, "renderer": "teletext", "tick": 1 } */
// nt as an EventTarget, its own events, and scopes (script-api.md sections 3.3 and 4.1)
// Ticks: 60

// The DOM's Event, which the prelude gives every context (section 4.1); the declarations leave it out.
declare class Event {
  constructor(type: string, init?: { readonly cancelable?: boolean; readonly bubbles?: boolean });
  readonly type: string;
  readonly defaultPrevented: boolean;
  preventDefault(): void;
}

// Section 3.3: an event of a script's own type is dispatched to nt's own listeners, and the call returns false when a
// listener cancelled it, as DOM says. The declarations type the listener by NtEventMap, so a script's own type goes
// through conformance.call.
let heard = 0;
const ownListener = (event: Event): void => {
  heard += 1;
  if (event.type === "core-cancel") event.preventDefault();
};
conformance.call(nt, "addEventListener", "core-own", ownListener);
conformance.call(nt, "addEventListener", "core-cancel", ownListener);
conformance.equal("core.dispatch.own", "Nt.dispatchEvent,Nt.addEventListener", "dispatching a script's own event calls its listener and returns true",
  [nt.dispatchEvent(new Event("core-own")), heard], [true, 1]);
conformance.equal("core.dispatch.cancelled", "Nt.dispatchEvent", "dispatchEvent returns false when a listener cancelled a cancelable event",
  nt.dispatchEvent(new Event("core-cancel", { cancelable: true })), false);
conformance.call(nt, "removeEventListener", "core-own", ownListener);
nt.dispatchEvent(new Event("core-own"));
conformance.equal("core.dispatch.removed", "Nt.removeEventListener", "a removed listener is not called", heard, 2);

// Section 3.3: a script cannot forge a host event: a TypeError for every type of section 4.2 the host raises on nt.
for (const type of ["tick", "keydown", "keyup", "pointerdown", "pointerup", "pointermove", "wheel", "navigate", "sharedchange", "visibilitychange", "close"]) {
  conformance.throws(`core.dispatch.forged-${type}`, "Nt.dispatchEvent", `dispatching a ${type} event is a TypeError`, "TypeError", () => nt.dispatchEvent(new Event(type)));
}
// Section 3.3: an InvalidStateError DOMException for an event already being dispatched.
const again = new Event("core-again");
let nested: unknown = "not dispatched";
conformance.call(nt, "addEventListener", "core-again", () => {
  try {
    nt.dispatchEvent(again);
    nested = "returned";
  } catch (error) {
    nested = error;
  }
});
nt.dispatchEvent(again);
conformance.equal("core.dispatch.nested", "Nt.dispatchEvent", "dispatching an event already being dispatched is an InvalidStateError",
  typeof nested === "object" && nested !== null ? (nested as { name?: unknown }).name : nested, "InvalidStateError");
// DOM's dispatchEvent takes an Event; the declaration's `{ type: string }` admits a plain object.
conformance.throws("core.dispatch.plain-object", "Nt.dispatchEvent", "dispatching a plain object, not an Event, is a TypeError", "TypeError",
  () => nt.dispatchEvent({ type: "core-plain" }));

// Section 3.3: addEventListener takes the options once and signal. A listener given twice is added once (DOM).
let onceHeard = 0;
const onceListener = (): void => {
  onceHeard += 1;
};
conformance.call(nt, "addEventListener", "core-once", onceListener, { once: true });
nt.dispatchEvent(new Event("core-once"));
nt.dispatchEvent(new Event("core-once"));
conformance.equal("core.listen.once", "Nt.addEventListener", "a listener added with once is called once", onceHeard, 1);
let twiceHeard = 0;
const twiceListener = (): void => {
  twiceHeard += 1;
};
conformance.call(nt, "addEventListener", "core-twice", twiceListener);
conformance.call(nt, "addEventListener", "core-twice", twiceListener);
nt.dispatchEvent(new Event("core-twice"));
conformance.equal("core.listen.twice", "Nt.addEventListener", "the same listener added twice is called once a dispatch (DOM)", twiceHeard, 1);

// Section 3.3: nt.scope(fn) runs fn; everything made during it (listeners, timers, inner scopes) belongs to the scope,
// and end() removes them all. Ending an inner scope early leaves the outer running.
let ranInside = false;
const ran = { outer: 0, innerEnded: 0, innerKept: 0, ended: 0, endedInner: 0, ticks: 0 };
let innerEnded: NtScope | undefined;
// A scope whose inner scope is ended early: the outer's own timer and its other inner scope's run.
const kept = conformance.returns("core.scope.run", "Nt.scope", "scope runs its function at once and returns a scope", () => nt.scope(() => {
  ranInside = true;
  setTimeout(() => {
    ran.outer += 1;
  }, 1);
  innerEnded = nt.scope(() => {
    setTimeout(() => {
      ran.innerEnded += 1;
    }, 1);
  });
  nt.scope(() => {
    setTimeout(() => {
      ran.innerKept += 1;
    }, 1);
  });
}), (scope) => typeof scope.end === "function");
conformance.ok("core.scope.ran", "Nt.scope", "the scope's function ran before scope returned", ranInside);
conformance.returns("core.scope.inner-end", "NtScope.end", "an inner scope ends on its own", () => innerEnded?.end());
// A scope ended at once: its timer, its tick listener and its inner scope's timer go with it.
const ended = nt.scope(() => {
  setTimeout(() => {
    ran.ended += 1;
  }, 1);
  nt.addEventListener("tick", () => {
    ran.ticks += 1;
  });
  nt.scope(() => {
    setTimeout(() => {
      ran.endedInner += 1;
    }, 1);
  });
});
conformance.returns("core.scope.end", "NtScope.end", "ending a scope returns", () => ended.end());
conformance.returns("core.scope.end-twice", "NtScope.end", "ending a scope again does nothing", () => ended.end());
const TICKS_TO_SETTLE = 3;
conformance.after(TICKS_TO_SETTLE, "core.scope.later", () => {
  conformance.equal("core.scope.removed", "Nt.scope,NtScope.end", "an ended scope's timers, tick listener and inner scope's timers are gone",
    [ran.ended, ran.ticks, ran.endedInner], [0, 0, 0]);
  conformance.equal("core.scope.inner-early", "NtScope.end", "ending an inner scope early removes its timer and leaves the outer running",
    [ran.innerEnded, ran.outer, ran.innerKept], [0, 1, 1]);
  kept?.end();
});
conformance.throws("core.scope.type", "Nt.scope", "scope with no function is a TypeError", "TypeError", () => conformance.call(nt, "scope", 5));

// Section 4.2: the tick event, tick and missed; with the manifest's tick 1 one each tick.
const seen: { tick: number; now: number; missed: number }[] = [];
const onTick = (event: NtTickEvent): void => {
  seen.push({ tick: event.tick, now: nt.now(), missed: event.missed });
};
nt.addEventListener("tick", onTick);
const TICK_SAMPLE = 5;
conformance.until(30, "core.tick.wait", () => seen.length >= TICK_SAMPLE, (held) => {
  nt.removeEventListener("tick", onTick);
  const sample = seen.slice(0, TICK_SAMPLE);
  conformance.ok("core.tick.heard", "NtEventMap.tick,Nt.addEventListener", "tick events are delivered with the manifest's tick 1", held, seen.length);
  conformance.ok("core.tick.field", "NtTickEvent.tick", "a tick event's tick is the context's tick count, nt.now()", sample.every((one) => one.tick === one.now), sample);
  conformance.ok("core.tick.every", "NtTickEvent.tick", "with tick 1 consecutive tick events are one tick apart", sample.every((one, index) => index === 0 || one.tick === (sample[index - 1]?.tick ?? 0) + 1), sample);
  conformance.ok("core.tick.missed", "NtTickEvent.missed", "missed is 0 when no tick was missed", sample.every((one) => one.missed === 0), sample);
  const count = seen.length;
  conformance.after(2, "core.tick.removed-later", () => {
    conformance.equal("core.tick.removed", "Nt.removeEventListener", "a removed tick listener hears no more ticks", seen.length, count);
  });
});

conformance.finish();
