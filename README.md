# CodeAtlas

A free, open-source web app that analyzes any public GitHub repository and gives you a clear health report. Paste a repo URL and instantly see whether a project is actively maintained, slowing down, or likely abandoned.

Built with plain HTML, CSS, and JavaScript. No backend, no paid services, no build step required.

## Features

- **Repository snapshot** — languages, stars, forks, watchers, license, fork status, created date, last push, default branch, and repo size
- **Activity and momentum** — 12-month commit trend, months since last commit and release, release cadence, and a growing/stable/declining label
- **Contributors and bus factor** — contributor count, commit concentration, a warning when one person dominates, and whether the original author is still active
- **Documentation quality** — README presence and freshness, CONTRIBUTING, LICENSE, architecture docs, environment examples, and a time-to-first-run estimate
- **Code and dependency health** — outdated dependencies, CVE signals, test and CI indicators, lint config presence, and large-file warnings
- **Security red flags** — committed secrets, vulnerable dependencies, missing security policy, and branch protection status
- **Issues and pull requests** — open vs closed counts, stale issues, average close time, PR backlog, review wait times, and recurring bug labels

## Tech Stack

| Layer | Choice |
|---|---|
| Markup | HTML5 |
| Styling | CSS3 with custom properties |
| Logic | Vanilla JavaScript (ES modules) |
| Data | GitHub REST API |
| Charts | Chart.js via CDN or hand-drawn SVG |
| Storage | Browser localStorage |
| Hosting | GitHub Pages or Cloudflare Pages |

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

## Getting Started
 
1. Clone the repository and enter the frontend directory:

```bash
git clone https://github.com/your-username/repo-health-checker.git
cd repo-health-checker/frontend
```

2. Create `frontend/.env` and add a Groq API key:

```env
GROQ_API_KEY=your_groq_api_key
```

Keep this file private. It is excluded from Git and the key is never sent to browser JavaScript.

3. Start the local server:

```bash
npm run dev
```

4. Visit `http://localhost:3000`.

## Usage

1. Enter a public repository in the format `owner/repo`, for example `facebook/react`.
2. Click **Analyze**.
3. View the report tabs: Snapshot, Activity, Contributors, Docs, Health, Security, and Issues.
4. Recent scans are saved in your browser's localStorage.

## Free Tier Limits

- Unauthenticated GitHub API requests are limited to **60 per hour** per IP address. Sign in with a GitHub token to raise this to 5,000 per hour.
- Some security checks, such as secret scanning alerts and branch protection, require authenticated access with appropriate permissions.
- Dependency and CVE checks rely on public package metadata and may not cover every ecosystem.

## Deployment

### GitHub Pages

1. Push the project to a public GitHub repository.
2. Go to **Settings → Pages**.
3. Select the `main` branch and the root folder.
4. Save and open the published URL.

### Cloudflare Pages

1. Connect your GitHub repository to Cloudflare Pages.
2. Leave the build command empty.
3. Set the output directory to `/` or the repository root.
4. Deploy.

## Contributing

Contributions are welcome. Please read `CONTRIBUTING.md` before opening a pull request. Keep changes focused, test them in a browser, and update documentation when behavior changes.

## License

MIT License. Free to use, modify, and distribute.

## Disclaimer

Repo Health Checker is an independent project and is not affiliated with GitHub. All analysis is generated from publicly available API data and should be treated as guidance, not a definitive audit.
