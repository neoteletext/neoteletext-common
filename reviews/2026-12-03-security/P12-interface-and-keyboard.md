# P12: Interface, trusted strip and phone keyboard

Browser `neoteletext-browser` branch `reqresp` at 70c0025c; engine `neoteletext-renderer-teletext` at 4badd6dc. Paths in the browser are relative to `native/`; engine paths start with `crates/`.

## Coverage

**Read:**

- `interface/src/app/{phone,clipboard,files}.rs`, `interface/src/keys.rs` (`phone_parts`).
- `interface-core/src/browser/{phone_keys,typing,address,toolbar,tips}.rs` and `interface-core/src/editor.rs` (`hidden`).
- `draw-raster/src/{lib,text}.rs`, covering font registration, the layout cache and text clipping, and the head of `draw-embedded/src/lib.rs`.
- `protocol/src/{keyboard,text}.rs` and `Fields::text`.
- `core/src/trusted_core/phone.rs`, `core/src/typing.rs` (`page_takes_keys`, `input_intent`), `core/src/session.rs` (`strip`, `tabs`), `core/src/session/channel.rs` (`set_name`) and `core/src/address.rs` (`parse`).
- `keyboard/src/{keyboard,main}.rs`.
- Engine `neoteletext-qrkeyboard`: `screen.rs`, `screen/{messages,relay}.rs`, `pairing.rs`, `crypto.rs`, the opener in `crypto/sealed.rs`, and the JSON reader in `json.rs`.
- The browser's `docs/security-analysis.md` section 7.1 (the layout review), `docs/sandboxing.md` section 7.6 (declarations), the interaction, hyperlinks, history and settings security documents' rows on a compromised interface, and the October `FIX-PLAN.md`.

**Ran:** nothing. Every question here was settled by reading. The fuzz targets `interface_messages`, `phone_keys`, `relay_messages` and `painter_calls` already exist, and I did not re-run them.

**Not covered:**

- winit's and arboard's own internals.
- fontique's system-font enumeration beyond its configuration.
- The interface's confinement profiles, which belong to the sandbox package.
- The hostile-interface harness's coverage (F-98).
- The rendering of every panel. Only the address field, the tips and the phone panel's route were read.

## October findings re-checked (all fixed, none regressed)

| Finding | What the code does now |
|---|---|
| F-20 | The core forwards only the keys in `PAGE_NAVIGATION_KEYS`, plus text digits, unless `page_takes_keys` (`core/src/trusted_core/phone.rs:150-163`, `Core::phone_said`). The interface sends phone keys to the page's rule table or to the page view alone, and drops them while a field, panel, list or the strip's question has the keys (`interface-core/src/browser/phone_keys.rs:59-104`). |
| F-26 | `watch_input` starts before `Screen::create` (`keyboard/src/keyboard.rs:96-97`). The core no longer waits on the keyboard: `phone_panel` reaps later and kills after `PHONE_END_GRACE`. |
| F-28 | `clean_name` uses `is_clean` (`protocol/src/keyboard.rs:184-187`). |
| F-36 | `hidden` covers the October list. `clean` cuts combining runs at 4 (`protocol/src/text.rs:21-39`). |
| F-38, F-39, F-71 | `Up` only for a held key (`screen/messages.rs:45-55`). The owner token is held to the id alphabet (`screen.rs:155-157`). Connected is reported only on the first sealed frame that opens. The comparison uses `subtle`. |
| F-40 | TLS errors become a fixed sentence (`keyboard/src/keyboard.rs:169-178`). |
| F-54 | The clipboard text is cut as soon as it is read (`interface/src/app/clipboard.rs:46-67`). |
| F-64 | The relay override is honoured only in debug builds (`core/src/trusted_core/phone.rs:27-29`). |

## Checked and sound

