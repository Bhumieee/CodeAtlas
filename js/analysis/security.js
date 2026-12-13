import { clamp } from '../utils.js';

function hasEntry(entries, pattern) {
  return entries.some((item) => pattern.test(item.name));
}

const SECRET_FILE_PATTERN =
  /^(\.env(\.local|\.prod|\.production|\.dev)?|id_rsa|id_ed25519|credentials\.json|secrets?\.json|.*\.pem|.*\.key|.*\.p12)$/i;

export function analyzeSecurity({
  rootContents = [],
  githubContents = [],
  dependencyHealth = {},
  repo = {}
}) {
  const root = Array.isArray(rootContents) ? rootContents : [];
  const gh = Array.isArray(githubContents) ? githubContents : [];

  const suspiciousSecretFiles = root
    .filter((item) => item.type === 'file' && SECRET_FILE_PATTERN.test(item.name))
    .map((item) => item.name);

  const hasSecurityPolicy =
    hasEntry(root, /^security(\.md|\.txt)?$/i) ||
    hasEntry(gh, /^security(\.md|\.txt)?$/i);

  const hasCodeowners =
    hasEntry(root, /^CODEOWNERS$/i) ||
    hasEntry(gh, /^CODEOWNERS$/i);

  const hasDependencyAutomation = Boolean(dependencyHealth.hasDependabotOrRenovate);
  const unpinnedCount = dependencyHealth.unpinnedDependencies?.length || 0;

  let score = 70;
  if (suspiciousSecretFiles.length > 0) score -= Math.min(40, suspiciousSecretFiles.length * 25);
  if (hasSecurityPolicy) score += 15;
  else score -= 10;

  if (hasDependencyAutomation) score += 10;
  if (hasCodeowners) score += 5;
  if (unpinnedCount > 0) score -= Math.min(15, unpinnedCount * 5);

  const warnings = [];
  if (suspiciousSecretFiles.length > 0) {
    warnings.push(
      `Potential secret/credential file(s) committed at root: ${suspiciousSecretFiles.join(', ')}`
    );
  }
  if (!hasSecurityPolicy) {
    warnings.push('No SECURITY.md vulnerability disclosure policy found.');
  }
  if (unpinnedCount > 0) {
    warnings.push(`${unpinnedCount} unpinned dependency specifier(s) detected in manifest.`);
  }

  const checks = [
    {
      label: 'Committed secrets scan (root listing)',
      passed: suspiciousSecretFiles.length === 0,
      detail:
        suspiciousSecretFiles.length === 0
          ? 'No common secret files (.env, .pem, .key) found at root'
          : `Flagged: ${suspiciousSecretFiles.join(', ')}`
    },
    {
      label: 'Security policy (SECURITY.md)',
      passed: hasSecurityPolicy,
      detail: hasSecurityPolicy ? 'Disclosure policy present' : 'Missing SECURITY.md'
    },
    {
      label: 'Dependency vulnerability monitoring',
      passed: hasDependencyAutomation && unpinnedCount === 0,
      detail: hasDependencyAutomation
        ? 'Automated dependency update config present'
        : 'No Dependabot/Renovate config detected'
    },
    {
      label: 'CODEOWNERS / Review governance',
      passed: hasCodeowners,
      detail: hasCodeowners ? 'CODEOWNERS file present' : 'No CODEOWNERS file detected'
    },
    {
      label: `Branch protection (${repo.default_branch || 'main'})`,
      passed: null,
      detail: 'Branch protection rules require maintainer permissions on the GitHub API and cannot be verified anonymously.'
    }
  ];

  return {
    score: clamp(Math.round(score), 0, 100),
    suspiciousSecretFiles,
    hasSecurityPolicy,
    hasCodeowners,
    hasDependencyAutomation,
    warnings,
    checks
  };
}
