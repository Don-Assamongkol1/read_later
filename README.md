# read_later

Send article links from my phone or computer to a single page I open on my Boox.

```
phone share sheet / Brave bookmarklet / terminal fn
        │  POST https://api.github.com/repos/Don-Assamongkol1/read_later/dispatches
        ▼
GitHub Action (repository_dispatch: add-link)
        │  validates URL, dedupes, inserts into links.md, commits to main
        ▼
Boox browser bookmark → https://github.com/Don-Assamongkol1/read_later/blob/main/links.md
```

No server. GitHub renders [`links.md`](links.md) as a clickable list, newest first. Links usually appear 15–60 seconds after sending.

The request every client sends:

```
POST https://api.github.com/repos/Don-Assamongkol1/read_later/dispatches
Authorization: Bearer <token>
Accept: application/vnd.github+json
X-GitHub-Api-Version: 2022-11-28

{"event_type": "add-link", "client_payload": {"url": "https://..."}}
```

A `204 No Content` response means it was accepted.

---

## 1. One-time setup

### Token

1. GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → Generate new token.
2. Resource owner: me. Repository access: **Only select repositories → `read_later`**.
3. Permissions → Repository permissions → **Contents: Read and write**. Nothing else (Metadata: read is added automatically).
4. Expiration: e.g. 1 year. Add a calendar reminder to rotate it.
5. Copy the token once. Never paste it into a commit or any file in this repo.

### Save it locally

Add to `~/.zshrc`:

```sh
export GH_READ_LATER_TOKEN="github_pat_..."
source ~/repos/read_later/scripts/read_later.sh
```

Then `source ~/.zshrc`.

### Actions permissions

Repo → Settings → Actions → General: actions must be allowed. The workflow requests `contents: write` itself; if pushes fail with 403, set "Workflow permissions" to **Read and write permissions**.

---

## 2. Terminal

```sh
read_later https://example.com/article   # explicit URL
read_later                               # uses the clipboard (pbpaste / wl-paste / xclip)
```

Prints `saved` on success, otherwise the HTTP status and a hint.

---

## 3. Brave extension (recommended)

A toolbar button. No bookmarks bar needed, and it works on sites that block bookmarklets.

**Install (once):**
1. Go to `brave://extensions` and turn on **Developer mode** (top right).
2. Click **Load unpacked** and pick `~/repos/read_later/extension`.
3. Token: run `./scripts/extension_token.sh` **before** loading (or click ↻ reload on the extension card after). It copies `$GH_READ_LATER_TOKEN` into `extension/token.local.json` (gitignored) and the extension picks it up automatically.
   Without that file, the options window opens instead: paste the token and click **Save**.
   (Later: `brave://extensions` → Read Later → Details → Extension options.)
4. Click the puzzle-piece icon in the toolbar and pin **Read Later (Boox)**, or leave it unpinned and use the shortcut.

**Use:**
- Click the blue bookmark icon, or press **Alt+Shift+S**: saves the current page.
- Right-click a link → **Read Later: save link**: saves it without opening it.
- The icon briefly shows **✓** (saved), **…** (sending) or a red code like **401**. Hover the icon for details.

Change the shortcut at `brave://extensions/shortcuts`. The token is stored only in this browser's local extension storage (not synced, not in the repo). After editing extension files, click the reload ↻ on its card in `brave://extensions`.

## 3b. Brave bookmarklet (alternative)

1. Run `./scripts/make_bookmarklet.sh | pbcopy` (needs `GH_READ_LATER_TOKEN` set and `gh` logged in). It prints to stdout only.
2. Brave → Bookmarks → Bookmark manager → ⋮ → **Add new bookmark**. Name: `Read Later`. Paste into the **URL field**.
   - Don't paste into the address bar: Brave strips the `javascript:` prefix there.
3. Show the bookmarks bar with **Cmd+Shift+B**. Click `Read Later` on any page: you get `Saved` or `Failed <status>`.

Caveat: some sites (strict Content-Security-Policy, e.g. GitHub itself, some news sites) block bookmarklet requests. You'll see `Failed TypeError...`. Use the terminal function (`read_later` with the URL copied) or the phone share sheet for those.

