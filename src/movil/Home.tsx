import { useMemo, useState } from 'react'
import { Camera as CameraIcon, CloudUpload, FileSpreadsheet, Search } from 'lucide-react'
import { evaluate, REPORT_COLUMNS, STATUSES, toRow, type Incident, type Risk, type Status } from './model'
import { listDrive, statusFromLabel } from './drive'
import { saveIncident, type Settings } from './store'
import { download } from './native'
import { PhotoView } from './PhotoView'

interface Props {
  items: Incident[]
  risks: Risk[]
  settings: Settings
  onOpen: (id: string) => void
  onNew: () => void
  onSettings: () => void
  onSend: (incident: Incident, onStep: (text: string) => void) => Promise<void>
  onReload: () => Promise<void>
}

export function Home({ items, risks, settings, onOpen, onNew, onSettings, onSend, onReload }: Props) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<Status | ''>('')
  const [busy, setBusy] = useState('')
  const [notice, setNotice] = useState('')
  const connected = Boolean(settings.driveUrl && settings.driveKey)
  const pending = items.filter((item) => item.sync === 'pendiente')
  const shown = useMemo(() => {
    const text = query.toLowerCase()
    return items.filter((item) => (!status || item.status === status) && `${item.id} ${item.place} ${item.description} ${item.findings.map((finding) => finding.name).join(' ')}`.toLowerCase().includes(text))
  }, [items, query, status])

  async function sync() {
    if (!connected) return onSettings()
    setNotice('')
    try {
      // La hoja manda sobre el estado: si alguien lo cambió allí, el teléfono lo recibe.
      setBusy('Leyendo la hoja…')
      const remote = new Map((await listDrive(settings)).items.map((item) => [item.id, statusFromLabel(item.status)]))
      for (const item of items) {
        const next = remote.get(item.id)
        if (item.sync === 'enviada' && next && next !== item.status) await saveIncident({ ...item, status: next })
      }
      for (const [index, item] of pending.entries()) await onSend(item, (step) => setBusy(`${index + 1} de ${pending.length} · ${step}`))
      setNotice(pending.length ? `${pending.length} incidencia(s) guardadas en Drive.` : 'Todo está al día.')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'No se pudo sincronizar.')
    } finally {
      setBusy('')
      await onReload()
    }
  }
  async function excel() {
    const XLSX = await import('xlsx-js-style')
    const sheet = XLSX.utils.aoa_to_sheet([[...REPORT_COLUMNS], ...items.map((item) => toRow(item, risks))])
    sheet['!cols'] = REPORT_COLUMNS.map(() => ({ wch: 24 }))
    const book = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(book, sheet, 'Incidencias')
    const bytes = XLSX.write(book, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer
    await download(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'incidencias-sst.xlsx')
  }

  return (
    <>
      <header className="top"><h1>SST Móvil</h1></header>
      <button type="button" className="hero" onClick={onNew}><CameraIcon aria-hidden="true" /><span><b>Registrar incidencia</b><small>Foto, preguntas guiadas y normas que aplican</small></span></button>
      {items.length > 0 && (
        <>
          <div className="stats">
            {(Object.keys(STATUSES) as Status[]).map((key) => (
              <button key={key} type="button" aria-pressed={status === key} onClick={() => setStatus(status === key ? '' : key)}><b>{items.filter((item) => item.status === key).length}</b>{STATUSES[key]}</button>
            ))}
          </div>
          <div className="row">
            <button type="button" className="b ghost" disabled={Boolean(busy)} onClick={() => void sync()}><CloudUpload aria-hidden="true" />{busy || (pending.length ? `Enviar ${pending.length} a Drive` : 'Sincronizar')}</button>
            <button type="button" className="b ghost" onClick={() => void excel().catch(() => setNotice('No se pudo crear el Excel. La primera vez necesita conexión.'))}><FileSpreadsheet aria-hidden="true" />Excel</button>
          </div>
          {notice && <p className="note" role="status">{notice}</p>}
          <label className="search"><Search aria-hidden="true" /><input type="search" placeholder="Buscar por lugar, peligro o código" aria-label="Buscar incidencias" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
        </>
      )}
      <ul className="cards">
        {shown.map((item) => {
          const result = evaluate(item.score)
          return (
            <li key={item.id}>
              <button type="button" onClick={() => onOpen(item.id)}>
                {item.photos[0] ? <PhotoView blob={item.photos[0].blob} alt="" /> : <span className="nophoto"><CameraIcon aria-hidden="true" /></span>}
                <span>
                  <b>{item.findings[0]?.name ?? (item.description || 'Sin peligro definido')}</b>
                  <small>{item.place || 'Sin lugar'} · {new Date(item.createdAt).toLocaleDateString('es-PE', { day: 'numeric', month: 'short' })}</small>
                  <em>{result ? <i className={`lv ${result.level.key}`}>{result.r} {result.level.label}</i> : <i className="lv">Sin evaluar</i>}<i>{STATUSES[item.status]}</i>{item.sync === 'pendiente' && <i>Sin enviar</i>}</em>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      {items.length > 0 && !shown.length && <p className="empty">Ninguna incidencia coincide con la búsqueda.</p>}
    </>
  )
}
