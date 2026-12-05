import type { RateTier } from '../types/index';

// Vehicle icons stored in parktarifas.iconfile (column comment); "otros ingresos" use 11 and up.
export const vehicleIcons: { value: number; label: string }[] = [
  { value: 1, label: 'Transporte liviano' },
  { value: 2, label: 'Sedán' },
  { value: 3, label: 'Pickup' },
  { value: 4, label: 'Motocicleta' },
  { value: 5, label: 'Camión' },
  { value: 6, label: 'Empleado' },
];

export const OTHER_INCOME_MIN_ICON = 11;

export function iconLabel(icon: number | null): string {
  if (icon == null) return 'Sin ícono';
  return vehicleIcons.find(i => i.value === icon)?.label ?? `Ícono ${icon}`;
}

export function periodUnit(periodo: string, count: number): string {
  if (periodo === 'D') return count === 1 ? 'día' : 'días';
  return count === 1 ? 'hora' : 'horas';
}

export function periodLabel(periodo: string): string {
  return periodo === 'D' ? 'Por día' : 'Por hora';
}

/** "1 h 30 min", "2 días 3 h", "45 min". */
export function formatStay(minutes: number): string {
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  const parts: string[] = [];
  if (days) parts.push(`${days} ${days === 1 ? 'día' : 'días'}`);
  if (hours) parts.push(`${hours} h`);
  if (mins) parts.push(`${mins} min`);
  return parts.join(' ') || '0 min';
}

export function tierRange(tier: RateTier, periodo: string): string {
  const unit = periodUnit(periodo, tier.tiempo_maximo);
  return tier.tiempo_minimo === tier.tiempo_maximo
    ? `${tier.tiempo_minimo} ${unit}`
    : `${tier.tiempo_minimo}–${tier.tiempo_maximo} ${unit}`;
}

// Maps the API's rate errors (English) to messages for the panel.
const messages: Array<[RegExp, string]> = [
  [/^rate not found$/, 'La tarifa ya no está vigente. Actualiza la lista.'],
  [/^this rate code is already current/, 'Ese código ya tiene una tarifa vigente en esta ubicación.'],
  [/^vehicles still inside use this rate$/, 'Hay vehículos adentro con esta tarifa; podrás desactivarla cuando salgan.'],
  [/^someone else is changing this rate/, 'Otra persona está cambiando esta tarifa; intenta de nuevo.'],
  [/^the location does not belong/, 'La ubicación no pertenece a tu institución.'],
  [/^codigo_presup must be/, 'El código presupuestario debe ser un número positivo.'],
  [/^description is required$/, 'La descripción es obligatoria.'],
  [/^description must have/, 'La descripción admite hasta 50 caracteres.'],
  [/^reference must have/, 'La referencia admite hasta 200 caracteres.'],
  [/^iconfile must be/, 'El ícono debe quedar vacío o ser un número positivo.'],
  [/^periodo must be/, 'Selecciona un periodo: por hora o por día.'],
  [/^tolerance must be/, 'La tolerancia debe estar entre 0 y 1440 minutos.'],
  [/^at least one tier/, 'Agrega al menos un tramo.'],
  [/^at most 50 tiers/, 'Se permiten hasta 50 tramos.'],
  [/^the first tier must start at 1$/, 'El primer tramo debe empezar en 1.'],
  [/^tier (\d+) must start at (\d+)/, 'El tramo $1 debe empezar en $2 (sin huecos ni solapes).'],
  [/^tier (\d+) must end between (\d+) and (\d+)/, 'El tramo $1 debe terminar entre $2 y $3.'],
  [/^tier (\d+) price must be between/, 'El precio del tramo $1 no es válido.'],
  [/^tier (\d+) price must have at most 2 decimals$/, 'El precio del tramo $1 admite hasta 2 decimales.'],
  [/^Forbidden$/, 'Solo un administrador puede hacer esto.'],
];

export function rateErrorMessage(err: any, fallback: string): string {
  const message: string | undefined = err?.response?.data?.error;
  if (!message) return fallback;
  for (const [pattern, text] of messages) {
    const match = message.match(pattern);
    if (match) return text.replace(/\$(\d)/g, (_, group) => match[Number(group)] ?? '');
  }
  return fallback;
}
