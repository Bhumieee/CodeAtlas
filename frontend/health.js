const statusMessage = document.querySelector("#report-status");
const warningMessage = document.querySelector("#report-warning");
const CACHE_KEY = "codeatlas-health-reports";
const CACHE_TTL = 6 * 60 * 60 * 1000;

function parseRepository(value) {
  let input = (value || "").trim();
  if (!input) throw new Error("No repository URL was provided.");
  if (/^https?:\/\//i.test(input)) input = input.replace(/^https?:\/\/(?:www\.)?github\.com\/?/i, "");
  input = input.replace(/^github\.com\//i, "").replace(/\.git\/?$/, "");
  const [owner, name, ...extra] = input.split("/").filter(Boolean);
  if (!owner || !name || extra.length) throw new Error("Enter a valid repository as owner/repository.");
  if (!/^[A-Za-z0-9_.-]+$/.test(owner) || !/^[A-Za-z0-9_.-]+$/.test(name)) {
    throw new Error("Enter a valid GitHub owner and repository name.");
  }
  return { owner, name };
}

async function githubRequest(path) {
  let response;
  try {
    response = await fetch(`https://api.github.com${path}`, {
      headers: { Accept: "application/vnd.github+json" },
    });
  } catch {
    throw new Error("Could not connect to GitHub. Check your internet connection and try again.");
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 404) throw new Error("Repository or requested data was not found.");
    if (response.status === 403 && response.headers.get("x-ratelimit-remaining") === "0") {
      throw new Error("GitHub's public API rate limit has been reached. Try again later.");
    }
    throw new Error(payload?.message || `GitHub returned an error (${response.status}).`);
  }
  return payload;
}

async function optionalRequest(request) {
  try { return { value: await request(), unavailable: false }; }
  catch (error) { return { value: null, unavailable: true, error }; }
}

function element(tag, text = "", className = "") {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function clear(node) { node.replaceChildren(); }
function formatNumber(value) { return new Intl.NumberFormat("en-US").format(value || 0); }
function formatDate(value) {
  if (!value) return "Not available";
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? "Not available"
    : new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" }).format(date);
}
function monthsSince(value) {
  if (!value) return null;
  const diff = Date.now() - new Date(value).valueOf();
  if (!Number.isFinite(diff) || diff < 0) return 0;
  return diff / (30.44 * 86_400_000);
}
function relativeDate(value) {
  const months = monthsSince(value);
  if (months === null) return "not available";
  if (months < 0.03) return "within the past day";
  if (months < 1) return `${Math.max(1, Math.floor(months * 30))} days ago`;
  if (months < 12) return `${Math.floor(months)} months ago`;
  const years = Math.floor(months / 12);
  return `${years} ${years === 1 ? "year" : "years"} ago`;
}
function stat(label, value) {
  const wrapper = element("div", "", "report-stat");
  wrapper.append(element("dt", label), element("dd", String(value)));
  return wrapper;
}
function detail(label, value) {
  const wrapper = element("div", "", "detail-row");
  wrapper.append(element("dt", label), element("dd", value || "Not specified"));
  return wrapper;
}
function insight(title, description) {
  const item = element("li", "", "insight-item");
  item.append(element("strong", title), element("p", description));
  return item;
}

function readCache(key) {
  try {
    const data = JSON.parse(localStorage.getItem(CACHE_KEY) || "{}")[key];
    if (data && Date.now() - data.timestamp < CACHE_TTL) return data.report;
  } catch {}
  return null;
}
function writeCache(key, report) {
  try {
    const cache = JSON.parse(localStorage.getItem(CACHE_KEY) || "{}");
    cache[key] = { timestamp: Date.now(), report };
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {}
}

function scoreCategory(scores) {
  return Math.round(
    scores.activity * 0.25 +
    scores.contributors * 0.20 +
    scores.docs * 0.15 +
    scores.health * 0.15 +
    scores.security * 0.15 +
    scores.issues * 0.10
  );
}

function monthsAgoDate(monthsAgo) {
  const date = new Date();
  date.setUTCMonth(date.getUTCMonth() - monthsAgo);
  return date;
}

async function fetchReport(owner, name) {
  const response = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ owner, name }),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 404) {
      throw new Error("The analysis API route was not found. Restart the frontend server with `npm run dev` from the frontend folder. Static-only hosting cannot run repository analysis.");
    }
    throw new Error(payload?.error || `Analysis returned an error (${response.status}).`);
  }

  const report = payload.report;
  const ai = report.ai || {};
  const contributorCommits = report.contributors.reduce((sum, contributor) => sum + (contributor.contributions || 0), 0);
  const topContributor = report.contributors[0] || null;
  const topShare = contributorCommits && topContributor
    ? topContributor.contributions / contributorCommits
    : 0;
  let busFactorLabel = "Healthy distribution";
  if (topShare > 0.75) busFactorLabel = "High concentration";
  else if (topShare >= 0.5) busFactorLabel = "Moderate concentration";

  const commitMonths = monthsSince(report.latestCommitDate);
  const releaseMonths = monthsSince(report.latestReleaseDate);
  const trend = Array.from({ length: 12 }, (_, index) => {
    const date = monthsAgoDate(11 - index);
    return {
      label: date.toLocaleString("en-US", { month: "short", timeZone: "UTC" }),
      count: report.commits.filter((commit) => {
        const commitDate = new Date(commit.commit?.author?.date || commit.commit?.committer?.date);
        return commitDate.getUTCFullYear() === date.getUTCFullYear()
          && commitDate.getUTCMonth() === date.getUTCMonth();
      }).length,
    };
  });

  const openIssues = report.issues.filter((item) => item.state === "open");
  const closedIssues = report.issues.filter((item) => item.state === "closed");
  const staleIssues = openIssues.filter((item) => monthsSince(item.updated_at) > 6);
  const openPulls = report.pulls.filter((item) => item.state === "open");
  const closedPulls = report.pulls.filter((item) => item.state === "closed");
  const avgCloseDays = closedIssues.length
    ? closedIssues.reduce((sum, item) => sum + Math.max(0, (new Date(item.closed_at) - new Date(item.created_at)) / 86_400_000), 0) / closedIssues.length
    : null;

  const rootPaths = report.paths.filter((path) => !path.includes("/")).map((path) => path.toLowerCase());
  const readmeFound = rootPaths.some((path) => /^readme(?:\..*)?$/.test(path));
  const contributingFound = rootPaths.some((path) => /^contributing(?:\..*)?$/.test(path));
  const licenseFound = rootPaths.some((path) => /^licen(se|ce)(?:\..*)?$/.test(path)) || Boolean(report.repo.license);
  const architectureFound = report.paths.some((path) => /(^|\/)(architecture|adr|docs)(\/|$)/i.test(path));
  const envFound = report.paths.some((path) => /(^|\/)\.env(?:\.[^/]+)?\.example$|(^|\/)env\.example$/i.test(path));
  const ciFound = report.paths.some((path) => /(^|\/)\.github\/workflows\//i.test(path));
  const testFound = report.paths.some((path) => /(^|\/)(__tests__|tests?|specs?)(\/|$)|\.(test|spec)\.[^/]+$/i.test(path));
  const lintFound = report.paths.some((path) => /(^|\/)(\.eslintrc[^/]*|eslint\.config\.[^/]+|ruff\.toml|\.pylintrc|\.golangci[^/]*|biome\.json)$/i.test(path));
  const manifestFound = report.paths.some((path) => /(^|\/)(package\.json|pyproject\.toml|requirements[^/]*\.txt|cargo\.toml|go\.mod|pom\.xml|composer\.json|gemfile)$/i.test(path));
  const securityPolicyFound = report.paths.some((path) => /(^|\/)(security\.md|\.github\/security\.md)$/i.test(path));
  const noLockfile = manifestFound && !report.paths.some((path) => /(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|poetry\.lock|pdm\.lock|cargo\.lock|composer\.lock|gemfile\.lock)$/i.test(path));
  const largeFiles = [];

  const normalized = {
    ...report,
    healthScore: ai.healthScore ?? 50,
    verdict: ai.verdict || "Slowing down",
    verdictSummary: ai.verdictSummary,
    momentum: ai.momentum || "Stable",
    scores: ai.categoryScores || { activity: 50, contributors: 50, docs: 50, health: 50, security: 50, issues: 50 },
    trend,
    commitMonths,
    releaseMonths,
    topShare,
    topContributor,
    busFactorLabel,
    openIssues,
    closedIssues,
    staleIssues,
    openPulls,
    closedPulls,
    avgCloseDays,
    readmeFound,
    contributingFound,
    licenseFound,
    architectureFound,
    envFound,
    ciFound,
    testFound,
    lintFound,
    manifestFound,
    securityPolicyFound,
    branchProtected: false,
    largeFiles,
    noLockfile,
  };
  return normalized;
}

