import { githubFetch } from './client.js';
import { issuesEndpoint } from './endpoints.js';

export async function fetchIssues(owner, repo) {
  const { data } = await githubFetch(issuesEndpoint(owner, repo, { state: 'all', perPage: 100 }));
  if (!Array.isArray(data)) return [];
  // GitHub's /issues endpoint includes pull requests; exclude them for issue-specific metrics
  return data.filter((item) => !item.pull_request);
}
