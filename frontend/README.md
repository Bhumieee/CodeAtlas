# CodeAtlas frontend

The frontend is a small, dependency-free website built with HTML, CSS, and browser JavaScript. Repository details are read from GitHub's public API; no account or backend server is needed to analyze public repositories.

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

- `index.html` — semantic page content and search metadata
- `styles.css` — responsive layout and visual design
- `app.js` — repository URL validation and GitHub API requests
- `server.js` — small Node.js static-file server for local development
