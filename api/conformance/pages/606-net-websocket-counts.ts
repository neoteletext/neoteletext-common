/*! nt { "api": 3, "renderer": "teletext", "network": true } */
// WebSocket's bounds: MAX_SOCKET_OPENS_PER_STEP and MAX_SOCKETS, with runs/606/network.txt (script-api.md sections 9.4 D22 and 10.6)
// Ticks: 60
// The declarations do not declare WebSocket, which section 9.1 offers; it is declared here for this page alone.
declare class WebSocket {
  constructor(url: string);
  readonly readyState: number;
  close(): void;
  addEventListener(type: string, listener: (event: { readonly code?: number; readonly wasClean?: boolean }) => void): void;
}
/** Section 10.6: MAX_SOCKETS 4 a container; MAX_SOCKET_OPENS_PER_STEP 2. */
const MAX_SOCKETS = 4;
const MAX_SOCKET_OPENS_PER_STEP = 2;
const ADDRESS = "wss://channel.test/net-socket";
const OPEN = 1;
const CLOSED = 3;
const CHECK_TICK = 20;

interface Opened {
  readonly socket: WebSocket;
  error: boolean;
  closeClean: boolean | undefined;
}
const open = (): Opened => {
  const opened: Opened = { socket: new WebSocket(ADDRESS), error: false, closeClean: undefined };
  opened.socket.addEventListener("error", () => { opened.error = true; });
  opened.socket.addEventListener("close", (event) => { opened.closeClean = event.wasClean; });
  return opened;
};
/** What a check compares: whether error fired, the readyState, and whether a close was clean. */
const seen = (opened: Opened | undefined): unknown => (opened === undefined ? undefined : [opened.error, opened.socket.readyState, opened.closeClean]);

// Departure D22: past a bound the object fires error and closes. Step 1: two opens, the most a step, then a third.
const first = Array.from({ length: MAX_SOCKET_OPENS_PER_STEP }, open);
const thirdInStep = open();
let second: Opened[] = [];
let pastCount: Opened | undefined;
let afterClose: Opened | undefined;
conformance.after(2, "net.socket-counts.step-2", () => { second = Array.from({ length: MAX_SOCKETS - MAX_SOCKET_OPENS_PER_STEP }, open); });
conformance.after(4, "net.socket-counts.step-3", () => {
  pastCount = open();
  first[1]?.socket.close();
});
conformance.after(8, "net.socket-counts.step-4", () => { afterClose = open(); });
conformance.after(CHECK_TICK, "net.socket-counts.check", () => {
  conformance.equal("net.socket-counts.per-step-most", "-", "the first step's first socket stays open", seen(first[0]), [false, OPEN, undefined]);
  conformance.equal("net.socket-counts.per-step-past", "-", "a third in one step, past MAX_SOCKET_OPENS_PER_STEP, fires error and closes, not cleanly", seen(thirdInStep), [true, CLOSED, false]);
  conformance.equal("net.socket-counts.most", "-", "two more in the next step open: MAX_SOCKETS in all", second.map(seen), [[false, OPEN, undefined], [false, OPEN, undefined]]);
  conformance.equal("net.socket-counts.past", "-", "a fifth, past MAX_SOCKETS, fires error and closes, not cleanly", seen(pastCount), [true, CLOSED, false]);
  conformance.equal("net.socket-counts.freed", "-", "once one is closed another opens in its place", seen(afterClose), [false, OPEN, undefined]);
  for (const opened of [...first, ...second, afterClose]) opened?.socket.close();
});
conformance.finish();
