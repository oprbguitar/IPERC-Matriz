import { useRef, useState, type FormEvent } from 'react'
import { api } from '../lib/api'
import { solveGuard } from '../lib/guard'

export function Login({ onDone, onCancel }: { onDone: () => void; onCancel?: () => void }) {
  const started = useRef(0)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api.login(email, password, await solveGuard(started.current || Date.now() - 5000))
      onDone()
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'No se pudo ingresar.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="panel" onSubmit={(event) => void submit(event)} onFocus={() => { started.current ||= Date.now() }}>
      <h2>Ingrese con su cuenta del Observatorio</h2>
      <label className="field"><span>Correo</span><input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
      <label className="field"><span>Clave</span><input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
      {error && <p className="note bad" role="alert">{error}</p>}
      <div className="row"><button type="submit" className="b" disabled={busy}>{busy ? 'Ingresando…' : 'Ingresar'}</button>{onCancel && <button type="button" className="b ghost" onClick={onCancel}>Seguir sin IA</button>}</div>
    </form>
  )
}
