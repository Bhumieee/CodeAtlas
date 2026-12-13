import { escapeHtml, formatDate, safeUrl } from '../utils.js';

function getFailedChecks(checks = []) {
  return checks
    .filter((check) => check?.passed === false)
    .map((check) => `${check.label}: ${check.detail}`);
}

function buildUpgradePrompt(report) {
  const sections = [];
  const addSection = (title, findings) => {
    const items = [...new Set(findings.filter(Boolean))];
    if (items.length) {
      sections.push(`${title}:\n${items.map((item) => `- ${item}`).join('\n')}`);
    }
  };

  const maintenanceFindings = [];
  if (report.verdict?.tone && report.verdict.tone !== 'good' && report.verdict.summary) {
    maintenanceFindings.push(report.verdict.summary);
  }
  if (report.busFactor?.warning) {
    maintenanceFindings.push(report.busFactor.warning);
  }
  addSection('Maintenance and contributor risks', maintenanceFindings);
  addSection('Documentation', getFailedChecks(report.docs?.checks));
  addSection('Code and dependencies', getFailedChecks(report.dependencyHealth?.checks));
  addSection('Security', [
    ...(report.security?.warnings || []),
    ...getFailedChecks(report.security?.checks)
  ]);

  const issueFindings = [];
  const issueStats = report.issueHealth?.issueStats || {};
  const prStats = report.issueHealth?.prStats || {};
  if (issueStats.staleCount > 0) {
    issueFindings.push(`${issueStats.staleCount} open issue(s) have been inactive for over 90 days.`);
  }
  if (prStats.staleCount > 0) {
    issueFindings.push(`${prStats.staleCount} open pull request(s) have been inactive for over 30 days.`);
  }
  if (issueStats.medianCloseDays !== null && issueStats.medianCloseDays !== undefined) {
    issueFindings.push(`Median issue close time: ${issueStats.medianCloseDays} days.`);
  }
  if (prStats.medianWaitDays !== null && prStats.medianWaitDays !== undefined) {
    issueFindings.push(`Median pull request wait time: ${prStats.medianWaitDays} days.`);
  }
  addSection('Issues and pull requests', issueFindings);

  const incompleteData = report.partialErrors?.length
    ? `Some scan data could not be loaded: ${report.partialErrors.join(', ')}. Verify these areas instead of assuming they are healthy.`
    : '';
  const recentReleases = Array.isArray(report.recentReleases) ? report.recentReleases : [];
  const latestStableRelease = recentReleases.find((release) => !release.prerelease);
  const releaseTarget = latestStableRelease?.tag
    ? `Consider the latest stable release, ${latestStableRelease.tag}, where it is applicable.`
    : 'Check the latest stable release and its changes before upgrading.';
  const findingList = sections.length ? sections.join('\n\n') : '- No explicit issues were reported by the scan.';

  return [
    'Help me upgrade and improve the website/project already open in this workspace. The scan findings below are the issue checklist; do not ask me to repeat or restate the repository name or URL.',
    releaseTarget,
    `CodeAtlas findings:\n${findingList}`,
    incompleteData,
    'Inspect the code and verify each finding before changing anything. Address all codebase-actionable issues and explain recommended maintainer actions for findings that cannot be fixed locally. Do not make remote changes, invent problems, or make unrelated changes. Preserve existing behavior, run the relevant tests, and summarize what changed and anything that could not be safely addressed.'
  ]
    .filter(Boolean)
    .join('\n\n');
}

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
  const releases = Array.isArray(report.recentReleases) ? report.recentReleases : [];
  const upgradePrompt = buildUpgradePrompt(report);

  const releasesHtml = releases.length
    ? `
      <div class="release-list">
        ${releases
          .map((release) => {
            const releaseUrl = safeUrl(release.htmlUrl);
            const title = release.title || release.tag || 'Untitled release';
            const notesHtml = release.body
              ? `
                <details class="release-notes">
                  <summary>Read important changes</summary>
                  <div class="release-body">${escapeHtml(release.body)}</div>
                </details>
              `
              : '<p class="text-xs text-muted">No release notes were published.</p>';

            return `
              <article class="release-item">
                <div class="split-between">
                  <div>
                    <a class="release-title" href="${escapeHtml(releaseUrl)}" target="_blank" rel="noopener noreferrer">
                      ${escapeHtml(title)}
                    </a>
                    <div class="text-xs text-muted">
                      ${release.tag ? `<code>${escapeHtml(release.tag)}</code> &middot; ` : ''}
                      ${escapeHtml(formatDate(release.publishedAt))}
                    </div>
                  </div>
                  ${release.prerelease ? '<span class="badge badge-warn">Pre-release</span>' : ''}
                </div>
                ${notesHtml}
              </article>
            `;
          })
          .join('')}
      </div>
    `
    : `<div class="alert ${failed ? 'alert-warn' : 'alert-info'}">${
        failed
          ? 'Release information could not be loaded. Refresh the report to try again.'
          : 'No published releases were found for this repository.'
      }</div>`;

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

      <article class="card stack">
        <div>
          <div class="card-header">
            <h3 class="card-title">Upgrades &amp; Important Changes</h3>
            <span class="badge badge-info">${releases.length} recent release${releases.length === 1 ? '' : 's'}</span>
          </div>
          <p class="text-sm text-secondary">Review published release notes and upgrade guidance together before updating your website or project.</p>
        </div>
        ${releasesHtml}
        <div class="upgrade-prompt">
          <div class="card-header">
            <h4 class="card-title">Ready to upgrade?</h4>
            <button type="button" class="btn btn-secondary btn-sm" data-copy-upgrade-prompt>Copy prompt</button>
          </div>
          <label class="sr-only" for="upgrade-prompt-text">AI upgrade prompt</label>
          <textarea id="upgrade-prompt-text" class="input upgrade-prompt-text" rows="5" readonly>${escapeHtml(upgradePrompt)}</textarea>
          <p class="text-xs text-muted" data-copy-prompt-status aria-live="polite">The prompt includes reported issues across the scan and avoids repeating repository identity.</p>
        </div>
      </article>
    </div>
  `;

  const copyButton = container.querySelector('[data-copy-upgrade-prompt]');
  const promptField = container.querySelector('#upgrade-prompt-text');
  const copyStatus = container.querySelector('[data-copy-prompt-status]');
  copyButton?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(promptField.value);
      copyStatus.textContent = 'Upgrade prompt copied to clipboard.';
    } catch {
      promptField.focus();
      promptField.select();
      copyStatus.textContent = 'Clipboard access was unavailable. The prompt is selected so you can copy it manually.';
    }
  });
}
