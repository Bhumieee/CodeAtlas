import { escapeHtml } from '../utils.js';

export function renderDocs(container, report) {
  if (!container || !report) return;
  const d = report.docs || {};
  const failed = (report.partialErrors || []).includes('contents');

  const partialBanner = failed
    ? '<div class="alert alert-warn">Repository contents endpoint failed to load. Documentation checks may be incomplete.</div>'
    : '';

  const checksHtml = (d.checks || [])
    .map(
      (item) => `
        <li class="check-item">
          <div>
            <strong>${escapeHtml(item.label)}</strong>
            <div class="text-xs text-muted">${escapeHtml(item.detail)}</div>
          </div>
          <span class="badge badge-${item.passed ? 'good' : 'warn'}">${item.passed ? 'Present' : 'Missing'}</span>
        </li>
      `
    )
    .join('');

  container.innerHTML = `
    <div class="stack">
      ${partialBanner}
      <div class="grid-4">
        <div class="stat-card">
          <div class="stat-label">Docs Score</div>
          <div class="stat-value">${d.score ?? 0}/100</div>
          <div class="stat-meta">Onboarding readiness</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">README Quality</div>
          <div class="stat-value" style="font-size: 1.15rem;">${escapeHtml(d.readmeQuality || 'Missing')}</div>
          <div class="stat-meta">${d.readmeLength ? `${d.readmeLength.toLocaleString()} characters` : 'No content'}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Time to First Run</div>
          <div class="stat-value" style="font-size: 1.05rem;">${escapeHtml(d.timeToFirstRun || 'Unclear')}</div>
          <div class="stat-meta">Estimated from setup docs</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Contributing Guide</div>
          <div class="stat-value" style="font-size: 1.15rem;">${d.hasContributing ? 'Yes' : 'No'}</div>
          <div class="stat-meta">${d.hasArchitectureDocs ? 'Architecture docs found' : 'No docs/ folder'}</div>
        </div>
      </div>

      <article class="card">
        <div class="card-header">
          <h3 class="card-title">Documentation Checklist</h3>
        </div>
        <ul class="check-list">
          ${checksHtml}
        </ul>
      </article>
    </div>
  `;
}
