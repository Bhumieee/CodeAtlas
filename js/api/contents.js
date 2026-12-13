import { githubFetch } from './client.js';
import { contentsEndpoint } from './endpoints.js';

function decodeBase64Utf8(base64Str) {
  if (!base64Str) return '';
  const cleaned = base64Str.replace(/\s+/g, '');
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
}

export async function fetchContents(owner, repo, path = '') {
  const { data } = await githubFetch(contentsEndpoint(owner, repo, path), { allowNotFound: true });
  return data;
}

export async function fetchFileText(owner, repo, path) {
  const data = await fetchContents(owner, repo, path);
  if (!data || Array.isArray(data)) return null;
  if (data.encoding === 'base64' && data.content) {
    return decodeBase64Utf8(data.content);
  }
  return null;
}
