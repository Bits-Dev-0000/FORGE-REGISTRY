const API_BASE = '/api/v1';
const TOKEN_KEY = 'forge_token';

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Storage can be unavailable in private browsing; the session just won't persist.
  }
}

async function request(path, { method = 'GET', body, auth = false } = {}) {
  const headers = { Accept: 'application/json' };
  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let payload;
  if (body instanceof FormData) {
    payload = body;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, { method, headers, body: payload });
  } catch {
    throw new Error('Unable to reach the registry. Check your connection and try again.');
  }

  if (response.status === 204) return null;

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    const message = data?.error || `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return data;
}

function query(params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

export const api = {
  register: (data) => request('/auth/register', { method: 'POST', body: data }),
  login: (data) => request('/auth/login', { method: 'POST', body: data }),
  me: () => request('/auth/me', { auth: true }),
  listTokens: () => request('/auth/tokens', { auth: true }),
  createToken: (name) => request('/auth/tokens', { method: 'POST', body: { name }, auth: true }),
  revokeToken: (id) => request(`/auth/tokens/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true }),

  listPackages: (params = {}) => request(`/packages${query(params)}`),
  getPackage: (name) => request(`/packages/${encodeURIComponent(name)}`),
  getVersion: (name, version) =>
    request(`/packages/${encodeURIComponent(name)}/${encodeURIComponent(version)}`),
  publishPackage: (file) => {
    const form = new FormData();
    form.append('archive', file);
    return request('/packages', { method: 'POST', body: form, auth: true });
  },
  downloadUrl: (name, version) =>
    `${API_BASE}/packages/${encodeURIComponent(name)}/${encodeURIComponent(version)}/download`,
  yankVersion: (name, version) =>
    request(`/packages/${encodeURIComponent(name)}/${encodeURIComponent(version)}/yank`, {
      method: 'POST',
      auth: true,
    }),

  getUser: (username) => request(`/users/${encodeURIComponent(username)}`),
  getUserPackages: (username) => request(`/users/${encodeURIComponent(username)}/packages`),
};
