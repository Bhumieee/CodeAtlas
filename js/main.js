import { escapeHtml, parseRepoInput, safeUrl, scoreTone, timeAgo } from './utils.js';
import {
  clearReports,
  clearToken,
  getCachedReport,
  getToken,
  listReports,
  removeReport,
  saveReport,
  saveToken
} from './storage.js';
import { getState, setState } from './state.js';
import { initTabs } from './router.js';

import { fetchRepo } from './api/repo.js';
import { fetchLanguages } from './api/languages.js';
import { fetchCommits } from './api/commits.js';
import { fetchReleases } from './api/releases.js';
import { fetchContributors } from './api/contributors.js';
import { fetchContents, fetchFileText } from './api/contents.js';
import { fetchIssues } from './api/issues.js';
import { fetchPulls } from './api/pulls.js';

import { buildHealthReport } from './analysis/score.js';

import { renderScore } from './ui/renderScore.js';
import { renderSnapshot } from './ui/renderSnapshot.js';
import { renderActivity } from './ui/renderActivity.js';
import { renderContributors } from './ui/renderContributors.js';
import { renderDocs } from './ui/renderDocs.js';
import { renderHealth } from './ui/renderHealth.js';
import { renderSecurity } from './ui/renderSecurity.js';
import { renderIssues } from './ui/renderIssues.js';

const TAB_RENDERERS = {
  snapshot: renderSnapshot,
  activity: renderActivity,
  contributors: renderContributors,
  docs: renderDocs,
  health: renderHealth,
  security: renderSecurity,
  issues: renderIssues
};

function navigateToReport(fullName) {
  window.location.href = `report.html?repo=${encodeURIComponent(fullName)}`;
}

function bindRepoForm(formId, inputId, errorId) {
  const form = document.getElementById(formId);
  const input = document.getElementById(inputId);
  const errorEl = document.getElementById(errorId);
  if (!form || !input || !errorEl) return;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const parsed = parseRepoInput(input.value);
    if (!parsed) {
      errorEl.textContent = 'Enter a valid repository like owner/repo or https://github.com/owner/repo.';
      errorEl.classList.remove('hidden');
      input.focus();
      return;
    }
    errorEl.classList.add('hidden');
    navigateToReport(parsed.fullName);
  });

  input.addEventListener('input', () => {
    if (!errorEl.classList.contains('hidden')) {
      errorEl.classList.add('hidden');
    }
  });
}

