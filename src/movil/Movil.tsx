import { useCallback, useEffect, useRef, useState } from 'react'
import { BookOpen, ClipboardList, FileText, Plus, Settings2 } from 'lucide-react'
import { newIncident, type Incident, type Risk } from './model'
import { deleteIncident, fetchRisks, listIncidents, readSettings, saveIncident, writeSettings, type Settings } from './store'
import { isConnected, sendIncident, syncAll } from './drive'
import { DriveDisconnected, finishGoogle } from './google'
import { Home } from './Home'
import { Wizard } from './Wizard'
import { Detail } from './Detail'
import { Norms } from './Norms'
import { SettingsView } from './SettingsView'
import { Templates } from './TemplatesView'

const route = () => location.hash.replace(/^#\/?/, '')

export function Movil() {
  const [path, setPath] = useState(route)
  const [items, setItems] = useState<Incident[]>([])
  const [risks, setRisks] = useState<Risk[]>([])
  const [riskError, setRiskError] = useState(false)
  const [settings, setSettings] = useState<Settings>(readSettings)
  const [draft, setDraft] = useState<Incident>(() => newIncident(settings.reporter))
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState('')
  const syncing = useRef<Promise<number> | null>(null)

  const reload = useCallback(() => listIncidents().then(setItems).catch(() => setMessage('Este navegador no permite guardar incidencias. Use Chrome sin modo incógnito.')), [])
  const loadRisks = useCallback(() => fetchRisks().then((list) => { setRisks(list); setRiskError(false) }).catch(() => setRiskError(true)), [])
  useEffect(() => {
    void reload()
    void loadRisks()
    const change = () => { setPath(route()); setMessage(''); scrollTo(0, 0) }
    addEventListener('hashchange', change)
    addEventListener('online', loadRisks)
    return () => { removeEventListener('hashchange', change); removeEventListener('online', loadRisks) }
  }, [reload, loadRisks])

  const go = (next: string) => { location.hash = `/${next}` }
  const store = async (incident: Incident) => {
    const next = { ...incident, updatedAt: new Date().toISOString() }
    await saveIncident(next)
    await reload()
    return next
  }
  const keep = useCallback((next: Settings) => { writeSettings(next); setSettings(next) }, [])
  const send = async (incident: Incident, onStep: (text: string) => void) => {
    const sent = await sendIncident(settings, incident, risks, onStep)
    await saveIncident(sent)
    await reload()
  }
  /** Un solo envío a la vez: si ya hay uno en curso, se espera ese mismo. */
  const sync = () => (syncing.current ??= (async () => {
    try {
      return await syncAll(settings, await listIncidents(), risks, send, setBusy)
    } catch (error) {
      if (error instanceof DriveDisconnected) keep({ ...settings, googleToken: '' })
      throw error
    } finally {
      syncing.current = null
      setBusy('')
      await reload()
    }
  })())

  // Con Google conectado todo se guarda solo: al abrir, al registrar y al volver la señal.
  const pending = items.filter((item) => item.sync === 'pendiente').map((item) => `${item.id}${item.updatedAt}`).join()
  useEffect(() => {
    if (!settings.googleToken || !risks.length) return
    const auto = () => { if (navigator.onLine) void sync().catch((error: Error) => { if (error instanceof DriveDisconnected) setMessage(error.message) }) }
    if (pending) auto()
    addEventListener('online', auto)
    return () => removeEventListener('online', auto)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.googleToken, pending, risks.length])

  // Regreso desde la pantalla de permiso de Google: #/drive/<boleto>.
  const returning = useRef('')
  useEffect(() => {
    const ticket = path.startsWith('drive/') ? path.slice(6) : ''
    if (!ticket || returning.current === ticket) return
    returning.current = ticket
    history.replaceState(null, '', '#/ajustes')
    finishGoogle(ticket).then((googleToken) => { keep({ ...readSettings(), googleToken }); setMessage('') }).catch((error: Error) => setMessage(error.message)).finally(() => setPath('ajustes'))
  }, [path, keep])

  const [section, id] = path.split('/')
  const current = section === 'incidencia' ? items.find((item) => item.id === id) : undefined
  const editing = section === 'nueva' ? draft : section === 'editar' ? items.find((item) => item.id === id) : undefined
  const tab = (name: string, target: string, Icon: typeof BookOpen, active: boolean, primary = false) => (
    <button type="button" className={primary ? 'tab main' : 'tab'} aria-current={active ? 'page' : undefined} onClick={() => go(target)}><Icon aria-hidden="true" /><span>{name}</span></button>
  )

  return (
    <div className="app">
      <main>
        {message && <p className="note bad" role="alert">{message}</p>}
        {riskError && !risks.length && <p className="note warn">Sin conexión con el portal: ábralo una vez con internet para tener la normativa sin señal.</p>}
        {editing ? (
          <Wizard key={editing.id} initial={editing} risks={risks} onDraft={section === 'nueva' ? setDraft : undefined} onCancel={() => { setDraft(newIncident(settings.reporter)); go('') }} onSave={async (incident) => { const saved = await store({ ...incident, sync: 'pendiente' }); setDraft(newIncident(settings.reporter)); go(`incidencia/${saved.id}`) }} />
        ) : current ? (
          <Detail incident={current} risks={risks} connected={isConnected(settings)} onBack={() => go('')} onEdit={() => go(`editar/${current.id}`)} onChange={(next) => void store({ ...next, sync: 'pendiente' })} onDelete={async () => { await deleteIncident(current.id); await reload(); go('') }} onSend={(step) => send(current, step)} onSettings={() => go('ajustes')} onTemplate={(name) => go(`plantillas/${name}`)} />
        ) : section === 'plantillas' ? (
          <Templates id={id} onOpen={(name) => go(`plantillas/${name}`)} onBack={() => history.back()} />
        ) : section === 'normas' ? (
          <Norms risks={risks} />
        ) : section === 'ajustes' ? (
          <SettingsView key={settings.googleToken} settings={settings} onSave={keep} />
        ) : (
          <Home items={items} settings={settings} risks={risks} onOpen={(item) => go(`incidencia/${item}`)} onNew={() => go('nueva')} onSettings={() => go('ajustes')} onSync={sync} busy={busy} />
        )}
      </main>
      {!editing && (
        <nav className="tabs" aria-label="Secciones">
          {tab('Incidencias', '', ClipboardList, section === '' || section === 'incidencia')}
          {tab('Registrar', 'nueva', Plus, false, true)}
          {tab('Normas', 'normas', BookOpen, section === 'normas')}
          {tab('Plantillas', 'plantillas', FileText, section === 'plantillas')}
          {tab('Ajustes', 'ajustes', Settings2, section === 'ajustes')}
        </nav>
      )}
    </div>
  )
}
