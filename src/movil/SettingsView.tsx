import { useEffect, useState } from 'react'
import { CheckCircle2, CloudUpload, Copy, ExternalLink } from 'lucide-react'
import { api, type ApiUser } from '../lib/api'
import { pingDrive, validDriveUrl } from './drive'
import { connectGoogle, disconnectGoogle, DriveDisconnected, googleReady, googleStatus } from './google'
import { Login } from './Login'
import type { Settings } from './store'

/** Botón único: lleva a la pantalla de permiso de Google y regresa conectado. */
export function ConnectGoogle() {
  const [ready, setReady] = useState<boolean | null>(null)
  const [notice, setNotice] = useState('')
  useEffect(() => { googleReady().then(setReady).catch(() => setReady(null)) }, [])
  if (ready === false) return <p className="note">El portal todavía no tiene activada la conexión con Google. Mientras tanto, use «Excel» para guardar su registro.</p>
  return (
    <>
      <button type="button" className="b wide" onClick={() => void connectGoogle().catch((error: Error) => setNotice(error.message))}><CloudUpload aria-hidden="true" />Conectar con Google Drive</button>
      <p className="hint">Elija su correo y toque «Permitir». La app solo podrá ver los archivos que ella misma cree, no el resto de su Drive. <a href="/privacidad" target="_blank" rel="noreferrer">Privacidad</a></p>
      {notice && <p className="note bad" role="alert">{notice}</p>}
    </>
  )
}

function Connected({ token, onOff }: { token: string; onOff: () => void }) {
  const [status, setStatus] = useState<{ email: string; sheetUrl: string; folderUrl: string } | null>(null)
  const [notice, setNotice] = useState('')
  useEffect(() => {
    googleStatus(token).then(setStatus).catch((error: Error) => { if (error instanceof DriveDisconnected) onOff(); else setNotice(error.message) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])
  return (
    <>
      <p className="linked"><CheckCircle2 aria-hidden="true" /><span><b>Conectado</b>{status?.email && <small>{status.email}</small>}</span></p>
      <p>Cada incidencia se guarda sola en su Drive. Sin señal, se envía al volver la conexión con la app abierta.</p>
      {notice && <p className="note warn" role="status">{notice}</p>}
      {status && <p className="links"><a href={status.sheetUrl} target="_blank" rel="noreferrer">Abrir hoja <ExternalLink /></a><a href={status.folderUrl} target="_blank" rel="noreferrer">Abrir fotos <ExternalLink /></a></p>}
      <button type="button" className="b ghost" onClick={() => { if (window.confirm('¿Desconectar Google Drive? Lo que ya guardó se conserva.')) void disconnectGoogle(token).then(onOff).catch((error: Error) => (error instanceof DriveDisconnected ? onOff() : setNotice(error.message))) }}>Desconectar</button>
    </>
  )
}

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
        {data.googleToken ? <Connected token={data.googleToken} onOff={() => change({ googleToken: '' })} /> : <ConnectGoogle />}
        {!data.googleToken && (
          <details open={Boolean(data.driveUrl)}>
            <summary>Conectar con un script propio (avanzado)</summary>
            <ol>
              <li>Abra una hoja de cálculo de su Drive y entre a <b>Extensiones → Apps Script</b>.</li>
              <li>Borre lo que haya, pegue el código y guarde. <button type="button" className="b ghost small" onClick={() => void copy().catch(() => setNotice('No se pudo copiar.'))}><Copy aria-hidden="true" />Copiar código</button></li>
              <li>Recargue la hoja y elija el menú <b>SST Móvil → Ver llave de conexión</b>. Google le pedirá permiso.</li>
              <li>En Apps Script: <b>Implementar → Nueva implementación → Aplicación web</b>. Ejecutar como: <b>usted</b>. Acceso: <b>Cualquier usuario</b>.</li>
              <li>Pegue abajo la URL que termina en <code>/exec</code> y la llave.</li>
            </ol>
            <label className="field"><span>URL de la aplicación web</span><input inputMode="url" autoComplete="off" value={data.driveUrl} onChange={(event) => change({ driveUrl: event.target.value.trim() })} placeholder="https://script.google.com/macros/s/…/exec" /></label>
            {data.driveUrl && !validDriveUrl(data.driveUrl) && <p className="note warn">Debe ser una dirección de script.google.com que termine en /exec.</p>}
            <label className="field"><span>Llave de conexión</span><input type="password" autoComplete="off" value={data.driveKey} onChange={(event) => change({ driveKey: event.target.value.trim() })} /></label>
            <button type="button" className="b" disabled={!validDriveUrl(data.driveUrl) || !data.driveKey} onClick={() => void test()}>Probar conexión</button>
            {notice && <p className="note" role="status">{notice}</p>}
            {links && <p className="links"><a href={links.sheetUrl} target="_blank" rel="noreferrer">Abrir hoja <ExternalLink /></a><a href={links.folderUrl} target="_blank" rel="noreferrer">Abrir fotos <ExternalLink /></a></p>}
          </details>
        )}
      </section>
      {user ? (
        <section className="panel"><h2>Cuenta del Observatorio</h2><p>{user.email}</p><button type="button" className="b ghost" onClick={() => void api.logout().then(() => setUser(null))}>Cerrar sesión</button></section>
      ) : <Login onDone={loadUser} />}
      <p className="hint">Las incidencias quedan en este teléfono hasta que se envían. Las normas sugeridas son orientativas: confirme el texto oficial.</p>
    </>
  )
}
