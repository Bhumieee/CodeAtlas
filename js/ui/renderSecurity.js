import { escapeHtml } from '../utils.js';

export function renderSecurity(container, report) {
  if (!container || !report) return;
  const sec = report.security || {};

  const warningsHtml = (sec.warnings || []).length
    ? `
      <div class="alert alert-warn">
        <strong>Security Posture Warnings</strong>
        <ul style="margin: 0.4rem 0 0 1.1rem; padding: 0;">
          ${sec.warnings.map((w) => `<li>${escapeHtml(w)}</li>`).join('')}
        </ul>
      </div>
    `
    : '<div class="alert alert-info">No high-risk root secret files or critical posture gaps flagged in the surface scan.</div>';

  const checksHtml = (sec.checks || [])
    .map((item) => {
      let badgeClass = 'badge-neutral';
      let badgeLabel = 'Info';
      if (item.passed === true) {
        badgeClass = 'badge-good';
        badgeLabel = 'Pass';
      } else if (item.passed === false) {
        badgeClass = 'badge-warn';
        badgeLabel = 'Gap';
      }

      return `
        <li class="check-item">
          <div>
            <strong>${escapeHtml(item.label)}</strong>
            <div class="text-xs text-muted">${escapeHtml(item.detail)}</div>
          </div>
          <span class="badge ${badgeClass}">${badgeLabel}</span>
        </li>
      `;
    })
    .join('');

  container.innerHTML = `
    <div class="stack">
      ${warningsHtml}
      <div class="grid-4">
        <div class="stat-card">
          <div class="stat-label">Security Score</div>
          <div class="stat-value">${sec.score ?? 0}/100</div>
          <div class="stat-meta">Surface posture heuristic</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Committed Secrets</div>
          <div class="stat-value">${sec.suspiciousSecretFiles?.length ?? 0}</div>
          <div class="stat-meta">Flagged root files</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Security Policy</div>
          <div class="stat-value" style="font-size: 1.15rem;">${sec.hasSecurityPolicy ? 'Present' : 'Missing'}</div>
          <div class="stat-meta">SECURITY.md check</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Advisory Updates</div>
          <div class="stat-value" style="font-size: 1.15rem;">${sec.hasDependencyAutomation ? 'Enabled' : 'None'}</div>
          <div class="stat-meta">Dependabot / Renovate</div>
        </div>
      </div>

      <article class="card">
        <div class="card-header">
          <h3 class="card-title">Security Posture Checks</h3>
        </div>
        <ul class="check-list">
          ${checksHtml}
        </ul>
      </article>
    </div>
  `;
}
