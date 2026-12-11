export function analyzeVerdict(repo = {}, momentum = {}, busFactor = {}) {
  if (repo.archived) {
    return {
      label: 'Archived',
      tone: 'bad',
      summary: 'This repository is marked as archived (read-only) by its maintainers.'
    };
  }

  const months = momentum.monthsSinceLastCommit;
  const noRecentCommit = months === null || months > 12;

  if (noRecentCommit) {
    return {
      label: 'Likely abandoned',
      tone: 'bad',
      summary: 'No commits detected in the last 12 months and no active maintenance signal.'
    };
  }

  if (months <= 3 && momentum.hasRecentRelease && momentum.label !== 'Declining') {
    return {
      label: 'Actively maintained',
      tone: 'good',
      summary: 'Recent commits within the last 3 months alongside a recent release.'
    };
  }

  if (months <= 3 && momentum.recent6mCommits >= 10 && momentum.label !== 'Declining') {
    return {
      label: 'Actively maintained',
      tone: 'good',
      summary:
        momentum.releaseCount === 0
          ? 'Consistent recent commits within 3 months (project does not publish GitHub Releases).'
          : 'Consistent recent commits within the last 3 months.'
    };
  }

  const reasons = [];
  if (months > 3) {
    reasons.push(`last commit was ${months} months ago`);
  }
  if (momentum.label === 'Declining') {
    reasons.push('commit volume is declining');
  }
  if (!momentum.hasRecentRelease && momentum.releaseCount > 0) {
    reasons.push('no release in the last 6 months');
  }
  if (busFactor.riskLevel === 'high') {
    reasons.push('high contributor concentration');
  }

  return {
    label: 'Slowing down',
    tone: 'warn',
    summary: reasons.length
      ? `Maintenance signals show caution: ${reasons.join(', ')}.`
      : 'Commit or release cadence has slowed compared to earlier periods.'
  };
}
