/*! nt { "api": 3, "renderer": "teletext" } */
// nt itself: the global, the channel, the page, the time, keys and the pointer as state (script-api.md sections 3.3 and 3.4)
// Ticks: 60

// Section 3.3: `nt` is a frozen object on the global object of each context.
conformance.ok("core.nt.global", "global.nt", "nt is an object on the global object", typeof nt === "object" && conformance.read(globalThis, "nt") === nt);
conformance.ok("core.nt.frozen", "global.nt", "nt is frozen (section 3.3)", Object.isFrozen(nt));

// Section 3.3: nt.hidden is true only inside visibilitychange handlers before a pause.
conformance.equal("core.nt.hidden", "Nt.hidden", "nt.hidden is false while the tab is shown", nt.hidden, false);

// Section 3.3: nt.channel is a frozen { url, title }: the channel's folder, ending in /, and its channel file's title.
const channel = nt.channel;
conformance.ok("core.channel.frozen", "Nt.channel", "nt.channel is frozen", Object.isFrozen(channel));
conformance.ok("core.channel.url", "Nt.channel,NtChannel.url", "nt.channel.url is an http: or https: address ending in /", /^https?:\/\/[^\s]+\/$/.test(channel.url), channel.url);
// The suite's channel.ttx names the channel (api/tools/conformance.mts, CHANNEL_NAME).
conformance.equal("core.channel.title", "Nt.channel,NtChannel.title", "nt.channel.title is the title the channel file gives", channel.title, "Script API conformance");

// Section 3.3: nt.page: number as three hexadecimal digits, sub-page null for a page with none, its file's address,
// the query without its "?" ("" when none), its renderer and its title.
const page = nt.page;
conformance.equal("core.page.number", "Nt.page,Nt.page.number", "nt.page.number is the page's three hexadecimal digits", page.number, "101");
conformance.equal("core.page.subpage", "Nt.page.subpage", "nt.page.subpage is null for a page with no sub-page", page.subpage, null);
conformance.ok("core.page.url", "Nt.page.url", "nt.page.url is an address within the channel's folder", typeof page.url === "string" && page.url.startsWith(channel.url), page.url);
conformance.equal("core.page.query", "Nt.page.query", "nt.page.query is empty when the page was opened with no query", page.query, "");
conformance.equal("core.page.renderer", "Nt.page.renderer", "nt.page.renderer is the manifest's renderer", page.renderer, "teletext");
conformance.ok("core.page.title-type", "Nt.page.title", "nt.page.title is a string", typeof page.title === "string", page.title);

// Section 3.3 and 10.6: the page context sets the title, at most MAX_TITLE_BYTES (255) of UTF-8 with no control
// character.
const MAX_TITLE_BYTES = 255;
conformance.returns("core.page.title-set", "Nt.page.title", "the page context sets its title", () => {
  page.title = "Conformance 101";
  return page.title;
}, (title) => title === "Conformance 101");
conformance.returns("core.page.title-bound", "Nt.page.title", "a title of MAX_TITLE_BYTES bytes is taken", () => {
  page.title = "t".repeat(MAX_TITLE_BYTES);
  return page.title.length;
}, (length) => length === MAX_TITLE_BYTES);
// Two bytes a character: 128 characters of "é" are 256 bytes, one past the bound in bytes though not in characters.
conformance.throws("core.page.title-past", "Nt.page.title", "a title one byte past MAX_TITLE_BYTES is a RangeError naming it", "RangeError", () => {
  page.title = "é".repeat(Math.floor(MAX_TITLE_BYTES / 2) + 1);
}, "MAX_TITLE_BYTES");
conformance.throws("core.page.title-control", "Nt.page.title", "a title holding a control character is a TypeError", "TypeError", () => {
  page.title = "bell\u0007";
});
conformance.equal("core.page.title-unchanged", "Nt.page.title", "a refused title changes nothing (section 3.8)", page.title, "t".repeat(MAX_TITLE_BYTES));

// Section 3.3: nt.now() is the context's tick count, an int; tick 0 is the first step.
const start = nt.now();
conformance.ok("core.now.int", "Nt.now", "nt.now() is a whole number, 0 or more", Number.isInteger(start) && start >= 0, start);
const WAIT_TICKS = 3;
conformance.after(WAIT_TICKS, "core.now.later", () => {
  conformance.equal("core.now.advances", "Nt.now", "nt.now() has advanced by the ticks a timer of that many ticks waited", nt.now() - start, WAIT_TICKS);
});

// Section 3.4: only claimed keys are visible; an unclaimed key is never down. This page claims none.
conformance.equal("core.keys.down-unclaimed", "Nt.keys,Nt.keys.down", "an unclaimed key is never down", nt.keys.down("Enter"), false);
conformance.equal("core.keys.pressed-unclaimed", "Nt.keys,Nt.keys.pressed", "an unclaimed key is never pressed", nt.keys.pressed("Enter"), false);

