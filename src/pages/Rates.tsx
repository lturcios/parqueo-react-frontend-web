import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ban, CheckCircle2, Loader2, Pencil, Plus } from 'lucide-react';
import api from '../lib/api';
import { useCurrentUser } from '../lib/session';
import { formatCurrency, cn } from '../lib/utils';
import { iconLabel, periodLabel, rateErrorMessage, tierRange } from '../lib/rates';
import type { LocationOption, RateCode } from '../types/index';
import RateFormDialog from '../components/RateFormDialog';
import Dialog, { primaryButton, secondaryButton } from '../components/Dialog';

type DialogState = { kind: 'none' } | { kind: 'create' } | { kind: 'edit'; rate: RateCode } | { kind: 'deactivate'; rate: RateCode };
type KindFilter = 'todas' | 'vehiculo' | 'otro';

export default function Rates() {
  const queryClient = useQueryClient();
  const me = useCurrentUser();
  const [locationId, setLocationId] = useState<number | ''>('');
  const [filter, setFilter] = useState<KindFilter>('todas');
  const [dialog, setDialog] = useState<DialogState>({ kind: 'none' });
  const [notice, setNotice] = useState('');

  const { data: locations } = useQuery<LocationOption[]>({
    queryKey: ['locations'],
    queryFn: async () => (await api.get('/locations')).data,
  });

  // Start on the admin's own location.
  useEffect(() => {
    if (locationId === '' && locations?.length) {
      setLocationId(locations.find(l => l.id === me?.ubicacion_id)?.id ?? locations[0].id);
    }
  }, [locations, me?.ubicacion_id, locationId]);

  const { data: codes, isLoading, isError } = useQuery<RateCode[]>({
    queryKey: ['admin-rates', locationId],
    queryFn: async () => (await api.get('/admin/rates', { params: { ubicacion_id: locationId } })).data,
    enabled: locationId !== '',
  });

  const visible = useMemo(
    () => (codes ?? []).filter(c => filter === 'todas' || c.tipo === filter).sort((a, b) => a.descripcion.localeCompare(b.descripcion)),
    [codes, filter],
  );

  const close = () => setDialog({ kind: 'none' });
  const refresh = (message: string) => {
    close();
    setNotice(message);
    queryClient.invalidateQueries({ queryKey: ['admin-rates'] });
    queryClient.invalidateQueries({ queryKey: ['rates'] });
    queryClient.invalidateQueries({ queryKey: ['rates-other'] });
  };

  const deactivate = useMutation({
    mutationFn: async (rate: RateCode) => {
      await api.post(`/admin/rates/${rate.codigo_presup}/deactivate`, null, { params: { ubicacion_id: locationId } });
    },
    onSuccess: (_, rate) => refresh(`Tarifa ${rate.descripcion} desactivada.`),
  });

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight">Tarifas</h2>
          <p className="text-sm text-muted-foreground">Tarifas vigentes por ubicación, con sus tramos acumulativos.</p>
        </div>
        <button
          type="button"
          onClick={() => { setNotice(''); setDialog({ kind: 'create' }); }}
          disabled={locationId === ''}
          className="px-4 py-2.5 rounded-xl bg-primary text-white text-sm font-bold inline-flex items-center gap-2 shadow-lg shadow-primary/20 hover:bg-primary/90 disabled:opacity-50"
        >
          <Plus className="w-4 h-4" /> Nueva tarifa
        </button>
      </div>

      {notice && (
        <div role="status" className="p-3 rounded-xl bg-green-500/10 text-green-600 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {notice}
        </div>
      )}

      <div className="bg-card border border-border rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row gap-4">
        <label className="space-y-1.5 flex-1">
          <span className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Ubicación</span>
          <select
            className="w-full px-3 py-2 bg-background border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary outline-none"
            value={locationId}
            onChange={e => { setNotice(''); setLocationId(Number(e.target.value)); }}
          >
            {(locations ?? []).map(l => (
              <option key={l.id} value={l.id}>{l.descripcion}</option>
            ))}
          </select>
        </label>
        <label className="space-y-1.5 flex-1">
          <span className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Tipo</span>
          <select
            className="w-full px-3 py-2 bg-background border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary outline-none"
            value={filter}
            onChange={e => setFilter(e.target.value as KindFilter)}
          >
            <option value="todas">Todas</option>
            <option value="vehiculo">Vehículos</option>
            <option value="otro">Otros ingresos</option>
          </select>
        </label>
      </div>

      {isLoading || locationId === '' ? (
        <div className="p-10 flex justify-center text-muted-foreground"><Loader2 className="w-6 h-6 animate-spin" /></div>
      ) : isError ? (
        <p className="text-sm text-destructive">No se pudieron cargar las tarifas.</p>
      ) : visible.length === 0 ? (
        <p className="text-sm text-muted-foreground">No hay tarifas vigentes para este filtro.</p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {visible.map(rate => (
            <article key={rate.codigo_presup} className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-bold">{rate.descripcion || `Código ${rate.codigo_presup}`}</h3>
                  <p className="text-xs text-muted-foreground">Código {rate.codigo_presup} · vigente desde {rate.vigencia}</p>
                </div>
                <span className={cn('px-2 py-1 rounded-lg text-xs font-bold whitespace-nowrap', rate.tipo === 'otro' ? 'bg-amber-500/10 text-amber-600' : 'bg-primary/10 text-primary')}>
                  {rate.tipo === 'otro' ? 'Otro ingreso' : 'Vehículo'}
                </span>
              </div>
              <dl className="grid grid-cols-3 gap-2 text-sm">
                <div><dt className="text-xs text-muted-foreground">Periodo</dt><dd className="font-medium">{periodLabel(rate.periodo)}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Tolerancia</dt><dd className="font-medium">{rate.tiempo_tolerancia} min</dd></div>
                <div><dt className="text-xs text-muted-foreground">Ícono</dt><dd className="font-medium">{rate.tipo === 'otro' ? rate.iconfile : iconLabel(rate.iconfile)}</dd></div>
              </dl>
              <table className="w-full text-sm">
                <thead className="text-[10px] uppercase tracking-widest text-muted-foreground">
                  <tr><th className="text-left py-1">Tramo</th><th className="text-right py-1">Precio</th></tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rate.tramos.map(t => (
                    <tr key={t.tiempo_minimo}>
                      <td className="py-1.5">{tierRange(t, rate.periodo)}</td>
                      <td className="py-1.5 text-right font-medium">{formatCurrency(t.precio_unitario)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {rate.referencia && <p className="text-xs text-muted-foreground">Referencia: {rate.referencia}</p>}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => { setNotice(''); deactivate.reset(); setDialog({ kind: 'deactivate', rate }); }} className="px-3 py-1.5 rounded-lg text-sm font-bold text-destructive hover:bg-destructive/10 inline-flex items-center gap-1">
                  <Ban className="w-4 h-4" /> Desactivar
                </button>
                <button type="button" onClick={() => { setNotice(''); setDialog({ kind: 'edit', rate }); }} className="px-3 py-1.5 rounded-lg text-sm font-bold hover:bg-accent inline-flex items-center gap-1">
                  <Pencil className="w-4 h-4" /> Editar
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {(dialog.kind === 'create' || dialog.kind === 'edit') && locationId !== '' && (
        <RateFormDialog
          rate={dialog.kind === 'edit' ? dialog.rate : undefined}
          locationId={locationId}
          onClose={close}
          onSaved={() => refresh(dialog.kind === 'edit' ? 'Nueva versión de la tarifa guardada.' : 'Tarifa creada.')}
        />
      )}
      {dialog.kind === 'deactivate' && (
        <Dialog titleId="deactivate-rate-title" title="Desactivar tarifa" subtitle={`${dialog.rate.descripcion} · código ${dialog.rate.codigo_presup}`} busy={deactivate.isPending} onClose={close}>
          <p className="text-sm">
            La tarifa deja de estar vigente y los dispositivos dejan de ofrecerla cuando sincronizan. No se borra nada y no se puede
            desactivar mientras haya vehículos adentro con ella.
          </p>
          {deactivate.isError && <p role="alert" className="text-sm text-destructive">{rateErrorMessage(deactivate.error, 'No se pudo desactivar la tarifa.')}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={close} disabled={deactivate.isPending} className={secondaryButton}>Cancelar</button>
            <button type="button" onClick={() => deactivate.mutate(dialog.rate)} disabled={deactivate.isPending} className={cn(primaryButton, 'bg-destructive hover:bg-destructive/90')}>
              {deactivate.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Ban className="w-4 h-4" />}
              Desactivar
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
