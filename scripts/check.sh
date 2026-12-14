#!/usr/bin/env bash
# neoteletext-common's one check script, on the gate machinery it keeps for
# every repository (DEVELOPMENT.md section 9.3): the original in gates/,
# not a copy, and its hooks are gates/ itself (git config core.hooksPath
# gates). It also checks the script API's schemas, generated declarations,
# examples and seeded faults (api/, TODO-7733), and the documentation against
# the declarations (docs-build/, DEC-8012).
#   scripts/check.sh commit   the machinery's own test, the script API's checks and the documentation's, on what is staged
#   scripts/check.sh push     the same, then the documentation build's lints and tests, the HTML built, every example run
#                             and the script API conformance suite run with its coverage check
#   scripts/check.sh full     the same as push
set -euo pipefail
cd "$(dirname "$0")/.."

# What the gates read.
readonly CHECKED_PATHS=(gates scripts api docs guides docs-build PROTOCOL.html)
# A review dated 24 October 2026, as it was read then.
readonly DELETED_DOCUMENT_HISTORY=(reviews/2026-10-24-security/A4-adversarial-input-review.md)

. gates/gate.sh

# The script API's checks (TODO-7733): the generator and fault checker type
# check; every declaration is what the schemas, limits cards and signatures
# generate; the examples type-check against the declarations; and the
# declarations refuse each seeded fault with exactly one error.
api_steps() {
    need_tool node "install Node 24 or later"
    . scripts/tools.sh
    node_new_enough || fail "Node $(node --version) is older than $NODE_MAJOR_MINIMUM, which the generator needs"
    [[ -z "$(tools_out_of_date)" ]] || fail "the pinned tools are missing or at another version; run scripts/tools.sh"
    step "the script API's tools type-check"
    "$TSC" -p api/tools/tsconfig.json
    step "the declarations are what the schemas, limits cards and signatures generate"
    node api/tools/generate.mts --check
    step "the examples type-check against the declarations"
    "$TSC" -p api/examples/tsconfig.json
    step "the declarations refuse every seeded fault, one error each"
    node api/tools/check-faults.mts "$TSC"
}

# The documentation build (DEC-8010, DEC-8012), a Rust program in its own
# workspace whose rust-toolchain.toml pins its toolchain, which rustup reads
# from the folder cargo runs in. Its target folder is its own, ignored.
readonly DOCS_BUILD=docs-build/target/debug/neoteletext-docs-build
docs_cargo() {
    need_tool cargo "install rustup, which installs the toolchain docs-build/rust-toolchain.toml names"
    (cd docs-build && CARGO_TARGET_DIR="$PWD/target" cargo "$@")
}

# The documentation's checks against the code (DEC-8012 item 5), quick enough
# for every commit: every member the declarations offer has a reference
# entry, every nt. name the Markdown uses is declared, and every internal
# link and #DOC-n anchor resolves; a finding not in docs-build/known-drift.txt,
# or a line there no longer found, fails.
docs_steps() {
    step "the documentation agrees with the declarations and its links resolve (DEC-8012)"
    docs_cargo build --locked --quiet
    "$DOCS_BUILD" check
}

# The script API conformance suite (REQ-8058, DEC-8060 item 10): at every commit, its generated pages are what
# the declarations generate and its pages type-check. It reads the declarations through the documentation build's
# member reader (DEC-8112), so it follows docs_steps, which builds it.
conformance_steps() {
    step "the conformance suite's generated pages are what the declarations generate, and its pages type-check (REQ-8058)"
    node api/tools/conformance.mts generate --check
    "$TSC" -p api/conformance/tsconfig.json
}

# DEC-8236 (TODO-8237): every audio device is named by its own name, in
# lower case, and no file names a maker or a product outside DEC-8236 item
# 4's places: a citation line, the one table and trademark notice of
# docs/audio/synthesizers.md, the check itself, which must name what it
# refuses, and the folders below, where "SID" is a Windows security
# identifier, not the sound chip. The check is
# neoteletext-common's gates/device-names.
readonly DEVICE_NAMES=(
    --file docs/audio/synthesizers.md
    --file gates/device-names
    --not-the-chip reviews/
    --not-the-chip structure/
)

commit_steps() {
    step "the machinery's own test"
    gates/test

    step "every device is named in lower case, and no maker or product outside DEC-8236 item 4's places (TODO-8237)"
    gates/device-names "${DEVICE_NAMES[@]+"${DEVICE_NAMES[@]}"}"
    api_steps
    docs_steps
    conformance_steps
}

push_steps() {
    step "the documentation build is formatted, lint-clean and its tests pass"
    docs_cargo fmt --check
    docs_cargo clippy --locked --all-targets --quiet
    docs_cargo test --locked --quiet
    step "the documentation builds as HTML into dist/docs, every link resolved (DEC-8010)"
    "$DOCS_BUILD" build dist/docs
    step "every example runs in neoteletext-script-run as its kept run says (DEC-8012 item 5)"
    scripts/run-examples.sh
    step "every conformance page passes its checks in neoteletext-script-run, and every declared member is exercised (REQ-8058, DEC-8112)"
    scripts/run-conformance.sh
}

gate_main "$@"