function initTokenModal() {
  const tokenBtn = document.getElementById('token-btn');
  if (!tokenBtn) return;

  function syncButtonLabel() {
    const hasToken = Boolean(getToken());
    tokenBtn.textContent = hasToken ? 'Token Saved' : 'GitHub Token';
    tokenBtn.title = hasToken
      ? 'GitHub personal access token saved locally in localStorage'
      : 'Optional: add a GitHub token for 5,000 req/hr rate limit';
  }

  function openModal() {
    const existing = document.getElementById('token-modal-backdrop');
    if (existing) existing.remove();

    const currentToken = getToken();
    const backdrop = document.createElement('div');
    backdrop.id = 'token-modal-backdrop';
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="token-modal-title">
        <div class="split-between" style="margin-bottom: 0.75rem;">
          <h2 id="token-modal-title" style="margin: 0; font-size: 1.15rem;">GitHub Personal Access Token</h2>
          <button type="button" id="token-modal-close" class="btn btn-ghost btn-sm" aria-label="Close modal">&times;</button>
        </div>
        <p class="text-sm text-secondary">
          Optional. Unauthenticated requests are limited to 60/hour by GitHub. Saving a classic or fine-grained public-read token raises your limit to 5,000/hour.
        </p>
        <p class="text-xs text-muted">
          Privacy: Your token is stored only in your browser's <code>localStorage</code> and sent only to <code>api.github.com</code>.
        </p>
        <form id="token-modal-form" class="stack" style="margin-top: 0.9rem;">
          <div>
            <label for="token-input" class="text-sm"><strong>Token</strong></label>
            <input
              id="token-input"
              type="password"
              class="input mono"
              placeholder="ghp_... or github_pat_..."
              value="${escapeHtml(currentToken)}"
              autocomplete="off"
              style="margin-top: 0.35rem;"
            />
          </div>
          <div class="split-between">
            <button type="button" id="token-clear-btn" class="btn btn-ghost btn-sm">Clear Token</button>
            <div class="cluster">
              <button type="button" id="token-cancel-btn" class="btn btn-secondary btn-sm">Cancel</button>
              <button type="submit" class="btn btn-primary btn-sm">Save Token</button>
            </div>
          </div>
        </form>
      </div>
    `;

    document.body.appendChild(backdrop);

    const close = () => backdrop.remove();
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
    });
    backdrop.querySelector('#token-modal-close').addEventListener('click', close);
    backdrop.querySelector('#token-cancel-btn').addEventListener('click', close);

    backdrop.querySelector('#token-clear-btn').addEventListener('click', () => {
      clearToken();
      syncButtonLabel();
      close();
    });

    backdrop.querySelector('#token-modal-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const val = backdrop.querySelector('#token-input').value;
      saveToken(val);
      syncButtonLabel();
      close();
    });

    backdrop.querySelector('#token-input').focus();
  }

  syncButtonLabel();
  tokenBtn.addEventListener('click', openModal);
}

function initLandingPage() {
  bindRepoForm('repo-form', 'repo-input', 'repo-error');

  const chips = document.querySelectorAll('.chip[data-repo]');
  for (const chip of chips) {
    chip.addEventListener('click', () => {
      const repo = chip.dataset.repo;
      if (repo) navigateToReport(repo);
    });
  }

  const recentPreview = document.getElementById('recent-preview');
  const recentGrid = document.getElementById('recent-preview-grid');
  if (!recentPreview || !recentGrid) return;

  const recent = listReports().slice(0, 3);
  if (!recent.length) return;

  recentPreview.classList.remove('hidden');
  recentGrid.innerHTML = recent
    .map(({ report, cachedAt }) => {
      const tone = scoreTone(report.overallScore);
      return `
        <article class="card stack" style="gap: 0.65rem;">
          <div class="split-between">
            <a href="report.html?repo=${encodeURIComponent(report.fullName)}" class="mono" style="font-weight: 700;">
              ${escapeHtml(report.fullName)}
            </a>
            <span class="badge badge-${tone}">${report.overallScore}/100</span>
          </div>
          <div class="split-between text-xs text-muted">
            <span class="badge badge-${report.verdict?.tone || 'neutral'}">${escapeHtml(report.verdict?.label || '')}</span>
            <span>Scanned ${timeAgo(cachedAt)}</span>
          </div>
        </article>
      `;
    })
    .join('');
}

function initDashboardPage() {
  bindRepoForm('dashboard-search-form', 'dashboard-search-input', 'dashboard-search-error');

  const listEl = document.getElementById('dashboard-list');
  const clearBtn = document.getElementById('clear-history-btn');
  if (!listEl) return;

  function renderList() {
    const entries = listReports();
    if (clearBtn) {
      clearBtn.classList.toggle('hidden', entries.length === 0);
    }

    if (!entries.length) {
      listEl.innerHTML = `
        <div class="empty-state">
          <h3>No cached scans yet</h3>
          <p class="text-sm text-secondary">Analyze any public GitHub repository and it will appear here in your local history.</p>
          <a href="index.html" class="btn btn-primary" style="margin-top: 0.75rem;">Analyze a Repository</a>
        </div>
      `;
      return;
    }

    const rows = entries
      .map(({ report, cachedAt }) => {
        const tone = scoreTone(report.overallScore);
        return `
          <tr>
            <td>
              <a href="report.html?repo=${encodeURIComponent(report.fullName)}" class="mono" style="font-weight: 700;">
                ${escapeHtml(report.fullName)}
              </a>
              <div class="text-xs text-muted">${escapeHtml(report.snapshot?.description || '')}</div>
            </td>
            <td><span class="badge badge-${tone}">${report.overallScore}/100</span></td>
            <td><span class="badge badge-${report.verdict?.tone || 'neutral'}">${escapeHtml(report.verdict?.label || '')}</span></td>
            <td class="text-sm text-secondary">${timeAgo(cachedAt)}</td>
            <td>
              <div class="cluster">
                <a href="report.html?repo=${encodeURIComponent(report.fullName)}" class="btn btn-secondary btn-sm">Open</a>
                <button type="button" class="btn btn-ghost btn-sm" data-remove-repo="${escapeHtml(report.fullName)}">Remove</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');

    listEl.innerHTML = `
      <article class="card">
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Repository</th>
                <th>Score</th>
                <th>Verdict</th>
                <th>Scanned</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${rows}
            </tbody>
          </table>
        </div>
      </article>
    `;

    for (const btn of listEl.querySelectorAll('[data-remove-repo]')) {
      btn.addEventListener('click', () => {
        removeReport(btn.dataset.removeRepo);
        renderList();
      });
    }
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      clearReports();
      renderList();
    });
  }

  renderList();
}

