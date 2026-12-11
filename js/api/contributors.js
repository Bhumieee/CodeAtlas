import { githubFetch } from './client.js';
import { contributorsEndpoint } from './endpoints.js';

export async function fetchContributors(owner, repo) {
  const { data } = await githubFetch(contributorsEndpoint(owner, repo, 30));
  return Array.isArray(data) ? data : [];
}
