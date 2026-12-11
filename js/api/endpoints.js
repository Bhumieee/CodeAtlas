export const GITHUB_API_BASE = 'https://api.github.com';

function repoBase(owner, repo) {
  return `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
}

export function repoEndpoint(owner, repo) {
  return repoBase(owner, repo);
}

export function languagesEndpoint(owner, repo) {
  return `${repoBase(owner, repo)}/languages`;
}

export function contributorsEndpoint(owner, repo, perPage = 30) {
  return `${repoBase(owner, repo)}/contributors?per_page=${perPage}`;
}

export function commitsEndpoint(owner, repo, { perPage = 100, page = 1, since } = {}) {
  const params = new URLSearchParams({
    per_page: String(perPage),
    page: String(page)
  });
  if (since) {
    params.set('since', since);
  }
  return `${repoBase(owner, repo)}/commits?${params.toString()}`;
}

export function releasesEndpoint(owner, repo, perPage = 20) {
  return `${repoBase(owner, repo)}/releases?per_page=${perPage}`;
}

export function contentsEndpoint(owner, repo, path = '') {
  const cleanPath = String(path || '').replace(/^\/+|\/+$/g, '');
  if (!cleanPath) {
    return `${repoBase(owner, repo)}/contents`;
  }
  const encodedPath = cleanPath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  return `${repoBase(owner, repo)}/contents/${encodedPath}`;
}

export function issuesEndpoint(owner, repo, { state = 'all', perPage = 100 } = {}) {
  const params = new URLSearchParams({
    state,
    per_page: String(perPage),
    sort: 'updated',
    direction: 'desc'
  });
  return `${repoBase(owner, repo)}/issues?${params.toString()}`;
}

export function pullsEndpoint(owner, repo, { state = 'all', perPage = 100 } = {}) {
  const params = new URLSearchParams({
    state,
    per_page: String(perPage),
    sort: 'updated',
    direction: 'desc'
  });
  return `${repoBase(owner, repo)}/pulls?${params.toString()}`;
}
