import { hazards as LIBRARY } from '../data/hazards'
import type { ControlLevel } from '../types'
import { calc, HIER, IDX_KEYS, levelOf, type Hazard, type Hier, type IdxKey } from './ipercMethod'

/** Matriz IPERC editable (método referencial 3, R.M. 050-2013-TR). Lógica pura: sin DOM ni almacenamiento. */
export const MATRIX_KEY = 'observatorio-sst:iperc:v2'
export type TaskKind = 'rutinaria' | 'no-rutinaria' | 'emergencia'
export type ControlState = 'pendiente' | 'en-curso' | 'verificado'
/** 0 = sin evaluar. */
export interface Score { idx: Record<IdxKey, number>; sev: number }
export interface MatrixControl { id: string; hier: Hier; text: string; owner: string; due: string; state: ControlState; evidence: string }
export interface MatrixRow {
  id: string
  area: string
  position: string
  task: string
  kind: TaskKind
  hazard: string
  risk: string
  harm: string
  existing: string
  sensitive: string
  initial: Score
  residual: Score
  controls: MatrixControl[]
  /** Peligro de la biblioteca del que salió la fila, para sugerir controles. */
  source?: string
}
export interface Matrix { title: string; team: string; date: string; rows: MatrixRow[] }

export const KINDS: Record<TaskKind, string> = { rutinaria: 'Rutinaria', 'no-rutinaria': 'No rutinaria', emergencia: 'Emergencia' }
export const STATES: Record<ControlState, string> = { pendiente: 'Pendiente', 'en-curso': 'En curso', verificado: 'Verificado' }
export const EMPTY_SCORE: Score = { idx: { personas: 0, procedimientos: 0, capacitacion: 0, exposicion: 0 }, sev: 0 }
export const emptyMatrix = (): Matrix => ({ title: '', team: '', date: '', rows: [] })
export const newId = () => `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`

const LEVEL_TO_HIER: Record<string, Hier> = { elimination: 'eliminacion', substitution: 'sustitucion', engineering: 'ingenieria', ppe: 'epp' }
const hierOf = (level: ControlLevel): Hier => LEVEL_TO_HIER[level] ?? 'administrativo'
const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

export interface Evaluated { p: number; sev: number; r: number; level: ReturnType<typeof levelOf> }

/** null mientras falte algún índice: nunca se inventa un puntaje. */
export function evaluate(score: Score): Evaluated | null {
  if (!score.sev || IDX_KEYS.some((key) => !score.idx[key])) return null
  const p = IDX_KEYS.reduce((sum, key) => sum + score.idx[key], 0)
  const r = p * score.sev
  return { p, sev: score.sev, r, level: levelOf(r) }
}

/** El residual solo está verificado si todos los controles tienen evidencia y estado «verificado». */
export const isVerified = (row: MatrixRow) =>
  row.controls.length > 0 && row.controls.every((control) => control.state === 'verificado' && control.evidence.trim())

export function suggestions(row: MatrixRow): Array<{ hier: Hier; text: string }> {
  const item = LIBRARY.find((hazard) => hazard.id === row.source)
  const used = new Set(row.controls.map((control) => control.text))
  return (item?.suggestedControls ?? []).map((control) => ({ hier: hierOf(control.level), text: control.description })).filter((control) => !used.has(control.text))
}

export function rowFromLibrary(hazardId: string, base: Pick<MatrixRow, 'area' | 'position' | 'task' | 'kind'>): MatrixRow | null {
  const item = LIBRARY.find((hazard) => hazard.id === hazardId)
  if (!item) return null
  return {
    ...base, id: newId(), hazard: item.name, risk: item.hazardousEvent, harm: sentence(item.commonConsequences.join(', ')),
    existing: '', sensitive: '', initial: structuredClone(EMPTY_SCORE), residual: structuredClone(EMPTY_SCORE), controls: [], source: item.id,
  }
}

