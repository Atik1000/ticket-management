import type {
  ActivityLog,
  AdminBoard,
  AdminStats,
  AdminUser,
  Attachment,
  Board,
  BoardListItem,
  BoardStats,
  Comment,
  CurrentUser,
  Member,
  MyStats,
  Notification,
  SystemRole,
  Task,
  TaskPriority,
  TaskStatus,
  UserLite,
} from './types';

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

const TOKEN_KEY = 'tb_access_token';
const REFRESH_KEY = 'tb_refresh_token';

export type Tokens = { accessToken: string; refreshToken: string };

export const tokens = {
  get access(): string | null {
    if (typeof window === 'undefined') return null;
    return window.localStorage.getItem(TOKEN_KEY);
  },
  get refresh(): string | null {
    if (typeof window === 'undefined') return null;
    return window.localStorage.getItem(REFRESH_KEY);
  },
  set({ accessToken, refreshToken }: Tokens) {
    window.localStorage.setItem(TOKEN_KEY, accessToken);
    window.localStorage.setItem(REFRESH_KEY, refreshToken);
    document.cookie = `${TOKEN_KEY}=${accessToken}; path=/; SameSite=Lax`;
  },
  clear() {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(REFRESH_KEY);
    document.cookie = `${TOKEN_KEY}=; path=/; max-age=0`;
  },
};

async function api<T>(
  path: string,
  init: RequestInit = {},
  { auth = true }: { auth?: boolean } = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) headers.set('Content-Type', 'application/json');
  if (auth && tokens.access) headers.set('Authorization', `Bearer ${tokens.access}`);

  const res = await fetch(`${API_URL}/api${path}`, { ...init, headers });
  const json = await res.json().catch(() => ({}));

  if (!res.ok) {
    const message = (json as any)?.message ?? `Request failed with ${res.status}`;
    throw new Error(Array.isArray(message) ? message.join(', ') : message);
  }
  return (json as any).data as T;
}

export const auth = {
  register: (body: { email: string; password: string; username?: string; displayName?: string }) =>
    api<Tokens & { user: any }>('/auth/register', { method: 'POST', body: JSON.stringify(body) }, { auth: false }),
  login: (body: { email: string; password: string }) =>
    api<Tokens & { user: any }>('/auth/login', { method: 'POST', body: JSON.stringify(body) }, { auth: false }),
  logout: () => api<{ loggedOut: boolean }>('/auth/logout', { method: 'POST' }),
  me: () => api<CurrentUser>('/auth/me'),
  forgotPassword: (email: string) =>
    api<{ ok: boolean }>(
      '/auth/forgot-password',
      { method: 'POST', body: JSON.stringify({ email }) },
      { auth: false },
    ),
  resetPassword: (token: string, password: string) =>
    api<{ ok: boolean }>(
      '/auth/reset-password',
      { method: 'POST', body: JSON.stringify({ token, password }) },
      { auth: false },
    ),
  verifyEmail: (token: string) =>
    api<{ ok: boolean }>(
      '/auth/verify-email',
      { method: 'POST', body: JSON.stringify({ token }) },
      { auth: false },
    ),
  requestVerification: () =>
    api<{ ok: boolean; alreadyVerified?: boolean }>('/auth/request-verification', { method: 'POST' }),
};

export const users = {
  me: () => api<CurrentUser>('/users/me'),
  updateMe: (body: Partial<{ username: string; displayName: string; avatarUrl: string; bio: string; timezone: string }>) =>
    api<CurrentUser>('/users/me', { method: 'PATCH', body: JSON.stringify(body) }),
  search: (q: string, limit = 10) =>
    api<UserLite[]>(`/users/search?q=${encodeURIComponent(q)}&limit=${limit}`),
};