- **Fonts.** The interface registers only its two built-in fonts (`draw-raster/src/lib.rs:57-58,148-151`, `Painter::new`). Fallback goes to the operating system's fonts. Nothing a page or channel sends names or supplies a font, so a page cannot make the interface load a font of its choosing.
- **Text drawing.** Each string is laid out on one line and drawn inside its area's clip (`draw-raster/src/text.rs:92-130`, `draw_text`). The layout cache is bounded at 4,096 entries.
- **Bidirectional text, hidden characters and combining marks.** Text from a channel passes `clean` in the trusted core. Hosts are ASCII only (`core/src/address.rs:407`), and an address with a user name is refused (`:389-392`). The host, the parts before it and the parts after it are drawn as separate strings. A right-to-left title therefore reorders only within its own area.
- **Phone keys from a compromised keyboard process.** The core bounds every message (QR size, PIN digits, key name length and cleanliness, text length and controls). Input to a channel is rate-limited in the core (`core/src/typing.rs:805`, `input_intent`). Keys beyond page navigation reach a channel only through the open page's own rule table.
- **Pairing.** In no-PIN mode the key travels only in the QR's fragment, and a salt alone does not authenticate a phone. In PIN mode a four-digit PIN runs over SPAKE2 with five attempts, each counted when its share is sent. Sealed frames use counters that only increase, advanced only after authentication. JSON from the relay is bounded in items and depth.
- **A compromised interface.**
  - Through strip input it can do what the user can. This is documented as decision 33's accepted exposure and open decision 3.
  - It can declare any file path, but it can read only teletext files outside dot-folders and the browser's own folders (`sandboxing.md` section 7.6).
  - It cannot name a font, a write path, a viewer key or a secret through any `ToCore` message I read.

## Findings

### P12-1 (medium): a long host pushes the site's real domain out of the address field

**Where:**

- `neoteletext-browser` `native/interface-core/src/browser/address.rs:133-158`, `Browser::draw_address`, the branch for an address that is not being edited.
- The field's width is set in `native/interface-core/src/browser/toolbar.rs:81-144`, `draw_address_field`.
- The tab's fallback title comes from `native/core/src/session.rs:276`, `Session::tabs`.

**Attacker:** anyone who runs a web channel under a host they control. A wildcard DNS name is enough. No compromise is needed.

**What happens:**

- When the field is not being edited, the address is drawn from the field's left edge as three strings: what comes before the host, the host in full ink, and the rest dimmed. All three are clipped at the field's right edge. Nothing elides the text or keeps the end of the host in view.
- The address parser does not refuse a long host: labels of letters, digits and hyphens with no length bound beyond the address's own.
- So for a host such as `www.bbc.co.uk.ceefax-account-session-verify-0001.attacker.example`, the field shows the address's start with the host in full ink, `https://www.bbc.co.uk.ceefax-account-session-ver…`. The domain that actually serves the channel is clipped away, next to a valid padlock.
- The tab's title has the same problem when the channel gives no name of its own: `clean(host, MAX_TAB_TITLE)` keeps the start of the host.
- The tab's tip shows the whole address, but only after the pointer rests on the tab for half a second.

**Why it matters:** the host shown in full ink is the strip's statement of which site this is.

- The browser refuses Unicode hosts precisely so that no host can imitate another (REQ-749, DEC-2340).
- It refuses user names before the host for the same reason (`core/src/address.rs:389`).
- The layout review of 3 November (`docs/security-analysis.md` section 7.1) asks whether anything a channel controls can look like the strip, but it did not consider the host's own length.

**Evidence (by reading):**

- The field at the smallest window, 1,000 points wide:
  - Home ends at 8 + 4 × 44 = 184. The gear starts at 1000 − 3 × (8 + 44) = 844. The field runs from 200 to 828.
  - After the padding (12), the padlock (16) and its gap (12), and the star (44), the text area is about 240 to 784, which is 544 points.
- `ADDRESS` is monospace at 17 points. A system monospace face advances about 0.6 em, about 10.2 points, so the area holds about 53 characters.
- After `https://`, about 45 characters of host are visible, and fewer when the local-access, phone or typing badge is shown.
- A host of 46 or more characters therefore never shows its end. DNS allows hosts up to 253 characters.

**Reproduce:**

1. Serve a channel at `https://www.bbc.co.uk.ceefax-account-session-verify-0001.<attacker domain>/` with a valid certificate.
2. Open it in a window 1,000 points wide.
3. The field shows the padlock and `https://www.bbc.co.uk.ceefax-account-session-ver`. The attacker's domain is not visible.

**Fix:**

- In `draw_address` (not editing), when the scheme and host do not fit, draw the host's end, right-aligned up to its last character, with an ellipsis in front, and drop the path rather than any of the host. This is the rule browsers use: elide from the left of the host so that its end stays visible. Without a Public Suffix List (decision 62), keeping the whole end of the host visible is the safe form of it.
- Apply the same rule to the tab's fallback title in `Session::tabs`: keep the host's end, not its start.
- Add a test in `address.rs` with a host wider than the field: the host's last label must be drawn within the field's text area. The test fails on the current code.
