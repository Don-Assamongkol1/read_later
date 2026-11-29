#!/usr/bin/env bash
# Prints a Read Later bookmarklet to stdout. Never writes the token to disk.
# Usage: ./scripts/make_bookmarklet.sh | pbcopy
set -euo pipefail

if [ -z "${GH_READ_LATER_TOKEN:-}" ]; then
  echo "GH_READ_LATER_TOKEN is not set" >&2
  exit 1
fi

owner="$(gh api user -q .login)"
endpoint="https://api.github.com/repos/${owner}/read_later/dispatches"

# Token chars are [A-Za-z0-9_], so it is safe inside a JS single-quoted string.
if ! printf '%s' "$GH_READ_LATER_TOKEN" | grep -Eq '^[A-Za-z0-9_]+$'; then
  echo "GH_READ_LATER_TOKEN contains unexpected characters" >&2
  exit 1
fi

printf "javascript:(()=>{fetch('%s',{method:'POST',headers:{'Authorization':'Bearer %s','Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},body:JSON.stringify({event_type:'add-link',client_payload:{url:location.href}})}).then(r=>alert(r.status===204?'Saved':'Failed '+r.status)).catch(e=>alert('Failed '+e))})()\n" \
  "$endpoint" "$GH_READ_LATER_TOKEN"
