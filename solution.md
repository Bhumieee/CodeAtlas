# Solution Design: CodeAtlas

## 1. Overview

Repo Health Checker is a free, client-side web application that evaluates the health of a GitHub repository. A user enters an `owner/repo` pair and receives a structured report covering maintenance activity, contributor risk, documentation quality, dependency health, security posture, and issue/PR responsiveness.

The product is intentionally serverless. All data is fetched directly from the GitHub REST API in the browser, all scoring happens in JavaScript, and reports are cached in localStorage. This keeps hosting costs at zero and makes the project easy to run, audit, and deploy.

## 2. Goals

- Provide an instant, understandable health verdict for any public repository.
- Surface takeover risks such as contributor concentration and abandoned maintenance.
- Highlight security and documentation gaps that are easy to miss.
- Remain fully free to host and operate.
- Work without a build step or backend.

## 3. Non-Goals

- Replacing professional security audits or static analysis platforms.
- Scanning private repositories without explicit authentication.
- Providing real-time monitoring or alerting in the first version.
- Supporting non-GitHub platforms such as GitLab or Bitbucket.

## 4. Architecture

The application follows a simple three-layer client-side architecture:

```text
User Interface (HTML/CSS)
        |
        v
Application Logic (JavaScript modules)
        |
        v
GitHub REST API
```

## Project Structure

```text
repo-health-checker/
├── index.html              ← landing page + repo URL input
├── report.html             ← full report with tabs
├── dashboard.html          ← recent scans (optional)
├── css/
│   ├── base.css            ← reset, variables, typography
│   ├── layout.css          ← navbar, footer, grid, containers
│   ├── components.css      ← cards, badges, tables, tabs
│   └── responsive.css      ← mobile breakpoints
├── js/
│   ├── main.js             ← entry point, page detection
│   ├── router.js           ← tab switching + hash routing
│   ├── state.js            ← current repo, loading, error state
│   ├── storage.js          ← localStorage history
│   ├── utils.js            ← date formatting, number formatting
│   │
│   ├── api/
│   │   ├── client.js       ← shared fetch wrapper + error handling
│   │   ├── endpoints.js    ← all GitHub API URLs
│   │   ├── repo.js
│   │   ├── languages.js
│   │   ├── commits.js
│   │   ├── releases.js
│   │   ├── contributors.js
│   │   ├── contents.js
│   │   ├── issues.js
│   │   └── pulls.js
│   │
│   ├── analysis/
│   │   ├── verdict.js
│   │   ├── momentum.js
│   │   ├── busFactor.js
│   │   ├── docsQuality.js
│   │   ├── dependencyHealth.js
│   │   ├── security.js
│   │   ├── issueHealth.js
│   │   └── score.js
│   │
│   └── ui/
│       ├── renderSnapshot.js
│       ├── renderActivity.js
│       ├── renderContributors.js
│       ├── renderDocs.js
│       ├── renderHealth.js
│       ├── renderSecurity.js
│       ├── renderIssues.js
│       └── renderScore.js
├── assets/
│   ├── favicon.svg
│   └── logo.svg
└── README.md
```

### Layer 1: Presentation

HTML pages provide the structure, CSS handles layout and theming, and JavaScript renders dynamic content into containers. The report page uses tabs so all seven analysis categories live on one page instead of seven separate pages.

### Layer 2: Application Logic

- `js/api/` contains one module per GitHub endpoint group.
- `js/analysis/` converts raw API data into scores, labels, and warnings.
- `js/ui/` renders each report section as HTML.
- `js/ui/renderHealth.js` displays release notes and builds a copyable upgrade prompt from the report's findings.
- `js/state.js` holds the current repository and loading state.
- `js/storage.js` saves recent scans in localStorage.

### Layer 3: External Data

The GitHub REST API supplies repository metadata, language breakdown, contributors, commits, releases, repository contents, issues, and pull requests. The API supports CORS, so browser requests work without a proxy.

## 5. Page Structure

| Page | Purpose |
|---|---|
| `index.html` | Landing page, value proposition, repo URL input |
| `report.html` | Full health report with seven tabs |
| `dashboard.html` | Recent scans stored locally |

### Report Tabs

1. **Snapshot** — languages, stars, forks, watchers, license, fork status, created date, last push, default branch, size, verdict
2. **Activity** — commit trend, months since last commit, release cadence, momentum label
3. **Contributors** — contributor count, top-contributor share, bus-factor warning, author activity
4. **Docs** — README quality, CONTRIBUTING, LICENSE, architecture docs, env examples, time-to-first-run
5. **Health** — tests, CI, linting, dependency pinning, lockfiles, large files, and recent releases with their notes
6. **Security** — committed secrets, vulnerable dependencies, security policy, branch protection
7. **Issues & PRs** — open/closed counts, stale issues, close time, PR backlog, review wait, bug themes

