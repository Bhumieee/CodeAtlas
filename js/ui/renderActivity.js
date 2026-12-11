import { escapeHtml, formatDate, timeAgo } from '../utils.js';

export function renderActivity(container, report) {
  if (!container || !report) return;
  const m = report.momentum || {};
  const failedCommits = (report.partialErrors || []).includes('commits');
  const failedReleases = (report.partialErrors || []).includes('releases');

  const momentumTone = m.label === 'Growing' ? 'good' : m.label === 'Stable' ? 'info' : 'warn';
  const buckets = m.monthlyBuckets || [];
  const maxCount = Math.max(1, ...buckets.map((b) => b.count));

  const chartHtml = buckets.length
    ? `
      <div class="bar-chart" role="img" aria-label="Monthly commit activity for the last 6 months">
        ${buckets
          .map((b) => {
            const pct = Math.round((b.count / maxCount) * 100);
            return `
              <div class="bar-col">
                <span class="bar-count">${b.count}</span>
                <div class="bar-fill" style="height: ${Math.max(4, pct)}%;" title="${escapeHtml(b.label)}: ${b.count} commits"></div>
                <span class="bar-label">${escapeHtml(b.label)}</span>
              </div>
            `;
          })
          .join('')}
      </div>
    `
    : '<p class="text-sm text-muted">No recent commit history available.</p>';

  const partialWarning =
    failedCommits || failedReleases
      ? `<div class="alert alert-warn">Some activity endpoints failed to load (${[
          failedCommits ? 'commits' : null,
          failedReleases ? 'releases' : null
        ]
          .filter(Boolean)
          .join(', ')}). Results shown are partial.</div>`
      : '';

  container.innerHTML = `
    <div class="stack">
      ${partialWarning}
      <div class="grid-4">
        <div class="stat-card">
          <div class="stat-label">Activity Score</div>
          <div class="stat-value">${m.score ?? 0}/100</div>
          <div class="stat-meta"><span class="badge badge-${momentumTone}">${escapeHtml(m.label || 'Unknown')}</span></div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Last Commit</div>
          <div class="stat-value" style="font-size: 1.15rem;">${m.lastCommitDate ? timeAgo(m.lastCommitDate) : 'Unknown'}</div>
          <div class="stat-meta">${m.monthsSinceLastCommit !== null ? `${m.monthsSinceLastCommit} months ago` : 'No commit date'}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">6m vs Prev 6m</div>
          <div class="stat-value">${m.recent6mCommits ?? 0} <span class="text-muted text-sm">/ ${m.prev6mCommits ?? 0}</span></div>
          <div class="stat-meta">Sampled commits (up to 200)</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Release Cadence</div>
          <div class="stat-value" style="font-size: 1.1rem;">${m.releaseCount12m ?? 0} / yr</div>
          <div class="stat-meta">${escapeHtml(m.releaseCadenceLabel || 'No releases')}</div>
        </div>
      </div>

      <div class="grid-2">
        <article class="card">
          <div class="card-header">
            <h3 class="card-title">6-Month Commit Trend</h3>
            <span class="badge badge-${momentumTone}">${escapeHtml(m.label || '')}</span>
          </div>
          ${chartHtml}
        </article>

        <article class="card">
          <div class="card-header">
            <h3 class="card-title">Release &amp; Maintenance Signals</h3>
          </div>
          <ul class="check-list">
            <li class="check-item">
              <span>Latest commit date</span>
              <strong>${formatDate(m.lastCommitDate)}</strong>
            </li>
            <li class="check-item">
              <span>Latest release</span>
              <strong>${m.lastReleaseTag ? `${escapeHtml(m.lastReleaseTag)} (${formatDate(m.lastReleaseDate)})` : 'None published'}</strong>
            </li>
            <li class="check-item">
              <span>Releases in last 12 months</span>
              <strong>${m.releaseCount12m ?? 0}</strong>
            </li>
            <li class="check-item">
              <span>Overall verdict</span>
              <span class="badge badge-${report.verdict?.tone || 'neutral'}">${escapeHtml(report.verdict?.label || '')}</span>
            </li>
          </ul>
        </article>
      </div>
    </div>
  `;
}
