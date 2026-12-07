# CodeAtlas frontend

The frontend is a small, dependency-free website built with HTML, CSS, and browser JavaScript. Each section of a repository report is a separate HTML page. Repository details are read from GitHub's public API; no account or backend server is needed to analyze public repositories. Interface labels, status messages, and generated insights are in English.

## Repository report pages

- `overview.html` — repository metadata, statistics, topics, language summary, README, and plain-language context
- `codebase.html` — language breakdown, searchable file list, and read-only previews for files up to 250 KB
- `dependencies.html` — declared packages found in common npm, Python, Rust, Go, PHP, Ruby, Java, and Gradle manifests
- `activity.html` — public commit history, contributors, releases, and activity indicators

The report pages receive the repository URL in a `repo` query parameter. They request public data from GitHub when opened. Generated insights describe available metadata only; they are not security assessments or project-quality scores.

## Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Node.js 20 or newer is recommended. There are no frontend packages to install.

To check the JavaScript syntax:

```bash
npm run check
```

## Files

- `index.html` — landing page and repository URL form
- `overview.html`, `codebase.html`, `dependencies.html`, `activity.html` — separate repository report pages
- `styles.css` — responsive layout and visual design
- `app.js` — repository URL validation and form behavior
- `repository.js` — GitHub API requests and report rendering
- `server.js` — small Node.js static-file server for local development
