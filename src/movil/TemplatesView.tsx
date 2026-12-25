import { useState } from 'react'
import { ArrowLeft, Download, FileSpreadsheet, FileText, Search } from 'lucide-react'
import type { Incident, Risk } from './model'
import { download } from './native'
import { buildFile, formatsFor, rowsFrom, show, TEMPLATES, type Fill, type MobileTemplate } from './templates'

const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const TypeIcon = ({ kind }: { kind: MobileTemplate['kind'] }) => (kind === 'excel' ? <FileSpreadsheet aria-hidden="true" /> : <FileText aria-hidden="true" />)

/** Lista de plantillas y, al abrir una, cómo se escribe cada campo. */
export function Templates({ id, onOpen, onBack }: { id?: string; onOpen: (id: string) => void; onBack: () => void }) {
  const [query, setQuery] = useState('')
  const template = TEMPLATES.find((item) => item.format.id === id)
  if (template) return <Guide key={id} template={template} onBack={onBack} />
  const shown = TEMPLATES.filter((item) => plain(`${item.format.name} ${item.help.when} ${item.format.topic}`).includes(plain(query)))
  return (
    <>
      <header className="top"><h1>Plantillas</h1></header>
      <p className="hint">Elija según lo que necesita hacer. Cada una trae un ejemplo de cómo se escribe.</p>
      <label className="search"><Search aria-hidden="true" /><input type="search" placeholder="Accidente, EPP, charla, permiso…" aria-label="Buscar plantillas" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      <div className="options">
        {shown.map((item) => <button key={item.format.id} type="button" onClick={() => onOpen(item.format.id)}><TypeIcon kind={item.kind} /><span><b>{item.format.name}</b><small>{item.help.when}</small></span></button>)}
      </div>
      {!shown.length && <p className="empty">Ninguna plantilla coincide con la búsqueda.</p>}
    </>
  )
}

function useDownload() {
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  async function get(template: MobileTemplate, fill: Fill) {
    setBusy(true)
    try {
      const { blob, name } = await buildFile(template, fill)
      await download(blob, name)
      setNotice(`Descargado: ${name}`)
    } catch {
      setNotice('No se pudo crear el archivo. La primera vez necesita conexión.')
    } finally {
      setBusy(false)
    }
  }
  return { notice, busy, get }
}

function Guide({ template, onBack }: { template: MobileTemplate; onBack: () => void }) {
  const { notice, busy, get } = useDownload()
  const { format, help, fields, kind, nature } = template
  return (
    <>
      <header className="top"><button type="button" className="icon" onClick={onBack} aria-label="Volver"><ArrowLeft /></button><h1>{format.name}</h1></header>
      <p><i className="st">{nature}</i></p>
      <p><b>Cuándo usarla.</b> {help.when}</p>
      <p className="note"><b>Consejo.</b> {help.tip}</p>
      <div className="row">
        <button type="button" className="b" disabled={busy} onClick={() => void get(template, 'blanco')}><Download aria-hidden="true" />En blanco</button>
        <button type="button" className="b ghost" disabled={busy} onClick={() => void get(template, 'ejemplo')}><TypeIcon kind={kind} />Con ejemplo</button>
      </div>
      {notice && <p className="note" role="status">{notice}</p>}
      <h2>Así se escribe</h2>
      <dl className="sum write">{fields.map((field) => <div key={field.key}><dt>{field.label}</dt><dd>{show(field, help.example[field.key])}</dd></div>)}</dl>
      <p className="hint">Los datos del ejemplo son inventados. {format.retentionYears ? `Conserve este registro ${format.retentionYears} años (D.S. 005-2012-TR, art. 35). ` : ''}Es una plantilla propia, no oficial: compare sus campos con la R.M. 050-2013-TR.</p>
    </>
  )
}

/** En una incidencia: qué formato usar, por qué, y su descarga con los datos ya puestos. */
export function SuggestedFormats({ incident, risks, onOpen }: { incident: Incident; risks: Risk[]; onOpen?: (id: string) => void }) {
  const { notice, busy, get } = useDownload()
  return (
    <>
      <ul className="formats">
        {formatsFor(incident).map(({ id, why }) => {
          const template = TEMPLATES.find((item) => item.format.id === id)!
          const filled = rowsFrom(id, incident).some((row) => Object.values(row).some(Boolean))
          return (
            <li key={id}>
              <TypeIcon kind={template.kind} />
              <span><b>{template.format.name}</b><small>{why}</small></span>
              <div className="chips">
                <button type="button" disabled={busy} onClick={() => void get(template, { incident, risks })}><Download aria-hidden="true" />{filled ? 'Con mis datos' : 'Descargar'}</button>
                {onOpen && <button type="button" onClick={() => onOpen(id)}>Cómo se llena</button>}
              </div>
            </li>
          )
        })}
      </ul>
      {notice && <p className="note" role="status">{notice}</p>}
    </>
  )
}
