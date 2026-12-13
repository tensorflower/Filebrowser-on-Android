// Trigger an empty commit to start the build, then poll until done and download the APK artifact.
const fs = require("fs");
const TOKEN = process.env.GH_TOKEN;
const REPO = "tensorflower/Filebrowser-on-Android";
const BRANCH = "main";
const API = "https://api.github.com";

const H = {
  Authorization: `Bearer ${TOKEN}`,
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  "User-Agent": "apk-build-script",
};

async function api(method, url, body, raw) {
  const res = await fetch(`${API}${url}`, {
    method,
    headers: { ...H, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`${method} ${url} -> ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return raw ? res : res.json();
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  // 1. empty commit to trigger push event
  const ref = await api("GET", `/repos/${REPO}/git/ref/heads/${BRANCH}`);
  const head = ref.object.sha;
  const commit = await api("GET", `/repos/${REPO}/git/commits/${head}`);
  const trig = await api("POST", `/repos/${REPO}/git/commits`, {
    message: "Trigger APK build",
    tree: commit.tree.sha,
    parents: [head],
  });
  await api("PATCH", `/repos/${REPO}/git/refs/heads/${BRANCH}`, { sha: trig.sha });
  console.log("trigger commit:", trig.sha);

  // 2. wait for the run to appear and finish
  let runId = null;
  for (let i = 0; i < 30; i++) {
    await sleep(10000);
    const runs = await api("GET", `/repos/${REPO}/actions/runs?per_page=5`);
    const run = (runs.workflow_runs || []).find((r) => r.head_sha === trig.sha);
    if (run) { runId = run.id; console.log(`run found: ${runId} status=${run.status}`); break; }
    console.log(`waiting for run... (${i + 1})`);
  }
  if (!runId) throw new Error("workflow run never started");

  let conclusion = null;
  for (let i = 0; i < 120; i++) {
    await sleep(15000);
    const run = await api("GET", `/repos/${REPO}/actions/runs/${runId}`);
    if (run.status === "completed") { conclusion = run.conclusion; break; }
    if (i % 4 === 0) console.log(`building... status=${run.status} (${i * 15}s)`);
  }
  console.log("build finished:", conclusion);
  if (conclusion !== "success") throw new Error(`build failed: ${conclusion} — check https://github.com/${REPO}/actions/runs/${runId}`);

  // 3. download artifact
  const arts = await api("GET", `/repos/${REPO}/actions/runs/${runId}/artifacts`);
  const art = arts.artifacts[0];
  if (!art) throw new Error("no artifact found");
  console.log("artifact:", art.name, art.size_in_bytes, "bytes");
  const res = await api("GET", `/repos/${REPO}/actions/artifacts/${art.id}/zip`, null, true);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync("app-debug-artifact.zip", buf);
  console.log("saved app-debug-artifact.zip", buf.length, "bytes");
}

main().catch((e) => { console.error("FAILED:", e.message); process.exit(1); });
