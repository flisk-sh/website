// Sends the built pages of a pull request to Flisk Ship, and keeps one comment on the pull request that says where they are.
// The build ran code from the pull request. So its pages are passed on as they are, never unpacked, and everything else comes from GitHub's API.
import { lstatSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const MARK = "<!-- gel:preview -->";
const AUTHOR = "github-actions[bot]";
const SHIP = "https://ship.flisk.si";

/** What happened to the build: building, built, failed, closed, or null when there is nothing to say (a newer push cancelled it). */
export function stateOf(run) {
  if (run.status !== "completed") return "building";
  if (run.conclusion === "success") return "built";
  if (run.conclusion === "skipped") return "closed"; // the build skips itself only when the pull request closes
  return ["failure", "timed_out", "startup_failure"].includes(run.conclusion) ? "failed" : null;
}

// laid out like Netlify's comment, which the owner knows: a title with the site's name, then a table
const TEXT = {
  building: ["⏳", "is building", "The link appears here when the build is done."],
  ready: ["✅", "is ready!"],
  soon: ["🚧", "is coming soon", "The site builds, but it has no link yet"],
  failed: ["❌", "failed to build", "The build log says why. The next push tries again."],
  closed: ["🗑️", "is removed", "This pull request is closed."],
};

export function body(state, { repo, sha, logUrl, url, why }) {
  const [icon, title, line] = TEXT[state];
  const rows = [
    ["🔨 Latest commit", sha], // GitHub shortens it and links it
    ["🔍 Build log", `[${logUrl}](${logUrl})`],
    ...(url ? [
      ["😎 Preview", `**[${url}](${url})**`],
      ["📱 Preview on mobile", `<details><summary>Show QR code</summary><br><img src="${url}/.ship/qr.svg" width="180" alt="QR code of the preview"></details>`],
    ] : []),
  ];
  const note = why ? `${line}: ${why}.` : line;
  return `${MARK}
### ${icon} Preview of *${repo.split("/")[1]}* ${title}

${note ?? "Built without secrets."}

| Name | Link |
| :-- | :-- |
${rows.map(([name, link]) => `| ${name} | ${link} |`).join("\n")}

<sub>${url ? "Online until this pull request closes, or 7 days after the last push. " : ""}Gel, hosted on [Flisk Ship](https://ship.flisk.si).</sub>
`;
}

/** The link, or why there is none yet. */
async function publish({ pull, pages, ship }) {
  if (!pages) return { state: "soon", why: "the build left no pages" };
  const res = await ship("POST", pull, pages).catch(() => null);
  if (res?.ok) return { state: "ready", url: (await res.json()).url };
  const said = await res?.json().catch(() => null);
  return { state: "soon", why: said?.error ?? "Flisk Ship did not answer" };
}

export async function main({ event, repo, github, ship, pages }) {
  const run = event.workflow_run, built = stateOf(run);
  if (!built) return "nothing to say";
  // GitHub leaves run.pull_requests empty for a fork, so the pull request is looked up by its branch
  const head = encodeURIComponent(`${run.head_repository.owner.login}:${run.head_branch}`);
  const pulls = await github("GET", `repos/${repo}/pulls?state=${built === "closed" ? "closed" : "open"}&head=${head}&per_page=100`);
  const pull = pulls.find((p) => p.head.sha === run.head_sha && p.head.repo?.id === run.head_repository.id);
  if (!pull) return "no such pull request has this commit as its newest";
  const fork = run.head_repository.full_name !== repo;
  let told = { state: built };
  if (built === "built") told = fork ? { state: "soon", why: "pull requests from a fork don't get one yet" } : await publish({ pull: pull.number, pages: pages(), ship });
  // when Ship does not answer, the preview ends by itself after a week
  if (built === "closed" && !fork) await ship("DELETE", pull.number).catch(() => {});
  const text = body(told.state, { repo, sha: pull.head.sha, logUrl: run.html_url, ...told });
  for (let page = 1; ; page++) {
    const comments = await github("GET", `repos/${repo}/issues/${pull.number}/comments?per_page=100&page=${page}`);
    // anyone can write the mark, so the author counts too
    const mine = comments.find((c) => c.user?.login === AUTHOR && c.body?.startsWith(MARK));
    if (mine) {
      await github("PATCH", `repos/${repo}/issues/comments/${mine.id}`, { body: text });
      return `updated the comment on #${pull.number}: ${told.state}${told.why ? ` (${told.why})` : ""}`;
    }
    if (comments.length < 100) break;
  }
  if (built === "closed") return "closed without a comment";
  await github("POST", `repos/${repo}/issues/${pull.number}/comments`, { body: text });
  return `commented on #${pull.number}: ${told.state}${told.why ? ` (${told.why})` : ""}`;
}

export const client = ({ token, api = "https://api.github.com" }) => async (method, path, data) => {
  const res = await fetch(`${api}/${path}`, {
    method,
    headers: { authorization: `Bearer ${token}`, accept: "application/vnd.github+json", "user-agent": "gel-preview" },
    body: data && JSON.stringify(data),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`GitHub answered ${res.status} to ${method} ${path.split("?")[0]}`);
  return res.json();
};

/** Ship takes the token that GitHub signs for this job, so there is no key to keep. */
export const shipClient = ({ ACTIONS_ID_TOKEN_REQUEST_URL: url, ACTIONS_ID_TOKEN_REQUEST_TOKEN: token }, base = SHIP) => async (method, pull, pages) => {
  const id = await fetch(`${url}&audience=${encodeURIComponent(SHIP)}`, { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(20_000) });
  if (!id.ok) throw new Error(`GitHub gave no job token (${id.status})`);
  return fetch(`${base}/api/previews?pull=${pull}`, { method, redirect: "error", headers: { authorization: `Bearer ${(await id.json()).value}`, "user-agent": "gel-preview" }, body: pages, signal: AbortSignal.timeout(60_000) });
};

/** The file the build left. A pull request can put anything there, so a link to another file is not followed. */
export function pagesAt(path) {
  const file = path && lstatSync(path, { throwIfNoEntry: false });
  return file?.isFile() ? readFileSync(path) : null;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { GITHUB_EVENT_PATH, GITHUB_REPOSITORY, GITHUB_TOKEN, GITHUB_API_URL, PREVIEW_PAGES } = process.env;
  const event = JSON.parse(readFileSync(GITHUB_EVENT_PATH, "utf8"));
  const said = await main({ event, repo: GITHUB_REPOSITORY, github: client({ token: GITHUB_TOKEN, api: GITHUB_API_URL }), ship: shipClient(process.env), pages: () => pagesAt(PREVIEW_PAGES) });
  console.log(said.replace(/[\r\n]+/g, " ")); // a line that starts with "::" would be a command to GitHub
}
