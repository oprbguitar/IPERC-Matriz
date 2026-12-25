/**
 * Método IPERC del Anexo 3 de la R.M. 050-2013-TR (referencial): probabilidad = suma de cuatro índices (1-3),
 * riesgo = probabilidad × severidad (1-3). Lo comparten el simulador, la herramienta IPERC y la app móvil.
 */
export type IdxKey = 'personas' | 'procedimientos' | 'capacitacion' | 'exposicion'
export type EffectKey = IdxKey | 'severidad'
export type Hier = 'eliminacion' | 'sustitucion' | 'ingenieria' | 'administrativo' | 'epp'
export type SignFamily = 'prohibicion' | 'obligacion' | 'advertencia' | 'emergencia' | 'incendios'

export interface Control {
  id: string
  hier: Hier
  label: string
  detail: string
  /** Delta aplicado sólo a los índices que este control realmente afecta (negativo = reduce). */
  effects: Partial<Record<EffectKey, number>>
  /** Por qué afecta (o no) a esos índices. */
  why: string
}

export interface Hazard {
  id: string
  name: string
  hazard: string
  risk: string
  consequences: string
  base: Record<IdxKey, number>
  sev: number
  controls: Control[]
  refs: string[]
  signal: { family: SignFamily; text: string }
}

export const IDX: Record<IdxKey, { label: string; levels: string[] }> = {
  personas: { label: 'Personas expuestas', levels: ['1 a 3 personas', '4 a 12 personas', 'Más de 12 personas'] },
  procedimientos: {
    label: 'Procedimientos / controles existentes',
    levels: ['Existen y son satisfactorios y suficientes', 'Existen parcialmente o no son satisfactorios', 'No existen'],
  },
  capacitacion: {
    label: 'Capacitación',
    levels: ['Personal entrenado: conoce el peligro y lo previene', 'Personal parcialmente entrenado', 'Personal no entrenado'],
  },
  exposicion: {
    label: 'Exposición al riesgo',
    levels: ['Al menos una vez al año (poco frecuente)', 'Al menos una vez al mes (eventual)', 'Al menos una vez al día (permanente)'],
  },
}
export const IDX_KEYS = Object.keys(IDX) as IdxKey[]
export const SEV_LEVELS = ['Ligeramente dañino', 'Dañino', 'Extremadamente dañino']
export const EFFECT_LABEL: Record<EffectKey, string> = {
  personas: 'Personas',
  procedimientos: 'Procedimientos',
  capacitacion: 'Capacitación',
  exposicion: 'Exposición',
  severidad: 'Severidad',
}
export const HIER: Record<Hier, string> = {
  eliminacion: 'Eliminación',
  sustitucion: 'Sustitución',
  ingenieria: 'Ingeniería',
  administrativo: 'Administrativo',
  epp: 'EPP',
}
export const FAMILY: Record<SignFamily, string> = {
  prohibicion: 'Prohibición',
  obligacion: 'Obligación',
  advertencia: 'Advertencia',
  emergencia: 'Emergencia',
  incendios: 'Incendios',
}
export const LEVELS = [
  { max: 4, key: 'trivial', label: 'Trivial' },
  { max: 8, key: 'tolerable', label: 'Tolerable' },
  { max: 16, key: 'moderado', label: 'Moderado' },
  { max: 24, key: 'importante', label: 'Importante' },
  { max: 36, key: 'intolerable', label: 'Intolerable' },
] as const

export const levelOf = (r: number) => LEVELS.find(l => r <= l.max) ?? LEVELS[LEVELS.length - 1]
export const probLevel = (p: number) => (p <= 6 ? 'Baja' : p <= 9 ? 'Media' : 'Alta')

export function calc(h: Pick<Hazard, 'base' | 'sev' | 'controls'>, applied: string[]) {
  const idx = { ...h.base }
  let sev = h.sev
  for (const c of h.controls) {
    if (!applied.includes(c.id)) continue
    for (const k of IDX_KEYS) idx[k] += c.effects[k] ?? 0
    sev += c.effects.severidad ?? 0
  }
  // Nunca por debajo de 1: el riesgo residual jamás es cero (mínimo P=4 × S=1 = 4).
  for (const k of IDX_KEYS) idx[k] = Math.min(3, Math.max(1, idx[k]))
  sev = Math.min(3, Math.max(1, sev))
  const p = IDX_KEYS.reduce((s, k) => s + idx[k], 0)
  const r = p * sev
  return { idx, sev, p, r, level: levelOf(r) }
}
