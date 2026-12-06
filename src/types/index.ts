export type Role = 'admin' | 'supervisor' | 'operador';

export interface User {
  email: string;
  nombre: string;
  institucion_id: number;
  ubicacion_id: number;
  rol?: Role; // missing in sessions started before roles existed
}

export interface ManagedUser {
  email: string;
  nombre: string;
  rol: Role;
  activo: boolean;
  ubicacion_id: number;
  ubicacion: string;
  last_time?: string | null;
}

export interface LocationOption {
  id: number;
  descripcion: string;
}

export interface Location {
  id: number;
  descripcion: string;
  observacion?: string;
}

export interface Rate {
  id: number;
  codigo_presup: number;
  descripcion: string;
  precio_unitario: number;
  tiempo_minimo: number;
  tiempo_maximo: number;
  tiempo_tolerancia: number;
  icon_file?: number | null;
}

export interface RateTier {
  tiempo_minimo: number;
  tiempo_maximo: number;
  precio_unitario: number;
}

export interface RateCode {
  codigo_presup: number;
  descripcion: string;
  periodo: 'H' | 'D' | string;
  tiempo_tolerancia: number;
  iconfile: number | null;
  tipo: 'vehiculo' | 'otro';
  referencia: string;
  vigencia: string;
  tramos: RateTier[];
}

export interface RateExample {
  minutos: number;
  monto: number;
}

export type MembershipMovement = '' | 'visita' | 'venta';

export interface Movement {
  pago_id: string;
  fecha_hora_entra: string;
  fecha_hora_sale?: string | null;
  fecha_hora_pago?: string | null;
  fecha_hora_anula?: string | null;
  placa: string;
  codigo_presup: number;
  monto_total: number;
  serie_entrada: string;
  serie_salida?: string | null;
  tiempo_minutos?: number | null;
  usuario_entrada: string;
  usuario_salida?: string | null;
  ubicacion_id: number;
  tarifa_descripcion?: string;
  membresia?: MembershipMovement; // '' for ordinary tickets
}

export interface DashboardStats {
  total: number;
  activos: number;
  ingresos: number;
  ingresos_parqueo?: number;
  ingresos_membresias?: number;
  visitas_membresia?: number;
}

export interface AnalyticsData {
  hour: number;
  count: number;
  ingresos: number;
}

export interface Features {
  cambio_tarifa: boolean;
}

export interface ReportSummary {
  movimientos: number;
  cerrados: number;
  activos: number;
  anulados: number;
  tickets_entrada: number;
  tickets_salida: number;
  tickets_utilizados: number;
  ingresos: number;
  ingresos_parqueo?: number;
  ingresos_membresias?: number;
  ventas_membresia?: number;
  visitas_membresia?: number;
  tiempo_promedio_minutos: number;
  por_tarifa: { codigo_presup: number; tarifa: string; movimientos: number; ingresos: number }[];
  por_operador: { usuario: string; cobros: number; ingresos: number }[];
}

export interface MovementsReport {
  institucion: string;
  ubicacion: string;
  hora_corte: string;
  jornada_inicio: string;
  jornada_fin: string;
  fecha_inicio: string;
  fecha_fin: string;
  estado: string;
  generado_por: string;
  generado_en: string;
  movements: Movement[];
  resumen: ReportSummary;
}

export interface MovementsResponse {
  movements: Movement[];
  total_count: number;
  total_ingresos: number;
  total_ingresos_membresias?: number;
  total_ingresos_parqueo?: number;
  page: number;
  page_size: number;
}

export type MembershipUnit = 'M' | 'D';

export interface MembershipPlan {
  id: number;
  codigoPresupuestario: number;
  descripcion: string;
  duracion: number;
  unidad: MembershipUnit;
  precio: number;
  vigente: boolean;
}

export type MembershipStatus = 'vigente' | 'por_vencer' | 'vencida';

export interface MembershipSummary {
  id: number;
  placa: string;
  fin: string; // yyyy-MM-dd
  estado: MembershipStatus;
  diasRestantes: number;
  planDescripcion: string;
}

export interface MembershipPeriod {
  id: string;
  tipo: 'compra' | 'extension' | 'cortesia';
  planId: number | null;
  planDescripcion: string;
  inicio: string;
  fin: string;
  monto: number;
  motivo: string;
  usuario: string;
  fechaHoraVenta: string;
  ubicacionId: number | null;
  ubicacion: string;
}

export interface PlateChange {
  periodoId: string;
  placaAnterior: string;
  placaNueva: string;
  observaciones: string;
  usuario: string;
  fechaHora: string;
}

export interface MembershipDetail extends MembershipSummary {
  periodos: MembershipPeriod[];
  cambiosPlaca: PlateChange[];
  cambioPlaca: { disponible: boolean; motivo: string; plantillaObservaciones: string };
}
