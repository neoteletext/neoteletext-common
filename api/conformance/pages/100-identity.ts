/*! nt { "api": 3, "renderer": "teletext" } */
// The page and channel identity, nt itself (script-api.md section 3.3)
// Ticks: 120
conformance.equal("nt.version", "Nt.version", "nt.version is 3 whatever the manifest names", nt.version, 3);
conformance.equal("nt.level.page", "Nt.level", "a page's script runs in the page context", nt.level, "page");
conformance.finish();
