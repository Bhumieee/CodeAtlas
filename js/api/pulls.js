import { githubFetch } from './client.js';
import { pullsEndpoint } from './endpoints.js';

export async function fetchPulls(owner, repo) {
  const { data } = await githubFetch(pullsEndpoint(owner, repo, { state: 'all', perPage: 100 }));
  return Array.isArray(data) ? data : [];
}
