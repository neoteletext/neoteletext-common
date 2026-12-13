/*! nt { "api": 3, "renderer": "teletext", "network": true } */
// EventSource's bounds: MAX_EVENT_STREAM_OPENS_PER_STEP and MAX_EVENT_STREAMS, with runs/604/network.txt (script-api.md sections 9.4 D22 and 10.6)
// Ticks: 60
/** Section 10.6: MAX_EVENT_STREAMS 4 a container; MAX_EVENT_STREAM_OPENS_PER_STEP 2. */
const MAX_EVENT_STREAMS = 4;
const MAX_EVENT_STREAM_OPENS_PER_STEP = 2;
const ADDRESS = "https://channel.test/net-stream";
const OPEN = 1;
const CLOSED = 2;
const CHECK_TICK = 20;

interface Opened {
  readonly source: EventSource;
  error: boolean;
}
const open = (): Opened => {
  const opened: Opened = { source: new EventSource(ADDRESS), error: false };
  opened.source.addEventListener("error", () => { opened.error = true; });
  return opened;
};
const state = (opened: Opened): unknown => conformance.read(opened.source, "readyState");

// Departure D22: past a bound the object fires error and closes. Step 1: two opens, the most a step, then a third.
const first = Array.from({ length: MAX_EVENT_STREAM_OPENS_PER_STEP }, open);
const thirdInStep = open();
let second: Opened[] = [];
let pastCount: Opened | undefined;
let afterClose: Opened | undefined;
// Step 2: two more, MAX_EVENT_STREAMS in all.
conformance.after(2, "net.stream-counts.step-2", () => { second = Array.from({ length: MAX_EVENT_STREAMS - MAX_EVENT_STREAM_OPENS_PER_STEP }, open); });
// Step 3: a fifth, past MAX_EVENT_STREAMS; then one closed, and in step 4 another taken in its place.
conformance.after(4, "net.stream-counts.step-3", () => {
  pastCount = open();
  first[0]?.source.close();
});
conformance.after(6, "net.stream-counts.step-4", () => { afterClose = open(); });
conformance.after(CHECK_TICK, "net.stream-counts.check", () => {
  conformance.equal("net.stream-counts.per-step-most", "EventSource.constructor", "the two streams of the first step open", first.map(state), [CLOSED, OPEN]);
  conformance.equal("net.stream-counts.per-step-past", "EventSource.constructor", "a third in one step, past MAX_EVENT_STREAM_OPENS_PER_STEP, fires error and is CLOSED", [thirdInStep.error, state(thirdInStep)], [true, CLOSED]);
  conformance.equal("net.stream-counts.most", "EventSource.constructor", "two more in the next step open: MAX_EVENT_STREAMS in all", second.map(state), [OPEN, OPEN]);
  conformance.equal("net.stream-counts.past", "EventSource.constructor", "a fifth, past MAX_EVENT_STREAMS, fires error and is CLOSED", pastCount === undefined ? undefined : [pastCount.error, state(pastCount)], [true, CLOSED]);
  conformance.equal("net.stream-counts.freed", "EventSource.close,EventSource.constructor", "once one is closed another opens in its place", afterClose === undefined ? undefined : [afterClose.error, state(afterClose)], [false, OPEN]);
  for (const opened of [...first, ...second, afterClose]) opened?.source.close();
});
conformance.finish();
