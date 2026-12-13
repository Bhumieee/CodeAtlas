import { clamp, daysBetween } from '../utils.js';

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export function analyzeIssueHealth(issues = [], pulls = [], repo = {}) {
  const nowIso = new Date().toISOString();

  const openIssues = issues.filter((i) => i.state === 'open');
  const closedIssues = issues.filter((i) => i.state === 'closed');

  const staleIssues = openIssues.filter((i) => daysBetween(i.updated_at, nowIso) > 90);
  const closeTimes = closedIssues
    .filter((i) => i.closed_at && i.created_at)
    .map((i) => daysBetween(i.created_at, i.closed_at));

  const medianCloseDays = median(closeTimes);

  // Pull requests
  const openPulls = pulls.filter((p) => p.state === 'open');
  const closedPulls = pulls.filter((p) => p.state === 'closed');
  const stalePulls = openPulls.filter((p) => daysBetween(p.updated_at, nowIso) > 30);

  const openPrWaitDays = openPulls.map((p) => daysBetween(p.created_at, nowIso));
  const closedPrReviewDays = closedPulls
    .filter((p) => p.closed_at && p.created_at)
    .map((p) => daysBetween(p.created_at, p.closed_at));

  const medianPrWaitDays = median(openPrWaitDays.length ? openPrWaitDays : closedPrReviewDays);

  // Extract recurring issue label / bug themes
  const labelCounts = new Map();
  for (const issue of issues) {
    if (!Array.isArray(issue.labels)) continue;
    for (const label of issue.labels) {
      const name = label?.name;
      if (!name) continue;
      labelCounts.set(name, (labelCounts.get(name) || 0) + 1);
    }
  }

  const bugThemes = Array.from(labelCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, count]) => ({ name, count }));

  // Score calculation (0 - 100)
  let score = 75;
  const totalSampledIssues = issues.length;
  if (totalSampledIssues > 0) {
    const closedRatio = closedIssues.length / totalSampledIssues;
    score = 45 + Math.round(closedRatio * 35);

    const staleIssueRatio = openIssues.length > 0 ? staleIssues.length / openIssues.length : 0;
    if (staleIssueRatio > 0.6) score -= 18;
    else if (staleIssueRatio > 0.35) score -= 10;

    if (medianCloseDays !== null) {
      if (medianCloseDays <= 7) score += 12;
      else if (medianCloseDays <= 30) score += 6;
      else if (medianCloseDays > 90) score -= 10;
    }
  }

  if (openPulls.length > 0) {
    const stalePrRatio = stalePulls.length / openPulls.length;
    if (stalePrRatio > 0.5) score -= 10;
    if (medianPrWaitDays !== null && medianPrWaitDays <= 7) score += 8;
  }

  return {
    score: clamp(Math.round(score), 0, 100),
    repoOpenIssuesTotal: typeof repo.open_issues_count === 'number' ? repo.open_issues_count : openIssues.length,
    issuesDisabled: repo.has_issues === false,
    issueStats: {
      sampled: totalSampledIssues,
      openCount: openIssues.length,
      closedCount: closedIssues.length,
      staleCount: staleIssues.length,
      medianCloseDays: medianCloseDays !== null ? Number(medianCloseDays.toFixed(1)) : null
    },
    prStats: {
      sampled: pulls.length,
      openCount: openPulls.length,
      closedCount: closedPulls.length,
      staleCount: stalePulls.length,
      medianWaitDays: medianPrWaitDays !== null ? Number(medianPrWaitDays.toFixed(1)) : null
    },
    bugThemes
  };
}
