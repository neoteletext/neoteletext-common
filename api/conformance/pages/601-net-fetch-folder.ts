/*! nt { "api": 3, "renderer": "teletext", "network": true } */
// fetch of the channel's own files, data: and refused schemes and modes (script-api.md sections 9.1, 9.2 and 9.4 D5 and D10), run with the runner's --network folder
// Ticks: 120
/** api/conformance/files/net-data.json, which the build copies into the channel folder, byte for byte. */
const DATA = '{"net":"conformance"}';
/** The runner's channel address (section 16, --channel-url's default). */
const CHANNEL = "https://channel.test/";
const HTTP_OK = 200;
const HTTP_NOT_FOUND = 404;
const bytesOf = (text: string): number[] => Array.from(text, (character) => character.charCodeAt(0));

// Section 9.1: fetch is FETCH's; a channel's own file answers as its server would (the runner's folder mode).
conformance.resolves("net.folder.ok", "global.fetch,Response.ok,Response.status", "fetch of the channel's own file resolves ok with status 200", () => fetch(`${CHANNEL}net-data.json`), (response) => response.ok && response.status === HTTP_OK);
conformance.resolves("net.folder.body", "Response.arrayBuffer", "its body is the file's bytes", () => fetch(`${CHANNEL}net-data.json`).then((response) => response.arrayBuffer()), (buffer) => JSON.stringify(Array.from(new Uint8Array(buffer))) === JSON.stringify(bytesOf(DATA)));
// Section 9.2: a script's base URL is the address of its own file, so a relative address is the channel's.
conformance.resolves("net.folder.relative", "global.fetch,Response.status", "a relative address resolves against the script's own address", () => fetch("net-data.json"), (response) => response.status === HTTP_OK);
conformance.resolves("net.folder.missing", "global.fetch,Response.ok,Response.status", "a file the channel does not have answers 404, not ok", () => fetch(`${CHANNEL}net-no-such-file.json`), (response) => !response.ok && response.status === HTTP_NOT_FOUND);
// FETCH: a network error rejects with TypeError; the folder reaches nothing outside the channel.
conformance.rejects("net.folder.elsewhere", "global.fetch", "an address outside the channel, which the folder does not answer, rejects with TypeError", "TypeError", () => fetch("https://elsewhere.test/x"));
conformance.rejects("net.folder.no-argument", "global.fetch", "fetch with no address rejects with TypeError", "TypeError", () => conformance.call(globalThis, "fetch") as Promise<unknown>);
conformance.rejects("net.folder.bad-address", "global.fetch", "an address that does not parse rejects with TypeError", "TypeError", () => fetch("https://[bad"));
// Departure D10: data: is fetched; blob: and about: reject.
conformance.resolves("net.folder.data", "global.fetch,Response.arrayBuffer", "a data: address resolves with its bytes", () => fetch("data:text/plain,hi").then((response) => response.arrayBuffer()), (buffer) => JSON.stringify(Array.from(new Uint8Array(buffer))) === JSON.stringify(bytesOf("hi")));
conformance.rejects("net.folder.blob", "global.fetch", "a blob: address rejects with TypeError", "TypeError", () => fetch("blob:https://channel.test/0"));
conformance.rejects("net.folder.about", "global.fetch", "an about: address rejects with TypeError", "TypeError", () => fetch("about:blank"));
// Departure D5: mode no-cors rejects with TypeError.
conformance.rejects("net.folder.no-cors", "global.fetch", "mode no-cors rejects with TypeError", "TypeError", () => conformance.call(globalThis, "fetch", `${CHANNEL}net-data.json`, { mode: "no-cors" }) as Promise<unknown>);
conformance.finish();
