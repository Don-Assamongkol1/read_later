const DEFAULT_REPO = "Don-Assamongkol1/read_later";

const HINTS = {
  401: "Bad or expired token. Update it in the extension options.",
  403: "Token lacks Contents: Read and write on the repo.",
  404: "Wrong repo, or token not scoped to it.",
  422: "Malformed request.",
};

chrome.runtime.onInstalled.addListener(async () => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: "rl-link", title: "Read Later: save link", contexts: ["link"] });
    chrome.contextMenus.create({ id: "rl-page", title: "Read Later: save this page", contexts: ["page"] });
  });
  if (!(await getToken())) chrome.runtime.openOptionsPage();
});

// Token from the options page, else from extension/token.local.json
// (gitignored; generated from $GH_READ_LATER_TOKEN by scripts/extension_token.sh).
async function getToken() {
  const { token } = await chrome.storage.local.get("token");
  if (token) return token;
  try {
    const res = await fetch(chrome.runtime.getURL("token.local.json"));
    const local = (await res.json()).token;
    if (local) {
      await chrome.storage.local.set({ token: local });
      return local;
    }
  } catch {
    // no local token file
  }
  return "";
}

// Toolbar button and the Alt+Shift+S shortcut (_execute_action) both land here.
chrome.action.onClicked.addListener((tab) => save(tab.url, tab.id));

chrome.contextMenus.onClicked.addListener((info, tab) => {
  save(info.menuItemId === "rl-link" ? info.linkUrl : info.pageUrl, tab?.id);
});

async function save(url, tabId) {
  if (!url || !/^https?:\/\//i.test(url)) {
    return flash(tabId, "!", "#b00020", "Only http(s) pages can be saved.");
  }
  const token = await getToken();
  const { repo = DEFAULT_REPO } = await chrome.storage.local.get("repo");
  if (!token) {
    chrome.runtime.openOptionsPage();
    return flash(tabId, "!", "#b00020", "Set your GitHub token in the extension options.");
  }

  flash(tabId, "…", "#666", "Saving…", 0);
  let status;
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/dispatches`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ event_type: "add-link", client_payload: { url } }),
    });
    status = res.status;
  } catch (e) {
    return flash(tabId, "!", "#b00020", `Network error: ${e.message}`);
  }

  if (status === 204) return flash(tabId, "✓", "#1b7f3b", `Saved: ${url}`);
  flash(tabId, String(status), "#b00020", `Failed ${status}. ${HINTS[status] || ""}`, 8000);
}

// Show a short badge on the icon (per tab), with details in the hover tooltip.
async function flash(tabId, text, color, title, ms = 3000) {
  const t = tabId != null ? { tabId } : {};
  await chrome.action.setBadgeBackgroundColor({ ...t, color });
  await chrome.action.setBadgeText({ ...t, text });
  await chrome.action.setTitle({ ...t, title });
  if (ms) {
    setTimeout(() => {
      chrome.action.setBadgeText({ ...t, text: "" }).catch(() => {});
      chrome.action.setTitle({ ...t, title: "Read Later (Alt+Shift+S)" }).catch(() => {});
    }, ms);
  }
}
