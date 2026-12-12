#!/usr/bin/env bash
# Runs every example of api/examples/ in the standalone runner,
# neoteletext-script-run (script-api.md section 16), as the line of
# api/examples/runs.txt for it says, and compares what each makes with its
# kept results in api/examples/runs/NAME/expect/: the pictures, the sound, the
# log and the budget (rdm DEC-8012 item 5). A run's log-holds.txt, when it
# has one, gives lines its log must hold, each what the example does when it
# works: a click handled, an error's detail logged. An example marked as
# expected to fail must fail; one that runs is a defect fixed, and its mark
# is removed.
#   scripts/run-examples.sh           run and compare every example
#   scripts/run-examples.sh --bless   run every example and keep what it made
# The runner is built in the browser's repository (native/script-run);
# NEOTELETEXT_SCRIPT_RUN names it. It runs the examples confined, as the
# browser does, so it must be one the AppArmor development profile covers.
set -euo pipefail
cd "$(dirname "$0")/.."

runner="${NEOTELETEXT_SCRIPT_RUN:-$HOME/devel/neoteletext-browser/native/target/integrate-final-d5d23b5f/neoteletext-script-run}"
[[ -x "$runner" ]] || {
    echo "no standalone runner at $runner: build neoteletext-script-run in the browser's repository and name it with NEOTELETEXT_SCRIPT_RUN" >&2
    exit 1
}
bless=()
[[ "${1:-}" == "--bless" ]] && bless=(--bless)

readonly SCRIPTS=tmp/examples/js
readonly OUT=tmp/examples/out
# What the runner's log says of an error a script did not catch: the run
# goes on, so the exit status alone does not show it.
readonly UNCAUGHT='uncaught|Error:'

rm -rf "$SCRIPTS" "$OUT"
node --disable-warning=ExperimentalWarning api/tools/strip-examples.mts "$SCRIPTS" >/dev/null

# Whether the run of $1 went wrong: stopped or refused (status $2), an
# uncaught error in its log, or a line of its log-holds.txt missing from it.
went_wrong() {
    local log="$OUT/$1/log.txt" line
    [[ "$2" -ne 0 || ! -f "$log" ]] && return 0
    grep -qE "$UNCAUGHT" "$log" && return 0
    if [[ -f "api/examples/runs/$1/log-holds.txt" ]]; then
        while IFS= read -r line; do
            grep -qF -- "$line" "$log" || return 0
        done <"api/examples/runs/$1/log-holds.txt"
    fi
    return 1
}

failed=0
listed=0
while read -r name ticks pictures outcome todo reason; do
    [[ -z "$name" || "$name" == \#* ]] && continue
    listed=$((listed + 1))
    [[ -f "api/examples/$name.ts" ]] || {
        printf '%s: FAILED: api/examples/runs.txt names an example that does not exist\n' "$name"
        failed=1
        continue
    }
    run=(run "$SCRIPTS/$name.js" --ticks "$ticks" --png-at "$pictures" --sounds api/examples/files --out "$OUT/$name")
    [[ -f "api/examples/runs/$name/input.txt" ]] && run+=(--input "api/examples/runs/$name/input.txt")
    [[ -f "api/examples/runs/$name/network.txt" ]] && run+=(--network mock "api/examples/runs/$name/network.txt")
    status=0
    if [[ "$outcome" == fails ]]; then
        output="$("$runner" "${run[@]}" 2>&1)" || status=$?
        if went_wrong "$name" "$status"; then
            printf '%s: fails, as expected until %s: %s\n' "$name" "$todo" "$reason"
        else
            printf '%s: FAILED: it runs, but runs.txt expects it to fail until %s; remove the mark and bless it\n' "$name" "$todo"
            failed=1
        fi
        continue
    fi
    [[ -z "$outcome" ]] || {
        printf '%s: FAILED: runs.txt gives "%s" where only "fails TODO-n REASON" may follow the pictures\n' "$name" "$outcome"
        failed=1
        continue
    }
    output="$("$runner" "${run[@]}" --expect "api/examples/runs/$name/expect" "${bless[@]}" 2>&1)" || status=$?
    if ! went_wrong "$name" "$status"; then
        printf '%s: %s\n' "$name" "$(tail -n 1 <<<"$output")"
    else
        printf '%s: FAILED (status %s): %s\n' "$name" "$status" "$(grep -E '^status|differs|refused|stopped|error|Error|uncaught' <<<"$output" "$OUT/$name/log.txt" 2>/dev/null | head -5 | tr '\n' ' ')"
        failed=1
    fi
done <api/examples/runs.txt

# Every example has its line, so none is left unrun.
examples="$(find api/examples -maxdepth 1 -name '*.ts' ! -name '*.d.ts' | wc -l)"
[[ "$listed" -eq "$examples" ]] || {
    printf 'FAILED: api/examples/ holds %s examples and runs.txt lists %s\n' "$examples" "$listed"
    failed=1
}
exit "$failed"
