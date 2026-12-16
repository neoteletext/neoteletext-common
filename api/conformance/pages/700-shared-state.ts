/*! nt { "api": 3, "renderer": "teletext" } */
// State shared by the two levels, nt.shared, with the channel context's half in channel.ts (script-api.md section 3.6)
// Ticks: 120

/** The sharedchange event (section 3.6), which NtEventMap leaves out. */
interface SharedChangeEvent {
  readonly key: string;
}

const shared = nt.shared;
conformance.ok("shared.page.store", "Nt.shared", "nt.shared is the store, with get, set, delete and keys",
  ["get", "set", "delete", "keys"].every((name) => typeof conformance.read(shared, name) === "function"));
const heard: string[] = [];
conformance.call(nt, "addEventListener", "sharedchange", (change: SharedChangeEvent) => {
  heard.push(change.key);
});

// The channel context sets channel.value on pageshow (channel.ts); the page hears sharedchange and reads it.
const WAIT_TICKS = 30;
conformance.until(WAIT_TICKS, "shared.page.wait-channel", () => shared.get("channel.value") !== undefined, (held) => {
  const value = shared.get("channel.value");
  conformance.equal("shared.page.get-channel", "NtShared.get", "the page context reads the channel context's value", held ? value : "never set", { from: "channel", list: [1, 2, 3] });
  if (typeof value === "object" && value !== null) (value as { from: string }).from = "changed here";
  conformance.equal("shared.page.copy", "NtShared.get", "changing a value get gave changes nothing in the store", (shared.get("channel.value") as { from?: string } | undefined)?.from, "channel");
  conformance.ok("shared.page.heard-channel", "NtShared.set", "the page context heard sharedchange for the channel context's set", heard.includes("channel.value"), heard);
  conformance.returns("shared.page.set", "NtShared.set", "the page context sets a value", () => shared.set("page.ping", 1));
  // The channel answers page.ping by setting channel.pong and deleting channel.value.
  conformance.until(WAIT_TICKS, "shared.page.wait-pong", () => shared.get("channel.pong") !== undefined, (answered) => {
    conformance.equal("shared.page.get-pong", "NtShared.get", "the channel context's answer arrives", answered ? shared.get("channel.pong") : "never", 2);
    conformance.equal("shared.page.deleted", "NtShared.delete,NtShared.get", "a key the other context deleted reads undefined", shared.get("channel.value"), undefined);
    // Section 3.6: delivered to the other context in the same step, after the current callback.
    conformance.after(1, "shared.page.after-pong", () => {
      conformance.ok("shared.page.heard-delete", "NtShared.delete", "delete tells the other context as a set does", heard.filter((key) => key === "channel.value").length >= 2, heard);
      conformance.ok("shared.page.own-not-heard", "NtShared.set", "a context does not hear sharedchange for its own set", !heard.some((key) => key.startsWith("page.")), heard);
      bounds();
      shared.set("page.done", true);
      conformance.finish();
    });
  });
});

// Section 3.6: keys() in the order first set; no count of keys and no bound of the store's own on a key or a value:
// everything is charged against MAX_HOST_STATE_BYTES (64 MiB; TODO-8142, DEC-8338 item 4), and a set past it is a RangeError naming it that changes
// nothing. A set is one host call, so its key and value as JSON together are at most MAX_HOST_BYTES (262,144 bytes,
// sections 3.6 and 10.6), and a longer set is a RangeError naming that bound.
const MAX_HOST_STATE_BYTES = 67_108_864;
/** A value longer than MAX_HOST_BYTES (section 10.6), one character a byte. */
const LONG_VALUE_CHARS = 300_000;
const FILL_VALUE_CHARS = 200_000;
/** More sets of FILL_VALUE_CHARS than MAX_HOST_STATE_BYTES holds. */
const MOST_FILLS = Math.ceil(MAX_HOST_STATE_BYTES / FILL_VALUE_CHARS) + 2;
const REPLACED_CHARS = 1_000;

function bounds(): void {
  conformance.returns("shared.page.keys", "NtShared.keys", "keys() lists the page's key after the channel's", () => shared.keys(),
    (keys) => Array.isArray(keys) && keys.indexOf("channel.a") >= 0 && keys.indexOf("page.ping") > keys.indexOf("channel.a"));
  conformance.throws("shared.page.long-value", "NtShared.set", "a value longer than one host call's MAX_HOST_BYTES is a RangeError naming it (section 3.6)", "RangeError",
    () => shared.set("page.long", "v".repeat(LONG_VALUE_CHARS)), "MAX_HOST_BYTES");
  conformance.equal("shared.page.long-value-nothing", "NtShared.get", "the refused set changes nothing", shared.get("page.long"), undefined);
  shared.set("page.long", "v");
  shared.delete("page.long");
  conformance.equal("shared.page.delete", "NtShared.delete", "a deleted key reads undefined", shared.get("page.long"), undefined);

  shared.set("page.same", "s".repeat(REPLACED_CHARS));
  const before = nt.budget().hostBytes.used;
  shared.set("page.same", "t".repeat(REPLACED_CHARS));
  const after = nt.budget().hostBytes.used;
  conformance.ok("shared.page.replace", "NtShared.set,Budget.hostBytes", "a set that replaces a value of the same size is charged less than the value again", after - before < REPLACED_CHARS, after - before);
  shared.delete("page.same");

  let taken = 0;
  let refusal: unknown = "no refusal";
  for (let index = 0; index < MOST_FILLS; index += 1) {
    try {
      shared.set(`page.fill/${index}`, "f".repeat(FILL_VALUE_CHARS));
      taken += 1;
    } catch (error) {
      refusal = error;
      break;
    }
  }
  const message = refusal instanceof Error ? `${refusal.name}: ${refusal.message}` : String(refusal);
  conformance.ok("shared.page.state-bound", "NtShared.set", "sets past MAX_HOST_STATE_BYTES end in a RangeError naming it", message.startsWith("RangeError: MAX_HOST_STATE_BYTES"), { taken, message });
  conformance.ok("shared.page.state-bound-count", "NtShared.set", "sets of 200,000 characters are taken until about 64 MiB is held",
    taken > 0 && taken * FILL_VALUE_CHARS <= MAX_HOST_STATE_BYTES, taken);
  conformance.equal("shared.page.state-bound-nothing", "NtShared.get", "the refused set changes nothing", shared.get(`page.fill/${taken}`), undefined);
  for (let index = 0; index < taken; index += 1) shared.delete(`page.fill/${index}`);
  conformance.throws("shared.page.key-type", "NtShared.set", "a key that is no string is a wrong type, a TypeError", "TypeError", () => conformance.call(shared, "set", 5, 1));
}
