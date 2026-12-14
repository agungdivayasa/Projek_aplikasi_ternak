const API_BASE = (import.meta.env.VITE_API_URL || 'https://projekaplikasiternak-production.up.railway.app').replace(/\/$/, '');

export function getToken() {
  return localStorage.getItem('ternakku_token') || '';
}

export function getUser() {
  try {
    return JSON.parse(localStorage.getItem('ternakku_user') || 'null');
  } catch {
    return null;
  }
}

export function setAuth(token, user) {
  localStorage.setItem('ternakku_token', token);
  localStorage.setItem('ternakku_user', JSON.stringify(user));
}

export function clearAuth() {
  localStorage.removeItem('ternakku_token');
  localStorage.removeItem('ternakku_user');
  localStorage.removeItem('ternakku_admin');
}

export function isAdmin() {
  return localStorage.getItem('ternakku_admin') === 'true' || getUser()?.role === 'admin';
}

export function setAdminMode(aktif) {
  if (aktif) localStorage.setItem('ternakku_admin', 'true');
  else localStorage.removeItem('ternakku_admin');
}

export async function apiRequest(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${API_BASE}/api/v1${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg =
      (Array.isArray(data.errors) && data.errors.length > 0
        ? data.errors.map(e => (typeof e === 'string' ? e : e.message || JSON.stringify(e))).join(', ')
        : null) ||
      data.message ||
      'Terjadi kesalahan pada server';
    throw new Error(errMsg);
  }
  return data;
}
