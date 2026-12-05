import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { KeyRound, Loader2 } from 'lucide-react';
import api from '../lib/api';
import { userErrorMessage } from '../lib/userErrors';
import Dialog, { fieldInput, fieldLabel, primaryButton, secondaryButton } from './Dialog';

type PasswordDialogProps =
  | { mode: 'own'; onClose: () => void; onDone: () => void }
  | { mode: 'reset'; email: string; nombre: string; onClose: () => void; onDone: () => void };

const MIN_LENGTH = 8;

/** "own": the signed-in user changes their password. "reset": an admin sets another user's password. */
export default function PasswordDialog(props: PasswordDialogProps) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');

  const mutation = useMutation({
    mutationFn: async () => {
      if (props.mode === 'own') {
        await api.put('/me/password', { current_password: current, new_password: next });
      } else {
        await api.put(`/users/${encodeURIComponent(props.email)}/password`, { password: next });
      }
    },
    onSuccess: props.onDone,
  });

  const tooShort = next.length > 0 && next.length < MIN_LENGTH;
  const mismatch = confirm.length > 0 && next !== confirm;
  const canSubmit = next.length >= MIN_LENGTH && next === confirm && (props.mode === 'reset' || current.length > 0);

  return (
    <Dialog
      titleId="password-title"
      title={props.mode === 'own' ? 'Cambiar contraseña' : 'Restablecer contraseña'}
      subtitle={props.mode === 'reset' ? `${props.nombre} · ${props.email}` : undefined}
      busy={mutation.isPending}
      onClose={props.onClose}
    >
      <form
        className="space-y-4"
        onSubmit={e => {
          e.preventDefault();
          if (canSubmit) mutation.mutate();
        }}
      >
        {props.mode === 'own' && (
          <div className="space-y-1.5">
            <label htmlFor="current-password" className={fieldLabel}>Contraseña actual</label>
            <input id="current-password" type="password" autoComplete="current-password" className={fieldInput} value={current} onChange={e => setCurrent(e.target.value)} />
          </div>
        )}
        <div className="space-y-1.5">
          <label htmlFor="new-password" className={fieldLabel}>Nueva contraseña</label>
          <input id="new-password" type="password" autoComplete="new-password" className={fieldInput} value={next} onChange={e => setNext(e.target.value)} />
          {tooShort && <p className="text-xs text-destructive">Mínimo {MIN_LENGTH} caracteres.</p>}
        </div>
        <div className="space-y-1.5">
          <label htmlFor="confirm-password" className={fieldLabel}>Confirmar contraseña</label>
          <input id="confirm-password" type="password" autoComplete="new-password" className={fieldInput} value={confirm} onChange={e => setConfirm(e.target.value)} />
          {mismatch && <p className="text-xs text-destructive">Las contraseñas no coinciden.</p>}
        </div>

        {mutation.isError && <p role="alert" className="text-sm text-destructive">{userErrorMessage(mutation.error, 'No se pudo cambiar la contraseña. Intente de nuevo.')}</p>}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={props.onClose} disabled={mutation.isPending} className={secondaryButton}>Cancelar</button>
          <button type="submit" disabled={!canSubmit || mutation.isPending} className={primaryButton}>
            {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
            Guardar
          </button>
        </div>
      </form>
    </Dialog>
  );
}
