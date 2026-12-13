import { clamp } from '../utils.js';

export function analyzeBusFactor(contributors = [], commits = []) {
  const validContributors = contributors
    .filter((c) => c && typeof c.contributions === 'number' && c.contributions > 0)
    .sort((a, b) => b.contributions - a.contributions);

  const totalContributions = validContributors.reduce((sum, c) => sum + c.contributions, 0);
  const top = validContributors[0] || null;
  const topShareRatio = totalContributions > 0 && top ? top.contributions / totalContributions : 1;
  const topSharePct = Math.round(topShareRatio * 100);

  // Recent author diversity from fetched commits
  const recentAuthorSet = new Set();
  for (const c of commits) {
    const login = c?.author?.login || c?.commit?.author?.email || c?.commit?.author?.name;
    if (login) recentAuthorSet.add(String(login).toLowerCase());
  }

  let riskLevel = 'healthy';
  let riskLabel = 'Healthy distribution';
  let warning = null;

  if (validContributors.length === 0) {
    riskLevel = 'high';
    riskLabel = 'Unknown / No contributor history';
    warning = 'No contributor statistics were returned for this repository.';
  } else if (topSharePct > 75) {
    riskLevel = 'high';
    riskLabel = 'High concentration risk';
    warning = `One contributor accounts for ${topSharePct}% of commits.`;
  } else if (topSharePct >= 50) {
    riskLevel = 'moderate';
    riskLabel = 'Moderate concentration';
    warning = `Top contributor accounts for ${topSharePct}% of commits.`;
  }

  // Score calculation (0 - 100)
  let score = 100;
  if (validContributors.length === 0) {
    score = 25;
  } else {
    if (topSharePct > 75) score -= 45;
    else if (topSharePct >= 50) score -= 22;
    else if (topSharePct >= 35) score -= 8;

    if (validContributors.length === 1) score -= 25;
    else if (validContributors.length < 3) score -= 15;
    else if (validContributors.length < 6) score -= 5;

    if (recentAuthorSet.size >= 5) score += 5;
    else if (recentAuthorSet.size <= 1) score -= 10;
  }

  const topContributors = validContributors.slice(0, 10).map((c) => ({
    login: c.login || 'unknown',
    avatarUrl: c.avatar_url || '',
    htmlUrl: c.html_url || '',
    contributions: c.contributions,
    sharePct: totalContributions > 0 ? Math.round((c.contributions / totalContributions) * 100) : 0
  }));

  return {
    score: clamp(Math.round(score), 0, 100),
    contributorCount: validContributors.length,
    totalContributions,
    topContributor: top
      ? {
          login: top.login || 'unknown',
          contributions: top.contributions,
          sharePct: topSharePct
        }
      : null,
    topSharePct,
    recentActiveAuthors: recentAuthorSet.size,
    riskLevel,
    riskLabel,
    warning,
    topContributors
  };
}
