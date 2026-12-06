import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Loader2, Repeat } from 'lucide-react';
import api from '../lib/api';
import { fillPlateTemplate, membershipErrorMessage, normalizePlate, plateChangeFormError, syncObservations } from '../lib/memberships';
import type { PlateChange } from '../types/index';
import Dialog, { fieldInput, fieldLabel, primaryButton, secondaryButton } from './Dialog';

interface PlateChangeDialogProps {
  membershipId: number;
  plate: string;
  template: string; // observations template from the API, with {nueva}
  onClose: () => void;
  onSaved: (change: PlateChange) => void;
}

export default function PlateChangeDialog({ membershipId, plate, template, onClose, onSaved }: PlateChangeDialogProps) {
  const [newPlate, setNewPlate] = useState('');
  const [observaciones, setObservaciones] = useState(() => fillPlateTemplate(template, ''));
  const validation = plateChangeFormError(plate, newPlate, observaciones);

  const changePlate = (value: string) => {
    // The observations follow the new plate until the user edits them by hand.
    setObservaciones(current => syncObservations(template, newPlate, value, current));
    setNewPlate(value);
  };

  const mutation = useMutation({
    mutationFn: async () =>
      (await api.post<PlateChange>(`/memberships/${membershipId}/plate-change`, { placaNueva: normalizePlate(newPlate), observaciones: observaciones.trim() })).data,
    onSuccess: onSaved,
  });

  return (
    <Dialog titleId="plate-change-title" title="Cambio de placa" subtitle={`Placa actual ${plate}`} busy={mutation.isPending} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={e => {
          e.preventDefault();
          if (validation === '') mutation.mutate();
        }}
      >
        <div className="space-y-1.5">
          <label htmlFor="new-plate" className={fieldLabel}>Placa nueva</label>
          <input id="new-plate" maxLength={14} autoCapitalize="characters" className={cn_mono} value={newPlate} onChange={e => changePlate(e.target.value)} />
          {newPlate !== '' && <p className="text-xs text-muted-foreground">Se guardará como {normalizePlate(newPlate) || '—'}.</p>}
        </div>
        <div className="space-y-1.5">
          <label htmlFor="plate-observations" className={fieldLabel}>Observaciones</label>
          <textarea id="plate-observations" rows={3} maxLength={200} className={fieldInput} value={observaciones} onChange={e => setObservaciones(e.target.value)} />
        </div>
        <p className="text-xs text-muted-foreground">Se permite un cambio por período pagado. La membresía no es transferible a otra persona ni reembolsable.</p>
        {validation !== '' && newPlate !== '' && <p className="text-sm text-muted-foreground">{validation}</p>}
        {mutation.isError && <p role="alert" className="text-sm text-destructive">{membershipErrorMessage(mutation.error, 'No se pudo cambiar la placa. Intente de nuevo.')}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={mutation.isPending} className={secondaryButton}>Cancelar</button>
          <button type="submit" disabled={validation !== '' || mutation.isPending} className={primaryButton}>
            {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Repeat className="w-4 h-4" />}
            Cambiar placa
          </button>
        </div>
      </form>
    </Dialog>
  );
}

const cn_mono = `${fieldInput} font-mono uppercase`;