async function fetchSecondaryContents(owner, repo, rootContents) {
  if (!Array.isArray(rootContents)) {
    return { githubContents: [], workflowContents: [], readmeText: '', packageJsonText: null, requirementsText: null };
  }

  const readmeEntry = rootContents.find((item) => item.type === 'file' && /^readme(\.|$)/i.test(item.name));
  const hasGithubDir = rootContents.some((item) => item.type === 'dir' && item.name === '.github');
  const hasPackageJson = rootContents.some((item) => item.type === 'file' && item.name === 'package.json');
  const hasRequirements = rootContents.some((item) => item.type === 'file' && item.name === 'requirements.txt');

  const [readmeRes, ghRes, pkgRes, reqRes] = await Promise.allSettled([
    readmeEntry ? fetchFileText(owner, repo, readmeEntry.name) : Promise.resolve(''),
    hasGithubDir ? fetchContents(owner, repo, '.github') : Promise.resolve([]),
    hasPackageJson ? fetchFileText(owner, repo, 'package.json') : Promise.resolve(null),
    hasRequirements ? fetchFileText(owner, repo, 'requirements.txt') : Promise.resolve(null)
  ]);

  const githubContents = ghRes.status === 'fulfilled' && Array.isArray(ghRes.value) ? ghRes.value : [];
  const hasWorkflows = githubContents.some((item) => item.type === 'dir' && item.name === 'workflows');

  let workflowContents = [];
  if (hasWorkflows) {
    try {
      const wf = await fetchContents(owner, repo, '.github/workflows');
      if (Array.isArray(wf)) workflowContents = wf;
    } catch {
      workflowContents = [];
    }
  }

  return {
    githubContents,
    workflowContents,
    readmeText: readmeRes.status === 'fulfilled' ? readmeRes.value || '' : '',
    packageJsonText: pkgRes.status === 'fulfilled' ? pkgRes.value : null,
    requirementsText: reqRes.status === 'fulfilled' ? reqRes.value : null
  };
}

