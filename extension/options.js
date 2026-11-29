const DEFAULT_REPO = "Don-Assamongkol1/read_later";
const $ = (id) => document.getElementById(id);

chrome.storage.local.get(["token", "repo"]).then(({ token = "", repo = DEFAULT_REPO }) => {
  $("token").value = token;
  $("repo").value = repo;
});

$("save").addEventListener("click", async () => {
  const token = $("token").value.trim();
  const repo = $("repo").value.trim() || DEFAULT_REPO;
  if (!/^[A-Za-z0-9_]+$/.test(token)) return show("Token looks wrong.", "#b00020");
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return show("Repo must be owner/name.", "#b00020");

  await chrome.storage.local.set({ token, repo });
  // Check the token can see the repo (GET needs only Metadata: read).
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" },
    });
    if (res.ok) show("Saved. Token can reach the repo.", "#1b7f3b");
    else show(`Saved, but GitHub returned ${res.status} for this token/repo.`, "#b00020");
  } catch (e) {
    show(`Saved (couldn't verify: ${e.message}).`, "#666");
  }
});

function show(text, color) {
  $("msg").textContent = text;
  $("msg").style.color = color;
}
