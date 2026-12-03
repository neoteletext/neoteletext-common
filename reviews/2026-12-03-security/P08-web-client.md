# P08: fetcher, web client and the engine web module

Target: neoteletext-browser branch reqresp at 70c0025c (the fetcher's `native/fetcher`); neoteletext-renderer-teletext at 4badd6dc (`neoteletext-web`, `neoteletext-transport`, `neoteletext-http3`, `neoteletext-local-access`).

## Coverage

**Read in full:** the web client in `native/fetcher/src/web/`: `client.rs`, `fetch.rs`, `connect.rs`, `local.rs`, `pool.rs`, `socket.rs`, `cookies.rs`, `policy.rs`, `rules.rs` and `limits.rs`. Also `native/fetcher/src/gateway.rs`, and in the engine `neoteletext-local-access` `space.rs` and `name.rs`, `neoteletext-http3` `qpack.rs` and `limits.rs`, and `neoteletext-transport` `tls.rs`.

**Read in part:** `cors.rs` (the CORS check and the exposed-headers filter), `sse.rs` and `coding.rs` (their bounds), the fetcher's `transport.rs` (its local-network checks), the trusted core's relay `core/src/trusted_core/scripts/web.rs`, `confine/src/linux.rs` (which roles get a memory limit), and the script host's request limits in `script/src/host/web.rs`. In the engine I read the redirect code (`agent/response.rs`) and the push handshake (`agent/push.rs`) to check the October findings.

**Dependencies checked against the lockfile:** h2 0.4.20, hyper 1.12.0, rustls 0.23.46, tokio 1.54.1, tokio-rustls 0.26.6, brotli-decompressor 6.3.2, flate2 1.1.10, cookie_store 0.22.1 and url 2.5.9. All of them are newer than the fixes for the known h2 problems (CONTINUATION flood, rapid reset). In hyper 1.12 the HTTP/2 client turns server push off itself (`enable_push(false)`), and its windows are 2 MiB per stream and 5 MiB per connection.

**Ran:** nothing. I built nothing, because the `/tmp` filesystem reported "Disk quota exceeded" during the review, so there was no room for a build target there. Every finding below comes from reading the code.

**Not covered:**
- The engine's own HTTP/1.1, WebSocket and server-sent-events parsers inside `neoteletext-web`. The October review covered them and they are fuzzed.
- The state machines of `neoteletext-http3` `client` and `stream`, and `neoteletext-transport` `quic`.
- The fetcher's `process.rs` and `tabs`, and the broker's `sockets.rs` connector.

**Checked and found sound:**
- **Local-network rule:**
  - A host is judged before any lookup.
  - Local names are refused: a name with one label, `.local`, `.lan`, `.home.arpa`, `.internal` and the other private suffixes.
  - Numeric last labels are refused.
  - Every resolved address is judged. If any address in an answer is refused, the whole answer is refused.
  - The peer is judged again after connecting, and again when a kept connection is reused.
  - Answers from different address spaces for the same address are refused, which covers DNS rebinding between a preflight and the request.
  - IPv6 forms are handled: IPv4-mapped, IPv4-compatible, NAT64 (both prefixes), 6to4 and Teredo.
  - Through a proxy, the client asks the proxy for the checked address and never for the name, so October M7 / F-17 is fixed.
  - The broker judges again outside the process.
- **TLS:** the Mozilla roots, no early data, and a refused certificate is a hard stop that nothing overrides.
- **Redirects:**
  - A redirect from https to http is refused.
  - `Authorization` is dropped when a redirect leaves the origin or the channel.
  - Credentials in a URL are refused on a CORS redirect.
  - The limit is 20 redirects.
  - The engine refuses an empty or non-UTF-8 `Location` (October W4 / F-44 fixed).
  - Forms no longer exist in the engine agent, so W2 has nothing left to apply to.
- **Cookies:**
  - The jar is per partition.
  - The public-suffix list is applied.
  - The `SameSite` rules for a cross-site request are applied both when cookies are stored and when they are sent.
  - The `__Host-` and `__Secure-` prefixes are enforced.
  - Size and count limits hold.
  - An `http` answer cannot replace a `Secure` cookie.
  - The engine ignores `Set-Cookie` on a push 101 (October W1 / F-15 fixed).
- **Limits on what a server sends:**
  - hyper is held to 128 headers and 64 KiB of head, and each name and value has its own bound.
  - A response with both `Content-Length` and `Transfer-Encoding` is refused.
  - Decoding is capped at a ratio of 100 to 1 and at 64 MiB, the gzip header is capped, and a body coded twice is refused.
  - A server-sent-events line, its data, type and ID are bounded. `Last-Event-ID` is sent only when it is a valid header value.
  - A WebSocket message is at most 1 MiB, extensions are refused, and so is a redirect of the handshake.
  - Header names and values set by a script are validated by `http`, so they cannot inject into the request.

## Findings

### P08-1 (medium): a compromised script host can grow the web client's memory without bound through request bodies it never finishes

**Where:** neoteletext-browser `native/fetcher/src/web/client.rs`.
- `handle`, the arm for `ToWebClient::Start` (lines 477-498), creates a `Live` entry for any admitted start. For a start with a body it parks the start in `live.upload` (line 496) and does not take one of the tab's places. That only happens later, in `serve` (line 403, `tab.enter()`).
- `handle`, the arm for `ToWebClient::RequestBody` (lines 499-508), appends each piece of the body until it reaches `stated()` (line 463). That is up to `MAX_REQUEST_BODY_BYTES` = 16 MiB for `BodySource::Stream`.
- The upload ends only when one of these arrives: `RequestBodyEnd`, `Abort`, `ContextCloses` or `TabCloses`.

**What is missing:** nothing counts the uploads that are open.
- The only bound is `Tab::admits`: a burst of 32 starts, then 32 starts a second (`MAX_REQUESTS_PER_SECOND`).
- The trusted core's relay (`core/src/trusted_core/scripts/web.rs` `relay_request`, lines 193-218) passes messages on without counting them.
- The web client process has no memory limit: `confine/src/linux.rs:47` applies `limit_memory` to `Role::Script` alone.

**Attacker:** a script host compromised by remote JavaScript. The script host is the helper that runs a channel's scripts. An uncompromised one keeps its own `MAX_REQUESTS_IN_FLIGHT` of 8 and the 16 MiB body bound (`script/src/host/web.rs:386`, `:641`), so ordinary page script cannot do this.

**Attack:** the compromised host sends `Start{body: Stream}` with a new ID, then 16 MiB of `RequestBody`, and never sends `RequestBodyEnd`. It repeats this at the admitted rate. After 10 seconds that is (32 + 32 × 10) × 16 MiB, about 5.5 GiB, held in the web client process. Growth continues at about 512 MiB a second until the machine runs out of memory.

**Effect:** the script host's own memory is limited to 128 MiB by the kernel. That limit exists to stop scripts from starving the machine (`script-api.md` section 11.1). This route moves the allocation into a sibling helper that has no such limit, so the out-of-memory killer, or swapping, reaches the user's other programs and the trusted core.

**Evidence:** read; nothing was run. Proving it would take one test in `client.rs` `tests` that sends `Start` and `RequestBody` messages through `run_with` with a piped input and watches the process's resident memory grow.

**Fix:**
1. Count open uploads against the tab. Either take the tab's place in `handle` when a body is announced (before `live.upload` is set), or bound the bytes held in `upload` across the whole tab, for example by `MAX_REQUESTS_IN_FLIGHT` × `MAX_REQUEST_BODY_BYTES` or by a total budget for the process. When the bound is passed, refuse with `Reason::Busy` or `Reason::TooLarge`.
2. As defence in depth, give the web client role a kernel memory limit like the script host's.

### P08-2 (low): the TLS session cache survives "forget" and is shared between requests with and without credentials

**Where:**
- neoteletext-browser `native/fetcher/src/web/connect.rs` `Settings::new` (lines 138-157) builds one `rustls::ClientConfig` for the process. The engine's `neoteletext-transport/src/tls.rs` `client_config` (lines 22-27) sets `Resumption::default()`, which is rustls's in-memory store of 256 sessions.
- `client.rs` `handle`, the arm for `ToWebClient::ForgetJar`, clears the jar, the preflights and `pool.forget()` (`pool.rs:307`). Its own comment says the connections are forgotten because "a server could know the viewer by" them. The TLS session store is not forgotten.
- `pool.rs` `Place.credentials` keeps connections with credentials apart from those without (the Fetch standard's connection-pool key). Both kinds still resume from the one session store.

**Attacker:** a site the viewer visits through a channel's scripts.

**Effect:**
- After the viewer forgets a channel's cookies, the next connection to the site resumes the TLS session that was issued before. The server can link the "new" viewer to the old one through its ticket.
- In the same way, a request made with `credentials: "omit"` can be linked to the viewer's credentialed identity.

This is a privacy defect within the site's own reach, so it is rated low.

**Evidence:** read; nothing was run.

**Fix:**
1. When forgetting, rebuild `tls` and `tls_http1` with a new resumption store.
2. Keep separate stores, or separate `ClientConfig`s, for `credentials: true` and `credentials: false`. Another option is to turn resumption off for connections without credentials.

### P08-3 (low): a declared-local fetch from an https channel sends its request in clear to a public host before the declaration is checked

**Where:**
- neoteletext-browser `native/fetcher/src/web/fetch.rs` `fetch` (line 683): the mixed-content refusal is skipped when `known_local(&request.url, start.target_space)` holds. That function returns true whenever the script declared `targetAddressSpace: "local"`.
- `Request::network` sends the request with `pool.send` (line 426) and only then calls `self.lands(answer.peer)` (line 428). That is where `is_as_declared` refuses a public peer.
- The WebSocket path checks first: `socket.rs:294` checks `is_as_declared` before writing the handshake.

**Attacker:** a script on any https channel. No local-access flag is needed, since public addresses are always reached.

**Effect:** `fetch("http://any-public-host/…", {targetAddressSpace: "local", method: "POST", body, credentials: "include"})` puts the full request on the network as plain HTTP: the URL, the body, and the host's cookies that are not `Secure`. Only then is it refused. The answer is thrown away, so nothing can be injected into the page, but the request is exposed to anyone on the path. That is the leak the mixed-content rule exists to prevent, and the WebSocket path does not allow it.

**Evidence:** read; nothing was run.

**Fix:** give `Outgoing` the declared space and refuse in `Pool::send` once the connection's peer is known. That means after `kept()` or `opened()` and before `send_request`, with `Reason::LocalRefused`, the same order the WebSocket path uses.

## October findings in this area

- **W1 / F-15:** fixed. The engine ignores `Set-Cookie` on the push 101, and the web client's jar is per partition.
- **W2 / F-16:** the engine has no form submission now. The web client follows the Fetch standard and keeps the https-to-http and `Authorization` rules.
- **W3 / F-13:** the browser's trusted core keeps the jar. The web client's `Jar::read_written` puts the record back through the same rules a server's cookie goes through, so a path longer than 1024 bytes would widen only within the same partition and the same host. No action is needed.
- **W4 / F-44:** fixed in `agent/response.rs` `redirect_location`.
- **M7 / F-17:** fixed. Names are judged before lookup, through a proxy too, and the proxy is asked for the checked address.
- **W5, W6, W7:** the fixes are present in the engine, with F-75 tests. The web client avoids them by construction: hyper skips 1xx responses, and `Last-Event-ID` must pass `is_header_value`.
