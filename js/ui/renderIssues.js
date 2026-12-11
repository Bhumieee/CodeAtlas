import { escapeHtml, formatNumber } from '../utils.js';

export function renderIssues(container, report) {
  if (!container || !report) return;
  const ih = report.issueHealth || {};
  const issues = ih.issueStats || {};
  const prs = ih.prStats || {};

  const failedIssues = (report.partialErrors || []).includes('issues');
  const failedPulls = (report.partialErrors || []).includes('pulls');

  const partialBanner =
    failedIssues || failedPulls
      ? `<div class="alert alert-warn">Some endpoints failed (${[
          failedIssues ? 'issues' : null,
          failedPulls ? 'pulls' : null
        ]
          .filter(Boolean)
          .join(', ')}). Metrics shown are partial.</div>`
      : '';

  const disabledBanner = ih.issuesDisabled
    ? '<div class="alert alert-info">GitHub Issues are disabled on this repository.</div>'
    : '';

  const themesHtml = (ih.bugThemes || []).length
    ? `<div class="cluster">
        ${ih.bugThemes
          .map(
            (t) =>
              `<span class="badge badge-neutral">${escapeHtml(t.name)} <strong class="mono">${t.count}</strong></span>`
          )
          .join('')}
       </div>`
    : '<p class="text-sm text-muted">No recurring issue labels found in the recent sample.</p>';

  container.innerHTML = `
    <div class="stack">
      ${partialBanner}
      ${disabledBanner}
      <div class="grid-4">
        <div class="stat-card">
          <div class="stat-label">Responsiveness Score</div>
          <div class="stat-value">${ih.score ?? 0}/100</div>
          <div class="stat-meta">Issues &amp; PR flow</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Open Issues (Total)</div>
          <div class="stat-value">${formatNumber(ih.repoOpenIssuesTotal ?? 0)}</div>
          <div class="stat-meta">Sampled: ${issues.openCount ?? 0} open / ${issues.closedCount ?? 0} closed</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Median Issue Close</div>
          <div class="stat-value">${issues.medianCloseDays !== null && issues.medianCloseDays !== undefined ? `${issues.medianCloseDays}d` : 'N/A'}</div>
          <div class="stat-meta">${issues.staleCount ?? 0} stale (&gt;90d) in sample</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">PR Wait (Median)</div>
          <div class="stat-value">${prs.medianWaitDays !== null && prs.medianWaitDays !== undefined ? `${prs.medianWaitDays}d` : 'N/A'}</div>
          <div class="stat-meta">${prs.openCount ?? 0} open / ${prs.staleCount ?? 0} stale (&gt;30d)</div>
        </div>
      </div>

      <div class="grid-2">
        <article class="card">
          <div class="card-header">
            <h3 class="card-title">Issue &amp; PR Backlog Summary</h3>
          </div>
          <ul class="check-list">
            <li class="check-item">
              <span>Sampled issues (last 100 updated)</span>
              <strong>${issues.sampled ?? 0} (${issues.openCount ?? 0} open, ${issues.closedCount ?? 0} closed)</strong>
            </li>
            <li class="check-item">
              <span>Stale open issues (&gt;90 days untouched)</span>
              <strong>${issues.staleCount ?? 0}</strong>
            </li>
            <li class="check-item">
              <span>Sampled pull requests</span>
              <strong>${prs.sampled ?? 0} (${prs.openCount ?? 0} open, ${prs.closedCount ?? 0} closed)</strong>
            </li>
            <li class="check-item">
              <span>Stale open PRs (&gt;30 days untouched)</span>
              <strong>${prs.staleCount ?? 0}</strong>
            </li>
          </ul>
        </article>

        <article class="card">
          <div class="card-header">
            <h3 class="card-title">Recurring Issue Labels &amp; Bug Themes</h3>
          </div>
          ${themesHtml}
        </article>
      </div>
    </div>
  `;
}
