import { clamp, monthsBetween } from '../utils.js';

function buildMonthlyBuckets(commits, months = 6) {
  const now = new Date();
  const buckets = [];

  for (let i = months - 1; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
    buckets.push({ key, label, count: 0 });
  }

  const bucketMap = new Map(buckets.map((b) => [b.key, b]));
  for (const c of commits) {
    const iso = c?.commit?.author?.date || c?.commit?.committer?.date;
    if (!iso) continue;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) continue;
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    const bucket = bucketMap.get(key);
    if (bucket) {
      bucket.count += 1;
    }
  }

  return buckets;
}

export function analyzeMomentum(commits = [], releases = [], repo = {}) {
  const now = new Date();
  const sortedCommits = [...commits]
    .filter((c) => c?.commit?.author?.date || c?.commit?.committer?.date)
    .sort((a, b) => {
      const da = new Date(a.commit?.author?.date || a.commit?.committer?.date).getTime();
      const db = new Date(b.commit?.author?.date || b.commit?.committer?.date).getTime();
      return db - da;
    });

  const lastCommitDate =
    sortedCommits[0]?.commit?.author?.date ||
    sortedCommits[0]?.commit?.committer?.date ||
    repo.pushed_at ||
    null;

  const monthsSinceLastCommit = lastCommitDate ? monthsBetween(lastCommitDate, now) : Infinity;

  let recent6mCommits = 0;
  let prev6mCommits = 0;

  for (const c of sortedCommits) {
    const iso = c.commit?.author?.date || c.commit?.committer?.date;
    const m = monthsBetween(iso, now);
    if (m <= 6) {
      recent6mCommits += 1;
    } else if (m <= 12) {
      prev6mCommits += 1;
    }
  }

  // Momentum rule from Section 8
  let label = 'Stable';
  if (recent6mCommits === 0 && prev6mCommits === 0) {
    label = monthsSinceLastCommit > 6 ? 'Declining' : 'Stable';
  } else if (prev6mCommits === 0 && recent6mCommits > 0) {
    label = 'Growing';
  } else {
    const ratio = recent6mCommits / Math.max(1, prev6mCommits);
    if (ratio >= 1.2) {
      label = 'Growing';
    } else if (ratio <= 0.75) {
      label = 'Declining';
    } else {
      label = 'Stable';
    }
  }

  // Release cadence
  const sortedReleases = [...releases]
    .filter((r) => !r.draft)
    .sort((a, b) => new Date(b.published_at || b.created_at) - new Date(a.published_at || a.created_at));

  const lastRelease = sortedReleases[0] || null;
  const lastReleaseDate = lastRelease ? lastRelease.published_at || lastRelease.created_at : null;
  const monthsSinceLastRelease = lastReleaseDate ? monthsBetween(lastReleaseDate, now) : Infinity;
  const hasRecentRelease = monthsSinceLastRelease <= 6;

  const releaseCount12m = sortedReleases.filter(
    (r) => monthsBetween(r.published_at || r.created_at, now) <= 12
  ).length;

  let releaseCadenceLabel = 'No formal releases';
  if (releaseCount12m >= 6) releaseCadenceLabel = 'Frequent (6+ / year)';
  else if (releaseCount12m >= 2) releaseCadenceLabel = 'Regular (2–5 / year)';
  else if (releaseCount12m === 1) releaseCadenceLabel = 'Infrequent (1 / year)';
  else if (sortedReleases.length > 0) releaseCadenceLabel = 'Stale (>12m since release)';

  // Scoring (0 - 100)
  let score = 0;
  if (monthsSinceLastCommit <= 1) score += 45;
  else if (monthsSinceLastCommit <= 3) score += 35;
  else if (monthsSinceLastCommit <= 6) score += 22;
  else if (monthsSinceLastCommit <= 12) score += 10;

  if (label === 'Growing') score += 25;
  else if (label === 'Stable') score += 18;
  else score += 6;

  if (recent6mCommits >= 30) score += 15;
  else if (recent6mCommits >= 10) score += 11;
  else if (recent6mCommits >= 3) score += 6;
  else if (recent6mCommits >= 1) score += 3;

  if (releaseCount12m >= 3) score += 15;
  else if (releaseCount12m >= 1) score += 10;
  else if (sortedReleases.length > 0) score += 4;

  if (repo.archived) {
    score = Math.min(score, 20);
  }

  return {
    score: clamp(Math.round(score), 0, 100),
    label,
    lastCommitDate,
    monthsSinceLastCommit: Number.isFinite(monthsSinceLastCommit)
      ? Number(monthsSinceLastCommit.toFixed(1))
      : null,
    recent6mCommits,
    prev6mCommits,
    total12mCommits: recent6mCommits + prev6mCommits,
    monthlyBuckets: buildMonthlyBuckets(sortedCommits, 6),
    releaseCount: sortedReleases.length,
    releaseCount12m,
    lastReleaseDate,
    lastReleaseTag: lastRelease?.tag_name || null,
    hasRecentRelease,
    releaseCadenceLabel
  };
}
