import { escapeHtml, scoreTone } from '../utils.js';

function toneColor(tone) {
  if (tone === 'good') return '#059669';
  if (tone === 'warn') return '#d97706';
  return '#dc2626';
}

export function renderScore(container, report) {
  if (!container || !report) return;

  const score = report.overallScore ?? 0;
  const tone = scoreTone(score);
  const strokeColor = toneColor(tone);
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const verdictTone = report.verdict?.tone || 'neutral';
  const verdictBadgeClass = `badge badge-${verdictTone}`;

  const breakdownHtml = (report.categories || [])
    .map((cat) => {
      const catTone = scoreTone(cat.score);
      const color = toneColor(catTone);
      return `
        <div class="breakdown-item">
          <div class="breakdown-top">
            <span>${escapeHtml(cat.label)} <span class="text-muted text-xs">(${cat.weightPct}%)</span></span>
            <span class="mono">${cat.score}/100</span>
          </div>
          <div class="progress-bar" aria-label="${escapeHtml(cat.label)} score ${cat.score} out of 100">
            <div class="progress-fill" style="width: ${cat.score}%; background: ${color};"></div>
          </div>
        </div>
      `;
    })
    .join('');

  container.innerHTML = `
    <div class="score-banner">
      <div class="score-ring-wrap">
        <svg class="score-ring" viewBox="0 0 120 120" role="img" aria-label="Overall health score ${score} out of 100">
          <circle cx="60" cy="60" r="${radius}" fill="none" stroke="#e2e8f0" stroke-width="10" />
          <circle
            cx="60"
            cy="60"
            r="${radius}"
            fill="none"
            stroke="${strokeColor}"
            stroke-width="10"
            stroke-linecap="round"
            stroke-dasharray="${circumference.toFixed(2)}"
            stroke-dashoffset="${offset.toFixed(2)}"
            transform="rotate(-90 60 60)"
          />
          <text x="60" y="58" text-anchor="middle" font-size="28" font-weight="800" fill="#0f172a">${score}</text>
          <text x="60" y="76" text-anchor="middle" font-size="11" font-weight="600" fill="#64748b">/ 100</text>
        </svg>
        <span class="${verdictBadgeClass}">${escapeHtml(report.verdict?.label || 'Evaluated')}</span>
      </div>
      <div class="stack">
        <div>
          <h2 style="margin-bottom: 0.25rem;">Overall Repository Health</h2>
          <p class="text-sm text-secondary">${escapeHtml(report.verdict?.summary || '')}</p>
        </div>
        <div class="score-breakdown-list">
          ${breakdownHtml}
        </div>
      </div>
    </div>
  `;
}
