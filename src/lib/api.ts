const API_BASE = '/api/v1';

interface RequestOptions {
  method?: string;
  body?: unknown;
  auth?: boolean;
}

async function request(path: string, { method = 'GET', body }: RequestOptions = {}) {
  const headers: Record<string, string> = { Accept: 'application/json' };

  let payload: BodyInit | undefined;
  if (body instanceof FormData) {
    payload = body;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, { method, headers, body: payload, credentials: 'include' });
  } catch {
    throw new Error('Unable to reach the registry. Check your connection and try again.');
  }

  if (response.status === 204) return null;

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    const message = data?.error || `Request failed (${response.status})`;
    const error = new Error(message) as Error & { status?: number };
    error.status = response.status;
    throw error;
  }
  return data;
}

export const api = {
  listTokens: () => request('/auth/tokens'),
  createToken: (name: string) => request('/auth/tokens', { method: 'POST', body: { name } }),
  revokeToken: (id: string) => request(`/auth/tokens/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getUserPackages: (username: string) => request(`/users/${encodeURIComponent(username)}/packages`),
  downloadUrl: (name: string, version: string) =>
    `${API_BASE}/packages/${encodeURIComponent(name)}/${encodeURIComponent(version)}/download`,
  yankVersion: (name: string, version: string) =>
    request(`/packages/${encodeURIComponent(name)}/${encodeURIComponent(version)}/yank`, { method: 'POST' }),
};
