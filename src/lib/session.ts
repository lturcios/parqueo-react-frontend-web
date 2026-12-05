import { useQuery } from '@tanstack/react-query';
import api from './api';
import type { Role, User } from '../types/index';

export const roleLabels: Record<Role, string> = {
  admin: 'Administrador',
  supervisor: 'Supervisor',
  operador: 'Operador',
};

export function getStoredUser(): User | null {
  try {
    const raw = localStorage.getItem('user');
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

/**
 * Returns the signed-in user, refreshed from GET /me so a role change made by an
 * admin shows up without signing in again. The API enforces roles on every request;
 * this only decides what the web shows.
 */
export function useCurrentUser(): User | null {
  const { data } = useQuery<User>({
    queryKey: ['me'],
    queryFn: async () => {
      const { data } = await api.get<User>('/me');
      localStorage.setItem('user', JSON.stringify(data));
      return data;
    },
    staleTime: 60_000,
  });
  return data ?? getStoredUser();
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (parts[0]?.[0] ?? '?').concat(parts[1]?.[0] ?? '').toUpperCase();
}
