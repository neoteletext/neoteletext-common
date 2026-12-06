#!/usr/bin/env bash
# neoteletext-common's one check script, on the gate machinery it keeps for
# every repository (DEVELOPMENT.md section 9.3): the original in gates/,
# not a copy, and its hooks are gates/ itself (git config core.hooksPath
# gates). It also checks the script API's schemas, generated declarations,
# examples and seeded faults (api/, TODO-7733).
#   scripts/check.sh commit   the machinery's own test and the script API's checks, on what is staged
#   scripts/check.sh push     the same
#   scripts/check.sh full     the same
set -euo pipefail
cd "$(dirname "$0")/.."

# What the gates read.
readonly CHECKED_PATHS=(gates scripts api)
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

commit_steps() {
    step "the machinery's own test"
    gates/test
    api_steps
}

gate_main "$@"
