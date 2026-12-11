import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));
const port = Number(process.env.PORT || 3000);
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

async function githubRequest(path) {
  const response = await fetch(`https://api.github.com${path}`, {
    headers: {
      Accept: "application/vnd.github+json",
      "User-Agent": "CodeAtlas",
    },
  });
  if (!response.ok) {
    if (response.status === 404) throw new Error("Repository or requested data was not found.");
    if (response.status === 403 && response.headers.get("x-ratelimit-remaining") === "0") {
      throw new Error("GitHub public API rate limit reached. Try again later.");
    }
    throw new Error(`GitHub returned an error (${response.status}).`);
  }
  return response.json();
}

async function optionalGithubRequest(path) {
  try {
    return await githubRequest(path);
  } catch {
    return null;
  }
}

async function groqAnalyze(reportContext) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY is not configured.");

  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "openai/gpt-oss-20b",
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: "You are a repository health analyst. Use only the supplied repository evidence. Return valid JSON with keys: verdict, healthScore, momentum, verdictSummary, categoryScores, findings. verdict must be Actively maintained, Slowing down, or Likely abandoned. momentum must be Growing, Stable, or Declining. healthScore and categoryScores values must be integers from 0 to 100. findings must contain arrays named activity, contributors, docs, health, security, issues.",
        },
        {
          role: "user",
          content: JSON.stringify(reportContext),
        },
      ],
    }),
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(payload?.error?.message || `Groq returned an error (${response.status}).`);
  }

  const content = payload?.choices?.[0]?.message?.content;
  try {
    return JSON.parse(content);
  } catch {
    throw new Error("Groq returned an invalid analysis response.");
  }
}

async function analyzeRepository(owner, name) {
  const base = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;
  const repo = await githubRequest(base);
  const [languages, commits, contributors, releases, issues, pulls, tree, readme, community] =
    await Promise.all([
      optionalGithubRequest(`${base}/languages`),
      optionalGithubRequest(`${base}/commits?per_page=100`),
      optionalGithubRequest(`${base}/contributors?per_page=100`),
      optionalGithubRequest(`${base}/releases?per_page=20`),
      optionalGithubRequest(`${base}/issues?state=all&per_page=100`),
      optionalGithubRequest(`${base}/pulls?state=all&per_page=100`),
      optionalGithubRequest(`${base}/git/trees/${encodeURIComponent(repo.default_branch)}?recursive=1`),
      optionalGithubRequest(`${base}/readme`),
      optionalGithubRequest(`${base}/community/profile`),
    ]);

  const commitsList = Array.isArray(commits) ? commits : [];
  const contributorList = Array.isArray(contributors) ? contributors : [];
  const releaseList = Array.isArray(releases) ? releases : [];
  const issueList = (Array.isArray(issues) ? issues : []).filter((item) => !item.pull_request);
  const pullList = Array.isArray(pulls) ? pulls : [];
  const paths = (tree?.tree || []).filter((entry) => entry.type === "blob").map((entry) => entry.path);
  const latestCommit = commitsList[0]?.commit?.author?.date || commitsList[0]?.commit?.committer?.date;
  const latestRelease = releaseList.find((release) => release.published_at)?.published_at;

  const ai = await groqAnalyze({
    repository: {
      fullName: repo.full_name,
      description: repo.description,
      archived: repo.archived,
      fork: repo.fork,
      visibility: repo.visibility,
      createdAt: repo.created_at,
      pushedAt: repo.pushed_at,
      defaultBranch: repo.default_branch,
      stars: repo.stargazers_count,
      forks: repo.forks_count,
      openIssues: repo.open_issues_count,
      license: repo.license?.name,
      sizeKb: repo.size,
    },
    languages: Object.entries(languages || {}).sort((left, right) => right[1] - left[1]).slice(0, 10),
    latestCommit,
    latestRelease,
    commitCountInSample: commitsList.length,
    contributorCountInSample: contributorList.length,
    topContributor: contributorList[0] ? {
      login: contributorList[0].login,
      contributions: contributorList[0].contributions,
    } : null,
    openIssues: issueList.filter((item) => item.state === "open").length,
    closedIssues: issueList.filter((item) => item.state === "closed").length,
    openPullRequests: pullList.filter((item) => item.state === "open").length,
    closedPullRequests: pullList.filter((item) => item.state === "closed").length,
    paths: paths.slice(0, 100),
    communityProfile: community,
  });

  return {
    owner,
    name,
    repo,
    languages: languages || {},
    commits: commitsList,
    contributors: contributorList,
    releases: releaseList,
    issues: issueList,
    pulls: pullList,
    paths,
    latestCommitDate: latestCommit,
    latestReleaseDate: latestRelease,
    ai,
  };
}

createServer(async (request, response) => {
  const url = new URL(request.url || "/", "http://localhost");
  const pathname = url.pathname;

  if (pathname === "/api/analyze" && request.method === "POST") {
    let body = "";
    request.setEncoding("utf8");
    for await (const chunk of request) body += chunk;
    try {
      const payload = JSON.parse(body || "{}");
      const owner = String(payload.owner || "").replace(/[^A-Za-z0-9_.-]/g, "");
      const name = String(payload.name || "").replace(/[^A-Za-z0-9_.-]/g, "");
      if (!owner || !name) {
        response.writeHead(400, { "Content-Type": "application/json" }).end(JSON.stringify({ error: "Owner and repository name are required." }));
        return;
      }
      const report = await analyzeRepository(owner, name);
      response.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      response.end(JSON.stringify({ report }));
    } catch (error) {
      response.writeHead(error?.statusCode || 502, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ error: error instanceof Error ? error.message : "Analysis failed." }));
    }
    return;
  }
  const requestedFile = pathname === "/" ? "index.html" : pathname.slice(1);
  const filePath = resolve(root, requestedFile);

  if (!filePath.startsWith(root)) {
    response.writeHead(400).end("Bad request");
    return;
  }

  try {
    const body = await readFile(filePath);
    response.writeHead(200, {
      "Content-Type": contentTypes[extname(filePath)] || "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
    });
    response.end(body);
  } catch (error) {
    if (error?.code === "ENOENT") {
      response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Not found");
      return;
    }
    response.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" }).end("Unable to load this page.");
  }
}).listen(port, () => {
  console.log(`CodeAtlas repository health checker is available at http://localhost:${port}`);
});
