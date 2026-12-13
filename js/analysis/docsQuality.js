import { clamp } from '../utils.js';

function hasEntry(entries, pattern) {
  return entries.some((item) => pattern.test(item.name));
}

export function analyzeDocsQuality({
  rootContents = [],
  githubContents = [],
  readmeText = '',
  repo = {}
}) {
  const root = Array.isArray(rootContents) ? rootContents : [];
  const gh = Array.isArray(githubContents) ? githubContents : [];
  const allEntries = [...root, ...gh];

  const hasReadme = hasEntry(root, /^readme(\.|$)/i) || Boolean(readmeText);
  const hasLicense = Boolean(repo.license?.spdx_id) || hasEntry(root, /^(license|copying)(\.|$)/i);
  const hasContributing = hasEntry(allEntries, /^contributing(\.|$)/i);
  const hasArchitectureDocs =
    hasEntry(allEntries, /^architecture(\.|$)/i) ||
    hasEntry(root, /^docs?$/i);
  const hasEnvExample = hasEntry(root, /^\.env\.(example|sample|template)$/i);

  const readmeLength = (readmeText || '').trim().length;
  const hasInstallGuide = /##?\s*(install|installation|getting started|setup|quick\s*start)/i.test(
    readmeText || ''
  );
  const hasUsageExample =
    /##?\s*(usage|example|examples|api)/i.test(readmeText || '') ||
    /```[\s\S]+?```/.test(readmeText || '');
  const hasCodeBlocks = /```/.test(readmeText || '');

  let readmeQuality = 'Missing';
  if (hasReadme) {
    if (readmeLength >= 1500 && hasInstallGuide && hasUsageExample) {
      readmeQuality = 'Comprehensive';
    } else if (readmeLength >= 400 && (hasInstallGuide || hasUsageExample)) {
      readmeQuality = 'Good';
    } else {
      readmeQuality = 'Basic / Minimal';
    }
  }

  let timeToFirstRun = 'Unclear (15+ min)';
  if (hasReadme && hasInstallGuide && hasCodeBlocks) {
    timeToFirstRun = hasEnvExample || readmeLength >= 1200 ? 'Fast (< 5 min)' : 'Moderate (5–15 min)';
  } else if (hasReadme && (hasInstallGuide || hasUsageExample)) {
    timeToFirstRun = 'Moderate (5–15 min)';
  }

  let score = 0;
  if (hasReadme) score += 25;
  if (readmeLength >= 800) score += 10;
  if (hasInstallGuide) score += 15;
  if (hasUsageExample) score += 15;
  if (hasLicense) score += 15;
  if (hasContributing) score += 10;
  if (hasArchitectureDocs) score += 5;
  if (hasEnvExample) score += 5;

  const checks = [
    {
      label: 'README file',
      passed: hasReadme,
      detail: hasReadme ? `${readmeQuality} (${readmeLength.toLocaleString()} chars)` : 'No README found'
    },
    {
      label: 'Installation / Quick-start section',
      passed: hasInstallGuide,
      detail: hasInstallGuide ? 'Clear setup heading detected' : 'No setup heading detected in README'
    },
    {
      label: 'Usage examples',
      passed: hasUsageExample,
      detail: hasUsageExample ? 'Usage docs or code snippets found' : 'No code examples detected'
    },
    {
      label: 'LICENSE',
      passed: hasLicense,
      detail: repo.license?.spdx_id ? `Licensed under ${repo.license.spdx_id}` : hasLicense ? 'License file present' : 'Missing license'
    },
    {
      label: 'CONTRIBUTING guide',
      passed: hasContributing,
      detail: hasContributing ? 'Present' : 'Not found in root or .github'
    },
    {
      label: 'Architecture / docs folder',
      passed: hasArchitectureDocs,
      detail: hasArchitectureDocs ? 'docs/ or ARCHITECTURE.md present' : 'No dedicated architecture docs detected'
    },
    {
      label: 'Environment example (.env.example)',
      passed: hasEnvExample,
      detail: hasEnvExample ? 'Environment template present' : 'Not detected (optional for libraries)'
    }
  ];

  return {
    score: clamp(Math.round(score), 0, 100),
    readmeQuality,
    readmeLength,
    timeToFirstRun,
    hasReadme,
    hasLicense,
    hasContributing,
    hasArchitectureDocs,
    hasEnvExample,
    checks
  };
}
