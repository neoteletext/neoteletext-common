# A channel's back end

Most of a channel needs no server program at all. Its pages are files, its scripts run in the viewer's browser, and any web server that serves files serves it. A back end is needed only for what one viewer's browser cannot do alone: anything **shared between viewers** (a guestbook, a poll, a hall of fame, a wall everyone draws on), anything **kept for a viewer between visits** on the server's side, and **live data** that a server has to gather or push.

NeoTeletext has two generic back ends for that, and a channel's server side is an ordinary web application on one of them:

| | `neoteletext-backend-python` | `neoteletext-backend-node` |
|---|---|---|
| Runs on | Python 3.12 or later, standard library only | Node 22.18 or later (tested on Node 24), Node's own modules only; TypeScript run by Node's type stripping, nothing compiled |
| An app is | A WSGI application (PEP 3333) | A module whose default export is a Node request handler, `(request, response)` |
| Event streams (Server-Sent Events) | Yes | Yes |
| WebSockets | No: the standard library has no WebSocket server | Only through an app's own `upgrade(request, socket, head)`, which needs a WebSocket library, and choosing one is the owner's decision. Use event streams |
| Storage | A small key-value store on SQLite, one per app | The same, on `node:sqlite` |

Neither knows anything of teletext. They do not build pages, read page files, speak any NeoTeletext protocol or know what a channel is: to them a channel's files are ordinary files and its back end an ordinary web app (DEC-7644). They replace the retired Rust server, `neoteletext-app-server`, whose channel programs, program protocol and kits are gone. Read [`creating-a-channel.md`](creating-a-channel.md) first: this guide assumes a built channel in `dist/<name>/`.

The facts below were read on 13 December 2026 from neoteletext-backend-python at `5a5f1c0`, neoteletext-backend-node at `ec9325d`, neoteletext-channel-home at `6047b66` and the channels' `backend/` folders. The Python back end was run once, with no apps, to serve a built channel for [`getting-started.md`](getting-started.md); nothing else here was run for this guide.

## 1. How a page reaches its back end

A page's script calls its back end with the web's own `fetch`, `EventSource` and, where a server offers one, `WebSocket` ([`script-api.md`](../docs/script-api.md) section 9). Three rules shape every back end:

1. **The script must ask for the network.** Its manifest says `"network": true`; without it, `fetch`, `EventSource` and `WebSocket` do not exist in the script.
2. **Mount the app inside the channel's folder.** A request to an address under the channel's own folder is same-origin. A request to the same host outside the folder is treated as cross-origin, with CORS, preflights and no cookies unless the server allows them (script-api.md section 2, P1, P2 and departure D1). So a channel at `https://app.neottx.com/regisdemo/` mounts its wall at `/regisdemo/api/wall`, and the page asks for `api/wall`. An address with no folder is resolved against the script's own address, which is in the channel's folder.
3. **Cookies are the server's alone.** The browser keeps one cookie jar for each channel, sends the channel's cookies with its requests, and gives a script no way to read or write them: there is no `document.cookie`, and `Set-Cookie` is never visible in a response's headers (script-api.md section 9.3). A back end that needs to know a viewer again sets its own cookie on the viewer's first request. The channels' apps all set it as `HttpOnly; SameSite=Lax; Path=<the app's mount>`, with `Secure` when the request came over `https`.

The page side of an app is short:

```ts
/*! nt
{ "api": 3, "renderer": "teletext", "network": true, "keys": ["Enter"] }
*/
// The counter of section 2, from the page that shows it.
const tt = nt.teletext;
const COUNTER = "api/counter";

function show(count: number): void {
  tt.page.clear(5, 5);
  tt.page.put(5, 1, "Pressed " + String(count) + " times", { foreground: "white" });
}

interface Counter {
  count: number;
}

function isCounter(value: unknown): value is Counter {
  return value !== null && typeof value === "object" && typeof (value as { count?: unknown }).count === "number";
}

// Every viewer's presses, as they happen.
const events = new EventSource(COUNTER + "/events");
events.addEventListener("message", (event) => {
  const value: unknown = JSON.parse(event.data);
  if (isCounter(value)) show(value.count);
});

