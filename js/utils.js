const HTML_ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
};

/**
 * Escapes API-provided or user-provided strings before inserting into HTML.
 */
export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, (char) => HTML_ESCAPE_MAP[char]);
}

/**
 * Validates and returns a safe http(s) URL, or '#' if unsafe.
 */
export function safeUrl(url) {
  if (!url || typeof url !== 'string') return '#';
  const trimmed = url.trim();
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return '#';
}

/**
 * Parses `owner/repo` or a GitHub URL into `{ owner, repo, fullName }`.
 * Returns `null` when invalid.
 */
export function parseRepoInput(raw) {
  if (!raw || typeof raw !== 'string') return null;
  let value = raw.trim();
  if (!value) return null;

  // Strip full GitHub URL prefix if provided
  const urlMatch = value.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([^/\s?#]+)\/([^/\s?#]+)/i);
  if (urlMatch) {
    value = `${urlMatch[1]}/${urlMatch[2]}`;
  }

  value = value.replace(/^\/+|\/+$/g, '').replace(/\.git$/i, '');

  const parts = value.split('/');
  if (parts.length !== 2) return null;

  const [owner, repo] = parts;
  const validSegment = /^[A-Za-z0-9_.-]+$/;
  if (!validSegment.test(owner) || !validSegment.test(repo)) return null;
  if (owner === '.' || owner === '..' || repo === '.' || repo === '..') return null;

  return {
    owner,
    repo,
    fullName: `${owner}/${repo}`
  };
}

/**
 * Formats numbers compactly (e.g., 12,400 -> 12.4k).
 */
export function formatNumber(num) {
  if (typeof num !== 'number' || Number.isNaN(num)) return '0';
  if (Math.abs(num) >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (Math.abs(num) >= 1_000) {
    return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  return num.toLocaleString('en-US');
}

/**
 * Formats GitHub repo size (reported in KB).
 */
export function formatSizeKb(kb) {
  if (typeof kb !== 'number' || Number.isNaN(kb) || kb < 0) return 'Unknown';
  if (kb < 1024) return `${Math.round(kb)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(1)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

/**
 * Formats an ISO date string into a readable short date.
 */
export function formatDate(iso) {
  if (!iso) return 'Unknown';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

/**
 * Returns a human-readable relative time string.
 */
export function timeAgo(isoOrMs) {
  if (!isoOrMs) return 'Unknown';
  const ts = typeof isoOrMs === 'number' ? isoOrMs : new Date(isoOrMs).getTime();
  if (Number.isNaN(ts)) return 'Unknown';

  const diffSeconds = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSeconds < 60) return 'just now';
  const mins = Math.floor(diffSeconds / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  const years = (days / 365).toFixed(1).replace(/\.0$/, '');
  return `${years}y ago`;
}

/**
 * Approximate months between two dates (defaults second date to now).
 */
export function monthsBetween(dateIso, referenceDate = new Date()) {
  if (!dateIso) return Infinity;
  const start = new Date(dateIso);
  if (Number.isNaN(start.getTime())) return Infinity;
  const diffMs = referenceDate.getTime() - start.getTime();
  return Math.max(0, diffMs / (1000 * 60 * 60 * 24 * 30.4375));
}

/**
 * Days between two ISO timestamps.
 */
export function daysBetween(startIso, endIso) {
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return 0;
  return Math.max(0, (end - start) / (1000 * 60 * 60 * 24));
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function scoreTone(score) {
  if (score >= 75) return 'good';
  if (score >= 50) return 'warn';
  return 'bad';
}
