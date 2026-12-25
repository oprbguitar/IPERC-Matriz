import type { Incident, Risk } from './model'

/** Las incidencias y sus fotos viven en IndexedDB del dispositivo hasta que la persona las envía a su Drive. */
let opening: Promise<IDBDatabase> | null = null
const open = () => (opening ??= new Promise((resolve, reject) => {
  const request = indexedDB.open('sst-movil', 1)
  request.onupgradeneeded = () => request.result.createObjectStore('incidencias', { keyPath: 'id' })
  request.onsuccess = () => resolve(request.result)
  request.onerror = () => { opening = null; reject(request.error) }
}))

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('incidencias', mode)
    const request = action(tx.objectStore('incidencias'))
    tx.oncomplete = () => resolve(request.result)
    tx.onerror = tx.onabort = () => reject(tx.error ?? request.error)
  })
}
export const listIncidents = async () => (await run<Incident[]>('readonly', (store) => store.getAll())).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
export const saveIncident = (incident: Incident) => run('readwrite', (store) => store.put(incident))
export const deleteIncident = (id: string) => run('readwrite', (store) => store.delete(id))

export interface Settings { reporter: string; driveUrl: string; driveKey: string; googleToken: string }
const EMPTY: Settings = { reporter: '', driveUrl: '', driveKey: '', googleToken: '' }
const KEY = 'sst-movil:ajustes'
export function readSettings(): Settings {
  try {
    return { ...EMPTY, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>) }
  } catch {
    return EMPTY
  }
}
export const writeSettings = (settings: Settings) => localStorage.setItem(KEY, JSON.stringify(settings))

export interface PortalNorm { id: string; shortName: string; title: string; effectiveStatus: string; officialPageUrl: string; plainLanguageSummary: string; keyTopics: string[] }
const base = import.meta.env.BASE_URL.replace(/\/$/, '')
async function get<T>(path: string): Promise<T> {
  const response = await fetch(`${base}/api${path}`)
  if (!response.ok || !response.headers.get('Content-Type')?.includes('json')) throw new Error('Portal no disponible.')
  return response.json() as Promise<T>
}
export const fetchRisks = async () => (await get<{ riesgos: Risk[] }>('/v1/riesgos')).riesgos
export const fetchNorms = async () => (await get<{ normas: PortalNorm[] }>('/v1/normas')).normas
export const fetchNews = async () => (await get<{ novedades: Array<{ url: string; title: string; published: string }> }>('/novedades')).novedades
