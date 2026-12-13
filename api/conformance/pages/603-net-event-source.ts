/*! nt { "api": 3, "renderer": "teletext", "network": true } */
// EventSource: opening, its events and close, with runs/603/network.txt (script-api.md section 9.1; HTML section 9.2)
// Ticks: 90
const CHANNEL = "https://channel.test/";
/** HTML section 9.2: readyState CONNECTING 0, OPEN 1, CLOSED 2. */
const CONNECTING = 0;
const OPEN = 1;
const CLOSED = 2;
/** By this tick the table's events (at most 8 ticks after the opening) have all come. */
const CHECK_TICK = 30;
const state = (source: EventSource): unknown => conformance.read(source, "readyState");

const heard: string[] = [];
const feed = conformance.returns("net.events.construct", "EventSource.constructor", "an EventSource of the channel's address is made, CONNECTING", () => new EventSource(`${CHANNEL}net-feed`), (source) => state(source) === CONNECTING);
if (feed !== undefined) {
  feed.addEventListener("open", () => heard.push(`open ${String(state(feed))}`));
  feed.addEventListener("message", (event) => heard.push(`message ${event.data}`));
  feed.addEventListener("update", (event) => heard.push(`update ${event.data} ${String(conformance.read(event, "lastEventId"))}`));
}
const closing = new EventSource(`${CHANNEL}net-closing`);
const closingHeard: string[] = [];
closing.addEventListener("message", (event) => closingHeard.push(event.data));
closing.addEventListener("open", () => {
  // HTML section 9.2: close sets readyState CLOSED, and no event is dispatched after it.
  closing.close();
  conformance.equal("net.events.close-state", "EventSource.close", "close makes readyState CLOSED at once", state(closing), CLOSED);
});
const refused = new EventSource(`${CHANNEL}net-refused`);
let refusedError = false;
refused.addEventListener("error", () => { refusedError = true; });

// HTML section 9.2.2: an address that does not parse is a SyntaxError; no address is a TypeError (Web IDL).
conformance.throws("net.events.bad-address", "EventSource.constructor", "an address that does not parse is a SyntaxError", "SyntaxError", () => new EventSource("https://[bad"));
conformance.throws("net.events.no-address", "EventSource.constructor", "no address is a TypeError", "TypeError", () => conformance.call({ make: (...values: unknown[]) => Reflect.construct(EventSource, values) }, "make"));

conformance.after(CHECK_TICK, "net.events.check", () => {
  conformance.equal("net.events.order", "EventSource.addEventListener,MessageEvent.data", "open, then the events in order, each by its type, with the data and the last event id", heard, [`open ${OPEN}`, "message first", "update second 7", "message third"]);
  conformance.equal("net.events.open-state", "EventSource.constructor", "the feed is OPEN", feed === undefined ? undefined : state(feed), OPEN);
  conformance.equal("net.events.after-close", "EventSource.close", "nothing is dispatched after close", closingHeard, []);
  conformance.ok("net.events.fail", "EventSource.addEventListener", "a stream whose request fails fires error", refusedError);
  // HTML section 9.2.3: on a network error the user agent reestablishes the connection (CONNECTING) or, when it knows
  // that to be futile, fails it (CLOSED); either is the standard's.
  conformance.ok("net.events.fail-state", "EventSource.constructor", "and is CONNECTING or CLOSED", [CONNECTING, CLOSED].includes(state(refused) as number), state(refused));
  feed?.close();
});
conformance.finish();
