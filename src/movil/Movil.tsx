import { useCallback, useEffect, useState } from 'react'
import { BookOpen, ClipboardList, Plus, Settings2 } from 'lucide-react'
import { newIncident, type Incident, type Risk } from './model'
import { deleteIncident, fetchRisks, listIncidents, readSettings, saveIncident, writeSettings, type Settings } from './store'
import { sendIncident } from './drive'
import { Home } from './Home'
import { Wizard } from './Wizard'
import { Detail } from './Detail'
import { Norms } from './Norms'
import { SettingsView } from './SettingsView'

const route = () => location.hash.replace(/^#\/?/, '')

export function Movil() {
  const [path, setPath] = useState(route)
  const [items, setItems] = useState<Incident[]>([])
  const [risks, setRisks] = useState<Risk[]>([])
  const [riskError, setRiskError] = useState(false)
  const [settings, setSettings] = useState<Settings>(readSettings)
  const [draft, setDraft] = useState<Incident>(() => newIncident(settings.reporter))
  const [message, setMessage] = useState('')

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
  const send = async (incident: Incident, onStep: (text: string) => void) => {
    const sent = await sendIncident(settings, incident, risks, onStep)
    await saveIncident(sent)
    await reload()
  }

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
          <Detail incident={current} risks={risks} connected={Boolean(settings.driveUrl && settings.driveKey)} onBack={() => go('')} onEdit={() => go(`editar/${current.id}`)} onChange={(next) => void store({ ...next, sync: 'pendiente' })} onDelete={async () => { await deleteIncident(current.id); await reload(); go('') }} onSend={(step) => send(current, step)} onSettings={() => go('ajustes')} />
        ) : section === 'normas' ? (
          <Norms risks={risks} />
        ) : section === 'ajustes' ? (
          <SettingsView settings={settings} onSave={(next) => { writeSettings(next); setSettings(next) }} />
        ) : (
          <Home items={items} settings={settings} risks={risks} onOpen={(item) => go(`incidencia/${item}`)} onNew={() => go('nueva')} onSettings={() => go('ajustes')} onSend={send} onReload={reload} />
        )}
      </main>
      {!editing && (
        <nav className="tabs" aria-label="Secciones">
          {tab('Incidencias', '', ClipboardList, section === '' || section === 'incidencia')}
          {tab('Registrar', 'nueva', Plus, false, true)}
          {tab('Normas', 'normas', BookOpen, section === 'normas')}
          {tab('Ajustes', 'ajustes', Settings2, section === 'ajustes')}
        </nav>
      )}
    </div>
  )
}
