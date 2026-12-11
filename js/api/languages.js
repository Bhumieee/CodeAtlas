import { githubFetch } from './client.js';
import { languagesEndpoint } from './endpoints.js';

export async function fetchLanguages(owner, repo) {
  const { data } = await githubFetch(languagesEndpoint(owner, repo));
  return data || {};
}
