#!/usr/bin/env bash
# Runs the script API's conformance suite (REQ-8058 part 2) in the standalone runner, neoteletext-script-run
# (script-api.md section 16): builds the suite as a channel folder, runs each page of api/conformance/ for the ticks
# its `// Ticks: N` line gives, and has api/tools/conformance.mts read every page's log: a check that failed and is not expected to, an
# expected failure that passed, a page that did not finish or did not run, and a declared member no page exercises
# each fail the suite, by name.
#   scripts/run-conformance.sh           build, run every page and check
#   scripts/run-conformance.sh PAGE ...  run and check only the pages named, without the coverage check
# NEOTELETEXT_SCRIPT_RUN names the runner, as for scripts/run-examples.sh; it runs the pages confined, as the browser
# does. CONFORMANCE_JOBS runs that many pages at once (default 4); CONFORMANCE_WORK names the folder the channel and the
# runs are written to (default tmp/conformance), so that two runs at once do not share one.
set -euo pipefail
cd "$(dirname "$0")/.."

runner="${NEOTELETEXT_SCRIPT_RUN:-$HOME/devel/neoteletext-browser/native/target/integrate-final-f30d3748/neoteletext-script-run}"
[[ -x "$runner" ]] || {
    echo "no standalone runner at $runner: build neoteletext-script-run in the browser's repository and name it with NEOTELETEXT_SCRIPT_RUN" >&2
    exit 1
}
work="${CONFORMANCE_WORK:-tmp/conformance}"
readonly CHANNEL="$work/channel"
readonly OUT="$work/out"
jobs="${CONFORMANCE_JOBS:-4}"

node --disable-warning=ExperimentalWarning api/tools/conformance.mts build "$CHANNEL"
rm -rf "$OUT"
mkdir -p "$OUT"

# One page: PAGE TICKS. Its exit status goes to OUT/PAGE/status for the checker, so that a page the runner stopped
# or refused fails even when its log says nothing.
run_page() {
    local page="$1" ticks="$2" status=0
    local run=(run "$CHANNEL" --page "$page" --ticks "$ticks" --out "$OUT/$page" --sounds api/examples/files)
    if [[ -f "api/conformance/runs/$page/network.txt" ]]; then
        run+=(--network mock "api/conformance/runs/$page/network.txt")
    else
        run+=(--network folder)
    fi
    [[ -f "api/conformance/runs/$page/input.txt" ]] && run+=(--input "api/conformance/runs/$page/input.txt")
    [[ -f "api/conformance/runs/$page/strict-time" ]] && run+=(--strict-time)
    mkdir -p "$OUT/$page"
    "$runner" "${run[@]}" >"$OUT/$page/runner.txt" 2>&1 || status=$?
    printf '%s\n' "$status" >"$OUT/$page/status"
}
export -f run_page
export runner CHANNEL OUT

selected=("$@")
node --disable-warning=ExperimentalWarning api/tools/conformance.mts runs | while read -r page ticks; do
    if [[ ${#selected[@]} -eq 0 ]] || printf '%s\n' "${selected[@]}" | grep -qx "$page"; then
        printf '%s %s\n' "$page" "$ticks"
    fi
done | xargs -P "$jobs" -L 1 bash -c 'run_page "$0" "$1"'

if [[ ${#selected[@]} -eq 0 ]]; then
    node --disable-warning=ExperimentalWarning api/tools/conformance.mts check "$OUT" --environment runner
else
    node --disable-warning=ExperimentalWarning api/tools/conformance.mts check "$OUT" --environment runner --only "$(IFS=,; echo "${selected[*]}")"
fi