nt.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" || event.repeat) return;
  event.preventDefault();
  fetch(COUNTER, { method: "POST" }).catch(() => {
    tt.page.put(7, 1, "The counter did not answer.", { foreground: "red" });
  });
});
```

What comes back from a server is outside input: check its shape before using it, as `isCounter` does. A failed request reaches a script as a `TypeError` with no detail, on purpose: the reason is kept for the developer, never given to the script ([`script-api.md`](../docs/script-api.md) section 11.3). The runner's report counts the requests that went unanswered ([`debugging.md`](debugging.md) section 5).

## 2. An app on the Python back end

An app is a WSGI application. It is given every request whose path is its mount or lies under it (`/api` takes `/api` and `/api/x`, never `/apis`); the longest mount wins, and apps come before static files. It sees its mount as `SCRIPT_NAME`, the rest of the path as `PATH_INFO`, the client's address as `REMOTE_ADDR` and the client's scheme as `wsgi.url_scheme`, both taken from the proxy in front when the proxy is trusted. Its body, `wsgi.input`, ends at the request's `Content-Length`.

The package `neoteletext_backend` gives an app its helpers:

| Helper | What it does |
|---|---|
| `app_context(environ)` | The app's `AppContext`: `name`, `mount`, `data_dir`, `settings` (the configuration's JSON object), `events` and `store`. Keep state here, not in module globals, since one module may be mounted twice |
| `read_json(environ, max_bytes)` | The request's JSON body; raises `HttpError` 415 when it is not `application/json`, 413 when it is longer, 400 when it is not JSON |
| `json_answer(start_response, value, status=HTTPStatus.OK, headers=())` | Answers `value` as JSON with `Cache-Control: no-store`. It does not drop the body for HEAD: return `[]` for a HEAD yourself |
| `HttpError(status, message, headers=())`, `error_answer(start_response, error)` | A refusal, answered as `{"error": message}` |
| `context.events` | Server-Sent Events: `events.stream(start_response, first)` answers an `EventSource` with `first` as its first event, `events.publish(data, event=None, event_id=None)` sends to every listener. A heartbeat goes every 15 seconds, a listener more than 64 events behind is dropped, and one past `max_event_streams` is answered 503. Each open stream holds a thread |
| `context.store` | A SQLite file, `data_dir/store.sqlite3`: `get(key)` (None when absent), `set(key, value)`, `delete(key)`, `items(prefix, limit)`, and `with store.transaction():`. Keys are 1 to 256 bytes, values JSON of at most 64 KiB |

There is no cookie helper: read `environ["HTTP_COOKIE"]` with `http.cookies.SimpleCookie` and add a `Set-Cookie` header yourself.

A counter every viewer shares, `backend/counter.py` in the channel's repository:

```python
"""A counter every viewer shares: GET reads it, POST adds one, GET MOUNT/events streams it."""

from __future__ import annotations

from http import HTTPStatus
from typing import TYPE_CHECKING

from neoteletext_backend import HttpError, app_context, error_answer, json_answer

if TYPE_CHECKING:
    from collections.abc import Iterable
    from wsgiref.types import StartResponse, WSGIEnvironment

    from neoteletext_backend import Store

COUNT_KEY = "count"
EVENTS_PATH = "/events"


def _count(store: Store) -> int:
    count = store.get(COUNT_KEY)
    return count if isinstance(count, int) and not isinstance(count, bool) else 0


def _route(environ: WSGIEnvironment, start_response: StartResponse) -> Iterable[bytes]:
    context = app_context(environ)
    method = environ["REQUEST_METHOD"]
    path = environ.get("PATH_INFO", "")
    if path == EVENTS_PATH and method == "GET":
        return context.events.stream(start_response, {COUNT_KEY: _count(context.store)})
    if path not in {"", "/"}:
        raise HttpError(HTTPStatus.NOT_FOUND, "no such path")
    if method == "POST":
        with context.store.transaction():
            count = _count(context.store) + 1
            context.store.set(COUNT_KEY, count)
        context.events.publish({COUNT_KEY: count})
        return json_answer(start_response, {COUNT_KEY: count})
    if method in {"GET", "HEAD"}:
        body = json_answer(start_response, {COUNT_KEY: _count(context.store)})
        return [] if method == "HEAD" else body
    raise HttpError(HTTPStatus.METHOD_NOT_ALLOWED, "GET, HEAD or POST", [("Allow", "GET, HEAD, POST")])