The Health tab lists up to 20 recent published GitHub releases with their notes. Its copyable upgrade prompt gathers failed checks and risks across maintenance, contributors, documentation, dependencies, security, and issues/PRs. It includes incomplete scan information and the latest stable release when available, but does not repeat the repository name or URL. The prompt asks a coding assistant to verify findings, make codebase-actionable changes, and recommend maintainer actions for anything that cannot be fixed locally.

## 6. Data Flow

1. User submits `owner/repo` on the landing page.
2. The app validates the format and redirects to `report.html?repo=owner/repo`.
3. `main.js` reads the query string and calls `fetchReport(owner, repo)`.
4. API modules request data in parallel with `Promise.all`.
5. Analysis modules compute individual scores and labels.
6. `score.js` combines the results into a report object and retains recent release notes.
7. UI render functions populate each tab; the Health renderer builds its upgrade prompt from the report findings.
8. The report is cached in localStorage for repeat visits.

## 7. GitHub API Endpoints

| Data | Endpoint |
|---|---|
| Repository metadata | `GET /repos/{owner}/{repo}` |
| Languages | `GET /repos/{owner}/{repo}/languages` |
| Contributors | `GET /repos/{owner}/{repo}/contributors` |
| Commits | `GET /repos/{owner}/{repo}/commits` |
| Releases | `GET /repos/{owner}/{repo}/releases` |
| Repository contents | `GET /repos/{owner}/{repo}/contents/{path}` |
| Issues | `GET /repos/{owner}/{repo}/issues` |
| Pull requests | `GET /repos/{owner}/{repo}/pulls` |

All endpoints are public for public repositories. Authenticated requests receive a much higher rate limit than anonymous requests.

## 8. Scoring Model

Each category produces a score from 0 to 100. The final health score is a weighted average.

| Category | Weight |
|---|---|
| Activity and momentum | 25% |
| Contributors and bus factor | 20% |
| Documentation | 15% |
| Code and dependency health | 15% |
| Security | 15% |
| Issues and pull requests | 10% |

### Verdict Rules

- **Actively maintained** — commit within the last 3 months and a recent release.
- **Slowing down** — last commit between 3 and 12 months ago, or declining commit trend.
- **Likely abandoned** — no commit for more than 12 months and no active maintainer.

### Momentum Rules

- **Growing** — commit volume in the last 6 months exceeds the previous 6 months.
- **Stable** — commit volume is within a small variance band.
- **Declining** — commit volume has dropped significantly.

### Bus Factor

Calculate the share of commits from the top contributor:

```text
top_share = top_contributor_commits / total_commits
```

- Below 50% — healthy distribution.
- 50% to 75% — moderate concentration.
- Above 75% — high risk; display a warning such as "One contributor accounts for 78% of commits."

## 9. Security and Privacy

- No user data is sent to a third-party server.
- GitHub tokens, if used, are stored only in memory or localStorage and never transmitted elsewhere.
- All rendering must escape API-provided text before inserting it into the DOM to prevent cross-site scripting.
- The app should clearly state that security findings are advisory and not a substitute for a professional audit.

## 10. Error Handling

- Invalid repo format — inline validation message.
- Repository not found — friendly 404 state.
- Rate limit exceeded — explain the limit and suggest signing in with a token.
- Partial API failure — render available sections and mark failed sections as unavailable.
- Network offline — show a retry option and use cached data if present.

## 11. Performance

- Fetch independent endpoints in parallel.
- Cache reports in localStorage with a timestamp.
- Lazy-render inactive tabs.
- Limit commit and issue requests with pagination parameters.
- Use SVG or a lightweight chart library to avoid heavy dependencies.

## 12. Free Hosting and Limits

- **GitHub Pages** or **Cloudflare Pages** can host the static files for free.
- **Unauthenticated GitHub API** allows 60 requests per hour per IP.
- **Authenticated GitHub API** allows 5,000 requests per hour per user.
- **localStorage** avoids the need for a database, but data is limited to the user's browser.

## 13. Future Improvements

- GitHub OAuth for private repositories and higher rate limits.
- Export report as PDF or JSON.
- Compare two repositories side by side.
- Historical score tracking with an optional free database.
- Support for GitLab and Bitbucket.
- Automated dependency CVE lookup through OSV or GitHub Advisory data.

## 14. Conclusion

The vanilla HTML, CSS, and JavaScript approach keeps the project accessible while still covering every requested feature. By separating API access, analysis logic, and rendering, the codebase remains easy to test, extend, and maintain without introducing build tools or paid infrastructure.
