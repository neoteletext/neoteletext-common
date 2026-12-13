/*! nt { "api": 3, "renderer": "teletext", "network": true } */
// fetch's bounds: MAX_REQUESTS_IN_FLIGHT, MAX_REQUESTS_QUEUED, MAX_REQUESTS_PER_STEP and MAX_REQUESTS_PER_SECOND, with runs/607/network.txt (script-api.md sections 9.4 D8 and 10.6)
// Ticks: 240
/** Section 10.6: MAX_REQUESTS_IN_FLIGHT 8, MAX_REQUESTS_QUEUED 32; MAX_REQUESTS_PER_STEP 8 and MAX_REQUESTS_PER_SECOND 32 started. */
const MAX_REQUESTS_IN_FLIGHT = 8;
const MAX_REQUESTS_QUEUED = 32;
const ADDRESS = "https://channel.test/net-many";
const HTTP_OK = 200;
/** Past MAX_REQUESTS_PER_SECOND the last 8 start a second later: 60 ticks, and a few for their answers. */
const CHECK_TICK = 180;

// Departure D8: at most MAX_REQUESTS_IN_FLIGHT in flight with further ones queued to MAX_REQUESTS_QUEUED; beyond a bound
// the promise rejects with TypeError. All in one step, so the per-step and per-second rates queue them too.
const TAKEN = MAX_REQUESTS_IN_FLIGHT + MAX_REQUESTS_QUEUED;
const outcomes: string[] = [];
for (let index = 0; index < TAKEN; index += 1) {
  fetch(ADDRESS).then((response) => outcomes.push(`status ${response.status}`), (error: unknown) => outcomes.push((error as Error).name));
}
conformance.rejects("net.fetch-counts.past", "global.fetch", "the request past MAX_REQUESTS_IN_FLIGHT and MAX_REQUESTS_QUEUED together rejects with TypeError", "TypeError", () => fetch(ADDRESS));
conformance.after(CHECK_TICK, "net.fetch-counts.check", () => {
  conformance.equal("net.fetch-counts.all-answered", "global.fetch,Response.status", "every one of the 40 within the bounds was started in its turn and answered 200", outcomes, new Array<string>(TAKEN).fill(`status ${HTTP_OK}`));
  // A place is free again once requests have ended.
  conformance.resolves("net.fetch-counts.freed", "global.fetch,Response.status", "once they have ended a request is taken again", () => fetch(ADDRESS), (response) => response.status === HTTP_OK);
});
conformance.finish();
