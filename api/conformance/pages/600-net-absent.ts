/*! nt { "api": 3, "renderer": "teletext" } */
// The network's globals are absent from a context whose manifest does not say network (script-api.md section 9.1)
// Ticks: 60
const scope = globalThis as unknown as Record<string, unknown>;
// Section 9.1: "in any other context they are absent, so that typeof fetch is "undefined" there".
conformance.equal("net.absent.fetch", "global.fetch", "typeof fetch is undefined without network in the manifest", typeof scope["fetch"], "undefined");
const NETWORK_GLOBALS = ["fetch", "Request", "Response", "Headers", "Blob", "File", "FormData", "ReadableStream", "WritableStream", "TransformStream", "TextDecoderStream", "TextEncoderStream", "EventSource", "WebSocket", "MessageEvent", "CloseEvent"];
conformance.equal("net.absent.all", "global.fetch,EventSource.constructor", "none of the network's globals is defined", NETWORK_GLOBALS.filter((name) => typeof scope[name] !== "undefined"), []);
// Section 9.1: "Every other global of this table is in every context, URL, URLSearchParams, TextEncoder and TextDecoder
// among them."
const EVERY_CONTEXT = ["URL", "URLSearchParams", "TextEncoder", "TextDecoder", "AbortController", "AbortSignal", "EventTarget", "Event", "CustomEvent", "DOMException", "setTimeout", "setInterval", "clearTimeout", "clearInterval", "queueMicrotask", "structuredClone", "atob", "btoa", "console", "reportError", "performance", "crypto"];
conformance.equal("net.absent.others-present", "-", "every other global of section 9.1's table is defined", EVERY_CONTEXT.filter((name) => typeof scope[name] === "undefined"), []);
// Section 9.1: "Nothing else of the web platform exists".
const NEVER = ["window", "document", "navigator", "location", "XMLHttpRequest", "localStorage", "indexedDB", "Worker", "importScripts", "WebAssembly", "Intl"];
conformance.equal("net.absent.platform", "-", "window, document, navigator, location, XMLHttpRequest, localStorage, indexedDB, Worker, importScripts, WebAssembly and Intl are all absent", NEVER.filter((name) => typeof scope[name] !== "undefined"), []);
conformance.finish();
