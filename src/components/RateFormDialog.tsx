import { useEffect, useMemo, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Loader2, Plus, Save, Trash2 } from 'lucide-react';
import api from '../lib/api';
import { formatCurrency } from '../lib/utils';
import { OTHER_INCOME_MIN_ICON, formatStay, periodUnit, rateErrorMessage, vehicleIcons } from '../lib/rates';
import type { RateCode, RateExample } from '../types/index';
import Dialog, { fieldInput, fieldLabel, primaryButton, secondaryButton } from './Dialog';

interface RateFormDialogProps {
  rate?: RateCode; // missing = create
  locationId: number;
  onClose: () => void;
  onSaved: () => void;
}

interface TierRow {
  hasta: string;
  precio: string;
}

type Kind = 'vehiculo' | 'otro';

function initialTiers(rate?: RateCode): TierRow[] {
  if (!rate) return [{ hasta: '1', precio: '' }, { hasta: '999', precio: '' }];
  return rate.tramos.map(t => ({ hasta: String(t.tiempo_maximo), precio: t.precio_unitario.toFixed(2) }));
}

export default function RateFormDialog({ rate, locationId, onClose, onSaved }: RateFormDialogProps) {
  const editing = rate !== undefined;
  const [codigo, setCodigo] = useState(rate ? String(rate.codigo_presup) : '');
  const [descripcion, setDescripcion] = useState(rate?.descripcion ?? '');
  const [kind, setKind] = useState<Kind>(rate?.tipo ?? 'vehiculo');
  const [icon, setIcon] = useState(rate?.iconfile != null ? String(rate.iconfile) : kind === 'otro' ? String(OTHER_INCOME_MIN_ICON) : '1');
  const [periodo, setPeriodo] = useState(rate?.periodo === 'D' ? 'D' : 'H');
  const [tolerancia, setTolerancia] = useState(String(rate?.tiempo_tolerancia ?? 0));
  const [referencia, setReferencia] = useState(rate?.referencia ?? '');
  const [tiers, setTiers] = useState<TierRow[]>(() => initialTiers(rate));
  const [examples, setExamples] = useState<RateExample[]>([]);
  const [previewError, setPreviewError] = useState('');

  // Each tier starts right after the previous one ends.
  const tramos = useMemo(() => {
    let desde = 1;
    return tiers.map(row => {
      const hasta = Number(row.hasta);
      const tier = { tiempo_minimo: desde, tiempo_maximo: hasta, precio_unitario: Number(row.precio) };
      desde = Number.isFinite(hasta) ? hasta + 1 : desde;
      return tier;
    });
  }, [tiers]);

  const tiersComplete = tiers.every(t => t.hasta.trim() !== '' && t.precio.trim() !== '');
  const iconfile = kind === 'vehiculo' ? (icon === '' ? null : Number(icon)) : Number(icon);

  const body = {
    codigo_presup: Number(codigo),
    descripcion,
    periodo,
    tiempo_tolerancia: Number(tolerancia),
    iconfile,
    referencia,
    tramos,
  };

  // The API computes the examples, so the web never re-implements the charging rules.
  useEffect(() => {
    if (!tiersComplete || tolerancia.trim() === '') {
      setExamples([]);
      setPreviewError('');
      return;
    }
    const handle = window.setTimeout(async () => {
      try {
        const { data } = await api.post<RateExample[]>('/admin/rates/preview', { periodo, tiempo_tolerancia: Number(tolerancia), tramos });
        setExamples(data);
        setPreviewError('');
      } catch (err) {
        setExamples([]);
        setPreviewError(rateErrorMessage(err, 'No se pudieron calcular los ejemplos.'));
      }
    }, 400);
    return () => window.clearTimeout(handle);
  }, [periodo, tolerancia, tramos, tiersComplete]);

  const kindValid = kind === 'vehiculo' ? iconfile === null || (iconfile >= 1 && iconfile < OTHER_INCOME_MIN_ICON) : Number.isInteger(iconfile) && (iconfile as number) >= OTHER_INCOME_MIN_ICON;
  const canSubmit = descripcion.trim() !== '' && tiersComplete && previewError === '' && kindValid && (editing || Number(codigo) > 0);

  const mutation = useMutation({
    mutationFn: async () => {
      if (editing) {
        await api.put(`/admin/rates/${rate.codigo_presup}`, body, { params: { ubicacion_id: locationId } });
      } else {
        await api.post('/admin/rates', body, { params: { ubicacion_id: locationId } });
      }
    },
    onSuccess: onSaved,
  });

  const updateTier = (index: number, patch: Partial<TierRow>) =>
    setTiers(rows => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  return (
    <Dialog
      titleId="rate-form-title"
      title={editing ? 'Editar tarifa' : 'Nueva tarifa'}
      subtitle={editing ? `Código ${rate.codigo_presup} · vigente desde ${rate.vigencia}` : undefined}
      busy={mutation.isPending}
      wide
      onClose={onClose}
    >
      <form
        className="space-y-5"
        onSubmit={e => {
          e.preventDefault();
          if (canSubmit) mutation.mutate();
        }}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="rate-code" className={fieldLabel}>Código presupuestario</label>
            <input id="rate-code" inputMode="numeric" className={fieldInput} value={codigo} disabled={editing} onChange={e => setCodigo(e.target.value.replace(/\D/g, ''))} />
            {editing && <p className="text-xs text-muted-foreground">El código no cambia: los tickets abiertos lo usan.</p>}
          </div>
          <div className="space-y-1.5">
            <label htmlFor="rate-description" className={fieldLabel}>Descripción</label>
            <input id="rate-description" maxLength={50} className={fieldInput} value={descripcion} onChange={e => setDescripcion(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="rate-kind" className={fieldLabel}>Tipo</label>
            <select
              id="rate-kind"
              className={fieldInput}
              value={kind}
              onChange={e => {
                const next = e.target.value as Kind;
                setKind(next);
                setIcon(next === 'otro' ? String(OTHER_INCOME_MIN_ICON) : '1');
              }}
            >
              <option value="vehiculo">Vehículo</option>
              <option value="otro">Otro ingreso</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="rate-icon" className={fieldLabel}>Ícono en la app</label>
            {kind === 'vehiculo' ? (
              <select id="rate-icon" className={fieldInput} value={icon} onChange={e => setIcon(e.target.value)}>
                {vehicleIcons.map(i => (
                  <option key={i.value} value={i.value}>{i.label}</option>
                ))}
                {icon !== '' && !vehicleIcons.some(i => String(i.value) === icon) && <option value={icon}>Ícono {icon}</option>}
                <option value="">Sin ícono</option>
              </select>
            ) : (
              <input id="rate-icon" type="number" min={OTHER_INCOME_MIN_ICON} className={fieldInput} value={icon} onChange={e => setIcon(e.target.value)} />
            )}
            {kind === 'otro' && <p className="text-xs text-muted-foreground">Los otros ingresos usan íconos desde el {OTHER_INCOME_MIN_ICON}.</p>}
          </div>
          <div className="space-y-1.5">
            <label htmlFor="rate-period" className={fieldLabel}>Periodo de cobro</label>
            <select id="rate-period" className={fieldInput} value={periodo} onChange={e => setPeriodo(e.target.value)}>
              <option value="H">Por hora (o fracción)</option>
              <option value="D">Por día (o fracción)</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="rate-tolerance" className={fieldLabel}>Tolerancia (minutos)</label>
            <input id="rate-tolerance" type="number" min={0} max={1440} className={fieldInput} value={tolerancia} onChange={e => setTolerancia(e.target.value)} />
            <p className="text-xs text-muted-foreground">Gratis hasta ese minuto; después se cobra todo el tiempo.</p>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="rate-reference" className={fieldLabel}>Referencia (opcional)</label>
          <input id="rate-reference" maxLength={200} className={fieldInput} value={referencia} onChange={e => setReferencia(e.target.value)} />
        </div>

        <div className="space-y-2">
          <p className={fieldLabel}>Tramos acumulativos</p>
          <div className="space-y-2">
            {tiers.map((row, i) => (
              <div key={i} className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2 items-end">
                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground">Desde</span>
                  <p className="px-3 py-2 text-sm bg-muted/50 rounded-xl">{tramos[i].tiempo_minimo} {periodUnit(periodo, tramos[i].tiempo_minimo)}</p>
                </div>
                <label className="space-y-1">
                  <span className="text-xs text-muted-foreground">Hasta</span>
                  <input aria-label={`Hasta del tramo ${i + 1}`} type="number" min={tramos[i].tiempo_minimo} className={fieldInput} value={row.hasta} onChange={e => updateTier(i, { hasta: e.target.value })} />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-muted-foreground">Precio por {periodUnit(periodo, 1)}</span>
                  <input aria-label={`Precio del tramo ${i + 1}`} type="number" min={0} step="0.01" className={fieldInput} value={row.precio} onChange={e => updateTier(i, { precio: e.target.value })} />
                </label>
                <button
                  type="button"
                  aria-label={`Quitar tramo ${i + 1}`}
                  onClick={() => setTiers(rows => rows.filter((_, j) => j !== i))}
                  disabled={tiers.length === 1}
                  className="p-2 mb-0.5 rounded-lg hover:bg-accent disabled:opacity-30"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setTiers(rows => [...rows, { hasta: '', precio: '' }])}
            disabled={tiers.length >= 50}
            className="text-sm font-bold text-primary inline-flex items-center gap-1 disabled:opacity-50"
          >
            <Plus className="w-4 h-4" /> Agregar tramo
          </button>
          <p className="text-xs text-muted-foreground">Lo que pase del último tramo se cobra al precio de ese tramo.</p>
        </div>

        <div className="space-y-2">
          <p className={fieldLabel}>Ejemplos de cobro</p>
          {previewError ? (
            <p className="text-sm text-destructive">{previewError}</p>
          ) : examples.length === 0 ? (
            <p className="text-sm text-muted-foreground">Completa los tramos para ver ejemplos.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {examples.map(ex => (
                <div key={ex.minutos} className="px-3 py-2 rounded-xl bg-muted/50">
                  <p className="text-xs text-muted-foreground">{formatStay(ex.minutos)}</p>
                  <p className="font-bold">{formatCurrency(ex.monto)}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          Guardar crea una versión nueva vigente desde hoy y deja la anterior inactiva; no se borra nada. Los dispositivos la reciben
          cuando sincronizan sus tarifas.
        </p>

        {mutation.isError && <p role="alert" className="text-sm text-destructive">{rateErrorMessage(mutation.error, 'No se pudo guardar la tarifa. Intente de nuevo.')}</p>}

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
