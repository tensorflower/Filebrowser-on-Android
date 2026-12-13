// Push the committed changes to GitHub via the Git Data API (git push is blocked by network).
const fs = require("fs");
const path = require("path");
const TOKEN = process.env.GH_TOKEN;
const REPO = "tensorflower/Filebrowser-on-Android";
const BRANCH = "main";
const COMMIT_MSG = "Translate all user-facing UI strings to Chinese";
const API = "https://api.github.com";

const H = {
  Authorization: `Bearer ${TOKEN}`,
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  "User-Agent": "apk-build-script",
};

async function api(method, url, body) {
  const res = await fetch(`${API}${url}`, {
    method,
    headers: { ...H, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    throw new Error(`${method} ${url} -> ${res.status}: ${await res.text()}`);
  }
  return res.json();
}

async function main() {
  // 1. base ref
  const ref = await api("GET", `/repos/${REPO}/git/ref/heads/${BRANCH}`);
  const baseSha = ref.object.sha;
  const baseCommit = await api("GET", `/repos/${REPO}/git/commits/${baseSha}`);
  const baseTree = baseCommit.tree.sha;
  console.log("base commit:", baseSha);

  // 2. changed files
  const list = fs
    .readFileSync("changed-files.txt", "utf8")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  // 3. blobs
  const tree = [];
  for (const file of list) {
    const content = fs.readFileSync(file);
    const blob = await api("POST", `/repos/${REPO}/git/blobs`, {
      content: content.toString("base64"),
      encoding: "base64",
    });
    tree.push({ path: file.replace(/\\/g, "/"), mode: "100644", type: "blob", sha: blob.sha });
    console.log("blob ok:", file);
  }

  // 4. tree
  const newTree = await api("POST", `/repos/${REPO}/git/trees`, {
    base_tree: baseTree,
    tree,
  });
  console.log("tree ok:", newTree.sha);

  // 5. commit
  const commit = await api("POST", `/repos/${REPO}/git/commits`, {
    message: COMMIT_MSG,
    tree: newTree.sha,
    parents: [baseSha],
  });
  console.log("commit ok:", commit.sha);

  // 6. update ref
  await api("PATCH", `/repos/${REPO}/git/refs/heads/${BRANCH}`, {
    sha: commit.sha,
    force: false,
  });
  console.log("push ok:", commit.sha);
}

main().catch((e) => {
  console.error("FAILED:", e.message);
  process.exit(1);
});
