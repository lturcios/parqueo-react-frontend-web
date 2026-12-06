import type { MembershipMovement, MembershipPeriod, MembershipPlan, MembershipStatus, MembershipUnit, Role } from '../types/index';

// Estado filter of GET /memberships; '' sends nothing and the API lists vigente + por_vencer.
export type MembershipFilter = '' | MembershipStatus | 'todas';

export const membershipFilters: { value: MembershipFilter; label: string }[] = [
  { value: '', label: 'Vigentes y por vencer' },
  { value: 'vigente', label: 'Vigentes' },
  { value: 'por_vencer', label: 'Por vencer' },
  { value: 'vencida', label: 'Vencidas' },
  { value: 'todas', label: 'Todas' },
];

export const statusLabels: Record<MembershipStatus, string> = {
  vigente: 'Vigente',
  por_vencer: 'Por vencer',
  vencida: 'Vencida',
};

export const periodTypeLabels: Record<MembershipPeriod['tipo'], string> = {
  compra: 'Compra',
  extension: 'Extensión pagada',
  cortesia: 'Cortesía',
};

// Movements list filter (membresia=visitas|ventas); '' sends nothing.
export type MembershipMovementFilter = '' | 'visitas' | 'ventas';

export const membershipMovementFilters: { value: MembershipMovementFilter; label: string }[] = [
  { value: '', label: 'Todos' },
  { value: 'visitas', label: 'Visitas de membresía' },
  { value: 'ventas', label: 'Ventas de membresía' },
];

export const membershipMovementLabels: Record<Exclude<MembershipMovement, ''>, string> = {
  visita: 'Visita de membresía',
  venta: 'Venta de membresía',
};

/** Query params for GET /memberships; empty values are not sent. */
export function membershipListParams(estado: MembershipFilter, placa: string): Record<string, string> {
  const params: Record<string, string> = {};
  if (estado) params.estado = estado;
  const search = normalizePlate(placa);
  if (search) params.placa = search;
  return params;
}

