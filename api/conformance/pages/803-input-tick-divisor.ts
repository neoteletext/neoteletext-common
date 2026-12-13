/*! nt { "api": 3, "renderer": "teletext", "tick": 3 } */
// The manifest's tick divisor: one tick event every n ticks (script-api.md sections 3.1 and 4.2)
// Ticks: 40

const DIVISOR = 3;
const SAMPLE = 5;
const ticks: { tick: number; missed: number }[] = [];
nt.addEventListener("tick", (event) => {
  ticks.push({ tick: event.tick, missed: event.missed });
});
conformance.until(DIVISOR * (SAMPLE + 2), "input.tick.wait", () => ticks.length >= SAMPLE, () => {
  const sample = ticks.slice(0, SAMPLE);
  conformance.ok("input.tick.divisor", "NtEventMap.tick,NtTickEvent.tick", "with the manifest's tick 3, consecutive tick events are three ticks apart",
    sample.length === SAMPLE && sample.every((one, index) => index === 0 || one.tick - (sample[index - 1]?.tick ?? 0) === DIVISOR), sample);
  conformance.ok("input.tick.divisor-missed", "NtTickEvent.missed", "ticks skipped by the divisor are not missed ticks", sample.every((one) => one.missed === 0), sample);
});
conformance.finish();
