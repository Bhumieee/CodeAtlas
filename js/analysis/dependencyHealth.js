import { clamp } from '../utils.js';

function hasEntry(entries, pattern) {
  return entries.some((item) => pattern.test(item.name));
}

export function analyzeDependencyHealth({
  rootContents = [],
  githubContents = [],
  workflowContents = [],
  packageJsonText = null,
  requirementsText = null
}) {
  const root = Array.isArray(rootContents) ? rootContents : [];
  const gh = Array.isArray(githubContents) ? githubContents : [];
  const workflows = Array.isArray(workflowContents) ? workflowContents : [];

  const hasPackageManifest = hasEntry(
    root,
    /^(package\.json|requirements\.txt|pyproject\.toml|Cargo\.toml|go\.mod|Gemfile|pom\.xml|build\.gradle(\.kts)?|composer\.json)$/i
  );

  const hasLockfile = hasEntry(
    root,
    /^(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|bun\.lockb|poetry\.lock|Cargo\.lock|go\.sum|Gemfile\.lock|composer\.lock)$/i
  );

  const hasTests =
    hasEntry(root, /^(tests?|__tests__|spec|specs|e2e)$/i) ||
    hasEntry(root, /^(pytest\.ini|vitest\.config\..*|jest\.config\..*|phpunit\.xml)$/i);

  const hasCi =
    workflows.length > 0 ||
    hasEntry(root, /^(\.gitlab-ci\.yml|\.travis\.yml|Jenkinsfile|azure-pipelines\.yml|\.circleci)$/i);

  const hasLintConfig = hasEntry(
    root,
    /^(\.eslintrc.*|eslint\.config\..*|\.prettierrc.*|prettier\.config\..*|biome\.json|\.flake8|ruff\.toml|\.pylintrc|\.rubocop\.yml|\.golangci\.ya?ml|tsconfig\.json)$/i
  );

  const hasDependabotOrRenovate =
    hasEntry(gh, /^dependabot\.ya?ml$/i) ||
    hasEntry(root, /^(renovate\.json|\.renovaterc(\.json)?)$/i);

  // Inspect package.json or requirements.txt for unpinned / risky version specifiers
  let totalDependencies = 0;
  const unpinnedDependencies = [];
  let hasTestScript = false;
  let hasLintScript = false;

  if (packageJsonText) {
    try {
      const pkg = JSON.parse(packageJsonText);
      const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
      const entries = Object.entries(deps);
      totalDependencies = entries.length;
      for (const [name, version] of entries) {
        const ver = String(version || '').trim();
        if (ver === '*' || ver === 'latest' || ver.startsWith('http://') || ver.startsWith('git+')) {
          unpinnedDependencies.push(`${name}@${ver}`);
        }
      }
      if (pkg.scripts?.test && !/no test specified/i.test(pkg.scripts.test)) {
        hasTestScript = true;
      }
      if (pkg.scripts?.lint) {
        hasLintScript = true;
      }
    } catch {
      // Ignore malformed JSON
    }
  } else if (requirementsText) {
    const lines = requirementsText
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#'));
    totalDependencies = lines.length;
    for (const line of lines) {
      if (!/[=<>~!]/.test(line)) {
        unpinnedDependencies.push(line);
      }
    }
  }

  const effectiveTests = hasTests || hasTestScript;
  const effectiveLint = hasLintConfig || hasLintScript;

  // Large files in root (> 500 KB)
  const largeFiles = root
    .filter((item) => item.type === 'file' && typeof item.size === 'number' && item.size > 500 * 1024)
    .map((item) => ({
      name: item.name,
      sizeKb: Math.round(item.size / 1024)
    }));

  // Score calculation (0 - 100)
  let score = 40; // baseline for working repositories
  if (hasPackageManifest) score += 10;
  if (hasLockfile) score += 10;
  else if (hasPackageManifest) score -= 5;

  if (effectiveTests) score += 15;
  if (hasCi) score += 15;
  if (effectiveLint) score += 10;
  if (hasDependabotOrRenovate) score += 10;
  if (unpinnedDependencies.length > 0) score -= Math.min(15, unpinnedDependencies.length * 4);
  if (largeFiles.length > 0) score -= Math.min(10, largeFiles.length * 5);

  const checks = [
    {
      label: 'Tests configured',
      passed: effectiveTests,
      detail: effectiveTests ? 'Test directory or script detected' : 'No standard test suite detected at root'
    },
    {
      label: 'CI / Automation',
      passed: hasCi,
      detail: hasCi ? `${workflows.length || 1} workflow/CI config detected` : 'No CI workflow found'
    },
    {
      label: 'Linter / Formatter config',
      passed: effectiveLint,
      detail: effectiveLint ? 'Linting or type-check configuration found' : 'No lint config detected at root'
    },
    {
      label: 'Dependency pinning & lockfile',
      passed: hasPackageManifest ? hasLockfile && unpinnedDependencies.length === 0 : true,
      detail: hasPackageManifest
        ? hasLockfile
          ? unpinnedDependencies.length === 0
            ? 'Lockfile present with pinned specs'
            : `${unpinnedDependencies.length} unpinned dependency spec(s)`
          : 'Manifest found without lockfile'
        : 'No standard package manifest at root'
    },
    {
      label: 'Automated CVE / dependency updates',
      passed: hasDependabotOrRenovate,
      detail: hasDependabotOrRenovate
        ? 'Dependabot or Renovate configured'
        : 'No Dependabot/Renovate config detected'
    },
    {
      label: 'Large root files (>500 KB)',
      passed: largeFiles.length === 0,
      detail:
        largeFiles.length === 0
          ? 'No oversized files at repository root'
          : `${largeFiles.length} large file(s): ${largeFiles.map((f) => `${f.name} (${f.sizeKb} KB)`).join(', ')}`
    }
  ];

  return {
    score: clamp(Math.round(score), 0, 100),
    hasPackageManifest,
    hasLockfile,
    hasTests: effectiveTests,
    hasCi,
    hasLintConfig: effectiveLint,
    hasDependabotOrRenovate,
    totalDependencies,
    unpinnedDependencies,
    largeFiles,
    checks
  };
}
