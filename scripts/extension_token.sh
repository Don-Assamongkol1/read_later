#!/usr/bin/env bash
# Write $GH_READ_LATER_TOKEN to extension/token.local.json (gitignored) so the
# Brave extension picks it up without pasting. Reload the extension afterwards.
set -euo pipefail
: "${GH_READ_LATER_TOKEN:?GH_READ_LATER_TOKEN is not set}"
out="$(cd "$(dirname "$0")/../extension" && pwd)/token.local.json"
umask 077
printf '{"token": "%s"}\n' "$GH_READ_LATER_TOKEN" > "$out"
echo "wrote $out"
