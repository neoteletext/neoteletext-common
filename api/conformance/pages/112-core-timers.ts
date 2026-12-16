/*! nt { "api": 3, "renderer": "teletext" } */
// Timers: HTML's delay taken up to whole ticks, at least one, at most MAX_TIMER_TICKS (script-api.md section 3.3, departure D12)
// Ticks: 120

const TICKS_PER_SECOND = 60;
/** HTML's longest timeout, 2^31 - 1 ms, a Web IDL long; section 10.6's MAX_TIMER_TICKS is it in ticks. */
const LONGEST_MS = 2 ** 31 - 1;
const clear = conformance.read(globalThis, "clearTimeout") as (id: number) => void;

// Each delay with the ticks section 3.3 gives it: ToInt32, a negative delay 0, then up to whole ticks, at least one.
const CASES: readonly [string, unknown, number][] = [
  ["zero", 0, 1],
  ["negative", -5, 1],
  ["one", 1, 1],
  ["sixteen", 16, 1], // 0.96 of a tick
  ["fraction", 16.9, 1], // ToInt32 gives 16
  ["seventeen", 17, 2], // 1.02 ticks
  ["thirty-three", 33, 2], // 1.98 ticks
  ["thirty-four", 34, 3], // 2.04 ticks
  ["second", 1000, TICKS_PER_SECOND],
  ["absent", undefined, 1], // ToInt32(undefined) is 0
  ["wrapped", 2 ** 32 + 17, 2], // ToInt32 gives 17
  ["past-long", 2 ** 31, 1], // ToInt32 gives -2^31, a negative delay
];
const start = nt.now();
const fired = new Map<string, number>();
for (const [name, delay] of CASES) {
  conformance.call(globalThis, "setTimeout", () => {
    fired.set(name, nt.now() - start);
  }, delay);
}
conformance.after(TICKS_PER_SECOND + 5, "core.timer.delays-later", () => {
  for (const [name, delay, ticks] of CASES) {
    conformance.equal(`core.timer.delay-${name}`, "global.setTimeout", `a delay of ${String(delay)} ms runs after ${ticks} ticks`, fired.get(name), ticks);
  }
});

// HTML: setTimeout gives a positive whole number, and passes its further arguments to the handler.
const id = setTimeout(() => undefined, 10);
conformance.ok("core.timer.id", "global.setTimeout", "setTimeout returns a positive whole number", Number.isInteger(id) && id > 0, id);
clear(id);
let given: unknown[] = [];
conformance.call(globalThis, "setTimeout", (...values: unknown[]) => {
  given = values;
}, 1, "a", 2);
conformance.after(2, "core.timer.arguments-later", () => {
  conformance.equal("core.timer.arguments", "global.setTimeout", "setTimeout passes its further arguments to the handler (HTML)", given, ["a", 2]);
});

// Section 3.2: timers due on one tick run in order of creation.
const order: number[] = [];
for (let index = 0; index < 4; index += 1) {
  setTimeout(() => {
    order.push(index);
  }, 20);
}
conformance.after(4, "core.timer.order-later", () => {
  conformance.equal("core.timer.order", "global.setTimeout", "timers due on one tick run in order of creation", order, [0, 1, 2, 3]);
});

// A cleared timer never runs.
let clearedRan = false;
clear(setTimeout(() => {
  clearedRan = true;
}, 1));
conformance.after(3, "core.timer.cleared-later", () => {
  conformance.equal("core.timer.cleared", "global.setTimeout", "a timer cleared before it is due never runs", clearedRan, false);
});

// MAX_TIMER_TICKS (128,849,019): HTML's longest timeout is taken; there is no count of timers (section 3.3).
conformance.returns("core.timer.longest", "global.setTimeout", "the longest delay HTML has, 2^31 - 1 ms, MAX_TIMER_TICKS ticks, is taken", () => setTimeout(() => undefined, LONGEST_MS),
  (longest) => {
    clear(longest);
    return Number.isInteger(longest) && longest > 0;
  });
// No count of timers: each is charged its size against MAX_HOST_STATE_BYTES (64 MiB); a thousand are far within it.
const MANY = 1_000;
conformance.returns("core.timer.many", "global.setTimeout", "a thousand timers at once are taken: timers are not counted", () => {
  const made = Array.from({ length: MANY }, () => setTimeout(() => undefined, 1000));
  for (const one of made) clear(one);
  return made.length;
}, (count) => count === MANY);

conformance.finish();
