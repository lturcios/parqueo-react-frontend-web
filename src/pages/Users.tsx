import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, KeyRound, Loader2, Pencil, Search, UserPlus } from 'lucide-react';
import api from '../lib/api';
import { roleLabels, useCurrentUser } from '../lib/session';
import type { LocationOption, ManagedUser } from '../types/index';
import { cn } from '../lib/utils';
import UserFormDialog from '../components/UserFormDialog';
import PasswordDialog from '../components/PasswordDialog';

type DialogState =
  | { kind: 'none' }
  | { kind: 'create' }
  | { kind: 'edit'; user: ManagedUser }
  | { kind: 'password'; user: ManagedUser };

const roleBadge: Record<ManagedUser['rol'], string> = {
  admin: 'bg-primary/10 text-primary',
  supervisor: 'bg-amber-500/10 text-amber-600',
  operador: 'bg-muted text-muted-foreground',
};

function formatLastTime(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('es-SV', { dateStyle: 'short', timeStyle: 'short' });
}

export default function Users() {
  const queryClient = useQueryClient();
  const me = useCurrentUser();
  const [dialog, setDialog] = useState<DialogState>({ kind: 'none' });
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');

  const { data: users, isLoading, isError } = useQuery<ManagedUser[]>({
    queryKey: ['users'],
    queryFn: async () => (await api.get('/users')).data,
  });

  const { data: locations } = useQuery<LocationOption[]>({
    queryKey: ['locations'],
    queryFn: async () => (await api.get('/locations')).data,
  });

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return users ?? [];
    return (users ?? []).filter(u => u.nombre.toLowerCase().includes(term) || u.email.toLowerCase().includes(term));
  }, [users, search]);

  const close = () => setDialog({ kind: 'none' });
  const saved = (message: string) => {
    close();
    setNotice(message);
    queryClient.invalidateQueries({ queryKey: ['users'] });
    queryClient.invalidateQueries({ queryKey: ['me'] });
  };
  const isSelf = (u: ManagedUser) => u.email.toLowerCase() === me?.email.toLowerCase();

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight">Usuarios</h2>
          <p className="text-sm text-muted-foreground">Quién entra al panel y a la app, con su rol y ubicación.</p>
        </div>
        <button
          type="button"
          onClick={() => { setNotice(''); setDialog({ kind: 'create' }); }}
          disabled={!locations}
          className="px-4 py-2.5 rounded-xl bg-primary text-white text-sm font-bold inline-flex items-center gap-2 shadow-lg shadow-primary/20 hover:bg-primary/90 disabled:opacity-50"
        >
          <UserPlus className="w-4 h-4" /> Nuevo usuario
        </button>
      </div>

      {notice && (
        <div role="status" className="p-3 rounded-xl bg-green-500/10 text-green-600 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {notice}
        </div>
      )}

      <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-border">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
            <input
              aria-label="Buscar usuario"
              placeholder="Buscar por nombre o correo"
              className="w-full pl-9 pr-3 py-2 bg-background border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary outline-none"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>

        {isLoading ? (
          <div className="p-10 flex justify-center text-muted-foreground"><Loader2 className="w-6 h-6 animate-spin" /></div>
        ) : isError ? (
          <p className="p-6 text-sm text-destructive">No se pudieron cargar los usuarios.</p>
        ) : visible.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">No hay usuarios que coincidan.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-[10px] uppercase tracking-widest text-muted-foreground">
                <tr>
                  <th className="text-left px-4 py-3">Usuario</th>
                  <th className="text-left px-4 py-3">Rol</th>
                  <th className="text-left px-4 py-3">Ubicación</th>
                  <th className="text-left px-4 py-3">Estado</th>
                  <th className="text-left px-4 py-3">Última actividad</th>
                  <th className="text-right px-4 py-3">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visible.map(u => (
                  <tr key={u.email} className={cn(!u.activo && 'opacity-60')}>
                    <td className="px-4 py-3">
                      <p className="font-bold">{u.nombre}{isSelf(u) && <span className="ml-2 text-xs text-muted-foreground">(tú)</span>}</p>
                      <p className="text-xs text-muted-foreground">{u.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn('px-2 py-1 rounded-lg text-xs font-bold', roleBadge[u.rol])}>{roleLabels[u.rol] ?? u.rol}</span>
                    </td>
                    <td className="px-4 py-3">{u.ubicacion || u.ubicacion_id}</td>
                    <td className="px-4 py-3">
                      <span className={cn('text-xs font-bold', u.activo ? 'text-green-600' : 'text-destructive')}>{u.activo ? 'Activo' : 'Inactivo'}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{formatLastTime(u.last_time)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => { setNotice(''); setDialog({ kind: 'edit', user: u }); }}
                          disabled={!locations}
                          aria-label={`Editar ${u.nombre}`}
                          title="Editar"
                          className="p-2 rounded-lg hover:bg-accent disabled:opacity-50"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        {!isSelf(u) && (
                          <button
                            type="button"
                            onClick={() => { setNotice(''); setDialog({ kind: 'password', user: u }); }}
                            aria-label={`Restablecer contraseña de ${u.nombre}`}
                            title="Restablecer contraseña"
                            className="p-2 rounded-lg hover:bg-accent"
                          >
                            <KeyRound className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {(dialog.kind === 'create' || dialog.kind === 'edit') && locations && (
        <UserFormDialog
          user={dialog.kind === 'edit' ? dialog.user : undefined}
          isSelf={dialog.kind === 'edit' && isSelf(dialog.user)}
          locations={locations}
          onClose={close}
          onSaved={() => saved(dialog.kind === 'edit' ? 'Usuario actualizado.' : 'Usuario creado.')}
        />
      )}
      {dialog.kind === 'password' && (
        <PasswordDialog
          mode="reset"
          email={dialog.user.email}
          nombre={dialog.user.nombre}
          onClose={close}
          onDone={() => saved(`Contraseña de ${dialog.user.nombre} restablecida.`)}
        />
      )}
    </div>
  );
}
