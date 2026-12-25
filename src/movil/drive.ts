import { toDataUrl } from './image'
import { REPORT_COLUMNS, toRow, type Incident, type Risk, type Status } from './model'
import type { Settings } from './store'

/** Solo direcciones de despliegue de Apps Script: evita enviar fotos a otro sitio por un error al pegar. */
export const validDriveUrl = (url: string) => /^https:\/\/script\.google\.com\/macros\/s\/[\w-]{20,}\/exec$/.test(url.trim())

async function call<T>(settings: Settings, body: Record<string, unknown>): Promise<T> {
  if (!validDriveUrl(settings.driveUrl) || !settings.driveKey) throw new Error('Conecte su Drive en Ajustes.')
  let data: { ok?: boolean; error?: string }
  try {
    // Sin Content-Type JSON: Apps Script no responde la verificación previa (CORS) que ese tipo exige.
    const response = await fetch(settings.driveUrl.trim(), { method: 'POST', credentials: 'omit', body: JSON.stringify({ ...body, key: settings.driveKey.trim() }) })
    data = (await response.json()) as typeof data
  } catch {
    throw new Error('Drive no respondió. Revise su conexión y que el acceso del script sea «Cualquier usuario».')
  }
  if (!data.ok) throw new Error(data.error ?? 'Drive rechazó el envío.')
  return data as T
}

export const pingDrive = (settings: Settings) => call<{ sheetUrl: string; folderUrl: string }>(settings, { action: 'ping' })
export const listDrive = (settings: Settings) => call<{ items: Array<{ id: string; status: string }> }>(settings, { action: 'list' })

/** Envía las fotos una por una y después la fila. Repetir el envío actualiza; no duplica. */
export async function sendIncident(settings: Settings, incident: Incident, risks: Risk[], onStep: (text: string) => void): Promise<Incident> {
  const photos = [...incident.photos]
  for (let i = 0; i < photos.length; i++) {
    if (photos[i].url) continue
    onStep(`Subiendo foto ${i + 1} de ${photos.length}…`)
    const image = await toDataUrl(photos[i].blob)
    const { url } = await call<{ url: string }>(settings, { action: 'photo', id: incident.id, name: `${incident.id}_${photos[i].id}.jpg`, data: image.slice(image.indexOf(',') + 1) })
    photos[i] = { ...photos[i], url }
  }
  onStep('Registrando en la hoja…')
  const { rowUrl } = await call<{ rowUrl: string }>(settings, { action: 'save', id: incident.id, columns: REPORT_COLUMNS, row: toRow(incident, risks), photos: photos.map((photo) => photo.url) })
  return { ...incident, photos, driveUrl: rowUrl, sync: 'enviada' }
}

export const statusFromLabel = (label: string): Status | null => ({ Abierta: 'abierta', 'En curso': 'en-curso', Cerrada: 'cerrada' } as Record<string, Status>)[label] ?? null