export const blankRow = (base: Pick<MatrixRow, 'area' | 'position' | 'task' | 'kind'>): MatrixRow => ({
  ...base, id: newId(), hazard: '', risk: '', harm: '', existing: '', sensitive: '',
  initial: structuredClone(EMPTY_SCORE), residual: structuredClone(EMPTY_SCORE), controls: [],
})

/** Convierte un ambiente del simulador en una matriz de ejemplo ya evaluada. */
export function matrixFromScene(scene: { name: string; hazards: Hazard[] }): Matrix {
  return {
    title: `Ejemplo: ${scene.name}`, team: '', date: '',
    rows: scene.hazards.map((hazard) => {
      // Suma controles en orden de jerarquía hasta que el riesgo sea tolerable.
      let count = 1
      const ids = (n: number) => hazard.controls.slice(0, n).map((control) => control.id)
      while (count < hazard.controls.length && calc(hazard, ids(count)).r > 8) count++
      const chosen = hazard.controls.slice(0, count)
      const after = calc(hazard, ids(count))
      return {
        id: newId(), area: scene.name, position: 'Personal del área', task: hazard.name, kind: 'rutinaria',
        hazard: hazard.hazard, risk: hazard.risk, harm: hazard.consequences, existing: '', sensitive: '',
        initial: { idx: { ...hazard.base }, sev: hazard.sev }, residual: { idx: after.idx, sev: after.sev },
        controls: chosen.map((control) => ({ id: newId(), hier: control.hier, text: `${control.label}. ${control.detail}`, owner: '', due: '', state: 'pendiente', evidence: '' })),
      }
    }),
  }
}

export interface Check { rowId: string; severity: 'alta' | 'media'; text: string }

/** Revisión técnica: contradicciones frecuentes que observaría un inspector o auditor. */
export function review(matrix: Matrix, today = new Date().toISOString().slice(0, 10)): Check[] {
  const out: Check[] = []
  matrix.rows.forEach((row, index) => {
    const n = `Fila ${index + 1}`
    const add = (severity: Check['severity'], text: string) => out.push({ rowId: row.id, severity, text: `${n}: ${text}` })
    const before = evaluate(row.initial)
    const after = evaluate(row.residual)
    if (!row.position.trim() || !row.task.trim()) add('alta', 'falta el puesto o la tarea; la IPERC se hace por puesto.')
    if (!row.hazard.trim()) add('alta', 'falta describir el peligro.')
    if (!before) return add('alta', 'sin evaluación inicial completa.')
    if (before.r >= 9 && !row.controls.length) add('alta', `riesgo ${before.level.label.toLowerCase()} sin controles propuestos.`)
    if (row.controls.length && row.controls.every((control) => control.hier === 'epp')) add('alta', 'solo propone EPP; la ley exige evaluar antes los demás niveles.')
    if (after && after.r < before.r && !row.controls.length) add('alta', 'el residual baja sin ningún control que lo explique.')
    if (after && after.r > before.r) add('alta', 'el residual es mayor que el riesgo inicial.')
    if (after && after.sev < before.sev && row.controls.length > 0 && row.controls.every((control) => control.hier === 'administrativo')) add('media', 'los controles administrativos rara vez reducen la severidad; revise el residual.')
    if (row.controls.length && !after) add('media', 'falta estimar el riesgo residual.')
    if (after && after.r >= 17) add('alta', `el residual sigue ${after.level.label.toLowerCase()}: no inicie ni continúe la tarea hasta reducirlo.`)
    if (row.controls.some((control) => !control.owner.trim() || !control.due)) add('media', 'hay controles sin responsable o plazo.')
    if (row.controls.some((control) => control.state !== 'verificado' && control.due && control.due < today)) add('alta', 'hay controles vencidos.')
    if (row.controls.some((control) => control.state === 'verificado' && !control.evidence.trim())) add('media', 'hay controles verificados sin evidencia.')
  })
  return out
}

