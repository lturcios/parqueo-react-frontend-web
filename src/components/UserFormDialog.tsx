import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Loader2, Save } from 'lucide-react';
import api from '../lib/api';
import { roleLabels } from '../lib/session';
import { userErrorMessage } from '../lib/userErrors';
import type { LocationOption, ManagedUser, Role } from '../types/index';
import Dialog, { fieldInput, fieldLabel, primaryButton, secondaryButton } from './Dialog';

interface UserFormDialogProps {
  user?: ManagedUser; // missing = create
  isSelf: boolean;
  locations: LocationOption[];
  onClose: () => void;
  onSaved: () => void;
}

const roles: Role[] = ['admin', 'supervisor', 'operador'];

const roleHelp: Record<Role, string> = {
  admin: 'Todo el panel y la gestión de usuarios.',
  supervisor: 'Panel, cambio de tarifa, anulaciones e informes.',
  operador: 'Solo la app; no entra al panel web.',
};

export default function UserFormDialog({ user, isSelf, locations, onClose, onSaved }: UserFormDialogProps) {
  const editing = user !== undefined;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nombre, setNombre] = useState(user?.nombre ?? '');
  const [rol, setRol] = useState<Role>(user?.rol ?? 'operador');
  const [ubicacionId, setUbicacionId] = useState<number | ''>(user?.ubicacion_id ?? (locations.length === 1 ? locations[0].id : ''));
  const [activo, setActivo] = useState(user?.activo ?? true);

  // Only changed fields are sent when editing.
  const changes: Record<string, unknown> = {};
  if (editing) {
    if (nombre.trim() !== user.nombre) changes.nombre = nombre;
    if (ubicacionId !== '' && ubicacionId !== user.ubicacion_id) changes.ubicacion_id = ubicacionId;
    if (rol !== user.rol) changes.rol = rol;
    if (activo !== user.activo) changes.activo = activo;
  }

  const canSubmit = editing
    ? Object.keys(changes).length > 0 && nombre.trim() !== ''
    : email.trim() !== '' && nombre.trim() !== '' && password.length >= 8 && ubicacionId !== '';

  const mutation = useMutation({
    mutationFn: async () => {
      if (editing) {
        await api.patch(`/users/${encodeURIComponent(user.email)}`, changes);
      } else {
        await api.post('/users', { email, nombre, password, rol, ubicacion_id: ubicacionId });
      }
    },
    onSuccess: onSaved,
  });

  return (
    <Dialog
      titleId="user-form-title"
      title={editing ? 'Editar usuario' : 'Nuevo usuario'}
      subtitle={editing ? user.email : undefined}
      busy={mutation.isPending}
      onClose={onClose}
    >
      <form
        className="space-y-4"
        onSubmit={e => {
          e.preventDefault();
          if (canSubmit) mutation.mutate();
        }}
      >
        {!editing && (
          <div className="space-y-1.5">
            <label htmlFor="user-email" className={fieldLabel}>Correo</label>
            <input id="user-email" type="email" autoComplete="off" className={fieldInput} value={email} onChange={e => setEmail(e.target.value)} placeholder="nombre@ejemplo.com" />
            <p className="text-xs text-muted-foreground">El correo no se puede cambiar después.</p>
          </div>
        )}
        <div className="space-y-1.5">
          <label htmlFor="user-name" className={fieldLabel}>Nombre</label>
          <input id="user-name" maxLength={120} className={fieldInput} value={nombre} onChange={e => setNombre(e.target.value)} />
        </div>
        {!editing && (
          <div className="space-y-1.5">
            <label htmlFor="user-password" className={fieldLabel}>Contraseña inicial</label>
            <input id="user-password" type="password" autoComplete="new-password" className={fieldInput} value={password} onChange={e => setPassword(e.target.value)} />
            <p className="text-xs text-muted-foreground">Mínimo 8 caracteres.</p>
          </div>
        )}
        <div className="space-y-1.5">
          <label htmlFor="user-location" className={fieldLabel}>Ubicación</label>
          <select id="user-location" className={fieldInput} value={ubicacionId} onChange={e => setUbicacionId(e.target.value ? Number(e.target.value) : '')}>
            <option value="">Seleccione una ubicación</option>
            {locations.map(l => (
              <option key={l.id} value={l.id}>{l.descripcion}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="user-role" className={fieldLabel}>Rol</label>
          <select id="user-role" className={fieldInput} value={rol} disabled={isSelf} onChange={e => setRol(e.target.value as Role)}>
            {roles.map(r => (
              <option key={r} value={r}>{roleLabels[r]}</option>
            ))}
          </select>
          <p className="text-xs text-muted-foreground">{roleHelp[rol]}</p>
        </div>
        {editing && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={activo} disabled={isSelf} onChange={e => setActivo(e.target.checked)} className="w-4 h-4 accent-primary" />
            Usuario activo
          </label>
        )}
        {isSelf && <p className="text-xs text-muted-foreground">No puedes cambiar tu propio rol ni desactivarte.</p>}

        {mutation.isError && <p role="alert" className="text-sm text-destructive">{userErrorMessage(mutation.error, 'No se pudo guardar el usuario. Intente de nuevo.')}</p>}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={mutation.isPending} className={secondaryButton}>Cancelar</button>
          <button type="submit" disabled={!canSubmit || mutation.isPending} className={primaryButton}>
            {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Guardar
          </button>
        </div>
      </form>
    </Dialog>
  );
}
