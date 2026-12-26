import { REPORT_COLUMNS, type Incident } from './model'
import { appBridge } from './native'

/** Google Drive en un toque. El teléfono habla directo con Google; el portal solo renueva el permiso. */
const base = import.meta.env.BASE_URL.replace(/\/$/, '')
const VERIFIER = 'sst-movil:conexion'
const FOLDER = 'application/vnd.google-apps.folder'
const TAB = 'Incidencias'
const DRIVE = 'https://www.googleapis.com/drive/v3'
const SHEETS = 'https://sheets.googleapis.com/v4/spreadsheets'

export class DriveDisconnected extends Error {}

const url64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/[+/=]/g, (char) => ({ '+': '-', '/': '_' })[char] ?? '')
async function portal<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${base}/api/drive/${path}`, { credentials: 'omit', ...init }).catch(() => { throw new Error('Sin conexión. Se intentará cuando vuelva la señal.') })
  const data = (await response.json().catch(() => ({}))) as T & { error?: string }
  if (response.status === 401) throw new DriveDisconnected(data.error ?? 'Conecte su Drive otra vez.')
  if (!response.ok) throw new Error(data.error ?? 'El portal no respondió.')
  return data
}
export const googleReady = async () => (await portal<{ ready: boolean }>('config')).ready

/** Abre la pantalla de permiso de Google. En el APK va al navegador: Google no la permite dentro de un WebView. */
export async function connectGoogle() {
  const verifier = url64(crypto.getRandomValues(new Uint8Array(32)))
  const challenge = url64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))))
  const app = appBridge()
  if (app && !app.connect) throw new Error('Actualice la aplicación SST Móvil para conectar con un botón.')
  localStorage.setItem(VERIFIER, verifier)
  const target = `${location.origin}${base}/api/drive/start?c=${challenge}${app ? '&app=1' : ''}`
  if (app?.connect) app.connect(target)
  else location.assign(target)
}

const PROBLEMS: Record<string, string> = {
  cancelado: 'No se dio el permiso. Puede conectar cuando quiera.',
  vencido: 'La conexión venció. Toque «Conectar» otra vez.',
  'sin-permiso': 'Falta marcar la casilla de Google Drive. Toque «Conectar» otra vez y actívela.',
  error: 'Google no completó la conexión. Intente otra vez.',
}
/** Termina la conexión con el boleto de regreso; devuelve la credencial de este teléfono. */
export async function finishGoogle(ticket: string): Promise<string> {
  if (PROBLEMS[ticket]) throw new Error(PROBLEMS[ticket])
  const verifier = localStorage.getItem(VERIFIER)
  if (!verifier) throw new Error('Empiece la conexión desde este teléfono: toque «Conectar».')
  const { token } = await portal<{ token: string }>('claim', { method: 'POST', body: JSON.stringify({ ticket, verifier }) })
  localStorage.removeItem(VERIFIER)
  return token
}
export async function disconnectGoogle(token: string) {
  access = null
  book = null
  await portal('disconnect', { method: 'POST', headers: { Authorization: `Bearer ${token}` } })
}

let access: { token: string; value: string; until: number } | null = null
async function google<T>(token: string, url: string, init: RequestInit = {}, retry = true): Promise<T> {
  if (!access || access.token !== token || access.until < Date.now()) {
    const data = await portal<{ accessToken: string; expiresIn: number }>('token', { method: 'POST', headers: { Authorization: `Bearer ${token}` } })
    access = { token, value: data.accessToken, until: Date.now() + (data.expiresIn - 120) * 1000 }
  }
  const response = await fetch(url, { ...init, headers: { ...(typeof init.body === 'string' && { 'Content-Type': 'application/json' }), ...init.headers, Authorization: `Bearer ${access.value}` } }).catch(() => { throw new Error('Google no respondió. Revise su conexión.') })
  if (response.status === 401 && retry) { access = null; return google(token, url, init, false) }
  if (!response.ok) {
    const detail = ((await response.json().catch(() => ({}))) as { error?: { message?: string } }).error?.message
    throw Object.assign(new Error(response.status === 403 && /quota|storage/i.test(detail ?? '') ? 'Su Google Drive no tiene espacio.' : `Google rechazó el envío (${response.status}).`), { status: response.status })
  }
  return response.json() as Promise<T>
}

interface File { id: string; webViewLink: string }
interface Book { sheet: File; photos: File }
const find = async (token: string, key: string) =>
  (await google<{ files: File[] }>(token, `${DRIVE}/files?${new URLSearchParams({ q: `appProperties has { key='sst' and value='${key}' } and trashed = false`, orderBy: 'createdTime', pageSize: '1', fields: 'files(id,webViewLink)' })}`)).files[0]
const make = (token: string, key: string, name: string, mimeType: string, parent?: string) =>
  google<File>(token, `${DRIVE}/files?fields=id,webViewLink`, { method: 'POST', body: JSON.stringify({ name, mimeType, appProperties: { sst: key }, ...(parent && { parents: [parent] }) }) })

let book: Promise<Book> | null = null
let bookOwner = ''
/** Busca la carpeta y la hoja de la app; la primera vez las crea. */
function openBook(token: string): Promise<Book> {
  if (bookOwner !== token) { book = null; bookOwner = token }
  return (book ??= (async () => {
    const folder = (await find(token, 'carpeta')) ?? (await make(token, 'carpeta', 'SST Móvil – Observatorio', FOLDER))
    const photos = (await find(token, 'evidencias')) ?? (await make(token, 'evidencias', 'Evidencias', FOLDER, folder.id))
    const sheet = (await find(token, 'libro')) ?? (await make(token, 'libro', 'Registro de incidencias SST', 'application/vnd.google-apps.spreadsheet', folder.id))
    const { sheets } = await google<{ sheets: Array<{ properties: { sheetId: number; title: string } }> }>(token, `${SHEETS}/${sheet.id}?fields=sheets.properties(sheetId,title)`)
    // Se repite si una conexión anterior se cortó a medio camino.
    if (!sheets.some((item) => item.properties.title === TAB)) {
      const { sheetId } = sheets[0].properties
      const columns = REPORT_COLUMNS.length + 1
      await google(token, `${SHEETS}/${sheet.id}:batchUpdate`, { method: 'POST', body: JSON.stringify({ requests: [
        { updateSheetProperties: { properties: { sheetId, title: TAB, gridProperties: { frozenRowCount: 1, frozenColumnCount: 1 } }, fields: 'title,gridProperties.frozenRowCount,gridProperties.frozenColumnCount' } },
        { updateCells: { start: { sheetId, rowIndex: 0, columnIndex: 0 }, rows: [{ values: [...REPORT_COLUMNS, 'Fotos'].map((stringValue) => ({ userEnteredValue: { stringValue }, userEnteredFormat: { backgroundColor: { red: 0.04, green: 0.1, blue: 0.17 }, textFormat: { bold: true, foregroundColor: { red: 1, green: 1, blue: 1 } } } })) }], fields: 'userEnteredValue,userEnteredFormat' } },
        { repeatCell: { range: { sheetId, startRowIndex: 1, startColumnIndex: 0, endColumnIndex: columns }, cell: { userEnteredFormat: { wrapStrategy: 'WRAP', verticalAlignment: 'TOP' } }, fields: 'userEnteredFormat(wrapStrategy,verticalAlignment)' } },
        { updateDimensionProperties: { range: { sheetId, dimension: 'COLUMNS', startIndex: 0, endIndex: columns }, properties: { pixelSize: 190 }, fields: 'pixelSize' } },
      ] }) })
    }
    return { sheet, photos }
  })().catch((error) => { book = null; throw error }))
}

export async function googleStatus(token: string) {
  const { sheet, photos } = await openBook(token)
  const { user } = await google<{ user: { emailAddress?: string } }>(token, `${DRIVE}/about?fields=user(emailAddress)`)
  return { email: user.emailAddress ?? '', sheetUrl: sheet.webViewLink, folderUrl: photos.webViewLink }
}

const values = (sheet: string, range: string) => `${SHEETS}/${sheet}/values/${encodeURIComponent(`${TAB}!${range}`)}`
/** Si borraron la hoja en Drive, se olvida y se crea otra. */
async function withBook<T>(token: string, action: (book: Book) => Promise<T>): Promise<T> {
  try {
    return await action(await openBook(token))
  } catch (error) {
    if ((error as { status?: number }).status !== 404) throw error
    book = null
    return action(await openBook(token))
  }
}

export const uploadGoogle = (token: string, incident: Incident, photoId: string, blob: Blob) => withBook(token, async ({ photos }) => {
  const key = `${incident.id}_${photoId}`
  const previous = await find(token, key)
  if (previous) return previous.webViewLink
  const body = new FormData()
  body.append('metadata', new Blob([JSON.stringify({ name: `${key}.jpg`, parents: [photos.id], appProperties: { sst: key } })], { type: 'application/json' }))
  body.append('file', blob)
  return (await google<File>(token, 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink', { method: 'POST', body })).webViewLink
})

/** Una fila por incidencia: si ya existe, se actualiza. RAW guarda el texto tal cual, sin ejecutar fórmulas. */
export const saveGoogle = (token: string, id: string, row: Array<string | number>) => withBook(token, async ({ sheet }) => {
  const ids = (await google<{ values?: string[][] }>(token, values(sheet.id, 'A:A'))).values ?? []
  const index = ids.findIndex(([value]) => value === id)
  const body = JSON.stringify({ values: [row] })
  let line = index + 1
  if (index >= 0) await google(token, `${values(sheet.id, `A${line}`)}?valueInputOption=RAW`, { method: 'PUT', body })
  else {
    // OVERWRITE usa la fila vacía ya preparada; INSERT_ROWS copiaría el fondo oscuro del encabezado.
    const { updates } = await google<{ updates: { updatedRange: string } }>(token, `${values(sheet.id, 'A1')}:append?valueInputOption=RAW&insertDataOption=OVERWRITE`, { method: 'POST', body })
    line = Number(updates.updatedRange.match(/!\D+(\d+)/)?.[1] ?? 1)
  }
  return `${sheet.webViewLink.replace(/#.*$/, '')}#gid=0&range=A${line}`
})

export const listGoogle = (token: string) => withBook(token, async ({ sheet }) =>
  ((await google<{ values?: string[][] }>(token, values(sheet.id, 'A2:C'))).values ?? []).map((row) => ({ id: row[0], status: row[2] ?? '' })))
