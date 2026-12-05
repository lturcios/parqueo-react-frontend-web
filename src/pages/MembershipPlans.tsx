import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Loader2, Pencil, Plus } from 'lucide-react';
import api from '../lib/api';
import { useCurrentUser } from '../lib/session';
import { cn, formatCurrency } from '../lib/utils';
import { canManageMemberships, planDuration } from '../lib/memberships';
import type { MembershipPlan } from '../types/index';
import PlanFormDialog from '../components/PlanFormDialog';

type DialogState = { kind: 'none' } | { kind: 'create' } | { kind: 'edit'; plan: MembershipPlan };

export default function MembershipPlans() {
  const queryClient = useQueryClient();
  const me = useCurrentUser();
  const canManage = canManageMemberships(me?.rol);
  const [dialog, setDialog] = useState<DialogState>({ kind: 'none' });
  const [notice, setNotice] = useState('');

  const { data: plans, isLoading, isError } = useQuery<MembershipPlan[]>({
    queryKey: ['membership-plans'],
    queryFn: async () => (await api.get('/membership-plans')).data,
  });

  const saved = (message: string) => {
    setDialog({ kind: 'none' });
    setNotice(message);
    queryClient.invalidateQueries({ queryKey: ['membership-plans'] });
  };

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight">Planes de membresía</h2>
          <p className="text-sm text-muted-foreground">Duración y precio de cada plan; valen para todos los parqueos de la institución.</p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={() => { setNotice(''); setDialog({ kind: 'create' }); }}
            className="px-4 py-2.5 rounded-xl bg-primary text-white text-sm font-bold inline-flex items-center gap-2 shadow-lg shadow-primary/20 hover:bg-primary/90"
          >
            <Plus className="w-4 h-4" /> Nuevo plan
          </button>
        )}
      </div>

      {notice && (
        <div role="status" className="p-3 rounded-xl bg-green-500/10 text-green-600 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {notice}
        </div>
      )}

      {isLoading ? (
        <div className="p-10 flex justify-center text-muted-foreground"><Loader2 className="w-6 h-6 animate-spin" /></div>
      ) : isError ? (
        <p className="text-sm text-destructive">No se pudieron cargar los planes.</p>
      ) : (plans?.length ?? 0) === 0 ? (
        <p className="text-sm text-muted-foreground">Todavía no hay planes de membresía.</p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {plans!.map(plan => (
            <article key={plan.id} className={cn('bg-card border border-border rounded-2xl p-5 shadow-sm space-y-4', !plan.vigente && 'opacity-70')}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-bold">{plan.descripcion}</h3>
                  <p className="text-xs text-muted-foreground">Código {plan.codigoPresupuestario}</p>
                </div>
                <span className={cn('px-2 py-1 rounded-lg text-xs font-bold whitespace-nowrap', plan.vigente ? 'bg-green-500/10 text-green-600' : 'bg-muted text-muted-foreground')}>
                  {plan.vigente ? 'Vigente' : 'No vigente'}
                </span>
              </div>
              <dl className="grid grid-cols-2 gap-2 text-sm">
                <div><dt className="text-xs text-muted-foreground">Duración</dt><dd className="font-medium">{planDuration(plan)}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Precio</dt><dd className="font-medium">{formatCurrency(plan.precio)}</dd></div>
              </dl>
              {canManage && (
                <div className="flex justify-end">
                  <button type="button" onClick={() => { setNotice(''); setDialog({ kind: 'edit', plan }); }} className="px-3 py-1.5 rounded-lg text-sm font-bold hover:bg-accent inline-flex items-center gap-1">
                    <Pencil className="w-4 h-4" /> Editar
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {canManage && dialog.kind !== 'none' && (
        <PlanFormDialog
          plan={dialog.kind === 'edit' ? dialog.plan : undefined}
          onClose={() => setDialog({ kind: 'none' })}
          onSaved={() => saved(dialog.kind === 'edit' ? 'Plan actualizado.' : 'Plan creado.')}
        />
      )}
    </div>
  );
}