def application(environ: WSGIEnvironment, start_response: StartResponse) -> Iterable[bytes]:
    try:
        return _route(environ, start_response)
    except HttpError as error:
        return error_answer(start_response, error)
```

The real apps to read are `neoteletext-channel-regisdemo/backend/wall.py` (the visitors' wall of page 331: a store read and written in one transaction, a body checked to the byte, an event stream) and `neoteletext-backend-python/examples/poll.py` (the component library's poll, with a viewer's ballot kept by the app's own cookie). Each has its tests beside it.

**Running it.** There is nothing to install. Write a configuration beside the app (section 4) and run the server from anywhere:

```sh
python3 ../neoteletext-backend-python/serve.py backend/site.json
```

The server finds an app's module, `"module": "counter:application"`, beside its configuration file. Stop it with Ctrl-C or SIGTERM. A faulty configuration stops it at once with exit status 2 and the fault on standard error.

## 3. An app on the Node back end

An app is a module whose default export is a handler `(request, response)`, as `http.createServer` takes, which may return a promise. It sees `request.url` exactly as sent, its mount included. An app that throws, or whose promise rejects, is answered 500 and logged.

The helpers are in the server's own `src/app.ts`: `appContext(request)` (the same `name`, `mount`, `dataDir`, `settings`, `events` and `store` as Python's), `clientOf(request)` (`{ address, scheme }`), `readJson(request, mostBytes)` (the same refusals), `sendJson(response, status, value, headers)` (which sends the headers alone for HEAD), `sendError(response, error)`, `readCookies(request)` (a `Map`; the first of a repeated name wins) and `HttpError(status, message)`. Events are `context.events.follow(request, response, first)`, which answers 503 and returns false when the stream bound is reached, and `context.events.publish({ data, event, id })`. The store is `context.store` with `get`, `set`, `delete`, `items` and `transaction(() => ...)`.

**An app in a channel's repository imports the helpers from the server's checkout by path**, because the server knows each request through its own instance of that module; the server's checkout is beside the channel's (neoteletext-channel-oldhackaday's `backend/server.ts` does this). The same counter, `backend/counter.ts`:

```ts
// A counter every viewer shares: GET reads it, POST adds one, GET MOUNT/events streams it.
import type { IncomingMessage, ServerResponse } from "node:http";
import { appContext, HttpError, sendError, sendJson, type Store } from "../../neoteletext-backend-node/src/app.ts";

const COUNT_KEY = "count";
const EVENTS_PATH = "/events";

function countOf(store: Store): number {
  const count = store.get(COUNT_KEY);
  return typeof count === "number" ? count : 0;
}

