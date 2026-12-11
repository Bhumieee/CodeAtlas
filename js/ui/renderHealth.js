import { escapeHtml } from '../utils.js';

export function renderHealth(container, report) {
  if (!container || !report) return;
  const h = report.dependencyHealth || {};
  const failed = (report.partialErrors || []).includes('contents');

  const partialBanner = failed
    ? '<div class="alert alert-warn">Repository contents could not be loaded. Health signals may be incomplete.</div>'
    : '';

  const checksHtml = (h.checks || [])
    .map(
      (item) => `
        <li class="check-item">
          <div>
            <strong>${escapeHtml(item.label)}</strong>
            <div class="text-xs text-muted">${escapeHtml(item.detail)}</div>
          </div>
          <span class="badge badge-${item.passed ? 'good' : 'warn'}">${item.passed ? 'Pass' : 'Attention'}</span>
        </li>
      `
    )
    .join('');

  const unpinnedHtml = h.unpinnedDependencies?.length
    ? `
      <div class="alert alert-warn">
        <strong>Unpinned dependencies detected:</strong>
        <span class="mono text-xs">${h.unpinnedDependencies.map((d) => escapeHtml(d)).join(', ')}</span>
      </div>
    `
    : '';

  container.innerHTML = `
    <div class="stack">
      ${partialBanner}
      ${unpinnedHtml}
      <div class="grid-4">
        <div class="stat-card">
          <div class="stat-label">Health Score</div>
          <div class="stat-value">${h.score ?? 0}/100</div>
          <div class="stat-meta">Code &amp; dependency hygiene</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Test Suite</div>
          <div class="stat-value" style="font-size: 1.15rem;">${h.hasTests ? 'Detected' : 'Not found'}</div>
          <div class="stat-meta">Root tests or test script</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">CI Workflows</div>
          <div class="stat-value" style="font-size: 1.15rem;">${h.hasCi ? 'Configured' : 'Missing'}</div>
          <div class="stat-meta">Automated checks</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Parsed Dependencies</div>
          <div class="stat-value">${h.totalDependencies ?? 0}</div>
          <div class="stat-meta">${h.hasLockfile ? 'Lockfile present' : h.hasPackageManifest ? 'No lockfile at root' : 'No manifest parsed'}</div>
        </div>
      </div>

      <article class="card">
        <div class="card-header">
          <h3 class="card-title">Engineering &amp; Dependency Checks</h3>
        </div>
        <ul class="check-list">
          ${checksHtml}
        </ul>
      </article>
    </div>
  `;
}
