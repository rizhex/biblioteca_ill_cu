import { api } from '@/lib/api';
import type { AuthUser } from '@/stores/auth.store';

export interface LoginResponse {
  accessToken: string;
  user: AuthUser;
}

export const authApi = {
  login: (email: string, password: string) =>
    api<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  me: () => api<AuthUser>('/auth/me'),

  changePassword: (currentPassword: string, newPassword: string) =>
    api<{ changed: true }>('/auth/me/password', {
      method: 'PATCH',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
};

export interface UserListItem {
  id: string;
  email: string;
  role: 'admin' | 'editor' | 'invitado';
  isActive: boolean;
}

export const usersApi = {
  list: () => api<UserListItem[]>('/auth/users'),
  create: (dto: { email: string; password: string; role: 'admin' | 'editor' | 'invitado' }) =>
    api<UserListItem>('/auth/users', { method: 'POST', body: JSON.stringify(dto) }),
  toggleActive: (id: string) =>
    api<UserListItem>(`/auth/users/${id}/toggle-active`, { method: 'PATCH' }),
};