/** Same normalization as the app and the API: uppercase letters and digits only. */
export function normalizePlate(plate: string): string {
  return plate.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** Fills the `{nueva}` placeholder of the API's observations template with the plate being typed. */
export function fillPlateTemplate(template: string, newPlate: string): string {
  return template.split('{nueva}').join(normalizePlate(newPlate));
}

/**
 * Keeps the observations in step with the new plate while the user has not edited them:
 * returns the new text, or the current one when it was edited by hand.
 */
export function syncObservations(template: string, previousPlate: string, nextPlate: string, current: string): string {
  return current === fillPlateTemplate(template, previousPlate) ? fillPlateTemplate(template, nextPlate) : current;
}

export function planDuration(plan: Pick<MembershipPlan, 'duracion' | 'unidad'>): string {
  return durationLabel(plan.duracion, plan.unidad);
}

export function durationLabel(count: number, unit: MembershipUnit): string {
  if (unit === 'M') return `${count} ${count === 1 ? 'mes' : 'meses'}`;
  return `${count} ${count === 1 ? 'día' : 'días'}`;
}

export function daysLeftLabel(days: number, status: MembershipStatus): string {
  if (status === 'vencida') return 'Vencida';
  if (days === 0) return 'Termina hoy';
  return `${days} ${days === 1 ? 'día' : 'días'}`;
}

/** yyyy-MM-dd (a local day) as dd/MM/yyyy, without going through Date so no time zone shifts it. */
export function formatDay(day: string): string {
  const [y, m, d] = day.split('-');
  return y && m && d ? `${d}/${m}/${y}` : day;
}

// Navigation and actions: the API enforces the same roles on every request.
export function canViewMemberships(role?: Role): boolean {
  return role === 'admin' || role === 'supervisor';
}

export function canManageMemberships(role?: Role): boolean {
  return role === 'admin';
}

// Maps the API's membership errors (English) to messages for the panel.
const messages: Array<[RegExp, string]> = [
  [/^this budget code belongs to a membership plan/, 'Ese código pertenece a un plan de membresía; no puede usarse como tarifa.'],
  [/^this budget code is already used by a rate/, 'Ese código ya lo usa una tarifa de tu institución.'],
  [/^this budget code is already used by another membership plan/, 'Ese código ya lo usa otro plan de membresía.'],
  [/^someone else is changing this membership/, 'Otra persona está cambiando esta membresía; intenta de nuevo.'],
  [/^the plate can only change while a paid period/, 'La placa solo puede cambiar mientras haya un período pagado vigente.'],
  [/^the plate was already changed during the current paid period/, 'La placa ya cambió durante el período pagado actual (un cambio por período pagado).'],
  [/^this plate already has a membership/, 'Esa placa ya tiene una membresía.'],
  [/^membership (plan )?not found$/, 'No se encontró el registro. Actualiza la lista.'],
  [/^codigoPresupuestario must be/, 'El código presupuestario debe ser un número positivo.'],
  [/^the budget code of a plan cannot change/, 'El código del plan no puede cambiar; crea un plan nuevo.'],
  [/^dias must be/, 'Los días deben estar entre 1 y 31.'],
  [/^motivo is required/, 'El motivo es obligatorio.'],
  [/^motivo must have/, 'El motivo admite hasta 200 caracteres.'],
  [/^placaNueva must have/, 'La placa nueva debe tener entre 3 y 10 letras o números.'],
  [/^observaciones is required/, 'Las observaciones son obligatorias.'],
  [/^observaciones must have/, 'Las observaciones admiten hasta 200 caracteres.'],
  [/^descripcion is required/, 'La descripción es obligatoria.'],
  [/^descripcion must have/, 'La descripción admite hasta 50 caracteres.'],
  [/^duracion must be/, 'La duración debe estar entre 1 y 366.'],
  [/^precio must be/, 'El precio debe estar entre 0 y 100000.'],
  [/^precio must have/, 'El precio admite hasta 2 decimales.'],
  [/^Forbidden$/, 'Solo un administrador puede hacer esto.'],
];

export function membershipErrorMessage(err: any, fallback: string): string {
  const message: string | undefined = err?.response?.data?.error;
  if (!message) return fallback;
  for (const [pattern, text] of messages) {
    if (pattern.test(message)) return text;
  }
  return fallback;
}

/** Plan form -> API body; precio keeps at most 2 decimals as the API requires. */
export interface PlanFormValues {
  codigo: string;
  descripcion: string;
  duracion: string;
  unidad: MembershipUnit;
  precio: string;
}

export function planFormError(v: PlanFormValues, editing: boolean): string {
  if (!editing && !(Number(v.codigo) > 0)) return 'El código presupuestario debe ser un número positivo.';
  const description = v.descripcion.trim();
  if (description === '') return 'La descripción es obligatoria.';
  if (description.length > 50) return 'La descripción admite hasta 50 caracteres.';
  const duration = Number(v.duracion);
  if (!Number.isInteger(duration) || duration < 1 || duration > 366) return 'La duración debe estar entre 1 y 366.';
  const price = Number(v.precio);
  if (v.precio.trim() === '' || !Number.isFinite(price) || price < 0 || price > 100000) return 'El precio debe estar entre 0 y 100000.';
  if (Math.round(price * 100) / 100 !== price) return 'El precio admite hasta 2 decimales.';
  return '';
}

export function courtesyFormError(dias: string, motivo: string): string {
  const days = Number(dias);
  if (!Number.isInteger(days) || days < 1 || days > 31) return 'Los días deben estar entre 1 y 31.';
  const reason = motivo.trim();
  if (reason === '') return 'El motivo es obligatorio.';
  if (reason.length > 200) return 'El motivo admite hasta 200 caracteres.';
  return '';
}

export function plateChangeFormError(currentPlate: string, newPlate: string, observaciones: string): string {
  const plate = normalizePlate(newPlate);
  if (plate.length < 3 || plate.length > 10) return 'La placa nueva debe tener entre 3 y 10 letras o números.';
  if (plate === currentPlate) return 'La placa nueva es igual a la actual.';
  const text = observaciones.trim();
  if (text === '') return 'Las observaciones son obligatorias.';
  if (text.length > 200) return 'Las observaciones admiten hasta 200 caracteres.';
  return '';
}
