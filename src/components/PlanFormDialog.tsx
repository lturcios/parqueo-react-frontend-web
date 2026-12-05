import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Loader2, Save } from 'lucide-react';
import api from '../lib/api';
import { membershipErrorMessage, planFormError, type PlanFormValues } from '../lib/memberships';
import type { MembershipPlan, MembershipUnit } from '../types/index';
import Dialog, { fieldInput, fieldLabel, primaryButton, secondaryButton } from './Dialog';

interface PlanFormDialogProps {
  plan?: MembershipPlan; // missing = create
  onClose: () => void;
  onSaved: () => void;
}

export default function PlanFormDialog({ plan, onClose, onSaved }: PlanFormDialogProps) {
  const editing = plan !== undefined;
  const [values, setValues] = useState<PlanFormValues>({
    codigo: plan ? String(plan.codigoPresupuestario) : '',
    descripcion: plan?.descripcion ?? '',
    duracion: plan ? String(plan.duracion) : '1',
    unidad: plan?.unidad ?? 'M',
    precio: plan ? plan.precio.toFixed(2) : '',
  });
  const [vigente, setVigente] = useState(plan?.vigente ?? true);
  const patch = (next: Partial<PlanFormValues>) => setValues(v => ({ ...v, ...next }));

  const validation = planFormError(values, editing);

  const mutation = useMutation({
    mutationFn: async () => {
      const body = {
        codigoPresupuestario: editing ? plan.codigoPresupuestario : Number(values.codigo),
        descripcion: values.descripcion.trim(),
        duracion: Number(values.duracion),
        unidad: values.unidad,
        precio: Number(values.precio),
        vigente,
      };
      if (editing) {
        await api.put(`/membership-plans/${plan.id}`, body);
      } else {
        await api.post('/membership-plans', body);
      }
    },
    onSuccess: onSaved,
  });

  return (
    <Dialog
      titleId="plan-form-title"
      title={editing ? 'Editar plan' : 'Nuevo plan de membresía'}
      subtitle={editing ? `Código ${plan.codigoPresupuestario}` : undefined}
      busy={mutation.isPending}
      onClose={onClose}
    >
      <form
        className="space-y-4"
        onSubmit={e => {
          e.preventDefault();
          if (validation === '') mutation.mutate();
        }}
      >
        <div className="space-y-1.5">
          <label htmlFor="plan-code" className={fieldLabel}>Código presupuestario</label>
          <input id="plan-code" inputMode="numeric" className={fieldInput} value={values.codigo} disabled={editing} onChange={e => patch({ codigo: e.target.value.replace(/\D/g, '') })} />
          <p className="text-xs text-muted-foreground">
            {editing
              ? 'El código no cambia: los períodos y movimientos existentes lo usan.'
              : 'No puede coincidir con el código de una tarifa ni de otro plan.'}
          </p>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="plan-description" className={fieldLabel}>Descripción</label>
          <input id="plan-description" maxLength={50} className={fieldInput} value={values.descripcion} onChange={e => patch({ descripcion: e.target.value })} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="plan-duration" className={fieldLabel}>Duración</label>
            <input id="plan-duration" type="number" min={1} max={366} className={fieldInput} value={values.duracion} onChange={e => patch({ duracion: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="plan-unit" className={fieldLabel}>Unidad</label>
            <select id="plan-unit" className={fieldInput} value={values.unidad} onChange={e => patch({ unidad: e.target.value as MembershipUnit })}>
              <option value="M">Meses</option>
              <option value="D">Días</option>
            </select>
          </div>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="plan-price" className={fieldLabel}>Precio (USD)</label>
          <input id="plan-price" type="number" min={0} step="0.01" className={fieldInput} value={values.precio} onChange={e => patch({ precio: e.target.value })} />
        </div>
        <label className="flex items-center gap-2 text-sm font-medium cursor-pointer select-none">
          <input type="checkbox" className="w-4 h-4 accent-primary" checked={vigente} onChange={e => setVigente(e.target.checked)} />
          Vigente (disponible para nuevas ventas)
        </label>
        {editing && !vigente && (
          <p className="text-xs text-muted-foreground">Un plan no vigente no se ofrece en ventas nuevas; los períodos y movimientos existentes lo conservan.</p>
        )}

        {validation !== '' && (values.descripcion !== '' || values.codigo !== '') && <p className="text-sm text-muted-foreground">{validation}</p>}
        {mutation.isError && <p role="alert" className="text-sm text-destructive">{membershipErrorMessage(mutation.error, 'No se pudo guardar el plan. Intente de nuevo.')}</p>}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={mutation.isPending} className={secondaryButton}>Cancelar</button>
          <button type="submit" disabled={validation !== '' || mutation.isPending} className={primaryButton}>
            {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Guardar
          </button>
        </div>
      </form>
    </Dialog>
  );
}
