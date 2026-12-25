/**
 * Conexión de SST Móvil con Google Drive en un toque (OAuth 2.0, código de autorización).
 *
 * - Permiso único `drive.file`: la app solo ve los archivos que ella misma crea.
 * - El token de actualización se guarda cifrado; el teléfono recibe tokens de acceso de corta duración
 *   y habla directo con Google. Ni las fotos ni las incidencias pasan por este servidor.
 * - El teléfono crea un verificador y manda solo su huella. Quien reciba el boleto de regreso no puede
 *   usarlo sin ese verificador, así que un enlace de conexión reenviado a otra persona no sirve.
 */
import { bump, ipHash } from './accounts'
import { decrypt, encrypt, type AiEnv } from './ai'
import { hmacHex, randomToken, sha256 } from './crypto'

export interface DriveEnv extends AiEnv {
  GOOGLE_CLIENT_ID?: string
  GOOGLE_CLIENT_SECRET?: string
}

const SCOPE = 'https://www.googleapis.com/auth/drive.file'
const TEN_MINUTES = 10 * 60 * 1000
const TOKEN = /^[\w-]{40,50}$/

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } })

export const driveReady = (env: DriveEnv) => Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.AI_KEY_SECRET && env.AI_KEY_SECRET.length >= 32)

let schemaReady = false
async function ensureSchema(env: DriveEnv) {
  if (schemaReady) return
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS drive_links (
      k TEXT PRIMARY KEY, refresh_enc TEXT NOT NULL, challenge TEXT, created_at INTEGER NOT NULL
    )`,
  ).run()
  schemaReady = true
}

interface State { c: string; a: 0 | 1; e: number }
const sign = (env: DriveEnv, body: string) => hmacHex(`${env.AI_KEY_SECRET}|drive-state`, body)

export async function makeState(env: DriveEnv, challenge: string, app: boolean, now = Date.now()): Promise<string> {
  const body = btoa(JSON.stringify({ c: challenge, a: app ? 1 : 0, e: now + TEN_MINUTES } satisfies State)).replace(/=+$/, '')
  return `${body}.${await sign(env, body)}`
}
export async function readState(env: DriveEnv, value: string, now = Date.now()): Promise<State | null> {
  const [body, signature] = value.split('.')
  if (!body || !signature) return null
  const expected = await sign(env, body)
  if (expected.length !== signature.length) return null
  let diff = 0
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i)
  if (diff) return null
  const state = JSON.parse(atob(body)) as State
  return state.e > now ? state : null
}

const google = (env: DriveEnv, params: Record<string, string>) =>
  fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID!, client_secret: env.GOOGLE_CLIENT_SECRET!, ...params }),
  })

/** Regreso a la app: por fragmento (no llega a registros de servidor) o por el enlace propio del APK. */
function goBack(url: URL, app: boolean, result: string): Response {
  const headers = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' }
  if (!app) return new Response(null, { status: 302, headers: { ...headers, Location: `${url.origin}/movil#/drive/${result}` } })
  const link = `sstmovil://drive/${result}`
  return new Response(
    `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>SST Móvil</title><body style="font:18px system-ui;margin:0;min-height:100vh;display:grid;place-content:center;gap:20px;text-align:center;padding:24px;background:#f2f6fb;color:#0b192c"><p>Listo. Regrese a la aplicación para terminar.</p><a href="${link}" style="padding:16px 24px;border-radius:14px;background:#1a66e8;color:#fff;font-weight:700;text-decoration:none">Volver a SST Móvil</a><script>location.href=${JSON.stringify(link)}</script></body></html>`,
    { headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8', 'X-Frame-Options': 'DENY' } },
  )
}

export async function handleDrive(request: Request, env: DriveEnv, url: URL): Promise<Response> {
  const path = url.pathname.slice('/api/drive/'.length)
  const method = request.method
  if (path === 'config' && method === 'GET') return json({ ready: driveReady(env) })
  if (!driveReady(env)) return json({ error: 'La conexión con Google todavía no está activada en el portal.' }, 503)
  await ensureSchema(env)
  const redirect = `${url.origin}/api/drive/callback`

  if (path === 'start' && method === 'GET') {
    const challenge = url.searchParams.get('c') ?? ''
    if (!TOKEN.test(challenge)) return json({ error: 'Solicitud no válida.' }, 400)
    if (!(await bump(env, `drive:${await ipHash(request, env)}`, 30, TEN_MINUTES))) return json({ error: 'Demasiados intentos. Espere diez minutos.' }, 429)
    await env.DB.prepare('DELETE FROM drive_links WHERE challenge IS NOT NULL AND created_at < ?').bind(Date.now() - TEN_MINUTES).run()
    const query = new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID!, redirect_uri: redirect, response_type: 'code', scope: SCOPE,
      access_type: 'offline', prompt: 'consent', state: await makeState(env, challenge, url.searchParams.get('app') === '1'),
    })
    return new Response(null, { status: 302, headers: { Location: `https://accounts.google.com/o/oauth2/v2/auth?${query}`, 'Cache-Control': 'no-store' } })
  }

  if (path === 'callback' && method === 'GET') {
    const state = await readState(env, url.searchParams.get('state') ?? '')
    if (!state) return goBack(url, false, 'vencido')
    const code = url.searchParams.get('code')
    if (!code) return goBack(url, state.a === 1, 'cancelado')
    const response = await google(env, { grant_type: 'authorization_code', code, redirect_uri: redirect })
    const data = (await response.json().catch(() => ({}))) as { refresh_token?: string; scope?: string; error?: string }
    if (!response.ok || !data.refresh_token) {
      console.error('drive oauth', response.status, data.error)
      return goBack(url, state.a === 1, 'error')
    }
    // En la pantalla de Google la persona puede desmarcar el permiso.
    if (!data.scope?.split(' ').includes(SCOPE)) return goBack(url, state.a === 1, 'sin-permiso')
    const ticket = randomToken()
    await env.DB.prepare('INSERT INTO drive_links (k, refresh_enc, challenge, created_at) VALUES (?, ?, ?, ?)')
      .bind(await sha256(ticket), await encrypt(env, data.refresh_token), state.c, Date.now()).run()
    return goBack(url, state.a === 1, ticket)
  }

  if (method !== 'POST') return json({ error: 'Ruta no encontrada.' }, 404)

  if (path === 'claim') {
    const body = (await request.json().catch(() => ({}))) as { ticket?: string; verifier?: string }
    if (!TOKEN.test(body.ticket ?? '') || !TOKEN.test(body.verifier ?? '')) return json({ error: 'Solicitud no válida.' }, 400)
    const token = randomToken()
    // Una sola sentencia: el boleto se usa una vez aunque lleguen dos pedidos a la vez.
    const done = await env.DB.prepare('UPDATE drive_links SET k = ?1, challenge = NULL WHERE k = ?2 AND challenge = ?3 AND created_at > ?4')
      .bind(await sha256(token), await sha256(body.ticket!), await challengeOf(body.verifier!), Date.now() - TEN_MINUTES).run()
    return done.meta.changes ? json({ token }) : json({ error: 'La conexión venció. Toque «Conectar» otra vez.' }, 410)
  }

  const bearer = request.headers.get('Authorization')?.replace(/^Bearer /, '') ?? ''
  if (!TOKEN.test(bearer)) return json({ error: 'Conecte su Drive otra vez.' }, 401)
  const key = await sha256(bearer)
  const row = await env.DB.prepare('SELECT refresh_enc FROM drive_links WHERE k = ? AND challenge IS NULL').bind(key).first<{ refresh_enc: string }>()
  if (!row) return json({ error: 'Conecte su Drive otra vez.' }, 401)
  const refresh = await decrypt(env, row.refresh_enc)
  const remove = () => env.DB.prepare('DELETE FROM drive_links WHERE k = ?').bind(key).run()

  if (path === 'token') {
    const response = await google(env, { grant_type: 'refresh_token', refresh_token: refresh })
    const data = (await response.json().catch(() => ({}))) as { access_token?: string; expires_in?: number; error?: string }
    if (data.error === 'invalid_grant') {
      await remove()
      return json({ error: 'Google retiró el permiso. Conecte su Drive otra vez.' }, 401)
    }
    if (!response.ok || !data.access_token) return json({ error: 'Google no respondió. Intente en un momento.' }, 502)
    return json({ accessToken: data.access_token, expiresIn: data.expires_in ?? 3600 })
  }
  if (path === 'disconnect') {
    await fetch('https://oauth2.googleapis.com/revoke', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ token: refresh }) }).catch(() => undefined)
    await remove()
    return json({ ok: true })
  }
  return json({ error: 'Ruta no encontrada.' }, 404)
}

/** SHA-256 en base64url: el mismo cálculo que hace el teléfono. */
export const challengeOf = async (verifier: string) => (await sha256(verifier)).replace(/[+/=]/g, (char) => ({ '+': '-', '/': '_' })[char] ?? '')
