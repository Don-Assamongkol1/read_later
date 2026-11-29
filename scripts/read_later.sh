# Source this file:  source /path/to/read_later/scripts/read_later.sh
# Then:              read_later [url]     (no arg = use clipboard)
# Requires:          export GH_READ_LATER_TOKEN="github_pat_..."

read_later() {
  local repo="Don-Assamongkol1/read_later"
  local url="${1:-}"

  if [ -z "${GH_READ_LATER_TOKEN:-}" ]; then
    echo "read_later: GH_READ_LATER_TOKEN is not set (add it to ~/.zshrc)" >&2
    return 1
  fi

  if [ -z "$url" ]; then
    if command -v pbpaste >/dev/null 2>&1; then
      url="$(pbpaste)"
    elif command -v wl-paste >/dev/null 2>&1; then
      url="$(wl-paste --no-newline)"
    elif command -v xclip >/dev/null 2>&1; then
      url="$(xclip -o -selection clipboard)"
    else
      echo "read_later: no URL given and no clipboard tool found" >&2
      return 1
    fi
  fi

  # trim surrounding whitespace
  url="$(printf '%s' "$url" | sed -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//')"
  if [ -z "$url" ]; then
    echo "read_later: empty URL" >&2
    return 1
  fi

  local body
  if command -v jq >/dev/null 2>&1; then
    body="$(jq -cn --arg url "$url" '{event_type: "add-link", client_payload: {url: $url}}')"
  else
    body="$(python3 -c 'import json,sys; print(json.dumps({"event_type": "add-link", "client_payload": {"url": sys.argv[1]}}))' "$url")"
  fi

  local http_code
  http_code="$(curl -sS -o /dev/null -w '%{http_code}' -X POST \
    -H "Authorization: Bearer $GH_READ_LATER_TOKEN" \
    -H "Accept: application/vnd.github+json" \
    -H "X-GitHub-Api-Version: 2022-11-28" \
    --data "$body" \
    "https://api.github.com/repos/$repo/dispatches")" || {
    echo "read_later: request failed (network?)" >&2
    return 1
  }

  case "$http_code" in
    204) echo "saved" ;;
    401) echo "failed: 401 (bad or expired token)" >&2; return 1 ;;
    403) echo "failed: 403 (token lacks Contents: write on $repo)" >&2; return 1 ;;
    404) echo "failed: 404 (wrong repo, or token not scoped to $repo)" >&2; return 1 ;;
    422) echo "failed: 422 (malformed request body)" >&2; return 1 ;;
    *)   echo "failed: HTTP $http_code" >&2; return 1 ;;
  esac
}
