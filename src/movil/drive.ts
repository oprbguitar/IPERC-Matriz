import { listGoogle, saveGoogle, uploadGoogle } from './google'
import { toDataUrl } from './image'
import { REPORT_COLUMNS, toRow, type Incident, type Risk, type Status } from './model'
import { saveIncident, type Settings } from './store'

/** Dos caminos al Drive de la persona: Google en un toque (`google.ts`) o, como alternativa, un Apps Script propio. */

/** Solo direcciones de despliegue de Apps Script: evita enviar fotos a otro sitio por un error al pegar. */
export const validDriveUrl = (url: string) => /^https:\/\/script\.google\.com\/macros\/s\/[\w-]{20,}\/exec$/.test(url.trim())
export const isConnected = (settings: Settings) => Boolean(settings.googleToken || (settings.driveUrl && settings.driveKey))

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
const listDrive = async (settings: Settings) => (settings.googleToken ? listGoogle(settings.googleToken) : (await call<{ items: Array<{ id: string; status: string }> }>(settings, { action: 'list' })).items)

/** Envía las fotos una por una y después la fila. Repetir el envío actualiza; no duplica. */
export async function sendIncident(settings: Settings, incident: Incident, risks: Risk[], onStep: (text: string) => void): Promise<Incident> {
  const token = settings.googleToken
  const photos = [...incident.photos]
  for (let i = 0; i < photos.length; i++) {
    if (photos[i].url) continue
    onStep(`Subiendo foto ${i + 1} de ${photos.length}…`)
    let url: string
    if (token) url = await uploadGoogle(token, incident, photos[i].id, photos[i].blob)
    else {
      const image = await toDataUrl(photos[i].blob)
      url = (await call<{ url: string }>(settings, { action: 'photo', id: incident.id, name: `${incident.id}_${photos[i].id}.jpg`, data: image.slice(image.indexOf(',') + 1) })).url
    }
    photos[i] = { ...photos[i], url }
  }
  onStep('Registrando en la hoja…')
  const row = toRow(incident, risks)
  const driveUrl = token
    ? await saveGoogle(token, incident.id, [...row, photos.map((photo) => photo.url).join('\n')])
    : (await call<{ rowUrl: string }>(settings, { action: 'save', id: incident.id, columns: REPORT_COLUMNS, row, photos: photos.map((photo) => photo.url) })).rowUrl
  return { ...incident, photos, driveUrl, sync: 'enviada' }
}

export const statusFromLabel = (label: string): Status | null => ({ Abierta: 'abierta', 'En curso': 'en-curso', Cerrada: 'cerrada' } as Record<string, Status>)[label] ?? null

/** Trae de la hoja los estados cambiados y envía lo pendiente. Devuelve cuántas se enviaron. */
export async function syncAll(settings: Settings, items: Incident[], risks: Risk[], send: (incident: Incident, onStep: (text: string) => void) => Promise<void>, onStep: (text: string) => void): Promise<number> {
  // Sin la biblioteca de normas, la fila saldría incompleta.
  if (!risks.length) throw new Error('Falta cargar la normativa. Abra la app con internet.')
  onStep('Leyendo la hoja…')
  // La hoja manda sobre el estado: si alguien lo cambió allí, el teléfono lo recibe.
  const remote = new Map((await listDrive(settings)).map((item) => [item.id, statusFromLabel(item.status)]))
  for (const item of items) {
    const next = remote.get(item.id)
    if (item.sync === 'enviada' && next && next !== item.status) await saveIncident({ ...item, status: next })
  }
  const pending = items.filter((item) => item.sync === 'pendiente')
  for (const [index, item] of pending.entries()) await send(item, (step) => onStep(`${index + 1} de ${pending.length} · ${step}`))
  return pending.length
}
