import { githubFetch } from './client.js';
import { releasesEndpoint } from './endpoints.js';

export async function fetchReleases(owner, repo) {
  const { data } = await githubFetch(releasesEndpoint(owner, repo, 20));
  return Array.isArray(data) ? data : [];
}