// Section 3.4: with the manifest's pointer "none", inside is false, the numbers zero and target null.
const pointer = nt.pointer;
conformance.equal("core.pointer.none", "Nt.pointer,NtPointerState.x,NtPointerState.y,NtPointerState.buttons,NtPointerState.inside,NtPointerState.target",
  "with pointer none the pointer is outside, all zero, over nothing", [pointer.x, pointer.y, pointer.buttons, pointer.inside, pointer.target], [0, 0, 0, false, null]);

// Section 4.3: the manifest's pointer, wheel, keys and text are the ceiling: a listener for an event the manifest did
// not claim is a TypeError. Keys and text are heard on nt alone, so the rule holds for nt's own listeners as well as
// for a renderer's `on` (DEC-7834 item 9).
conformance.throws("core.listen.pointer-unclaimed", "Nt.addEventListener,NtEventMap.pointerdown", "a pointerdown listener without the manifest's pointer claim is a TypeError", "TypeError",
  () => nt.addEventListener("pointerdown", () => undefined));
conformance.throws("core.listen.wheel-unclaimed", "Nt.addEventListener,NtEventMap.wheel", "a wheel listener without the manifest's wheel claim is a TypeError", "TypeError",
  () => nt.addEventListener("wheel", () => undefined));
// The same at the renderer's `on`, on a sprite that is detectable and whose wheel is set, so that the manifest's
// claim is the only reason left to refuse.
/** The sprite's one frame: a passive object of one character, an asterisk (EN 300 706 Table 35, G0 code 2/10). */
const ASTERISK = 0x2a;
nt.teletext.defineObject("core-mark", { type: "passive", triplets: [{ function: "g0Character", column: 0, code: ASTERISK }] });
// Row 20, columns 30 and 31: clear of everything this page writes (section 4.4's rows 1 to 23).
nt.teletext.sprite("core-sprite", { frames: ["core-mark"], row: 20, column: 30, rows: 1, columns: 2, detectable: true, wheel: true });
conformance.throws("core.listen.on-pointer-unclaimed", "Teletext.on,NtEventMap.pointerdown", "a pointerdown listener by on, on a detectable sprite, without the manifest's pointer claim is a TypeError", "TypeError",
  () => nt.teletext.on("pointerdown", "core-sprite", () => undefined));
conformance.throws("core.listen.on-wheel-unclaimed", "Teletext.on,NtEventMap.wheel", "a wheel listener by on, on a sprite whose wheel is set, without the manifest's wheel claim is a TypeError", "TypeError",
  () => nt.teletext.on("wheel", "core-sprite", () => undefined));

// Section 3.1: the manifest's tick 0 asks for no tick events. A listener is either refused or never called.
let ticksHeard = 0;
let tickRefused = false;
try {
  nt.addEventListener("tick", () => {
    ticksHeard += 1;
  });
} catch (error) {
  tickRefused = error instanceof TypeError;
}
conformance.after(WAIT_TICKS, "core.tick.none-later", () => {
  conformance.ok("core.tick.none", "NtEventMap.tick", "with the manifest's tick 0 no tick event is delivered", tickRefused || ticksHeard === 0, { tickRefused, ticksHeard });
});

// Section 3.3: the API of the page's renderer; using another renderer's throws TypeError.
conformance.ok("core.renderer.own", "Nt.teletext", "nt.teletext is an object on a teletext page", typeof nt.teletext === "object" && nt.teletext !== null);
conformance.throws("core.renderer.regis", "Nt.regis", "using nt.regis on a teletext page is a TypeError", "TypeError", () => nt.regis.screen([]));
conformance.throws("core.renderer.naplps", "Nt.naplps", "using nt.naplps on a teletext page is a TypeError", "TypeError", () => nt.naplps.repaint([]));
conformance.ok("core.sound.present", "Nt.sound", "nt.sound is an object (section 3.5)", typeof nt.sound === "object" && nt.sound !== null);
conformance.ok("core.text.present", "Nt.text", "nt.text is an object (section 3.10)", typeof nt.text === "object" && nt.text !== null);
conformance.ok("core.ui.present", "Nt.ui", "nt.ui is an object in the page context (section 8)", typeof nt.ui === "object" && nt.ui !== null);

// Section 3.3: navigate throws TypeError for an address that is not http: or https:, and a target that is no string
// is a wrong type (section 3.8). To another channel it is allowed only while a keydown, pointerup or component
// activation is handled; the specification names no error for that refusal, so any error is taken.
conformance.throws("core.navigate.type", "Nt.navigate", "navigate with a number is a TypeError", "TypeError", () => conformance.call(nt, "navigate", 100));
conformance.throws("core.navigate.scheme", "Nt.navigate", "navigate to a javascript: address is a TypeError", "TypeError", () => nt.navigate("javascript:void 0"));
conformance.throws("core.navigate.ftp", "Nt.navigate", "navigate to an ftp: address is a TypeError", "TypeError", () => nt.navigate("ftp://example.com/"));
let leftWithoutActivation: unknown = "no error";
try {
  nt.navigate("https://example.com/other-channel/");
} catch (error) {
  leftWithoutActivation = error;
}
conformance.ok("core.navigate.activation", "Nt.navigate", "navigate to another channel outside a key press or pointer release is refused",
  leftWithoutActivation instanceof Error, String(leftWithoutActivation));

conformance.finish();