function initReportPage() {
  bindRepoForm('report-search-form', 'report-search-input', 'report-search-error');

  const loadingEl = document.getElementById('report-loading');
  const alertEl = document.getElementById('report-alert');
  const contentEl = document.getElementById('report-content');
  const headerEl = document.getElementById('report-header');
  const scoreBannerEl = document.getElementById('score-banner');
  const searchInput = document.getElementById('report-search-input');

  const renderedTabs = new Set();

  function renderTabPanel(tabId) {
    const { report } = getState();
    if (!report || renderedTabs.has(tabId)) return;
    const panelEl = document.getElementById(`panel-${tabId}`);
    const renderer = TAB_RENDERERS[tabId];
    if (panelEl && renderer) {
      renderer(panelEl, report);
      renderedTabs.add(tabId);
    }
  }

  initTabs({
    onTabChange(tabId) {
      setState({ activeTab: tabId });
      renderTabPanel(tabId);
    }
  });

  function showAlert(type, htmlContent) {
    alertEl.className = `alert alert-${type}`;
    alertEl.innerHTML = htmlContent;
    alertEl.classList.remove('hidden');
  }

  function hideAlert() {
    alertEl.classList.add('hidden');
    alertEl.innerHTML = '';
  }

  function renderReportView(report, { fromCache = false, cachedAt = null } = {}) {
    renderedTabs.clear();
    document.title = `${report.fullName} — CodeAtlas Report`;

    const cacheLabel = fromCache && cachedAt ? `Cached ${timeAgo(cachedAt)}` : 'Live scan';
    headerEl.innerHTML = `
      <div class="split-between">
        <div>
          <div class="cluster">
            <h1 style="margin: 0; font-size: 1.55rem;" class="mono">${escapeHtml(report.fullName)}</h1>
            <span class="badge badge-neutral">${escapeHtml(cacheLabel)}</span>
          </div>
          <p class="text-secondary" style="margin-top: 0.35rem; margin-bottom: 0;">
            ${escapeHtml(report.snapshot?.description || 'No repository description provided.')}
          </p>
        </div>
        <div class="cluster">
          <a href="${escapeHtml(safeUrl(report.snapshot?.htmlUrl))}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">
            View on GitHub &nearr;
          </a>
          <button type="button" id="refresh-report-btn" class="btn btn-primary btn-sm">Refresh</button>
        </div>
      </div>
    `;

    const refreshBtn = document.getElementById('refresh-report-btn');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => {
        fetchAndRenderReport(report.owner, report.name, { forceRefresh: true });
      });
    }

    renderScore(scoreBannerEl, report);
    contentEl.classList.remove('hidden');

    // Render active tab immediately; other tabs render lazily when clicked
    renderTabPanel(getState().activeTab || 'snapshot');
  }

  async function fetchAndRenderReport(owner, repo, { forceRefresh = false } = {}) {
    const fullName = `${owner}/${repo}`;
    setState({ owner, repo, fullName, loading: true, error: null });

    if (searchInput) searchInput.value = fullName;

    const cached = getCachedReport(fullName);
    if (cached && cached.isFresh && !forceRefresh) {
      setState({
        loading: false,
        report: cached.report,
        fromCache: true,
        cachedAt: cached.cachedAt
      });
      hideAlert();
      renderReportView(cached.report, { fromCache: true, cachedAt: cached.cachedAt });
      return;
    }

    loadingEl.classList.remove('hidden');
    contentEl.classList.add('hidden');
    hideAlert();

    try {
      const results = await Promise.allSettled([
        fetchRepo(owner, repo),
        fetchLanguages(owner, repo),
        fetchCommits(owner, repo),
        fetchReleases(owner, repo),
        fetchContributors(owner, repo),
        fetchContents(owner, repo, ''),
        fetchIssues(owner, repo),
        fetchPulls(owner, repo)
      ]);

      const [
        repoRes,
        langRes,
        commitsRes,
        releasesRes,
        contributorsRes,
        contentsRes,
        issuesRes,
        pullsRes
      ] = results;

      if (repoRes.status === 'rejected') {
        throw repoRes.reason;
      }

      const repoData = repoRes.value;
      const partialErrors = [];

      const languages = langRes.status === 'fulfilled' ? langRes.value : (partialErrors.push('languages'), {});
      const commits = commitsRes.status === 'fulfilled' ? commitsRes.value : (partialErrors.push('commits'), []);
      const releases = releasesRes.status === 'fulfilled' ? releasesRes.value : (partialErrors.push('releases'), []);
      const contributors =
        contributorsRes.status === 'fulfilled' ? contributorsRes.value : (partialErrors.push('contributors'), []);
      const rootContents =
        contentsRes.status === 'fulfilled' && Array.isArray(contentsRes.value)
          ? contentsRes.value
          : (partialErrors.push('contents'), []);
      const issues = issuesRes.status === 'fulfilled' ? issuesRes.value : (partialErrors.push('issues'), []);
      const pulls = pullsRes.status === 'fulfilled' ? pullsRes.value : (partialErrors.push('pulls'), []);

      const secondary = await fetchSecondaryContents(owner, repo, rootContents);

      const report = buildHealthReport({
        owner: repoData.owner?.login || owner,
        repo: repoData,
        languages,
        commits,
        releases,
        contributors,
        rootContents,
        githubContents: secondary.githubContents,
        workflowContents: secondary.workflowContents,
        readmeText: secondary.readmeText,
        packageJsonText: secondary.packageJsonText,
        requirementsText: secondary.requirementsText,
        issues,
        pulls,
        partialErrors
      });

      saveReport(report);
      setState({
        loading: false,
        report,
        partialErrors,
        fromCache: false,
        cachedAt: Date.now()
      });

      loadingEl.classList.add('hidden');
      if (partialErrors.length > 0) {
        showAlert(
          'warn',
          `<strong>Partial data loaded:</strong> Some GitHub API endpoints failed (${escapeHtml(
            partialErrors.join(', ')
          )}). Available sections are shown below.`
        );
      }

      renderReportView(report, { fromCache: false });
    } catch (err) {
      loadingEl.classList.add('hidden');
      setState({ loading: false, error: err });

      if (err?.code === 'OFFLINE' && cached?.report) {
        showAlert(
          'warn',
          `<strong>Offline mode:</strong> ${escapeHtml(err.message)} Showing cached report from ${timeAgo(
            cached.cachedAt
          )}. <button type="button" id="retry-fetch-btn" class="btn btn-secondary btn-sm" style="margin-left: 0.5rem;">Retry</button>`
        );
        const retryBtn = document.getElementById('retry-fetch-btn');
        if (retryBtn) {
          retryBtn.addEventListener('click', () => fetchAndRenderReport(owner, repo, { forceRefresh: true }));
        }
        renderReportView(cached.report, { fromCache: true, cachedAt: cached.cachedAt });
        return;
      }

      if (err?.code === 'NOT_FOUND') {
        showAlert(
          'error',
          `<strong>Repository not found (404):</strong> Could not find public repository <code>${escapeHtml(
            fullName
          )}</code>. Verify the owner and repository name.`
        );
      } else if (err?.code === 'RATE_LIMIT') {
        showAlert(
          'error',
          `<strong>Rate limit exceeded:</strong> ${escapeHtml(
            err.message
          )} <button type="button" id="open-token-from-err" class="btn btn-secondary btn-sm" style="margin-left: 0.5rem;">Add Token</button>`
        );
        const btn = document.getElementById('open-token-from-err');
        if (btn) {
          btn.addEventListener('click', () => document.getElementById('token-btn')?.click());
        }
      } else {
        showAlert(
          'error',
          `<strong>Unable to analyze repository:</strong> ${escapeHtml(
            err?.message || 'Unexpected error occurred.'
          )} <button type="button" id="retry-fetch-btn" class="btn btn-secondary btn-sm" style="margin-left: 0.5rem;">Retry</button>`
        );
        const retryBtn = document.getElementById('retry-fetch-btn');
        if (retryBtn) {
          retryBtn.addEventListener('click', () => fetchAndRenderReport(owner, repo, { forceRefresh: true }));
        }
      }
    }
  }

  const params = new URLSearchParams(window.location.search);
  const rawRepo = params.get('repo') || '';
  const parsed = parseRepoInput(rawRepo);

  if (!parsed) {
    showAlert(
      'warn',
      'No valid repository specified in the URL. Enter an <code>owner/repo</code> above or <a href="index.html">return to the landing page</a>.'
    );
    return;
  }

  fetchAndRenderReport(parsed.owner, parsed.repo);
}

function bootstrap() {
  initTokenModal();
  const page = document.body?.dataset?.page;
  if (page === 'landing') {
    initLandingPage();
  } else if (page === 'report') {
    initReportPage();
  } else if (page === 'dashboard') {
    initDashboardPage();
  }
}

bootstrap();
