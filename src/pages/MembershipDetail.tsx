import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, Gift, Loader2, Repeat } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import api from '../lib/api';
import { useCurrentUser } from '../lib/session';
import { cn, formatCurrency } from '../lib/utils';
import { canManageMemberships, daysLeftLabel, formatDay, periodTypeLabels, statusLabels } from '../lib/memberships';
import type { MembershipDetail as Detail } from '../types/index';
import CourtesyDialog from '../components/CourtesyDialog';
import PlateChangeDialog from '../components/PlateChangeDialog';
import { statusStyles } from './Memberships';

type DialogState = 'none' | 'courtesy' | 'plate';

export default function MembershipDetail() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const me = useCurrentUser();
  const canManage = canManageMemberships(me?.rol);
  const [dialog, setDialog] = useState<DialogState>('none');
  const [notice, setNotice] = useState('');

  const { data, isLoading, isError } = useQuery<Detail>({
    queryKey: ['membership', id],
    queryFn: async () => (await api.get(`/memberships/${id}`)).data,
  });

  const refresh = (message: string) => {
    setDialog('none');
    setNotice(message);
    queryClient.invalidateQueries({ queryKey: ['membership', id] });
    queryClient.invalidateQueries({ queryKey: ['memberships'] });
  };

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <Link to="/memberships" className="inline-flex items-center gap-1 text-sm font-bold text-primary hover:underline">
        <ArrowLeft className="w-4 h-4" /> Membresías
      </Link>

      {isLoading ? (
        <div className="p-10 flex justify-center text-muted-foreground"><Loader2 className="w-6 h-6 animate-spin" /></div>
      ) : isError || !data ? (
        <p className="text-sm text-destructive">No se pudo cargar la membresía.</p>
      ) : (
        <>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold tracking-tight font-mono">{data.placa}</h2>
              <p className="text-sm text-muted-foreground">
                {data.planDescripcion || 'Sin plan'} · vence {formatDay(data.fin)} · {daysLeftLabel(data.diasRestantes, data.estado)}
              </p>
            </div>
            <span className={cn('self-start md:self-auto px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border', statusStyles[data.estado])}>{statusLabels[data.estado]}</span>
          </div>

          {notice && (
            <div role="status" className="p-3 rounded-xl bg-green-500/10 text-green-600 text-sm flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> {notice}
            </div>
          )}

          {canManage && (
            <div className="flex flex-wrap items-start gap-3">
              <button type="button" onClick={() => { setNotice(''); setDialog('courtesy'); }} className="px-4 py-2 rounded-xl border border-border text-sm font-bold hover:bg-accent inline-flex items-center gap-2">
                <Gift className="w-4 h-4" /> Extensión de cortesía
              </button>
              <div className="space-y-1">
                <button
                  type="button"
                  disabled={!data.cambioPlaca.disponible}
                  onClick={() => { setNotice(''); setDialog('plate'); }}
                  className="px-4 py-2 rounded-xl border border-border text-sm font-bold hover:bg-accent inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Repeat className="w-4 h-4" /> Cambiar placa
                </button>
                {!data.cambioPlaca.disponible && data.cambioPlaca.motivo && <p className="text-xs text-muted-foreground max-w-xs">{data.cambioPlaca.motivo}</p>}
              </div>
            </div>
          )}

          <section className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
            <h3 className="px-4 py-3 text-sm font-black uppercase tracking-widest text-muted-foreground border-b border-border">Períodos</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-[10px] uppercase tracking-widest text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2">Tipo</th>
                    <th className="px-4 py-2">Plan</th>
                    <th className="px-4 py-2">Inicio</th>
                    <th className="px-4 py-2">Fin</th>
                    <th className="px-4 py-2 text-right">Monto</th>
                    <th className="px-4 py-2">Detalle</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.periodos.map(p => (
                    <tr key={p.id}>
                      <td className="px-4 py-2 font-medium">{periodTypeLabels[p.tipo] ?? p.tipo}</td>
                      <td className="px-4 py-2">{p.planDescripcion || '—'}</td>
                      <td className="px-4 py-2">{formatDay(p.inicio)}</td>
                      <td className="px-4 py-2">{formatDay(p.fin)}</td>
                      <td className="px-4 py-2 text-right">{formatCurrency(p.monto)}</td>
                      <td className="px-4 py-2 text-xs text-muted-foreground">
                        {p.motivo && <p>Motivo: {p.motivo}</p>}
                        <p>{p.usuario}{p.ubicacion ? ` · ${p.ubicacion}` : ''}</p>
                        <p>{new Date(p.fechaHoraVenta).toLocaleString()}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
            <h3 className="px-4 py-3 text-sm font-black uppercase tracking-widest text-muted-foreground border-b border-border">Historial de placas</h3>
            {data.cambiosPlaca.length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground">Esta membresía no ha cambiado de placa.</p>
            ) : (
              <ul className="divide-y divide-border">
                {data.cambiosPlaca.map(c => (
                  <li key={`${c.periodoId}-${c.fechaHora}`} className="px-4 py-3 text-sm space-y-0.5">
                    <p className="font-mono font-bold">{c.placaAnterior} → {c.placaNueva}</p>
                    <p className="text-muted-foreground">{c.observaciones}</p>
                    <p className="text-xs text-muted-foreground">{c.usuario} · {new Date(c.fechaHora).toLocaleString()}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {canManage && dialog === 'courtesy' && (
            <CourtesyDialog
              membershipId={data.id}
              plate={data.placa}
              onClose={() => setDialog('none')}
              onSaved={period => refresh(`Extensión de cortesía registrada: ${formatDay(period.inicio)} al ${formatDay(period.fin)}.`)}
            />
          )}
          {canManage && dialog === 'plate' && data.cambioPlaca.disponible && (
            <PlateChangeDialog
              membershipId={data.id}
              plate={data.placa}
              template={data.cambioPlaca.plantillaObservaciones}
              onClose={() => setDialog('none')}
              onSaved={change => refresh(`Placa cambiada: ${change.placaAnterior} → ${change.placaNueva}.`)}
            />
          )}
        </>
      )}
    </div>
  );
}
