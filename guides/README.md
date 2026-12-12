# Guides for channel authors

These guides are for people who make NeoTeletext channels. Read them in this order:

| Guide | What it is |
|---|---|
| [`getting-started.md`](getting-started.md) | A first channel in about half an hour: a static page, script pages written in TypeScript, a ReGIS picture and a sound, tested without a browser, opened in the browser and deployed |
| [`creating-a-channel.md`](creating-a-channel.md) | The whole of a channel, step by step: writing pages in TTI, languages, links, the channel's own files, checking and publishing, then script pages, the channel-level script, the component library, pictures, sound, kept runs and deployment |
| [`backends.md`](backends.md) | When a channel needs a server of its own: an app on the generic Python or Node back end, its configuration, testing and deployment |
| [`debugging.md`](debugging.md) | Finding out why a page misbehaves: the browser's developer console, traffic recordings, the standalone runner and the diagnostic switches |
| [`teletext-reference.md`](teletext-reference.md) | The reference: every teletext feature a page can use, level by level, and everything NeoTeletext adds |

The script API itself, `nt`, is defined in [`docs/script-api.md`](../docs/script-api.md), and the protocol in [`PROTOCOL.html`](../PROTOCOL.html).

A channel is a folder of static files and scripts the browser runs (DEC-7246, DEC-7644). The Rust server, its program and push protocols and its TypeScript and Python kits are retired, and these guides do not describe them.
