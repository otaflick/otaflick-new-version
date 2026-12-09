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
  return localStorage.getItem('otaflick_token');
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem('otaflick_token', token);
  else localStorage.removeItem('otaflick_token');
}

export async function api<T = any>(
  path: string,
  { method = 'GET', body }: { method?: string; body?: unknown } = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  if (body) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(BASE + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  let data: any = {};
  try {
    data = await res.json();
  } catch {
    /* non-JSON */
  }
  if (!res.ok) {
    const err: ApiError = new ApiError(data.message || `Request failed (${res.status})`);
    err.status = res.status;
    // Session expired — bounce to the admin login instead of an error page.
    // Auth endpoints are exempt so the login form shows its own errors.
    if (res.status === 401 && !path.startsWith('/auth/login') && !path.startsWith('/auth/register')) {
      setToken(null);
      window.location.assign('/admin/login');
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