const text = (value: unknown, max = 600) => (typeof value === 'string' ? value.slice(0, max) : '')
const oneOf = <T extends string>(value: unknown, options: Record<T, unknown>, fallback: T): T => (typeof value === 'string' && Object.hasOwn(options, value) ? (value as T) : fallback)
const level = (value: unknown) => (value === 1 || value === 2 || value === 3 ? value : 0)
const record = (value: unknown): Record<string, unknown> => (value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {})
const score = (value: unknown): Score => {
  const input = record(value)
  const idx = record(input.idx)
  return { idx: Object.fromEntries(IDX_KEYS.map((key) => [key, level(idx[key])])) as Score['idx'], sev: level(input.sev) }
}

/** Frontera para respaldos y borradores: solo campos conocidos y con límites. */
export function normalizeMatrix(value: unknown): Matrix {
  const input = record(value)
  const rows = Array.isArray(input.rows) ? input.rows.slice(0, 500) : []
  return {
    title: text(input.title, 160), team: text(input.team, 300), date: text(input.date, 10),
    rows: rows.map((raw) => {
      const row = record(raw)
      return {
        id: text(row.id, 40) || newId(), area: text(row.area, 160), position: text(row.position, 160), task: text(row.task, 300),
        kind: oneOf(row.kind, KINDS, 'rutinaria'), hazard: text(row.hazard), risk: text(row.risk), harm: text(row.harm), existing: text(row.existing), sensitive: text(row.sensitive, 200),
        initial: score(row.initial), residual: score(row.residual), ...(typeof row.source === 'string' ? { source: text(row.source, 60) } : {}),
        controls: (Array.isArray(row.controls) ? row.controls.slice(0, 30) : []).map((item) => {
          const control = record(item)
          return { id: text(control.id, 40) || newId(), hier: oneOf(control.hier, HIER, 'administrativo'), text: text(control.text), owner: text(control.owner, 160), due: text(control.due, 10), state: oneOf(control.state, STATES, 'pendiente'), evidence: text(control.evidence) }
        }),
      }
    }),
  }
}

export const SHEET_COLUMNS = ['N.°', 'Área', 'Puesto', 'Tarea', 'Tipo', 'Peligro', 'Riesgo (evento)', 'Consecuencia', 'Población sensible', 'Controles existentes', 'Personas', 'Procedimientos', 'Capacitación', 'Exposición', 'P', 'S', 'P × S', 'Nivel', 'Significativo', 'Controles propuestos', 'Responsable', 'Plazo', 'Estado', 'Personas (res.)', 'Procedimientos (res.)', 'Capacitación (res.)', 'Exposición (res.)', 'P (res.)', 'S (res.)', 'P × S (res.)', 'Nivel residual', 'Residual'] as const

export function sheetRows(matrix: Matrix): Array<Array<string | number>> {
  return matrix.rows.map((row, index) => {
    const before = evaluate(row.initial)
    const after = evaluate(row.residual)
    const scores = (value: Score) => IDX_KEYS.map((key) => value.idx[key] || '')
    const join = (pick: (control: MatrixControl) => string) => row.controls.map((control, n) => `${n + 1}. ${pick(control) || '—'}`).join('\n')
    return [
      index + 1, row.area, row.position, row.task, KINDS[row.kind], row.hazard, row.risk, row.harm, row.sensitive, row.existing,
      ...scores(row.initial), before?.p ?? '', row.initial.sev || '', before?.r ?? '', before?.level.label ?? 'Sin evaluar', before ? (before.r >= 9 ? 'Sí' : 'No') : '',
      join((control) => `[${HIER[control.hier]}] ${control.text}`), join((control) => control.owner), join((control) => control.due), join((control) => STATES[control.state]),
      ...scores(row.residual), after?.p ?? '', row.residual.sev || '', after?.r ?? '', after?.level.label ?? '', after ? (isVerified(row) ? 'Verificado' : 'Proyectado') : '',
    ]
  })
}
