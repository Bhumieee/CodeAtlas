import { getToken } from '../storage.js';

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'HTTP_ERROR', rateLimitReset = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.rateLimitReset = rateLimitReset;
  }
}

export async function githubFetch(url, { allowNotFound = false } = {}) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new ApiError('You appear to be offline. Check your connection and retry.', {
      code: 'OFFLINE'
    });
  }

  const headers = {
    Accept: 'application/vnd.github+json'
  };

  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(url, { headers });
  } catch {
    throw new ApiError('Network request failed. Check your connection or try again.', {
      code: 'OFFLINE'
    });
  }

  const remaining = response.headers.get('x-ratelimit-remaining');
  const resetHeader = response.headers.get('x-ratelimit-reset');
  const rateLimitReset = resetHeader ? Number(resetHeader) * 1000 : null;

  if (response.status === 404) {
    if (allowNotFound) return { data: null, headers: response.headers };
    throw new ApiError('Repository or resource not found on GitHub.', {
      status: 404,
      code: 'NOT_FOUND'
    });
  }

  if ((response.status === 403 || response.status === 429) && remaining === '0') {
    const resetText = rateLimitReset
      ? ` Resets at ${new Date(rateLimitReset).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`
      : '';
    throw new ApiError(
      `GitHub API rate limit exceeded.${resetText} Add a personal access token to raise the limit from 60 to 5,000 requests/hour.`,
      {
        status: response.status,
        code: 'RATE_LIMIT',
        rateLimitReset
      }
    );
  }

  if (response.status === 401) {
    throw new ApiError('GitHub rejected the saved token (401 Unauthorized). Check or clear your token.', {
      status: 401,
      code: 'UNAUTHORIZED'
    });
  }

  if (response.status === 204 || response.status === 202) {
    return { data: null, headers: response.headers };
  }

  if (response.status === 409) {
    // GitHub returns 409 for empty repositories on /commits
    return { data: [], headers: response.headers };
  }

  if (!response.ok) {
    let detail = `GitHub API returned status ${response.status}.`;
    try {
      const errBody = await response.json();
      if (errBody && errBody.message) {
        detail = errBody.message;
      }
    } catch {
      // Ignore JSON parse errors
    }
    throw new ApiError(detail, {
      status: response.status,
      code: 'HTTP_ERROR',
      rateLimitReset
    });
  }

  const data = await response.json();
  return { data, headers: response.headers };
}
