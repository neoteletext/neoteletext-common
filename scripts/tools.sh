#!/usr/bin/env bash
# neoteletext-common's pinned tools, installed into tools/ (ignored by git)
# so nothing is installed for the whole machine (DEVELOPMENT.md section 13).
# scripts/check.sh sources this file for the versions and refuses to run
# with any other.
#   scripts/tools.sh          install whatever is missing or at another version
#   . scripts/tools.sh        define the versions and where the tools are
#
# The tools are npm packages: scripts/tools-package.json names them at exact
# versions and scripts/tools-package-lock.json pins every package's SHA-512,
# which npm ci checks before it unpacks anything, so a changed registry or
# download is refused. Install scripts are never run.
set -euo pipefail

common_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
tools_root="$common_root/tools"

# The type checker of the script API's declarations, examples and tools: the
# version the component library and the picture API research were checked
# with (TypeScript 7.0.2).
readonly TYPESCRIPT_VERSION="7.0.2"
# Node's own types, for the generator and the fault checker, as the
# component library pins them.
readonly NODE_TYPES_VERSION="22.20.5"
# The oldest Node that strips TypeScript's types by itself, so the
# generator runs as written with no build step.
readonly NODE_MAJOR_MINIMUM=24

readonly TSC="$tools_root/node_modules/typescript/bin/tsc"

# The version of an installed package, or nothing.
installed_version() {
    local manifest="$tools_root/node_modules/$1/package.json"
    [[ -f "$manifest" ]] || return 0
    node -e 'process.stdout.write(require(process.argv[1]).version)' "$manifest"
}

# Prints each tool that is missing or not at its pinned version.
tools_out_of_date() {
    [[ "$(installed_version typescript)" == "$TYPESCRIPT_VERSION" ]] || printf 'typescript %s\n' "$TYPESCRIPT_VERSION"
    [[ "$(installed_version @types/node)" == "$NODE_TYPES_VERSION" ]] || printf '@types/node %s\n' "$NODE_TYPES_VERSION"
    # The lockfile installed must be the one committed.
    cmp -s "$common_root/scripts/tools-package-lock.json" "$tools_root/package-lock.json" 2>/dev/null || printf 'the lockfile\n'
}

# Fails unless Node is new enough to run the generator as written.
node_new_enough() {
    local major
    major="$(node -p 'process.versions.node.split(".")[0]')"
    [[ "$major" -ge "$NODE_MAJOR_MINIMUM" ]]
}

install_tools() {
    mkdir -p "$tools_root"
    cp "$common_root/scripts/tools-package.json" "$tools_root/package.json"
    cp "$common_root/scripts/tools-package-lock.json" "$tools_root/package-lock.json"
    npm ci --prefix "$tools_root" --ignore-scripts --no-audit --no-fund --silent
}

if [[ "${BASH_SOURCE[0]}" == "$0" ]]; then
    command -v node >/dev/null 2>&1 || { printf 'node is not installed; install Node %s or later\n' "$NODE_MAJOR_MINIMUM" >&2; exit 1; }
    node_new_enough || { printf 'Node %s is older than %s, which the generator needs\n' "$(node --version)" "$NODE_MAJOR_MINIMUM" >&2; exit 1; }
    if [[ -n "$(tools_out_of_date)" ]]; then
        install_tools
    fi
    stale="$(tools_out_of_date)"
    [[ -z "$stale" ]] || { printf 'still not at the pinned version after installing:\n%s\n' "$stale" >&2; exit 1; }
    printf 'tools are at their pinned versions: typescript %s, @types/node %s\n' "$TYPESCRIPT_VERSION" "$NODE_TYPES_VERSION"
fi
