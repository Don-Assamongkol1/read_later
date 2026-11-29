"""Print the links.md line for $URL: "- [Title](<url>)", or "- url" if no title.

Used by the add-link workflow. Reads the URL from the environment only.
Never fails: any error (timeout, non-HTML, no <title>) falls back to the bare URL.
"""
import html
import os
import re
import sys
import urllib.request

MAX_BYTES = 512 * 1024
MAX_TITLE = 120
TIMEOUT = 5


def fetch_title(url: str) -> str:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
            "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36",
            "Accept": "text/html,application/xhtml+xml",
        },
    )
    with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
        if "html" not in (resp.headers.get_content_type() or ""):
            return ""
        charset = resp.headers.get_content_charset() or "utf-8"
        raw = resp.read(MAX_BYTES)
    text = raw.decode(charset, errors="replace")
    m = re.search(r"<title[^>]*>(.*?)</title>", text, re.I | re.S)
    if not m:
        m = re.search(
            r'<meta[^>]+property=["\']og:title["\'][^>]+content=["\']([^"\']*)', text, re.I
        )
    return m.group(1) if m else ""


def clean(title: str) -> str:
    title = html.unescape(title)
    title = re.sub(r"[\[\]\\<>`]", "", title)  # can't break the link or inject HTML
    title = re.sub(r"\s+", " ", title).strip()  # also removes newlines
    if len(title) > MAX_TITLE:
        title = title[: MAX_TITLE - 1].rstrip() + "…"
    return title


def main() -> None:
    url = os.environ["URL"]
    try:
        title = clean(fetch_title(url))
    except Exception as e:  # noqa: BLE001 - any failure means "no title"
        print(f"title fetch failed: {type(e).__name__}: {e}", file=sys.stderr)
        title = ""
    # <...> link destination: CommonMark-safe even with ( ) in the URL;
    # the workflow guarantees the URL has no spaces or < >.
    print(f"- [{title}](<{url}>)" if title else f"- {url}")


if __name__ == "__main__":
    main()