export const boards = {
  list: () => api<BoardListItem[]>('/boards'),
  create: (body: { name: string; description?: string; color?: string }) =>
    api<Board>('/boards', { method: 'POST', body: JSON.stringify(body) }),
  get: (id: string) => api<Board>(`/boards/${id}`),
  update: (id: string, body: Partial<{ name: string; description: string; color: string }>) =>
    api<Board>(`/boards/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  remove: (id: string) => api<{ deleted: boolean }>(`/boards/${id}`, { method: 'DELETE' }),
  addMember: (id: string, body: { username?: string; email?: string; role?: 'ADMIN' | 'MEMBER' }) =>
    api<Member>(`/boards/${id}/members`, { method: 'POST', body: JSON.stringify(body) }),
  removeMember: (id: string, userId: string) =>
    api<{ removed: boolean }>(`/boards/${id}/members/${userId}`, { method: 'DELETE' }),
};

export interface CreateTaskBody {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assigneeId?: string;
  dueDate?: string;
  labels?: string[];
}

export interface ListTasksQuery {
  q?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee?: string;
  label?: string;
  sort?: 'position' | 'priority' | 'dueDate' | 'createdAt' | 'updatedAt' | 'title';
  order?: 'asc' | 'desc';
}

export const tasks = {
  list: (boardId: string, query: ListTasksQuery = {}) => {
    const qp = new URLSearchParams();
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qp.set(k, String(v));
    });
    const qs = qp.toString();
    return api<Task[]>(`/boards/${boardId}/tasks${qs ? `?${qs}` : ''}`);
  },
  create: (boardId: string, body: CreateTaskBody) =>
    api<Task>(`/boards/${boardId}/tasks`, { method: 'POST', body: JSON.stringify(body) }),
  update: (taskId: string, body: Partial<CreateTaskBody>) =>
    api<Task>(`/tasks/${taskId}`, { method: 'PATCH', body: JSON.stringify(body) }),
  move: (taskId: string, body: { status: TaskStatus; position: number }) =>
    api<Task>(`/tasks/${taskId}/move`, { method: 'PATCH', body: JSON.stringify(body) }),
  remove: (taskId: string) =>
    api<{ deleted: boolean }>(`/tasks/${taskId}`, { method: 'DELETE' }),
};

export const comments = {
  list: (taskId: string) => api<Comment[]>(`/tasks/${taskId}/comments`),
  create: (taskId: string, body: { body: string }) =>
    api<Comment>(`/tasks/${taskId}/comments`, { method: 'POST', body: JSON.stringify(body) }),
  remove: (commentId: string) =>
    api<{ deleted: boolean }>(`/comments/${commentId}`, { method: 'DELETE' }),
  react: (commentId: string, emoji: string) =>
    api<Comment>(
      `/comments/${commentId}/reactions`,
      { method: 'POST', body: JSON.stringify({ emoji }) },
    ),
};

export const notifications = {
  list: (take = 30, cursor?: string) =>
    api<Notification[]>(`/notifications?take=${take}${cursor ? `&cursor=${cursor}` : ''}`),
  unreadCount: () => api<{ count: number }>('/notifications/unread-count'),
  markRead: (id: string) =>
    api<Notification>(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllRead: () => api<{ ok: boolean }>('/notifications/read-all', { method: 'PATCH' }),
  remove: (id: string) =>
    api<{ deleted: boolean }>(`/notifications/${id}`, { method: 'DELETE' }),
};

export const activity = {
  forBoard: (boardId: string, take = 50) =>
    api<ActivityLog[]>(`/boards/${boardId}/activity?take=${take}`),
  forTask: (taskId: string, take = 50) =>
    api<ActivityLog[]>(`/tasks/${taskId}/activity?take=${take}`),
};

export const attachments = {
  list: (taskId: string) => api<Attachment[]>(`/tasks/${taskId}/attachments`),
  upload: async (taskId: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    const headers: Record<string, string> = {};
    if (tokens.access) headers.Authorization = `Bearer ${tokens.access}`;
    const res = await fetch(`${API_URL}/api/tasks/${taskId}/attachments`, {
      method: 'POST',
      body: form,
      headers,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      const message = (json as any)?.message ?? `Upload failed (${res.status})`;
      throw new Error(Array.isArray(message) ? message.join(', ') : message);
    }
    return (json as any).data as Attachment;
  },
  remove: (id: string) => api<{ deleted: boolean }>(`/attachments/${id}`, { method: 'DELETE' }),
};

export const stats = {
  me: () => api<MyStats>('/stats/me'),
  board: (boardId: string) => api<BoardStats>(`/stats/boards/${boardId}`),
};

export const admin = {
  stats: () => api<AdminStats>('/admin/stats'),
  users: (params: { take?: number; skip?: number; q?: string } = {}) => {
    const qp = new URLSearchParams();
    if (params.take) qp.set('take', String(params.take));
    if (params.skip) qp.set('skip', String(params.skip));
    if (params.q) qp.set('q', params.q);
    const qs = qp.toString();
    return api<{ items: AdminUser[]; total: number }>(`/admin/users${qs ? `?${qs}` : ''}`);
  },
  boards: (params: { take?: number; skip?: number } = {}) => {
    const qp = new URLSearchParams();
    if (params.take) qp.set('take', String(params.take));
    if (params.skip) qp.set('skip', String(params.skip));
    const qs = qp.toString();
    return api<{ items: AdminBoard[]; total: number }>(`/admin/boards${qs ? `?${qs}` : ''}`);
  },
  setRole: (id: string, role: SystemRole) =>
    api<AdminUser>(`/admin/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }),
  deleteUser: (id: string) =>
    api<{ deleted: boolean }>(`/admin/users/${id}`, { method: 'DELETE' }),
};

export const ai = {
  status: () => api<{ configured: boolean }>('/ai/status'),
  summarize: (boardId: string, force = false) =>
    api<{ summary: string; generatedAt: string; cached: boolean }>(
      `/ai/boards/${boardId}/summary${force ? '?force=true' : ''}`,
      { method: 'POST' },
    ),
};

/** Build a fully qualified URL for a path returned by the API (e.g. attachment.url) */
export function resolveUploadUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}
