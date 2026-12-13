/*! nt { "api": 3, "renderer": "teletext", "network": true } */
// fetch: statuses, headers and failures, with runs/602/network.txt (script-api.md sections 9.1, 9.2 and 9.4 D8)
// Ticks: 120
// The declarations hold only the web APIs the examples use (api/signatures/nt-common.signatures.d.ts); AbortController
// and a response's headers, which section 9.1 offers, are declared here for this page alone.
declare class AbortController {
  readonly signal: object;
  abort(): void;
}
interface ResponseHeaders {
  get(name: string): string | null;
}
const CHANNEL = "https://channel.test/";
const HTTP_OK = 200;
const HTTP_NOT_FOUND = 404;
const HTTP_SERVER_ERROR = 500;
const BODY = '{"a":1}';
const bytesOf = (text: string): number[] => Array.from(text, (character) => character.charCodeAt(0));
const headersOf = (response: Response): ResponseHeaders => conformance.read(response, "headers") as ResponseHeaders;
/** What a request ended in: the status it resolved with, or the name of the error it rejected with. */
const outcome = (start: () => Promise<Response>): Promise<string> => start().then((response) => `status ${response.status}`, (error: unknown) => (error as Error).name);

conformance.resolves("net.fetch.ok", "global.fetch,Response.ok,Response.status", "a 200 answer resolves ok with status 200", () => fetch(`${CHANNEL}net-ok.json`), (response) => response.ok && response.status === HTTP_OK);
conformance.resolves("net.fetch.body", "Response.arrayBuffer", "the body is the answer's bytes", () => fetch(`${CHANNEL}net-ok.json`).then((response) => response.arrayBuffer()), (buffer) => JSON.stringify(Array.from(new Uint8Array(buffer))) === JSON.stringify(bytesOf(BODY)));
conformance.resolves("net.fetch.headers", "global.fetch", "the answer's headers are read by name, case-insensitively", () => fetch(`${CHANNEL}net-ok.json`).then(headersOf), (headers) => headers.get("Content-Type") === "application/json" && headers.get("x-conformance") === "kept");
conformance.resolves("net.fetch.head", "global.fetch,Response.status", "a HEAD request resolves with the head's status", () => conformance.call(globalThis, "fetch", `${CHANNEL}net-ok.json`, { method: "HEAD" }) as Promise<Response>, (response) => response.status === HTTP_OK);
// FETCH: an answer of any status resolves; ok is the 200 to 299 range.
conformance.resolves("net.fetch.not-found", "Response.ok,Response.status", "a 404 answer resolves, not ok, with status 404", () => fetch(`${CHANNEL}net-missing`), (response) => !response.ok && response.status === HTTP_NOT_FOUND);
conformance.resolves("net.fetch.server-error", "Response.ok,Response.status", "a 500 answer resolves, not ok, with status 500", () => fetch(`${CHANNEL}net-error`), (response) => !response.ok && response.status === HTTP_SERVER_ERROR);
// Section 9.2: a failure reaches the script only as TypeError, AbortError or TimeoutError.
conformance.rejects("net.fetch.network-failure", "global.fetch", "a network failure rejects with TypeError", "TypeError", () => fetch(`${CHANNEL}net-fail`));
conformance.resolves("net.fetch.timeout", "global.fetch", "the web client's timeout rejects with TypeError, AbortError or TimeoutError", () => outcome(() => fetch(`${CHANNEL}net-timeout`)), (name) => ["TypeError", "AbortError", "TimeoutError"].includes(name));
conformance.resolves("net.fetch.client-abort", "global.fetch", "the web client's abort rejects with TypeError, AbortError or TimeoutError", () => outcome(() => fetch(`${CHANNEL}net-abort`)), (name) => ["TypeError", "AbortError", "TimeoutError"].includes(name));
// FETCH section 4.2 and DOM section 3.2: the script's abort rejects the promise with the signal's reason, AbortError.
const controller = new AbortController();
const aborted = conformance.call(globalThis, "fetch", `${CHANNEL}net-slow`, { signal: controller.signal }) as Promise<Response>;
controller.abort();
conformance.rejects("net.fetch.script-abort", "global.fetch", "an abort before the answer rejects with AbortError", "AbortError", () => aborted);
// An address the table does not answer fails (the runner's mock table, section 16).
conformance.rejects("net.fetch.unanswered", "global.fetch", "a request no entry answers rejects with TypeError", "TypeError", () => fetch(`${CHANNEL}net-not-in-the-table`));
conformance.rejects("net.fetch.method", "global.fetch", "a method of CONNECT rejects with TypeError", "TypeError", () => conformance.call(globalThis, "fetch", `${CHANNEL}net-ok.json`, { method: "CONNECT" }) as Promise<unknown>);
conformance.finish();
