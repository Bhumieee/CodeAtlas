import { escapeHtml, formatNumber, safeUrl } from '../utils.js';

export function renderContributors(container, report) {
  if (!container || !report) return;
  const b = report.busFactor || {};
  const failed = (report.partialErrors || []).includes('contributors');

  const riskTone = b.riskLevel === 'healthy' ? 'good' : b.riskLevel === 'moderate' ? 'warn' : 'bad';

  const warningBanner = b.warning
    ? `<div class="alert alert-${b.riskLevel === 'high' ? 'error' : 'warn'}"><strong>Bus Factor Notice:</strong> ${escapeHtml(b.warning)}</div>`
    : '';

  const partialBanner = failed
    ? '<div class="alert alert-warn">Contributor endpoint failed to load. Contributor metrics may be unavailable.</div>'
    : '';

  const rowsHtml = (b.topContributors || []).length
    ? (b.topContributors || [])
        .map(
          (c) => `
            <tr>
              <td>
                <div class="cluster">
                  ${c.avatarUrl ? `<img src="${escapeHtml(safeUrl(c.avatarUrl))}" alt="" width="24" height="24" style="border-radius: 50%;" />` : ''}
                  <a href="${escapeHtml(safeUrl(c.htmlUrl))}" target="_blank" rel="noopener noreferrer" class="mono">${escapeHtml(c.login)}</a>
                </div>
              </td>
              <td class="mono">${formatNumber(c.contributions)}</td>
              <td>
                <div class="cluster">
                  <div class="progress-bar" style="width: 110px;">
                    <div class="progress-fill" style="width: ${c.sharePct}%; background: ${c.sharePct > 75 ? '#dc2626' : c.sharePct >= 50 ? '#d97706' : '#0284c7'};"></div>
                  </div>
                  <span class="mono text-sm">${c.sharePct}%</span>
                </div>
              </td>
            </tr>
          `
        )
        .join('')
    : '<tr><td colspan="3" class="text-muted">No contributor data available.</td></tr>';

  container.innerHTML = `
    <div class="stack">
      ${partialBanner}
      ${warningBanner}
      <div class="grid-4">
        <div class="stat-card">
          <div class="stat-label">Contributor Score</div>
          <div class="stat-value">${b.score ?? 0}/100</div>
          <div class="stat-meta"><span class="badge badge-${riskTone}">${escapeHtml(b.riskLabel || '')}</span></div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Top Contributor Share</div>
          <div class="stat-value">${b.topSharePct ?? 0}%</div>
          <div class="stat-meta">${b.topContributor ? escapeHtml(b.topContributor.login) : 'N/A'}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Contributors Sampled</div>
          <div class="stat-value">${b.contributorCount ?? 0}</div>
          <div class="stat-meta">Top 30 from GitHub API</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Recent Active Authors</div>
          <div class="stat-value">${b.recentActiveAuthors ?? 0}</div>
          <div class="stat-meta">Unique authors in recent commits</div>
        </div>
      </div>

      <article class="card">
        <div class="card-header">
          <h3 class="card-title">Top Contributors &amp; Concentration</h3>
          <span class="badge badge-${riskTone}">${escapeHtml(b.riskLabel || '')}</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Contributor</th>
                <th>Commits</th>
                <th>Share of Sampled Commits</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
        </div>
      </article>
    </div>
  `;
}
