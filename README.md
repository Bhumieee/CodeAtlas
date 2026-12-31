# CodeAtlas

A browser-based health check for any public GitHub repository.

CodeAtlas is a free, browser-based tool for getting a quick picture of a public GitHub repository's health before you adopt it, contribute to it, or build on top of it. Enter a repository as `owner/repo` or paste its GitHub URL to generate a report with an overall score, a maintenance verdict, and details behind six weighted health signals.

The app is built with plain HTML, CSS, and JavaScript. It runs entirely in the browser, fetches repository data from the GitHub REST API, and does not require an application server, database, build step, or third-party analytics service.

## What you can do

- **Analyze a repository:** Start from the landing page, enter a public GitHub repository, or use one of the sample repositories.
- **Explore a detailed report:** Review the repository snapshot and switch between tabs for activity, contributors, documentation, code and dependencies, security, and issues or pull requests. The Health tab brings up to 20 recent release notes together and provides a copyable upgrade prompt containing the scan's reported risks and failed checks. The prompt does not repeat the repository name or URL.
- **See how the score is formed:** Each category has its own score and weight; the overall score is the weighted combination of the six category scores. The report also includes a maintenance verdict and supporting signals.
- **Return to previous scans:** CodeAtlas saves up to 20 recent reports in your browser's `localStorage`. The Recent Scans page lets you reopen saved reports, start another scan, or clear the local history.
- **Optionally raise GitHub API limits:** You can save a GitHub personal access token in your browser. The app uses it only for requests to GitHub's API.

## Health signals

| Category | Weight | What it examines |
| --- | ---: | --- |
| **Activity & Momentum** | 25% | Recent commit activity, changes in commit volume over time, and release cadence. |
| **Contributors & Bus Factor** | 20% | Contributor distribution and signs that activity is concentrated among a small number of contributors. |
| **Documentation Quality** | 15% | README content and the presence of useful project guidance such as setup instructions, a license, contributing information, architecture docs, and environment examples. |
| **Code & Dependency Health** | 15% | Repository signals such as dependency manifests and lockfiles, tests, CI workflows, lint configuration, and unusually large root-level files. |
| **Security Posture** | 15% | Signals such as potential secret files in the repository, a security policy, automated dependency update configuration, and code ownership metadata. |
| **Issues & Pull Requests** | 10% | Open and closed work, stale issue or PR backlog, response and close-time patterns, and recurring issue labels. |

These are heuristic indicators based on information available through GitHub's public API. A low or missing signal does not by itself prove a repository is unsafe or unmaintained; interpret results in the context of the project.

## Pages

- **Analyze** (`index.html`) — Enter a repository and see the tool's coverage and sample inputs.
- **Repository report** (`report.html`) — Browse the generated score and report tabs: Snapshot, Activity, Contributors, Docs, Health, Security, and Issues & PRs. Health includes recent published releases, their notes, and an upgrade prompt populated from maintenance, documentation, dependency, security, and issue/PR findings. Incomplete scan data is noted in the prompt.
- **Recent Scans** (`dashboard.html`) — Reopen reports stored in this browser or clear the saved scan history.

## Project structure

- `index.html`, `report.html`, `dashboard.html`: the three pages, analyze, report and recent scans.
- `css/`: base, layout, component and responsive styles.
- `js/main.js`, `js/router.js`, `js/state.js`: page wiring, tab routing and app state.
- `js/api/`: one small wrapper per GitHub REST endpoint the scan calls.
- `js/analysis/`: one module per health signal, plus `score.js` for the weights and overall score, and `verdict.js` for the maintenance verdict.
- `js/ui/`: one renderer per report tab.
- `js/storage.js`: the localStorage cache for saved reports and the optional token.

## Run locally

CodeAtlas uses native JavaScript ES modules, so open it through a local HTTP server rather than directly as a `file://` URL. From the project directory, run:

```bash
python3 -m http.server 8080
```

Then visit [http://localhost:8080](http://localhost:8080).

## Deploy

The site consists of static files and can be deployed to GitHub Pages, Cloudflare Pages, Netlify, Vercel, or another static host. No build command or server-side configuration is required.

## Privacy and API limits

- Repository data is requested directly from `api.github.com`; CodeAtlas does not send it to an application backend.
- Scan history and an optional GitHub token are stored in the current browser's `localStorage`. They are not shared between browsers or devices.
- A saved token is sent to GitHub with API requests and is not sent to a CodeAtlas server. Only use a token you are comfortable storing in that browser, and clear it from the GitHub Token control when you no longer need it.
- GitHub applies rate limits to API requests. Unauthenticated requests are generally limited to 60 per hour; authentication can raise the limit to 5,000 per hour, subject to GitHub's policies.
- Reports are based on the data returned by GitHub at scan time. Cached reports may be older than the current repository state.

## Advisory notice

CodeAtlas is intended for exploration and comparison, not as a definitive measure of project quality. Its security and dependency findings are advisory heuristics—not vulnerability scanning, static analysis, or a substitute for reviewing the source code or obtaining a professional security audit.

## Credits

Built by Bhumika and Harsh Tiwari.
