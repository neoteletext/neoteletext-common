// Writes each example of api/examples/ as the JavaScript the script host runs (rdm DEC-8012 item 5): its TypeScript
// types stripped by Node's own `stripTypeScriptTypes`, which replaces each type with white space, so the manifest
// at the file's first byte and every line and column stay where the example has them. scripts/run-examples.sh
// runs what it writes in neoteletext-script-run.
//   node api/tools/strip-examples.mts OUT_DIR    writes OUT_DIR/NAME.js for each api/examples/NAME.ts

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const EXAMPLES = join(dirname(fileURLToPath(import.meta.url)), "..", "examples");
/** An example is a TypeScript file other than a declaration file. */
const EXAMPLE = /^[a-z0-9][a-z0-9.-]*\.ts$/;
/** What the decoder requires at a script's first byte (the browser's decoder, `scripts/manifest.rs` OPENING). */
const MANIFEST_OPENING = "/*! nt";

const out = process.argv[2];
if (out === undefined || process.argv.length !== 3) {
  process.stderr.write("usage: node api/tools/strip-examples.mts OUT_DIR\n");
  process.exit(4);
}
mkdirSync(out, { recursive: true });
let written = 0;
for (const name of readdirSync(EXAMPLES).sort()) {
  if (!EXAMPLE.test(name) || name.endsWith(".d.ts")) continue;
  const source = readFileSync(join(EXAMPLES, name), "utf8");
  if (!source.startsWith(MANIFEST_OPENING)) {
    process.stderr.write(`${name}: does not begin with its manifest, ${MANIFEST_OPENING} ... */\n`);
    process.exit(1);
  }
  writeFileSync(join(out, name.replace(/\.ts$/, ".js")), stripTypeScriptTypes(source, { mode: "strip" }));
  written++;
}
process.stdout.write(`${written} examples written to ${out}\n`);
