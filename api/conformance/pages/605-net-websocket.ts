/*! nt { "api": 3, "renderer": "teletext", "network": true } */
// WebSocket: opening, messages both ways, the server's close, and the constructor's and close's refusals, with runs/605/network.txt (script-api.md section 9.1; WebSockets standard section 3)
// Ticks: 90
// The declarations do not declare WebSocket, which section 9.1 offers; it is declared here for this page alone.
declare class WebSocket {
  constructor(url: string, protocols?: string | readonly string[]);
  readonly readyState: number;
  readonly protocol: string;
  binaryType: string;
  send(data: string | Uint8Array): void;
  close(code?: number, reason?: string): void;
  addEventListener(type: string, listener: (event: { readonly data?: unknown; readonly code?: number; readonly wasClean?: boolean; readonly reason?: string }) => void): void;
}
const ADDRESS = "wss://channel.test/net-chat";
/** WebSockets standard section 3: CONNECTING 0, OPEN 1, CLOSING 2, CLOSED 3. */
const CONNECTING = 0;
const OPEN = 1;
const CLOSED = 3;
const NORMAL_CLOSURE = 1000;
const CHECK_TICK = 40;
/** The name of what `run` threw, or "none". */
const thrown = (run: () => void): string => {
  try {
    run();
    return "none";
  } catch (error) {
    return (error as Error).name;
  }
};

const heard: string[] = [];
const socket = new WebSocket(ADDRESS, ["chat.v1"]);
socket.binaryType = "arraybuffer";
conformance.equal("net.socket.connecting", "-", "a new socket is CONNECTING", socket.readyState, CONNECTING);
// Section 3.1, send: while CONNECTING, an InvalidStateError.
conformance.throws("net.socket.send-connecting", "-", "send while CONNECTING is an InvalidStateError", "InvalidStateError", () => socket.send("too soon"));
socket.addEventListener("open", () => {
  heard.push(`open ${socket.readyState} ${socket.protocol}`);
  socket.send("hi");
  // Section 3.1, close: a code other than 1000 or 3000 to 4999 is an InvalidAccessError.
  conformance.equal("net.socket.close-code", "-", "close with code 999 is an InvalidAccessError", thrown(() => socket.close(999)), "InvalidAccessError");
  conformance.equal("net.socket.close-reason", "-", "close with a reason of 124 bytes, past 123, is a SyntaxError", thrown(() => socket.close(NORMAL_CLOSURE, "r".repeat(124))), "SyntaxError");
});
socket.addEventListener("message", (event) => {
  const data = event.data;
  heard.push(data instanceof ArrayBuffer ? `binary ${JSON.stringify(Array.from(new Uint8Array(data)))}` : `text ${String(data)}`);
});
socket.addEventListener("close", (event) => heard.push(`close ${String(event.code)} ${String(event.wasClean)} ${String(event.reason)} ${socket.readyState}`));

// Section 3.1 of the WebSockets standard: an address that is not ws:, wss:, http: or https:, one with a fragment, and
// a subprotocol named twice are each a SyntaxError.
conformance.throws("net.socket.scheme", "-", "an ftp: address is a SyntaxError", "SyntaxError", () => new WebSocket("ftp://channel.test/x"));
conformance.throws("net.socket.fragment", "-", "an address with a fragment is a SyntaxError", "SyntaxError", () => new WebSocket(`${ADDRESS}#part`));
conformance.throws("net.socket.protocol-twice", "-", "a subprotocol named twice is a SyntaxError", "SyntaxError", () => new WebSocket(ADDRESS, ["a", "a"]));

conformance.after(CHECK_TICK, "net.socket.check", () => {
  conformance.equal("net.socket.sequence", "-", "open with its subprotocol, the text and the binary message, then the server's clean close", heard, [`open ${OPEN} chat.v1`, "text hello", "binary [1,2]", `close ${NORMAL_CLOSURE} true bye ${CLOSED}`]);
});
conformance.finish();
