import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Gift, Loader2 } from 'lucide-react';
import api from '../lib/api';
import { courtesyFormError, membershipErrorMessage } from '../lib/memberships';
import type { MembershipPeriod } from '../types/index';
import Dialog, { fieldInput, fieldLabel, primaryButton, secondaryButton } from './Dialog';

interface CourtesyDialogProps {
  membershipId: number;
  plate: string;
  onClose: () => void;
  onSaved: (period: MembershipPeriod) => void;
}

export default function CourtesyDialog({ membershipId, plate, onClose, onSaved }: CourtesyDialogProps) {
  const [dias, setDias] = useState('7');
  const [motivo, setMotivo] = useState('');
  const validation = courtesyFormError(dias, motivo);

  const mutation = useMutation({
    mutationFn: async () => (await api.post<MembershipPeriod>(`/memberships/${membershipId}/courtesy`, { dias: Number(dias), motivo: motivo.trim() })).data,
    onSuccess: onSaved,
  });

  return (
    <Dialog titleId="courtesy-title" title="Extensión de cortesía" subtitle={`Placa ${plate}`} busy={mutation.isPending} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={e => {
          e.preventDefault();
          if (validation === '') mutation.mutate();
        }}
      >
        <div className="space-y-1.5">
          <label htmlFor="courtesy-days" className={fieldLabel}>Días (1 a 31)</label>
          <input id="courtesy-days" type="number" min={1} max={31} className={fieldInput} value={dias} onChange={e => setDias(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="courtesy-reason" className={fieldLabel}>Motivo (obligatorio)</label>
          <textarea id="courtesy-reason" rows={3} maxLength={200} className={fieldInput} value={motivo} onChange={e => setMotivo(e.target.value)} />
        </div>
        <p className="text-xs text-muted-foreground">
          La extensión es gratuita: empieza el día siguiente al fin actual si la membresía sigue vigente, o hoy si ya venció.
          No cuenta para el límite de un período pagado por adelantado.
        </p>
        {mutation.isError && <p role="alert" className="text-sm text-destructive">{membershipErrorMessage(mutation.error, 'No se pudo registrar la extensión. Intente de nuevo.')}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={mutation.isPending} className={secondaryButton}>Cancelar</button>
          <button type="submit" disabled={validation !== '' || mutation.isPending} className={primaryButton}>
            {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Gift className="w-4 h-4" />}
            Extender
          </button>
        </div>
      </form>
    </Dialog>
  );
}
