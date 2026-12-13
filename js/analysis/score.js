import { analyzeMomentum } from './momentum.js';
import { analyzeBusFactor } from './busFactor.js';
import { analyzeDocsQuality } from './docsQuality.js';
import { analyzeDependencyHealth } from './dependencyHealth.js';
import { analyzeSecurity } from './security.js';
import { analyzeIssueHealth } from './issueHealth.js';
import { analyzeVerdict } from './verdict.js';
import { clamp } from '../utils.js';

export const SCORE_WEIGHTS = {
  activity: 0.25,
  contributors: 0.20,
  docs: 0.15,
  health: 0.15,
  security: 0.15,
  issues: 0.10
};

export function buildHealthReport({
  owner,
  repo,
  languages,
  commits,
  releases,
  contributors,
  rootContents,
  githubContents,
  workflowContents,
  readmeText,
  packageJsonText,
  requirementsText,
  issues,
  pulls,
  partialErrors = []
}) {
  const momentum = analyzeMomentum(commits, releases, repo);
  const busFactor = analyzeBusFactor(contributors, commits);
  const docs = analyzeDocsQuality({
    rootContents,
    githubContents,
    readmeText,
    repo
  });
  const dependencyHealth = analyzeDependencyHealth({
    rootContents,
    githubContents,
    workflowContents,
    packageJsonText,
    requirementsText
  });
  const security = analyzeSecurity({
    rootContents,
    githubContents,
    dependencyHealth,
    repo
  });
  const issueHealth = analyzeIssueHealth(issues, pulls, repo);
  const verdict = analyzeVerdict(repo, momentum, busFactor);
  const recentReleases = [...(Array.isArray(releases) ? releases : [])]
    .filter((release) => release && !release.draft)
    .sort(
      (a, b) =>
        new Date(b.published_at || b.created_at).getTime() -
        new Date(a.published_at || a.created_at).getTime()
    )
    .map((release) => ({
      tag: release.tag_name || '',
      title: release.name || '',
      publishedAt: release.published_at || release.created_at || null,
      htmlUrl: release.html_url || '',
      body: release.body || '',
      prerelease: Boolean(release.prerelease)
    }));

  const weighted =
    momentum.score * SCORE_WEIGHTS.activity +
    busFactor.score * SCORE_WEIGHTS.contributors +
    docs.score * SCORE_WEIGHTS.docs +
    dependencyHealth.score * SCORE_WEIGHTS.health +
    security.score * SCORE_WEIGHTS.security +
    issueHealth.score * SCORE_WEIGHTS.issues;

  const overallScore = clamp(Math.round(weighted), 0, 100);

  // Language percentages
  const totalBytes = Object.values(languages || {}).reduce((sum, val) => sum + Number(val || 0), 0);
  const languageBreakdown = Object.entries(languages || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name, bytes]) => ({
      name,
      bytes,
      pct: totalBytes > 0 ? Number(((bytes / totalBytes) * 100).toFixed(1)) : 0
    }));

  return {
    fullName: repo.full_name || `${owner}/${repo.name || ''}`,
    owner,
    name: repo.name,
    generatedAt: new Date().toISOString(),
    overallScore,
    verdict,
    categories: [
      { key: 'activity', label: 'Activity & Momentum', weightPct: 25, score: momentum.score },
      { key: 'contributors', label: 'Contributors & Bus Factor', weightPct: 20, score: busFactor.score },
      { key: 'docs', label: 'Documentation', weightPct: 15, score: docs.score },
      { key: 'health', label: 'Code & Dependencies', weightPct: 15, score: dependencyHealth.score },
      { key: 'security', label: 'Security', weightPct: 15, score: security.score },
      { key: 'issues', label: 'Issues & PRs', weightPct: 10, score: issueHealth.score }
    ],
    snapshot: {
      description: repo.description || '',
      htmlUrl: repo.html_url || `https://github.com/${owner}/${repo.name}`,
      homepage: repo.homepage || '',
      stars: repo.stargazers_count || 0,
      forks: repo.forks_count || 0,
      watchers: repo.subscribers_count ?? repo.watchers_count ?? 0,
      license: repo.license?.spdx_id || repo.license?.name || 'None',
      isFork: Boolean(repo.fork),
      archived: Boolean(repo.archived),
      createdAt: repo.created_at,
      pushedAt: repo.pushed_at,
      defaultBranch: repo.default_branch || 'main',
      sizeKb: repo.size || 0,
      topics: Array.isArray(repo.topics) ? repo.topics.slice(0, 8) : [],
      languages: languageBreakdown
    },
    momentum,
    busFactor,
    docs,
    dependencyHealth,
    recentReleases,
    security,
    issueHealth,
    partialErrors
  };
}
