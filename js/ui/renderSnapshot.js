import { escapeHtml, formatDate, formatNumber, formatSizeKb, safeUrl, timeAgo } from '../utils.js';

const LANG_COLORS = [
  '#0284c7',
  '#10b981',
  '#f59e0b',
  '#6366f1',
  '#ec4899',
  '#14b8a6',
  '#8b5cf6',
  '#64748b'
];

export function renderSnapshot(container, report) {
  if (!container || !report) return;
  const s = report.snapshot || {};
  const languages = s.languages || [];

  const langBarHtml = languages.length
    ? `
      <div class="lang-bar" role="img" aria-label="Language breakdown">
        ${languages
          .map(
            (lang, idx) =>
              `<div style="width: ${Math.max(lang.pct, 1)}%; background: ${LANG_COLORS[idx % LANG_COLORS.length]};" title="${escapeHtml(lang.name)}: ${lang.pct}%"></div>`
          )
          .join('')}
      </div>
      <div class="lang-legend">
        ${languages
          .map(
            (lang, idx) => `
              <span>
                <span class="lang-dot" style="background: ${LANG_COLORS[idx % LANG_COLORS.length]};"></span>
                <strong>${escapeHtml(lang.name)}</strong> <span class="text-muted">${lang.pct}%</span>
              </span>
            `
          )
          .join('')}
      </div>
    `
    : '<p class="text-sm text-muted">No language statistics available.</p>';

  const topicsHtml = s.topics?.length
    ? `<div class="cluster" style="margin-top: 0.75rem;">
        ${s.topics.map((t) => `<span class="badge badge-neutral">${escapeHtml(t)}</span>`).join('')}
       </div>`
    : '';

  const homepageHtml = s.homepage
    ? `<a href="${escapeHtml(safeUrl(s.homepage))}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.homepage)}</a>`
    : '<span class="text-muted">None</span>';

  container.innerHTML = `
    <div class="stack">
      <div class="grid-4">
        <div class="stat-card">
          <div class="stat-label">Stars</div>
          <div class="stat-value">${formatNumber(s.stars)}</div>
          <div class="stat-meta">Community reach</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Forks</div>
          <div class="stat-value">${formatNumber(s.forks)}</div>
          <div class="stat-meta">${s.isFork ? 'Forked repository' : 'Source repository'}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Watchers</div>
          <div class="stat-value">${formatNumber(s.watchers)}</div>
          <div class="stat-meta">Subscribers</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">License</div>
          <div class="stat-value" style="font-size: 1.15rem;">${escapeHtml(s.license || 'None')}</div>
          <div class="stat-meta">${s.archived ? 'Archived (read-only)' : 'Active repository'}</div>
        </div>
      </div>

      <div class="grid-2">
        <article class="card">
          <div class="card-header">
            <h3 class="card-title">Repository Metadata</h3>
            <span class="badge badge-${report.verdict?.tone || 'neutral'}">${escapeHtml(report.verdict?.label || '')}</span>
          </div>
          <div class="table-wrap">
            <table>
              <tbody>
                <tr><th>Default branch</th><td class="mono">${escapeHtml(s.defaultBranch)}</td></tr>
                <tr><th>Repository size</th><td>${formatSizeKb(s.sizeKb)}</td></tr>
                <tr><th>Fork status</th><td>${s.isFork ? 'Yes (Fork)' : 'No (Original)'}</td></tr>
                <tr><th>Created</th><td>${formatDate(s.createdAt)}</td></tr>
                <tr><th>Last push</th><td>${formatDate(s.pushedAt)} (${timeAgo(s.pushedAt)})</td></tr>
                <tr><th>Homepage</th><td>${homepageHtml}</td></tr>
              </tbody>
            </table>
          </div>
        </article>

        <article class="card">
          <div class="card-header">
            <h3 class="card-title">Languages &amp; Topics</h3>
          </div>
          ${langBarHtml}
          ${topicsHtml}
        </article>
      </div>
    </div>
  `;
}
