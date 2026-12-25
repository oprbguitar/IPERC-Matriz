import { IDX, IDX_KEYS, levelOf, SEV_LEVELS, type IdxKey } from '../lib/ipercMethod'

/** Modelo de SST Móvil: sin interfaz ni almacenamiento, para poder probarlo. */
export interface NormRef { id: string; codigo: string; titulo: string; estado: string; enlace: string }
export interface Risk { id: string; name: string; category: string; examples: string[]; consequences: string[]; controls: string[]; frequency: string; normas: NormRef[] }
export interface Finding { riskId: string | null; name: string; evidence: string }
export interface Planned { text: string; owner: string; due: string }
export interface Photo { id: string; blob: Blob; note: string; url?: string }
export type Kind = 'condicion' | 'acto' | 'incidente' | 'accidente'
export type Status = 'abierta' | 'en-curso' | 'cerrada'

export interface Incident {
  id: string
  createdAt: string
  updatedAt: string
  kind: Kind
  place: string
  reporter: string
  description: string
  findings: Finding[]
  /** Cómo se identificaron los peligros. */
  source: 'entrevista' | 'ia'
  score: Record<IdxKey, number> & { severidad: number }
  applied: string[]
  planned: Planned[]
  photos: Photo[]
  status: Status
  sync: 'pendiente' | 'enviada'
  driveUrl?: string
}

export const KINDS: Record<Kind, string> = { condicion: 'Condición insegura', acto: 'Acto inseguro', incidente: 'Incidente sin lesión', accidente: 'Accidente con lesión' }
export const STATUSES: Record<Status, string> = { abierta: 'Abierta', 'en-curso': 'En curso', cerrada: 'Cerrada' }

const pad = (n: number, size = 2) => String(n).padStart(size, '0')
export function newIncident(reporter = '', now = new Date()): Incident {
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
  return {
    id: `INC-${stamp}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
    createdAt: now.toISOString(), updatedAt: now.toISOString(),
    kind: 'condicion', place: '', reporter, description: '', findings: [], source: 'entrevista',
    score: { personas: 0, procedimientos: 0, capacitacion: 0, exposicion: 0, severidad: 0 },
    applied: [], planned: [], photos: [], status: 'abierta', sync: 'pendiente',
  }
}

export function evaluate(score: Incident['score']) {
  if (!score.severidad || IDX_KEYS.some((key) => !score[key])) return null
  const p = IDX_KEYS.reduce((sum, key) => sum + score[key], 0)
  const r = p * score.severidad
  return { p, s: score.severidad, r, level: levelOf(r) }
}

const STOP = new Set(['para', 'como', 'esta', 'este', 'esto', 'sobre', 'entre', 'desde', 'hasta', 'donde', 'cuando', 'trabajo', 'trabajos', 'trabajador', 'trabajadores', 'riesgo', 'riesgos', 'seguridad', 'personas', 'tiene', 'falta', 'area', 'zona', 'hacia', 'otros', 'usar'])
const words = (text: string) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter((word) => word.length > 3 && !STOP.has(word)).map((word) => word.replace(/(es|s)$/, '').slice(0, 7))

/** Sugerencias por palabras de la descripción: ayudan a elegir, no «ven» la foto. */
export function suggestRisks(text: string, risks: Risk[], limit = 5): Risk[] {
  const query = new Set(words(text))
  if (!query.size) return []
  return risks
    .map((risk) => {
      const name = new Set(words(risk.name))
      const body = new Set(words(risk.examples.join(' ')))
      let hits = 0
      for (const word of query) hits += name.has(word) ? 3 : body.has(word) ? 1 : 0
      return { risk, hits }
    })
    .filter((item) => item.hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .slice(0, limit)
    .map((item) => item.risk)
}

const risksOf = (incident: Incident, risks: Risk[]) => incident.findings.flatMap((finding) => risks.filter((risk) => risk.id === finding.riskId))

/** Normas de los peligros elegidos, sin repetir; un accidente agrega las reglas de notificación e investigación. */
export function normsFor(incident: Incident, risks: Risk[]): NormRef[] {
  const found = new Map<string, NormRef>()
  for (const risk of risksOf(incident, risks)) for (const norm of risk.normas) if (!found.has(norm.id)) found.set(norm.id, norm)
  if (incident.kind === 'accidente' || incident.kind === 'incidente') {
    for (const norm of risks.flatMap((risk) => risk.normas)) if (/29783|005-2012/.test(norm.codigo) && !found.has(norm.id)) found.set(norm.id, norm)
  }
  return [...found.values()]
}

export const controlsFor = (incident: Incident, risks: Risk[]) => [...new Set(risksOf(incident, risks).flatMap((risk) => risk.controls))]

export const REPORT_COLUMNS = ['ID', 'Fecha y hora', 'Estado', 'Tipo', 'Lugar', 'Reportado por', 'Descripción', 'Peligros', 'Evidencia observada', 'Personas', 'Procedimientos', 'Capacitación', 'Exposición', 'Severidad', 'P', 'P × S', 'Nivel de riesgo', 'Normas aplicables', 'Enlaces oficiales', 'Medidas aplicadas', 'Medidas propuestas', 'Identificación', 'Actualizado'] as const

/** Una fila para el registro; el mismo orden sirve para Drive y para el Excel local. */
export function toRow(incident: Incident, risks: Risk[]): Array<string | number> {
  const result = evaluate(incident.score)
  const norms = normsFor(incident, risks)
  const date = (iso: string) => new Date(iso).toLocaleString('es-PE', { timeZone: 'America/Lima', hour12: false })
  const level = (key: IdxKey) => (incident.score[key] ? `${incident.score[key]} · ${IDX[key].levels[incident.score[key] - 1]}` : '')
  return [
    incident.id, date(incident.createdAt), STATUSES[incident.status], KINDS[incident.kind], incident.place, incident.reporter, incident.description,
    incident.findings.map((item) => item.name).join('\n'), incident.findings.map((item) => item.evidence).filter(Boolean).join('\n'),
    level('personas'), level('procedimientos'), level('capacitacion'), level('exposicion'),
    incident.score.severidad ? `${incident.score.severidad} · ${SEV_LEVELS[incident.score.severidad - 1]}` : '',
    result?.p ?? '', result?.r ?? '', result?.level.label ?? 'Sin evaluar',
    norms.map((norm) => norm.codigo).join('\n'), norms.map((norm) => norm.enlace).filter(Boolean).join('\n'),
    incident.applied.join('\n'),
    incident.planned.map((item) => [item.text, item.owner && `Responsable: ${item.owner}`, item.due && `Plazo: ${item.due}`].filter(Boolean).join(' · ')).join('\n'),
    incident.source === 'ia' ? 'IA sobre foto, revisada por la persona' : 'Entrevista', date(incident.updatedAt),
  ]
}

export function toText(incident: Incident, risks: Risk[]): string {
  const row = toRow(incident, risks)
  return REPORT_COLUMNS.map((column, index) => (row[index] === '' ? '' : `${column}: ${String(row[index]).replace(/\n/g, '; ')}`)).filter(Boolean).join('\n') + (incident.driveUrl ? `\nRegistro: ${incident.driveUrl}` : '')
}
