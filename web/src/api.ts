export interface ApiUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'user' | 'admin';
  plan?: 'free' | 'pro';
  emailVerified?: boolean;
  phoneVerified?: boolean;
  identityVerified?: boolean;
  subscriptionExpiry?: string;
  createdAt?: string;
}

export class ApiError extends Error {
  status?: number;
}

const BASE = '/api';

export function getToken(): string | null {
  return typeof localStorage === 'undefined' ? null : localStorage.getItem('otaflick_token');
}

export function setToken(token: string | null) {
  if (typeof localStorage === 'undefined') return;
  if (token) localStorage.setItem('otaflick_token', token);
  else localStorage.removeItem('otaflick_token');
}

export async function api<T = any>(
  path: string,
  { method = 'GET', body }: { method?: string; body?: unknown } = {}
): Promise<T> {
  const headers: Record<string, string> = {};
  let payload: BodyInit | undefined;
  if (body instanceof FormData) {
    payload = body; // browser sets multipart boundary automatically
  } else if (body) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(BASE + path, { method, headers, body: payload });
  let data: any = {};
  try {
    data = await res.json();
  } catch {
    /* non-JSON */
  }
  if (!res.ok) {
    const err: ApiError = new ApiError(data.message || `Request failed (${res.status})`);
    err.status = res.status;
    // Session expired or token invalid — send the user back to login instead
    // of leaving them staring at an error. Auth endpoints are exempt so the
    // login/register forms can show their own inline errors.
    if (res.status === 401 && !path.startsWith('/auth/login') && !path.startsWith('/auth/register')) {
      setToken(null);
      const from = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.assign(`/login?from=${from}`);
    }
    throw err;
  }
  return data as T;
}

export function formatNaira(amount: number | string | undefined | null): string {
  return `₦${Number(amount || 0).toLocaleString('en-NG')}`;
}

export function timeAgo(date: string | Date | undefined | null): string {
  if (!date) return '';
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(date).toLocaleDateString();
}

export function formatDateTime(date: string | Date | undefined | null): string {
  if (!date) return '—';
  return new Date(date).toLocaleString('en-NG', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}
