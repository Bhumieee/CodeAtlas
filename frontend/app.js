const form = document.querySelector("#repository-form");
const repositoryInput = document.querySelector("#repository-url");
const statusMessage = document.querySelector("#analysis-status");
const results = document.querySelector("#analysis-results");
const analyzeButton = form.querySelector("button");

function parseRepositoryUrl(value) {
  const input = value.trim();
  const normalized = /^https?:\/\//i.test(input) ? input : `https://${input}`;
  let url;

  try {
    url = new URL(normalized);
  } catch {
    throw new Error("Enter a valid GitHub repository URL.");
  }

  if (!["github.com", "www.github.com"].includes(url.hostname.toLowerCase())) {
    throw new Error("Please use a URL from github.com.");
  }

  const [owner, repository] = url.pathname.split("/").filter(Boolean);
  const name = repository?.replace(/\.git$/i, "");

  if (!owner || !name || !/^[A-Za-z0-9-]+$/.test(owner) || !/^[A-Za-z0-9_.-]+$/.test(name)) {
    throw new Error("The URL must include a GitHub owner and repository name.");
  }

  return { owner, name };
}

async function githubRequest(path) {
  const response = await fetch(`https://api.github.com${path}`, {
    headers: { Accept: "application/vnd.github+json" },
  });
  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 404) throw new Error("Repository not found. Check the URL and make sure it is public.");
    if (response.status === 403 && response.headers.get("x-ratelimit-remaining") === "0") {
      throw new Error("GitHub’s public API rate limit has been reached. Please try again later.");
    }
    throw new Error(payload?.message || `GitHub returned an error (${response.status}).`);
  }

  return payload;
}

function formatNumber(value) {
  return new Intl.NumberFormat().format(value || 0);
}

function createStat(label, value) {
  const wrapper = document.createElement("div");
  const term = document.createElement("dt");
  const description = document.createElement("dd");
  term.textContent = label;
  description.textContent = value;
  wrapper.append(term, description);
  return wrapper;
}

function showLanguages(languages) {
  const container = document.querySelector("#result-languages");
  const entries = Object.entries(languages || {}).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const total = entries.reduce((sum, [, bytes]) => sum + bytes, 0);
  container.replaceChildren();

  if (!entries.length || !total) {
    const empty = document.createElement("p");
    empty.className = "result-description";
    empty.textContent = "Language data is not available for this repository.";
    container.append(empty);
    return;
  }

  for (const [name, bytes] of entries) {
    const percent = Math.round((bytes / total) * 100);
    const row = document.createElement("div");
    row.className = "language-row";

    const label = document.createElement("span");
    label.className = "language-name";
    label.textContent = name;

    const track = document.createElement("span");
    track.className = "language-track";
    const fill = document.createElement("span");
    fill.style.width = `${percent}%`;
    track.append(fill);

    const amount = document.createElement("span");
    amount.className = "language-percent";
    amount.textContent = `${percent}%`;

    row.append(label, track, amount);
    container.append(row);
  }
}

function showFiles(tree) {
  const list = document.querySelector("#result-files");
  const paths = [...new Set(
    (tree || [])
      .filter((entry) => entry.type === "blob")
      .map((entry) => entry.path.split("/")[0])
      .filter(Boolean),
  )].slice(0, 12);
  list.replaceChildren();

  if (!paths.length) {
    const item = document.createElement("li");
    item.textContent = "File structure is not available.";
    list.append(item);
    return;
  }

  for (const path of paths) {
    const item = document.createElement("li");
    item.textContent = path;
    list.append(item);
  }
}

function decodeReadme(readme) {
  if (!readme?.content || readme.encoding !== "base64") return "";
  const binary = atob(readme.content.replace(/\s/g, ""));
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function renderResults(repository, languages, tree, readme) {
  const title = document.querySelector("#result-title");
  const description = document.querySelector("#result-description");
  const link = document.querySelector("#github-link");
  const stats = document.querySelector("#result-stats");
  const readmePreview = document.querySelector("#result-readme");

  title.textContent = repository.full_name;
  description.textContent = repository.description || "No description provided.";
  link.href = repository.html_url;
  stats.replaceChildren(
    createStat("Stars", formatNumber(repository.stargazers_count)),
    createStat("Forks", formatNumber(repository.forks_count)),
    createStat("Open issues", formatNumber(repository.open_issues_count)),
    createStat("Default branch", repository.default_branch || "—"),
    createStat("License", repository.license?.spdx_id || "Not specified"),
  );
  showLanguages(languages);
  showFiles(tree?.tree);
  readmePreview.textContent = decodeReadme(readme).slice(0, 12000) || "This repository does not have a README available.";
  results.hidden = false;
  results.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function analyzeRepository(input) {
  const { owner, name } = parseRepositoryUrl(input);
  const base = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;
  const repository = await githubRequest(base);

  const requests = await Promise.allSettled([
    githubRequest(`${base}/languages`),
    githubRequest(`${base}/git/trees/${encodeURIComponent(repository.default_branch)}?recursive=1`),
    githubRequest(`${base}/readme`),
  ]);
  const warnings = [];
  const [languagesResult, treeResult, readmeResult] = requests;

  if (languagesResult.status === "rejected") warnings.push("Language data could not be loaded.");
  if (treeResult.status === "rejected") warnings.push("The file structure could not be loaded.");
  if (readmeResult.status === "rejected") warnings.push("The README could not be loaded.");

  renderResults(
    repository,
    languagesResult.status === "fulfilled" ? languagesResult.value : {},
    treeResult.status === "fulfilled" ? treeResult.value : null,
    readmeResult.status === "fulfilled" ? readmeResult.value : null,
  );

  const warning = document.querySelector("#result-warning");
  warning.textContent = warnings.join(" ");
  warning.hidden = warnings.length === 0;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  statusMessage.classList.remove("error");
  statusMessage.textContent = "Looking up repository details…";
  results.hidden = true;
  analyzeButton.disabled = true;
  analyzeButton.setAttribute("aria-busy", "true");

  try {
    await analyzeRepository(repositoryInput.value);
    statusMessage.textContent = "";
    const url = new URL(window.location.href);
    url.searchParams.set("repo", repositoryInput.value.trim());
    window.history.replaceState({}, "", `${url.pathname}${url.search}#analyzer`);
  } catch (error) {
    statusMessage.classList.add("error");
    statusMessage.textContent = error instanceof Error ? error.message : "Could not analyze this repository.";
  } finally {
    analyzeButton.disabled = false;
    analyzeButton.removeAttribute("aria-busy");
  }
});

const initialRepository = new URLSearchParams(window.location.search).get("repo");
if (initialRepository) {
  repositoryInput.value = initialRepository;
  form.requestSubmit();
}
