import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Car, Loader2, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../lib/api';
import { cn } from '../lib/utils';
import { daysLeftLabel, formatDay, membershipFilters, membershipListParams, statusLabels, type MembershipFilter } from '../lib/memberships';
import type { MembershipStatus, MembershipSummary } from '../types/index';
import { fieldInput, fieldLabel } from '../components/Dialog';

export const statusStyles: Record<MembershipStatus, string> = {
  vigente: 'bg-green-500/10 text-green-600 border-green-500/20',
  por_vencer: 'bg-orange-500/10 text-orange-600 border-orange-500/20',
  vencida: 'bg-destructive/10 text-destructive border-destructive/20',
};

export default function Memberships() {
  const [estado, setEstado] = useState<MembershipFilter>('');
  const [placaInput, setPlacaInput] = useState('');
  const [placa, setPlaca] = useState('');

  // The plate search waits for a pause in typing so it does not query on every key.
  useEffect(() => {
    const handle = window.setTimeout(() => setPlaca(placaInput), 350);
    return () => window.clearTimeout(handle);
  }, [placaInput]);

  const { data, isLoading, isFetching, isError } = useQuery<MembershipSummary[]>({
    queryKey: ['memberships', estado, placa],
    queryFn: async () => (await api.get('/memberships', { params: membershipListParams(estado, placa) })).data,
  });

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <div>
        <h2 className="text-2xl md:text-3xl font-bold tracking-tight">Membresías</h2>
        <p className="text-sm text-muted-foreground">Placas con membresía, su fin y su plan. Abre una para ver períodos y cambios de placa.</p>
      </div>

      <div className="bg-card border border-border rounded-2xl p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="membership-status" className={fieldLabel}>Estado</label>
          <select id="membership-status" className={fieldInput} value={estado} onChange={e => setEstado(e.target.value as MembershipFilter)}>
            {membershipFilters.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="membership-plate" className={fieldLabel}>Placa</label>
          <div className="relative">
            {isFetching ? <Loader2 className="absolute left-3 top-2.5 w-4 h-4 text-primary animate-spin" /> : <Search className="absolute left-3 top-2.5 w-4 h-4 text-primary" />}
            <input id="membership-plate" className={cn(fieldInput, 'pl-10 font-mono uppercase')} placeholder="Buscar placa" value={placaInput} onChange={e => setPlacaInput(e.target.value)} />
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="p-10 flex justify-center text-muted-foreground"><Loader2 className="w-6 h-6 animate-spin" /></div>
      ) : isError ? (
        <p className="text-sm text-destructive">No se pudieron cargar las membresías.</p>
      ) : (data?.length ?? 0) === 0 ? (
        <p className="text-sm text-muted-foreground">No hay membresías para este filtro.</p>
      ) : (
        <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/30 border-b border-border">
                <tr>
                  <th className="px-4 py-3 font-bold uppercase tracking-tighter text-muted-foreground">Placa</th>
                  <th className="px-4 py-3 font-bold uppercase tracking-tighter text-muted-foreground">Plan actual</th>
                  <th className="px-4 py-3 font-bold uppercase tracking-tighter text-muted-foreground">Vence</th>
                  <th className="px-4 py-3 font-bold uppercase tracking-tighter text-muted-foreground">Días restantes</th>
                  <th className="px-4 py-3 font-bold uppercase tracking-tighter text-muted-foreground text-center">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data!.map(m => (
                  <tr key={m.id} className="hover:bg-accent/20 transition-colors">
                    <td className="px-4 py-3">
                      <Link to={`/memberships/${m.id}`} className="inline-flex items-center gap-2 font-mono font-black text-base text-primary hover:underline">
                        <Car className="w-4 h-4" /> {m.placa}
                      </Link>
                    </td>
                    <td className="px-4 py-3">{m.planDescripcion || '—'}</td>
                    <td className="px-4 py-3">{formatDay(m.fin)}</td>
                    <td className="px-4 py-3">{daysLeftLabel(m.diasRestantes, m.estado)}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={cn('px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border', statusStyles[m.estado])}>{statusLabels[m.estado]}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
