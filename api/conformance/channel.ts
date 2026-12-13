/*! nt { "api": 3 } */
// The channel-level script (script-api.md section 3.1): it checks what only the channel context can, and only while
// the page that asks for it is shown, so that every other page's run carries none of its lines.

// What the channel context does for page 700 (pages/700-shared-state.ts): its own identity, nt.page as the page shown,
// and the shared store with the page context (section 3.6). It logs nothing, and so needs no END, for any other page.
const SHARED_PAGE = "700";

/** The pageshow event (section 4.2), which NtEventMap leaves out: it is the channel context's alone. */
interface PageShowEvent {
  readonly page: { readonly number: string; readonly subpage: string | null; readonly url: string; readonly renderer: string };
}
/** The sharedchange event (section 3.6). */
interface SharedChangeEvent {
  readonly key: string;
}

// Section 3.3: in the channel context nt.page is null before the first pageshow.
const pageBeforeShow: unknown = nt.page;
const levelAtStart = nt.level;

function sharedPage(event: PageShowEvent): void {
  conformance.equal("shared.channel.level", "Nt.level", "the channel-level script runs in the channel context", levelAtStart, "channel");
  conformance.equal("shared.channel.page-before", "Nt.page", "in the channel context nt.page is null before the first pageshow", pageBeforeShow, null);
  conformance.equal("shared.channel.pageshow", "-", "pageshow names the page shown: its number, no sub-page, its renderer",
    [event.page.number, event.page.subpage, event.page.renderer], [SHARED_PAGE, null, "teletext"]);
  conformance.equal("shared.channel.page-now", "Nt.page,Nt.page.number,Nt.page.renderer", "after pageshow nt.page describes the page shown",
    [nt.page.number, nt.page.renderer], [SHARED_PAGE, "teletext"]);
  conformance.ok("shared.channel.channel", "Nt.channel,NtChannel.url,NtChannel.title", "the channel context has the channel's address and title",
    nt.channel.url.endsWith("/") && nt.channel.title === "Script API conformance", nt.channel);
  conformance.throws("shared.channel.title", "Nt.page.title", "only the page context sets the page's title: the channel context's is a TypeError", "TypeError", () => {
    nt.page.title = "from the channel";
  });
  // Section 3.10: the text tools are allowed in either context; the page shown is teletext, so widths are cells.
  conformance.returns("shared.channel.text", "NtText.measure", "the channel context measures text in the page's cells", () => Array.from(nt.text.measure(["ab", "abcd"])),
    (widths) => JSON.stringify(widths) === JSON.stringify([2, 4]));

  const shared = nt.shared;
  const heard: string[] = [];
  conformance.call(nt, "addEventListener", "sharedchange", (change: SharedChangeEvent) => {
    heard.push(change.key);
    if (change.key === "page.ping") {
      conformance.equal("shared.channel.get-page", "NtShared.get", "the channel context reads the page context's value", shared.get("page.ping"), 1);
      shared.set("channel.pong", 2);
      shared.delete("channel.value");
    }
    if (change.key === "page.done") {
      conformance.ok("shared.channel.own-not-heard", "NtShared.set", "a context does not hear sharedchange for its own sets and deletes",
        !heard.some((key) => key.startsWith("channel.")), heard);
      conformance.ok("shared.channel.heard-page", "NtShared.set", "the channel context heard the page context's set", heard.includes("page.ping"), heard);
      conformance.finish();
    }
  });

  // Section 3.6: anything JSON.stringify accepts; a value it does not is a TypeError and changes nothing.
  const value = { from: "channel", list: [1, 2, 3] };
  conformance.returns("shared.channel.set", "NtShared.set", "the channel context sets a JSON value", () => shared.set("channel.value", value));
  const first = shared.get("channel.value");
  conformance.equal("shared.channel.get", "NtShared.get", "get gives the value set", first, value);
  conformance.ok("shared.channel.fresh", "NtShared.get", "each get returns a fresh copy", first !== shared.get("channel.value") && first !== value);
  shared.set("channel.a", "a");
  shared.set("channel.b", "b");
  shared.set("channel.a", "again");
  conformance.equal("shared.channel.keys-order", "NtShared.keys", "keys() are in the order they were first set",
    shared.keys().filter((key) => key.startsWith("channel.")), ["channel.value", "channel.a", "channel.b"]);
  conformance.throws("shared.channel.set-undefined", "NtShared.set", "undefined, which JSON.stringify does not accept, is a TypeError", "TypeError", () => shared.set("channel.bad", undefined));
  conformance.throws("shared.channel.set-function", "NtShared.set", "a function is a TypeError", "TypeError", () => shared.set("channel.bad", () => 1));
  conformance.equal("shared.channel.refused-nothing", "NtShared.get", "a refused set changes nothing", shared.get("channel.bad"), undefined);
  conformance.equal("shared.channel.get-absent", "NtShared.get", "get of a key never set is undefined", shared.get("channel.never"), undefined);
}

conformance.call(nt, "addEventListener", "pageshow", (event: PageShowEvent) => {
  if (event.page.number === SHARED_PAGE) sharedPage(event);
});