The bookmarklet contains the token in plain text and Brave Sync will sync it. Acceptable at this scope (worst case: junk in the reading list).

---

## 4. iPhone Shortcut

Shortcuts app → **+** → name it **Read Later**.

1. Tap the info (ⓘ) button → enable **Show in Share Sheet**. At the top, set the input to receive **URLs** (and Safari web pages) from the Share Sheet. If there's no input, choose **Stop and Respond**.
2. Add action **Get Contents of URL**:
   - URL: `https://api.github.com/repos/Don-Assamongkol1/read_later/dispatches`
   - Tap **Show More**:
     - Method: **POST**
     - Headers:
       - `Authorization` = `Bearer github_pat_...` (your token)
       - `Accept` = `application/vnd.github+json`
       - `X-GitHub-Api-Version` = `2022-11-28`
     - Request Body: **JSON**
       - `event_type` (Text) = `add-link`
       - `client_payload` (Dictionary) → add item `url` (Text) = **Shortcut Input** (pick the magic variable)
3. Optional: add **Show Notification** "Saved" after it.

Use: in Safari / any app → Share → **Read Later**.

---

## 5. Android (HTTP Shortcuts app)

1. Install **HTTP Shortcuts** (by Waboodoo) from Play Store / F-Droid.
2. Create the shared-text variable: ⋮ → **Variables** → **+** → type **Static Text**, name `url`, leave the value empty. In its settings enable **Allow 'Share …' into this variable** → **Share text**.
3. New shortcut → **Regular HTTP Shortcut**, name `Read Later`:
   - Method: **POST**
   - URL: `https://api.github.com/repos/Don-Assamongkol1/read_later/dispatches`
   - Request Headers:
     - `Authorization` = `Bearer github_pat_...`
     - `Accept` = `application/vnd.github+json`
     - `X-GitHub-Api-Version` = `2022-11-28`
   - Request Body / Parameters: **Custom text**, content type `application/json`:
     ```json
     {"event_type": "add-link", "client_payload": {"url": "{{url}}"}}
     ```
     (insert the `url` variable via the `{}` button; enable JSON-encoding for it if offered)
   - Response handling: show a toast on success.
4. Use: browser → Share → **HTTP Shortcuts** → Read Later.

Note: some apps share "Title https://..." as text. If a send fails validation, check the Actions tab; the URL must be the whole shared value.

---

## 6. Boox

Open the Boox browser, go to

```
https://github.com/Don-Assamongkol1/read_later/blob/main/links.md
```

and bookmark it as the first bookmark. Tap a link to read. Reload the page to see new links (GitHub may cache for up to ~a minute).

---

## 7. Troubleshooting

| Symptom | Cause / fix |
|---|---|
| **401** | Token wrong or expired. Generate a new one, update `~/.zshrc`, the bookmarklet and the phone shortcut. |
| **403** | Token doesn't have **Contents: Read and write**. |
| **404** | Wrong repo name in the URL, or the token isn't scoped to `read_later`. |
| **422** | Malformed JSON body (e.g. `event_type` missing, or `client_payload` not an object). |
| 204 but no link appears | Check the repo's **Actions** tab. A failed `add-link` run shows the reason (invalid URL, push failure). A green run with "Already in links.md" means it was a duplicate. |
| Push fails with 403 inside the Action | Settings → Actions → General → Workflow permissions → Read and write. |
| Everything stopped working after months | Token expired. Rotate it (see setup). |

## How it works

- `.github/workflows/add-link.yml` runs on `repository_dispatch` type `add-link`.
- The URL is passed only through an env var, never interpolated into the script.
- Validation: `^https?://[^[:space:]<>]+$`, single line, ≤ 2000 chars.
- The page `<title>` is fetched (5s timeout, by `scripts/format_link.py`) and the line is written as `- [Title](<url>)`; on any failure it falls back to `- url`. Titles are stripped of `[ ] < > \ ``, newlines collapsed, capped at 120 chars.
- A URL already in the list (titled or bare) is skipped (no commit).
- New links go directly below `<!-- LINKS -->` (newest first). Runs execute in parallel; each one starts from the latest `main` and, if its push is rejected by a concurrent run, resets and re-inserts (up to 10 tries). No concurrency group, because GitHub cancels all but one pending run in a group.
