const REPORTS_KEY = 'codeatlas_reports_v1';
const TOKEN_KEY = 'codeatlas_github_token_v1';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const MAX_CACHED_REPORTS = 20;

function readAllReportsMap() {
  try {
    const raw = localStorage.getItem(REPORTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeAllReportsMap(map) {
  try {
    localStorage.setItem(REPORTS_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota errors cleanly
  }
}

export function getCachedReport(fullName) {
  if (!fullName) return null;
  const map = readAllReportsMap();
  const entry = map[fullName.toLowerCase()];
  if (!entry || !entry.report) return null;
  const age = Date.now() - (entry.cachedAt || 0);
  return {
    report: entry.report,
    cachedAt: entry.cachedAt,
    isFresh: age <= CACHE_TTL_MS
  };
}

export function saveReport(report) {
  if (!report || !report.fullName) return;
  const map = readAllReportsMap();
  const key = report.fullName.toLowerCase();
  map[key] = {
    cachedAt: Date.now(),
    report
  };

  // Keep only the most recent N reports
  const sortedEntries = Object.entries(map)
    .sort((a, b) => (b[1]?.cachedAt || 0) - (a[1]?.cachedAt || 0))
    .slice(0, MAX_CACHED_REPORTS);

  writeAllReportsMap(Object.fromEntries(sortedEntries));
}

export function listReports() {
  const map = readAllReportsMap();
  return Object.values(map)
    .filter((entry) => entry && entry.report)
    .sort((a, b) => (b.cachedAt || 0) - (a.cachedAt || 0));
}

export function removeReport(fullName) {
  if (!fullName) return;
  const map = readAllReportsMap();
  delete map[fullName.toLowerCase()];
  writeAllReportsMap(map);
}

export function clearReports() {
  try {
    localStorage.removeItem(REPORTS_KEY);
  } catch {
    // Ignore
  }
}

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function saveToken(token) {
  try {
    const cleaned = (token || '').trim();
    if (cleaned) {
      localStorage.setItem(TOKEN_KEY, cleaned);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore
  }
}

export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore
  }
}
