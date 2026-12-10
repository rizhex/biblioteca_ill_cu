import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { authApi } from './api';
import { useAuthStore } from '@/stores/auth.store';

export function useLogin() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      authApi.login(email, password),
    onSuccess: (data) => {
      setAuth(data.accessToken, data.user);
      queryClient.invalidateQueries();
      toast.success(`Bienvenido, ${data.user.email}`);
      navigate('/', { replace: true });
    },
    onError: (error: { message?: string }) => {
      toast.error(error.message ?? 'No se pudo iniciar sesión');
    },
  });
}

export function useLogout() {
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return () => {
    clearAuth();
    queryClient.clear();
    toast.success('Sesión cerrada');
    navigate('/login', { replace: true });
  };
}

/** Valida el token contra el backend al montar la app. */
export function useMe() {
  const token = useAuthStore((s) => s.token);
  return useQuery({
    queryKey: ['auth', 'me'],
    queryFn: authApi.me,
    enabled: !!token,
    staleTime: 60_000,
    retry: false,
  });
}

import { usersApi, type UserListItem } from './api';

export function useUsers() {
  return useQuery({
    queryKey: ['auth', 'users'],
    queryFn: usersApi.list,
  });
}

export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: usersApi.create,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['auth', 'users'] });
      toast.success('Usuario creado');
    },
    onError: (e) => toast.error((e as { message?: string }).message ?? 'Error al crear'),
  });
}

export function useToggleUserActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: usersApi.toggleActive,
    onSuccess: (u: UserListItem) => {
      qc.invalidateQueries({ queryKey: ['auth', 'users'] });
      toast.success(u.isActive ? 'Usuario activado' : 'Usuario desactivado');
    },
    onError: (e) => toast.error((e as { message?: string }).message ?? 'Error'),
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: ({ currentPassword, newPassword }: { currentPassword: string; newPassword: string }) =>
      authApi.changePassword(currentPassword, newPassword),
    onSuccess: () => toast.success('Contraseña actualizada'),
    onError: (e) => toast.error((e as { message?: string }).message ?? 'Error al cambiar contraseña'),
  });
}
