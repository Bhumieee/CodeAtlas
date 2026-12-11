import { githubFetch } from './client.js';
import { commitsEndpoint } from './endpoints.js';

export async function fetchCommits(owner, repo) {
  const oneYearAgo = new Date();
  oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
  const since = oneYearAgo.toISOString();

  const { data: firstPage, headers } = await githubFetch(
    commitsEndpoint(owner, repo, { perPage: 100, page: 1, since })
  );

  const commits = Array.isArray(firstPage) ? [...firstPage] : [];
  const linkHeader = headers.get('link') || '';

  // Fetch at most one extra page when >100 commits in the past year to preserve rate limits
  if (linkHeader.includes('rel="next"') && commits.length === 100) {
    try {
      const { data: secondPage } = await githubFetch(
        commitsEndpoint(owner, repo, { perPage: 100, page: 2, since })
      );
      if (Array.isArray(secondPage)) {
        commits.push(...secondPage);
      }
    } catch {
      // Keep page 1 commits if page 2 fails
    }
  }

  return commits;
}
