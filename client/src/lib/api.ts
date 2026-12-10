import { useAuthStore } from '@/stores/auth.store';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api';

export class ApiError extends Error {
  status: number;
  body: unknown;

  constructor(status: number, body: unknown, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = useAuthStore.getState().token;

  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body && typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });

  if (!res.ok) {
    let body: unknown = null;
    try { body = await res.json(); } catch { /* no json */ }

    if (res.status === 401) {
      // Token expirado o usuario desactivado → limpiar sesión
      useAuthStore.getState().clearAuth();
    }

    const message =
      (body as { message?: string | string[] })?.message;
    const flat = Array.isArray(message) ? message.join(', ') : message;
    throw new ApiError(res.status, body, flat ?? `HTTP ${res.status}`);
  }

  if (res.status === 204) return undefined as T;
  const ct = res.headers.get('content-type') ?? '';
  if (ct.includes('application/json')) return (await res.json()) as T;
  return (await res.text()) as T;
}

export async function apiBlob(path: string): Promise<{ blob: Blob; filename?: string }> {
  const token = useAuthStore.getState().token;
  const res = await fetch(`${API_URL}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    let body: unknown = null;
    try { body = await res.json(); } catch { /* ignore */ }
    const message =
      (body as { message?: string | string[] })?.message;
    const flat = Array.isArray(message) ? message.join(', ') : message;
    if (res.status === 401) useAuthStore.getState().clearAuth();
    throw new ApiError(res.status, body, flat ?? `HTTP ${res.status}`);
  }
  const blob = await res.blob();
  const cd = res.headers.get('content-disposition') ?? '';
  const match = cd.match(/filename="?([^";]+)"?/);
  return { blob, filename: match?.[1] };
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