export default function counter(request: IncomingMessage, response: ServerResponse): void {
  const context = appContext(request);
  const path = (request.url ?? "").split("?")[0] ?? "";
  const rest = path.slice(context.mount.length);
  try {
    if (rest === EVENTS_PATH && request.method === "GET") {
      context.events.follow(request, response, { data: { count: countOf(context.store) } });
    } else if (rest !== "" && rest !== "/") {
      throw new HttpError(404, "no such path");
    } else if (request.method === "POST") {
      const count = context.store.transaction(() => {
        const next = countOf(context.store) + 1;
        context.store.set(COUNT_KEY, next);
        return next;
      });
      context.events.publish({ data: { count } });
      sendJson(response, 200, { count });
    } else if (request.method === "GET" || request.method === "HEAD") {
      sendJson(response, 200, { count: countOf(context.store) });
    } else {
      sendError(response, new HttpError(405, "GET, HEAD or POST"), { Allow: "GET, HEAD, POST" });
    }
  } catch (error) {
    if (!(error instanceof HttpError)) throw error;
    sendError(response, error);
  }
}
```

The real apps to read are `neoteletext-backend-node/examples/poll.ts` (the poll), `neoteletext-channel-audiodemo/backend/listeners.ts` (a live count of listeners as an event stream, kept in memory, with no helpers at all) and `neoteletext-channel-hackaday/backend/app.ts` (read-only JSON over a large dataset).

**Running it:**

```sh
node ../neoteletext-backend-node/src/main.ts backend/site.json
```

A module is named by its file, relative to the configuration: `"module": "counter.ts"`.

## 4. The configuration

Both back ends read the same JSON configuration; only an app's `module` differs. Unknown keys are refused, and so is the whole file on any fault. Relative paths are taken from the configuration file's own folder. Only `root` is required.

A channel's own configuration for local work, as neoteletext-channel-regisdemo's `backend/site.json` has it:

```json
{
  "listen": { "host": "127.0.0.1", "port": 8090 },
  "root": "../dist",
  "media_types": "media-types.json",
  "data": "../tmp/backend-data",
  "trusted_proxies": ["127.0.0.1/32", "::1/128"],
  "cors": { "origins": [], "credentials": false },
  "apps": [{ "name": "regis-wall", "mount": "/regisdemo/api/wall", "module": "wall:application", "settings": {} }]
}
```

With `root` at `dist`, the channel built into `dist/regisdemo/` is served at `/regisdemo/`, beside its app.

| Key | Meaning | Default |
|---|---|---|
| `listen.host`, `listen.port` | Where to listen; a host with `:` is IPv6 | `127.0.0.1`, `8080` |
| `root` | The folder of static files | Required |
| `media_types` | A JSON file mapping extensions to media types | None: every file is `application/octet-stream` |
| `index_files` | What a folder's address ending in `/` serves, the first that exists | `["index.html"]` |
| `data` | Where each app's data folder is made, as `data/<name>/`, mode 0700 | `data` |
| `trusted_proxies` | Addresses or networks whose `X-Forwarded-For` and `X-Forwarded-Proto` are believed | Loopback |
| `cors.origins` | Origins whose pages may read answers | None |
| `cors.credentials` | Whether those origins may send cookies | `false` |
| `cors.methods`, `cors.headers`, `cors.max_age_seconds` | What a preflight allows, and for how long | The six usual methods, `Content-Type`, 600 |
| `limits.max_body_bytes` | A larger request body is refused with 413 | 1 MiB |
| `limits.max_header_bytes` | A larger request line and headers are refused with 431 | 16 KiB |
| `limits.max_event_streams` | Event streams an app may hold open; past it, 503 | 256 |
| `limits.request_timeout_seconds` | Python drops a connection silent this long; Node answers 408 to a request not received whole in this time | 30 |
| `limits.max_connections` | Connections open at once; one past it is closed unanswered and logged | 1024 |
| `apps` | Each app: `name` (its data folder; `a-z`, `0-9`, `_` and `-`, at most 64), `mount` (a path with no final `/`), `module` and `settings` (any JSON object) | None |

**Media types.** The browser refuses a file served with the wrong type and never sniffs, so give the back end a mapping. `neoteletext-backend-python/examples/media-types.neoteletext.json` is the one every channel uses:

```json
{ ".tti": "text/x-teletext-tti", ".t42": "application/x-teletext-t42", ".sub": "text/plain; charset=utf-8", ".ttx": "application/json", ".txt": "text/plain; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".ttau": "application/x-teletext-audio", ".json": "application/json", ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".ico": "image/x-icon" }
```

**Static files.** Both serve GET and HEAD alone (405 otherwise), never list a folder, refuse a path segment that is empty, starts with a dot or holds `/`, `\` or NUL, and follow no symbolic link out of the root. They send a strong `ETag`, `Last-Modified` and `Cache-Control: no-cache`, answer conditional requests (304 and 412) and single byte ranges (206 and 416), which a streamed sound file needs. A request body must state its `Content-Length` (411 otherwise). Neither does TLS, HTTP/2 or compression: the proxy in front ends TLS.

**Logging.** One line a request on standard error, in UTC:

```text
2026-12-03T11:27:05Z 203.0.113.9 "GET /home/100.tti" 200 1234 1ms
```

**Where the two differ:** Node sends `X-Content-Type-Options: nosniff` with every file and Python does not; Python's `json_answer` leaves HEAD to the app; Python apps see a decoded `PATH_INFO` after the mount, Node apps the raw `request.url` with the mount.

## 5. Testing an app

Each back end has a commit gate (`scripts/check.sh`) with strict type checks, a linter and its tests, and the channels' apps have tests beside them: `neoteletext-channel-regisdemo/backend/test_wall.py` starts the real server on its configuration and drives the wall over HTTP. To try an app by hand, run its configuration and ask it with `curl`:

```sh
curl -s http://127.0.0.1:8090/regisdemo/api/wall
curl -s -X POST http://127.0.0.1:8090/regisdemo/api/wall
curl -sN http://127.0.0.1:8090/regisdemo/api/wall/events
```

To try it from its page, open the channel in the browser at `http://127.0.0.1:8090/regisdemo/` ([`debugging.md`](debugging.md) section 2 says how to let the browser reach a server on your own machine). The standalone script runner answers a page's requests from a table you give it, or with `--network live` lets it reach your server, unconfined ([`debugging.md`](debugging.md) section 6).

## 6. Deploying

Every NeoTeletext channel is served at `https://app.neottx.com/<short name>/`, its short name its repository's name without `neoteletext-channel-`, and its back-end apps under `/<short name>/api/` (DEC-7691). One site configuration serves them all, in neoteletext-channel-home's `deploy/`:

- **Two back ends on loopback.** The Python back end on `127.0.0.1:8301` serves every channel's static files and the Python apps (`deploy/python/site.json`); the Node back end on `127.0.0.1:8302` serves the same files and the Node apps (`deploy/node/site.json`). `test/deploy.test.ts` checks that the configurations agree.
- **Caddy in front.** `deploy/Caddyfile` is a snippet a Caddy site imports with `import neoteletext_channels`. It sends the Node apps' mounts to port 8302 and everything else to 8301:

```
(neoteletext_channels) {
	@node_apps path /audiodemo/api/* /hackaday/api /hackaday/api/* /oldhackaday/api/*
	handle @node_apps {
		reverse_proxy 127.0.0.1:8302
	}
	handle {
		reverse_proxy 127.0.0.1:8301
	}
}
```

  Caddy's `reverse_proxy` passes an event stream through as it comes and sends `X-Forwarded-For` and `X-Forwarded-Proto`, which both back ends believe from loopback alone.
- **The site folder is assembled** from the channels' checkouts, side by side in one folder, each already built:

```sh
node deploy/assemble.ts
(cd site/python && python3 ../../../neoteletext-backend-python/serve.py site.json)
(cd site/node && node ../../../neoteletext-backend-node/src/main.ts site.json)
```

  `assemble.ts` writes `site/public/<name>/` from each channel's `dist/<name>/`, copies the Python apps into `site/python/<channel>/` (so two channels' modules of one name, a poll for instance, never meet), points `site/node/site.json` at the Node apps where they are, copies the media-type mapping, and keeps `site/data/`, the apps' stores, from one assembly to the next. Run each back end from its own folder, as above.
- **Checking it.** `node deploy/check-site.ts BASE`, with `BASE` a local Caddy's address or `https://app.neottx.com/`, asks every channel for its `channel.ttx` and first page and draws the page with `neottx render`, checks that every app answers as JSON or as an event stream, and fetches streamed sound files whole and by range.

**To add a channel's app** to the deployment: put it in your channel's `backend/`, add its entry (name, mount under `/<short name>/api/`, module, settings) to `deploy/python/site.json` or `deploy/node/site.json`, and for a Node app add its mount to the Caddyfile's `@node_apps` too; the deployment test checks that the three agree.

**What is not yet written down.** As of 13 December 2026 the site has been assembled and checked through Caddy on a development machine, and the move of app.neottx.com from the Rust server to this layout (with the Caddy configuration saved first, so that the move can be undone) is planned in neoteletext-browser's `tmp/channel-migration-2026-12/PLAN.md` and not recorded as done. How the two back-end processes are kept running on the production host (a service manager's units, or a container) is not in `deploy/` or in either back end. A production deployment is made only on the owner's word.
