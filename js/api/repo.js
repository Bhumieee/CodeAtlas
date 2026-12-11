import { githubFetch } from './client.js';
import { repoEndpoint } from './endpoints.js';

export async function fetchRepo(owner, repo) {
  const { data } = await githubFetch(repoEndpoint(owner, repo));
  return data;
}