function renderLanguages(container, languages) {
  clear(container);
  const entries = Object.entries(languages).sort((left, right) => right[1] - left[1]);
  const total = entries.reduce((sum, [, bytes]) => sum + bytes, 0);
  if (!total) {
    container.append(element("p", "Language data is not available.", "panel-note"));
    return;
  }
  for (const [name, bytes] of entries) {
    const row = element("div", "", "report-language-row");
    const track = element("span", "", "language-track");
    const fill = element("span");
    fill.style.width = `${(bytes / total) * 100}%`;
    track.append(fill);
    row.append(element("span", name, "language-name"), track, element("span", `${((bytes / total) * 100).toFixed(1)}%`, "language-percent"));
    container.append(row);
  }
}

function renderTrend(trend) {
  const chart = document.querySelector("#commit-trend");
  clear(chart);
  const max = Math.max(1, ...trend.map((item) => item.count));
  for (const item of trend) {
    const column = element("div", "", "trend-column");
    const bar = element("div", "", "trend-bar");
    bar.style.height = `${Math.max(8, (item.count / max) * 100)}%`;
    bar.title = `${item.count} commits`;
    column.append(bar, element("span", item.label), element("b", String(item.count)));
    chart.append(column);
  }
}

function renderReport(report) {
  document.title = `${report.repo.full_name} health report | CodeAtlas`;
  document.querySelector("#repo-title").textContent = report.repo.full_name;
  document.querySelector("#repo-description").textContent = report.repo.description || "This repository does not have a GitHub description.";
  const githubLink = document.querySelector("#github-link");
  githubLink.href = report.repo.html_url;
  githubLink.hidden = false;

  document.querySelector("#health-score").textContent = String(report.healthScore);
  document.querySelector("#verdict-title").textContent = report.verdict;
  document.querySelector("#verdict-summary").textContent =
    report.verdictSummary ||
    `${report.momentum} momentum · ${report.commitMonths === null ? "no commit date available" : `last commit ${relativeDate(report.latestCommitDate)}`}`;
  document.querySelector("#score-ring").style.setProperty("--score", `${report.healthScore * 3.6}deg`);

  const snapshotStats = document.querySelector("#snapshot-stats");
  clear(snapshotStats);
  snapshotStats.append(
    stat("Stars", formatNumber(report.repo.stargazers_count)),
    stat("Forks", formatNumber(report.repo.forks_count)),
    stat("Watchers", formatNumber(report.repo.subscribers_count)),
    stat("Open issues", formatNumber(report.repo.open_issues_count)),
    stat("Size", report.repo.size < 1024 ? `${report.repo.size} KB` : `${(report.repo.size / 1024).toFixed(1)} MB`)
  );
  const snapshotDetails = document.querySelector("#snapshot-details");
  clear(snapshotDetails);
  snapshotDetails.append(
    detail("Primary language", report.repo.language),
    detail("Default branch", report.repo.default_branch),
    detail("License", report.repo.license?.name),
    detail("Fork", report.repo.fork ? "Yes" : "No"),
    detail("Archived", report.repo.archived ? "Yes" : "No"),
    detail("Created", formatDate(report.repo.created_at)),
    detail("Last push", formatDate(report.repo.pushed_at))
  );
  renderLanguages(document.querySelector("#snapshot-languages"), report.languages);

  const categoryScores = document.querySelector("#category-scores");
  clear(categoryScores);
  const categoryLabels = {
    activity: "Activity", contributors: "Contributors", docs: "Documentation",
    health: "Code & dependencies", security: "Security", issues: "Issues & PRs",
  };
  for (const [key, label] of Object.entries(categoryLabels)) {
    const score = report.scores[key];
    const item = element("div", "", "category-score");
    item.append(element("span", label), element("strong", `${score}/100`));
    const track = element("div", "", "category-track");
    const fill = element("span");
    fill.style.width = `${score}%`;
    track.append(fill);
    item.append(track);
    categoryScores.append(item);
  }

  clear(document.querySelector("#activity-stats"));
  document.querySelector("#activity-stats").append(
    stat("Last commit", report.latestCommitDate ? relativeDate(report.latestCommitDate) : "Not available"),
    stat("Momentum", report.momentum),
    stat("Latest release", report.latestReleaseDate ? relativeDate(report.latestReleaseDate) : "None found"),
    stat("Months since release", report.releaseMonths === null ? "Not available" : report.releaseMonths.toFixed(1))
  );
  renderTrend(report.trend);
  const activityInsights = document.querySelector("#activity-insights");
  clear(activityInsights);
  activityInsights.append(
    insight("Maintenance verdict", `${report.verdict}. This is based primarily on the latest commit, with the release and trend data shown as additional context.`),
    insight("Commit momentum", `Recent 6-month volume: ${report.trend.slice(-6).reduce((sum, item) => sum + item.count, 0)} commits. Previous 6-month volume: ${report.trend.slice(0, 6).reduce((sum, item) => sum + item.count, 0)} commits.`),
    insight("Release cadence", report.latestReleaseDate ? `Latest publication was ${relativeDate(report.latestReleaseDate)} (${formatDate(report.latestReleaseDate)}).` : "No published GitHub releases were returned.")
  );

  clear(document.querySelector("#contributor-stats"));
  document.querySelector("#contributor-stats").append(
    stat("Contributors sampled", formatNumber(report.contributors.length)),
    stat("Top-contributor share", `${(report.topShare * 100).toFixed(1)}%`),
    stat("Bus-factor level", report.busFactorLabel)
  );
  const contributorList = document.querySelector("#contributors-list");
  clear(contributorList);
  if (!report.contributors.length) {
    contributorList.append(element("li", "Contributor data is not available.", "empty-list-message"));
  }
  for (const contributor of report.contributors.slice(0, 10)) {
    const item = element("li", "", "person-item");
    const link = element("a", contributor.login);
    link.href = contributor.html_url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    item.append(link, element("span", `${formatNumber(contributor.contributions)} commits`));
    contributorList.append(item);
  }
  const contributorInsights = document.querySelector("#contributor-insights");
  clear(contributorInsights);
  if (report.topContributor) {
    contributorInsights.append(insight(
      "Commit concentration",
      `${report.topContributor.login} accounts for ${(report.topShare * 100).toFixed(1)}% of commits in the sampled contributor data.`,
    ));
  }
  contributorInsights.append(insight("Risk interpretation", report.busFactorLabel === "High concentration"
    ? "One contributor dominates the sample. Losing that person could create significant maintenance risk."
    : "Contributor concentration is within the moderate or healthy bands defined in this report."));

  clear(document.querySelector("#docs-stats"));
  document.querySelector("#docs-stats").append(
    stat("README", report.readmeFound ? "Found" : "Missing"),
    stat("Contributing guide", report.contributingFound ? "Found" : "Missing"),
    stat("License", report.licenseFound ? "Found" : "Missing"),
    stat("Setup environment example", report.envFound ? "Found" : "Missing")
  );
  const docsInsights = document.querySelector("#docs-insights");
  clear(docsInsights);
  docsInsights.append(
    insight("README", report.readmeFound ? "A README was found or returned by GitHub." : "No README was found."),
    insight("Contribution guidance", report.contributingFound ? "A CONTRIBUTING file was found." : "No common CONTRIBUTING file was found."),
    insight("Architecture documentation", report.architectureFound ? "Architecture or docs paths were found." : "No obvious architecture or docs folder was found."),
    insight("First-run setup", report.envFound ? "An environment example was found, but setup effort still depends on the project." : "No environment-example file was found.")
  );

  clear(document.querySelector("#code-health-stats"));
  document.querySelector("#code-health-stats").append(
    stat("Test paths", report.testFound ? "Found" : "Not found"),
    stat("CI workflows", report.ciFound ? "Found" : "Not found"),
    stat("Lint config", report.lintFound ? "Found" : "Not found"),
    stat("Large files", formatNumber(report.largeFiles.length))
  );
  const codeHealthInsights = document.querySelector("#code-health-insights");
  clear(codeHealthInsights);
  codeHealthInsights.append(
    insight("Test indicators", report.testFound ? "Paths with test/spec naming were found." : "No obvious test/spec paths were found."),
    insight("CI indicators", report.ciFound ? "GitHub Actions workflow files were found." : "No GitHub Actions workflows were found."),
    insight("Dependency manifests", report.manifestFound ? "Common dependency manifests were found." : "No common dependency manifest was found."),
    insight("Lockfile clue", report.noLockfile ? "A dependency manifest was found without a common lockfile." : "A lockfile was found or no manifest was detected."),
    insight("Large-file warning", report.largeFiles.length ? `Large files include ${report.largeFiles.map((file) => file.path).join(", ")}.` : "No files larger than 1 MB were reported by the GitHub tree.")
  );

  clear(document.querySelector("#security-stats"));
  document.querySelector("#security-stats").append(
    stat("Security policy", report.securityPolicyFound ? "Found" : "Missing"),
    stat("Branch protection", report.branchProtected ? "Detected" : "Not detectable"),
    stat("Archived", report.repo.archived ? "Yes" : "No"),
    stat("Visibility", report.repo.visibility || "Public")
  );
  const securityInsights = document.querySelector("#security-insights");
  clear(securityInsights);
  securityInsights.append(
    insight("Security policy", report.securityPolicyFound ? "A SECURITY.md-style file was found." : "No common security-policy file was found."),
    insight("Branch protection", report.branchProtected ? "GitHub returned branch-protection settings for the default branch." : "Branch protection could not be confirmed. It may be unavailable without permissions."),
    insight("Dependency CVEs", "This browser-only report does not perform CVE or secret scanning. Review the package ecosystem and GitHub security advisories separately."),
    insight("Secrets", "A manual secret scan is required. GitHub secret-scanning alerts require authenticated access and are not checked here.")
  );

  clear(document.querySelector("#issue-stats"));
  document.querySelector("#issue-stats").append(
    stat("Open issues", formatNumber(report.openIssues.length)),
    stat("Closed issues", formatNumber(report.closedIssues.length)),
    stat("Stale issues", formatNumber(report.staleIssues.length)),
    stat("Open pull requests", formatNumber(report.openPulls.length))
  );
  const issueInsights = document.querySelector("#issue-insights");
  const prInsights = document.querySelector("#pr-insights");
  clear(issueInsights);
  clear(prInsights);
  issueInsights.append(
    insight("Stale issues", `${formatNumber(report.staleIssues.length)} open issues have not been updated in more than 6 months.`),
    insight("Average close time", report.avgCloseDays === null ? "No closed-issue timing data was available." : `Closed issues took an average of ${Math.round(report.avgCloseDays)} days to close in the sample.`),
    insight("Open/closed ratio", report.closedIssues.length ? `${report.openIssues.length} open vs ${report.closedIssues.length} closed issues in the sample.` : "Not enough issue history was returned to compare.")
  );
  prInsights.append(
    insight("Pull-request backlog", `${formatNumber(report.openPulls.length)} open pull requests were returned.`),
    insight("Closed pull requests", `${formatNumber(report.closedPulls.length)} pull requests are closed in the sample.`),
    insight("Review responsiveness", "No private review metadata or authenticated review wait times are inferred; compare open PR age and review activity on GitHub.")
  );
}

async function initialize() {
  if (!statusMessage) return;
  try {
    const rawInput = new URLSearchParams(window.location.search).get("repo");
    const { owner, name } = parseRepository(rawInput);
    const key = `${owner}/${name}`.toLowerCase();
    statusMessage.textContent = `Loading public data for ${owner}/${name}…`;
    let report = readCache(key);
    if (!report) {
      report = await fetchReport(owner, name);
      writeCache(key, report);
    }
    renderReport(report);
    statusMessage.textContent = "";

    for (const tab of document.querySelectorAll(".report-tab")) {
      tab.addEventListener("click", () => {
        for (const button of document.querySelectorAll(".report-tab")) {
          const active = button === tab;
          button.classList.toggle("active", active);
          button.setAttribute("aria-selected", String(active));
        }
        for (const panel of document.querySelectorAll(".health-tab-panel")) {
          panel.classList.toggle("active", panel.dataset.panel === tab.dataset.tab);
        }
      });
    }
  } catch (error) {
    statusMessage.textContent = error instanceof Error ? error.message : "The repository report could not be loaded.";
    statusMessage.classList.add("error");
  }
}

void initialize();
