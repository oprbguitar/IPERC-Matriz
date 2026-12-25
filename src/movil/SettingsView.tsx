import { useEffect, useState } from 'react'
import { Copy, ExternalLink } from 'lucide-react'
import { api, type ApiUser } from '../lib/api'
import { pingDrive, validDriveUrl } from './drive'
import { Login } from './Login'
import type { Settings } from './store'

export function SettingsView({ settings, onSave }: { settings: Settings; onSave: (settings: Settings) => void }) {
  const [data, setData] = useState(settings)
  const [notice, setNotice] = useState('')
  const [links, setLinks] = useState<{ sheetUrl: string; folderUrl: string } | null>(null)
  const [user, setUser] = useState<ApiUser | null>(null)
  const loadUser = () => void api.me().then((result) => setUser(result.user)).catch(() => undefined)
  useEffect(loadUser, [])
  const change = (patch: Partial<Settings>) => { const next = { ...data, ...patch }; setData(next); onSave(next) }
  async function copy() {
    const response = await fetch(`${import.meta.env.BASE_URL}movil-drive.gs.txt`)
    await navigator.clipboard.writeText(await response.text())
    setNotice('Código copiado.')
  }
  async function test() {
    setNotice('Probando…')
    try {
      setLinks(await pingDrive(data))
      setNotice('Conexión correcta.')
    } catch (error) {
      setLinks(null)
      setNotice(error instanceof Error ? error.message : 'No se pudo conectar.')
    }
  }
  return (
    <>
      <header className="top"><h1>Ajustes</h1></header>
      <label className="field"><span>Su nombre en los reportes</span><input value={data.reporter} onChange={(event) => change({ reporter: event.target.value })} /></label>
      <section className="panel">
        <h2>Su Google Drive</h2>
        <details open={!data.driveUrl}>
          <summary>Cómo conectarlo (una sola vez, mejor en computadora)</summary>
          <ol>
            <li>Abra en su Drive la hoja «Registro de incidencias SST» y entre a <b>Extensiones → Apps Script</b>.</li>
            <li>Borre lo que haya, pegue el código y guarde. <button type="button" className="b ghost small" onClick={() => void copy().catch(() => setNotice('No se pudo copiar.'))}><Copy aria-hidden="true" />Copiar código</button></li>
            <li>Recargue la hoja y elija el menú <b>SST Móvil → Ver llave de conexión</b>. Google le pedirá permiso.</li>
            <li>En Apps Script: <b>Implementar → Nueva implementación → Aplicación web</b>. Ejecutar como: <b>usted</b>. Acceso: <b>Cualquier usuario</b>.</li>
            <li>Pegue abajo la URL que termina en <code>/exec</code> y la llave.</li>
          </ol>
        </details>
        <label className="field"><span>URL de la aplicación web</span><input inputMode="url" autoComplete="off" value={data.driveUrl} onChange={(event) => change({ driveUrl: event.target.value.trim() })} placeholder="https://script.google.com/macros/s/…/exec" /></label>
        {data.driveUrl && !validDriveUrl(data.driveUrl) && <p className="note warn">Debe ser una dirección de script.google.com que termine en /exec.</p>}
        <label className="field"><span>Llave de conexión</span><input type="password" autoComplete="off" value={data.driveKey} onChange={(event) => change({ driveKey: event.target.value.trim() })} /></label>
        <button type="button" className="b" disabled={!validDriveUrl(data.driveUrl) || !data.driveKey} onClick={() => void test()}>Probar conexión</button>
        {notice && <p className="note" role="status">{notice}</p>}
        {links && <p className="links"><a href={links.sheetUrl} target="_blank" rel="noreferrer">Abrir hoja <ExternalLink /></a><a href={links.folderUrl} target="_blank" rel="noreferrer">Abrir fotos <ExternalLink /></a></p>}
      </section>
      {user ? (
        <section className="panel"><h2>Cuenta del Observatorio</h2><p>{user.email}</p><button type="button" className="b ghost" onClick={() => void api.logout().then(() => setUser(null))}>Cerrar sesión</button></section>
      ) : <Login onDone={loadUser} />}
      <p className="hint">Las incidencias quedan en este teléfono hasta que las envía. Las normas sugeridas son orientativas: confirme el texto oficial.</p>
    </>
  )
}
