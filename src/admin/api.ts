import type { ExperienceItem, ProjectItem } from '../data/portfolio';

const TOKEN_KEY = 'porto-cms-token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t: string | null) =>
  t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY);

export class UnauthorizedError extends Error {}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');

  let res: Response;
  try {
    res = await fetch(url, { ...options, headers });
  } catch {
    throw new Error('Server CMS tidak bisa dihubungi. Pastikan "npm run dev" dan MySQL sedang berjalan.');
  }
  const body = await res.json().catch(() => ({}));
  if (res.status === 401 && url !== '/api/auth/login') {
    setToken(null);
    window.dispatchEvent(new Event('cms-unauthorized'));
    throw new UnauthorizedError(body.error || 'Sesi habis.');
  }
  if (!res.ok) throw new Error(body.error || `Gagal (${res.status})`);
  return body as T;
}

export type SectionKey = 'person' | 'hero' | 'about' | 'stickyFacts' | 'resume' | 'contact' | 'achievements';

export interface AdminContent {
  sections: Record<SectionKey, any>;
  projects: ProjectItem[];
  experiences: ExperienceItem[];
}

export interface InboxMessage {
  id: number;
  name: string;
  email: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export const api = {
  messages: () => request<InboxMessage[]>('/api/messages'),
  markMessage: (id: number, read: boolean) =>
    request(`/api/messages/${id}/read`, { method: 'PUT', body: JSON.stringify({ read }) }),
  deleteMessage: (id: number) => request(`/api/messages/${id}`, { method: 'DELETE' }),
  login: (password: string) =>
    request<{ token: string }>('/api/auth/login', { method: 'POST', body: JSON.stringify({ password }) }),
  me: () => request<{ ok: true }>('/api/auth/me'),
  load: () => request<AdminContent>('/api/admin/content'),
  saveSection: (key: SectionKey, data: unknown) =>
    request(`/api/sections/${key}`, { method: 'PUT', body: JSON.stringify(data) }),

  createItem: (kind: 'projects' | 'experiences', data: unknown) =>
    request<{ id: string }>(`/api/${kind}`, { method: 'POST', body: JSON.stringify(data) }),
  updateItem: (kind: 'projects' | 'experiences', id: string, data: unknown) =>
    request(`/api/${kind}/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteItem: (kind: 'projects' | 'experiences', id: string) =>
    request(`/api/${kind}/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  reorder: (kind: 'projects' | 'experiences', ids: string[]) =>
    request(`/api/${kind}-order`, { method: 'PUT', body: JSON.stringify({ ids }) }),

  upload: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return request<{ url: string }>('/api/upload', { method: 'POST', body: form });
  },
};
