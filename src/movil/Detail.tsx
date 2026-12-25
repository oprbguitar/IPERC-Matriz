import { useState } from 'react'
import { ArrowLeft, CloudUpload, ExternalLink, Pencil, Share2, Trash2 } from 'lucide-react'
import { evaluate, KINDS, normsFor, STATUSES, toText, type Incident, type Risk, type Status } from './model'
import { share } from './native'
import { NormList } from './NormList'
import { PhotoView } from './PhotoView'
import { SuggestedFormats } from './TemplatesView'

interface Props {
  incident: Incident
  risks: Risk[]
  connected: boolean
  onBack: () => void
  onEdit: () => void
  onChange: (incident: Incident) => void
  onDelete: () => Promise<void>
  onSend: (onStep: (text: string) => void) => Promise<void>
  onSettings: () => void
  onTemplate: (id: string) => void
}

export function Detail({ incident, risks, connected, onBack, onEdit, onChange, onDelete, onSend, onSettings, onTemplate }: Props) {
  const [busy, setBusy] = useState('')
  const [notice, setNotice] = useState('')
  const result = evaluate(incident.score)
  async function send() {
    if (!connected) return onSettings()
    setNotice('')
    try {
      await onSend(setBusy)
      setNotice('Guardada en su Drive.')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'No se pudo enviar.')
    } finally {
      setBusy('')
    }
  }
  return (
    <>
      <header className="top">
        <button type="button" className="icon" onClick={onBack} aria-label="Volver"><ArrowLeft /></button>
        <h1>{incident.id}</h1>
        <button type="button" className="icon" onClick={onEdit} aria-label="Editar"><Pencil /></button>
      </header>
      <div className="detail">
        <div>
          {incident.photos.length > 0 && <div className="gallery">{incident.photos.map((photo) => <PhotoView key={photo.id} blob={photo.blob} alt="Evidencia" />)}</div>}
          {result && <p className={`verdict ${result.level.key}`}><b>{result.r}</b><span><strong>{result.level.label}</strong>P {result.p} × S {result.s}</span></p>}
          <dl className="sum">
            <div><dt>Tipo</dt><dd>{KINDS[incident.kind]}</dd></div><div><dt>Lugar</dt><dd>{incident.place || '—'}</dd></div>
            <div><dt>Fecha</dt><dd>{new Date(incident.createdAt).toLocaleString('es-PE')}</dd></div>
            <div><dt>Observado</dt><dd>{incident.description || '—'}</dd></div>
            <div><dt>Peligros</dt><dd>{incident.findings.map((item) => item.name).join(', ') || '—'}</dd></div>
          </dl>
          <div className="chips" role="group" aria-label="Estado">{(Object.keys(STATUSES) as Status[]).map((key) => <button key={key} type="button" aria-pressed={incident.status === key} onClick={() => onChange({ ...incident, status: key })}>{STATUSES[key]}</button>)}</div>
          <div className="row">
            <button type="button" className="b" disabled={Boolean(busy)} onClick={() => void send()}><CloudUpload aria-hidden="true" />{busy || (!connected ? 'Conectar Drive' : incident.sync === 'enviada' ? 'Enviar de nuevo' : 'Enviar a Drive')}</button>
            <button type="button" className="b ghost" onClick={async () => setNotice(await share(incident.id, toText(incident, risks), incident.photos.map((photo) => photo.blob)).catch(() => 'No se pudo compartir.'))}><Share2 aria-hidden="true" />Compartir</button>
          </div>
          {notice && <p className="note" role="status">{notice}</p>}
          {incident.driveUrl && <a className="link" href={incident.driveUrl} target="_blank" rel="noreferrer">Ver en la hoja <ExternalLink aria-hidden="true" /></a>}
        </div>
        <div>
          <h2>Medidas</h2>
          {!incident.applied.length && !incident.planned.length && <p className="empty">Sin medidas registradas.</p>}
          <ul className="done">
            {incident.applied.map((text) => <li key={text}><b>Aplicada</b>{text}</li>)}
            {incident.planned.map((item) => <li key={item.text}><b className="todo">Por hacer</b>{item.text}<small>{[item.owner, item.due].filter(Boolean).join(' · ') || 'Sin responsable ni plazo'}</small></li>)}
          </ul>
          <h2>Normas que podrían aplicar</h2>
          <NormList norms={normsFor(incident, risks)} />
          <h2>Formatos que le conviene llenar</h2>
          <SuggestedFormats incident={incident} risks={risks} onOpen={onTemplate} />
          <button type="button" className="b danger" onClick={() => { if (window.confirm('¿Eliminar esta incidencia y sus fotos del teléfono? No se puede deshacer. Lo enviado a Drive se conserva.')) void onDelete() }}><Trash2 aria-hidden="true" />Eliminar del teléfono</button>
        </div>
      </div>
    </>
  )
}
