import { afterEach, describe, expect, it, vi } from 'vitest'
import XLSX from 'xlsx-js-style'
import { FORMATS } from '../src/catalog/formats'
import { newIncident, REPORT_COLUMNS, type Incident, type Risk } from '../src/movil/model'
import { buildFile, formatsFor, sheetFor, TEMPLATES } from '../src/movil/templates'
import { riskLibrary } from '../worker/catalogApi'
import { challengeOf, handleDrive, makeState, readState, type DriveEnv } from '../worker/driveOAuth'

const risks = riskLibrary() as unknown as Risk[]
const incident: Incident = {
  ...newIncident('Ana', new Date('2026-12-25T15:00:00Z')), place: 'Taller', description: 'Cable pelado & <mojado>',
  findings: [{ riskId: 'contacto-electrico', name: 'Contacto eléctrico', evidence: '' }], score: { personas: 1, procedimientos: 3, capacitacion: 2, exposicion: 3, severidad: 3 },
  applied: ['Retirar el cable'], planned: [{ text: 'Instalar diferencial', owner: 'Luis', due: '2027-01-08' }],
}

describe('plantillas del móvil', () => {
  it('cubre todos los formatos propios editables y cada campo tiene ejemplo', () => {
    expect(TEMPLATES.map((item) => item.format.id).sort()).toEqual(FORMATS.filter((item) => item.origin === 'propio' && (item.columns || item.fields)).map((item) => item.id).sort())
    for (const { format, fields, help } of TEMPLATES) {
      expect(Object.keys(help.example).sort(), format.id).toEqual(fields.map((field) => field.key).sort())
      for (const field of fields) if (field.options) expect(field.options, `${format.id} ${field.key}`).toContain(help.example[field.key])
    }
  })
  it('orienta el formato según el caso y siempre existe la plantilla', () => {
    const ids = (patch: Partial<Incident>) => formatsFor({ ...incident, ...patch }).map((item) => item.id)
    expect(ids({})).toEqual(['reg-inspecciones', 'plan-accion-form', 'permiso-alto-riesgo', 'reg-capacitacion'])
    expect(ids({ kind: 'accidente' }).slice(0, 2)).toEqual(['reg-accidentes', 'investigacion-form'])
    for (const kind of ['condicion', 'acto', 'incidente', 'accidente'] as const) for (const risk of risks) for (const id of ids({ kind, findings: [{ riskId: risk.id, name: risk.name, evidence: '' }] })) expect(TEMPLATES.some((item) => item.format.id === id), id).toBe(true)
  })
  it('llena el Excel con la incidencia y deja en blanco lo que no se sabe', async () => {
    const template = TEMPLATES.find((item) => item.format.id === 'plan-accion-form')!
    const { blob, name } = await buildFile(template, { incident, risks })
    expect(name).toMatch(/^plan-accion-INC-.+\.xlsx$/)
    const book = XLSX.read(new Uint8Array(await blob.arrayBuffer()))
    const rows = XLSX.utils.sheet_to_json<string[]>(book.Sheets.Plantilla, { header: 1 })
    const row = rows.find((item) => item.includes('Instalar diferencial'))!
    expect(row).toEqual(expect.arrayContaining(['Contacto eléctrico', 'Luis', '08/01/2027']))
    expect(sheetFor(template, { incident, risks }).rows[0][1]).toBe('')
    expect(book.SheetNames).toEqual(['Plantilla', 'Cómo llenarla'])
  })
  it('genera un Word válido y escapa el texto', async () => {
    const { blob, name } = await buildFile(TEMPLATES.find((item) => item.format.id === 'investigacion-form')!, { incident, risks })
    expect(name).toMatch(/\.docx$/)
    const zip = XLSX.CFB.read(new Uint8Array(await blob.arrayBuffer()), { type: 'array' })
    const text = new TextDecoder().decode(new Uint8Array(XLSX.CFB.find(zip, '/word/document.xml')!.content as unknown as ArrayLike<number>))
    expect(text).toContain('Cable pelado &amp; &lt;mojado&gt;')
    expect(text).not.toContain('undefined')
  })
})

/** D1 mínimo para las cuatro sentencias de drive_links. */
function fakeEnv(): DriveEnv & { rows: Map<string, { refresh_enc: string; challenge: string | null; created_at: number }> } {
  const rows = new Map<string, { refresh_enc: string; challenge: string | null; created_at: number }>()
  const prepare = (sql: string) => {
    let args: unknown[] = []
    const statement = {
      bind: (...values: unknown[]) => { args = values; return statement },
      first: async () => (sql.includes('FROM drive_links') && rows.get(args[0] as string)?.challenge === null ? rows.get(args[0] as string) : null),
      run: async () => {
        if (sql.startsWith('INSERT INTO drive_links')) rows.set(args[0] as string, { refresh_enc: args[1] as string, challenge: args[2] as string, created_at: args[3] as number })
        if (sql.startsWith('DELETE FROM drive_links WHERE k')) rows.delete(args[0] as string)
        if (sql.startsWith('UPDATE drive_links')) {
          const row = rows.get(args[1] as string)
          if (!row || row.challenge !== args[2] || row.created_at <= (args[3] as number)) return { meta: { changes: 0 } }
          rows.delete(args[1] as string)
          rows.set(args[0] as string, { ...row, challenge: null })
          return { meta: { changes: 1 } }
        }
        return { meta: { changes: 0 } }
      },
    }
    return statement
  }
  return { rows, DB: { prepare } as unknown as D1Database, AI_KEY_SECRET: 'x'.repeat(40), GOOGLE_CLIENT_ID: 'id', GOOGLE_CLIENT_SECRET: 'secreto' }
}

describe('conexión con Google Drive', () => {
  afterEach(() => vi.unstubAllGlobals())
  const origin = 'https://sst.example'
  const ask = (env: DriveEnv, path: string, body?: object, bearer?: string) => {
    const url = new URL(`${origin}/api/drive/${path}`)
    return handleDrive(new Request(url, { method: body ? 'POST' : 'GET', ...(body && { body: JSON.stringify(body) }), headers: bearer ? { Authorization: `Bearer ${bearer}` } : {} }), env, url)
  }
  const verifier = 'v'.repeat(43)

  it('sin credenciales configuradas lo dice y no falla', async () => {
    const env = { ...fakeEnv(), GOOGLE_CLIENT_ID: undefined }
    expect(await (await ask(env, 'config')).json()).toEqual({ ready: false })
    expect((await ask(env, `start?c=${verifier}`)).status).toBe(503)
  })
  it('pide solo drive.file y rechaza un estado alterado o vencido', async () => {
    const env = fakeEnv()
    const target = new URL((await ask(env, `start?c=${await challengeOf(verifier)}`)).headers.get('Location')!)
    expect(target.origin).toBe('https://accounts.google.com')
    expect(target.searchParams.get('scope')).toBe('https://www.googleapis.com/auth/drive.file')
    const state = target.searchParams.get('state')!
    expect(await readState(env, state)).toMatchObject({ a: 0 })
    expect(await readState(env, `${state.slice(0, -1)}${state.endsWith('0') ? '1' : '0'}`)).toBeNull()
    expect(await readState(env, state, Date.now() + 11 * 60_000)).toBeNull()
    expect((await ask(env, 'callback?code=x&state=falso.falso')).headers.get('Location')).toBe(`${origin}/movil#/drive/vencido`)
  })
  it('el boleto sirve una vez y solo con el verificador del teléfono; el token de Google nunca sale', async () => {
    const env = fakeEnv()
    const calls: string[] = []
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      const body = String(init.body)
      calls.push(`${url} ${body}`)
      if (body.includes('authorization_code')) return Response.json({ refresh_token: 'RT-secreto', scope: 'https://www.googleapis.com/auth/drive.file' })
      return Response.json({ access_token: 'AT', expires_in: 3599 })
    })
    const state = await makeState(env, await challengeOf(verifier), false)
    const location = (await ask(env, `callback?code=abc&state=${encodeURIComponent(state)}`)).headers.get('Location')!
    const ticket = location.split('#/drive/')[1]
    expect(JSON.stringify([...env.rows])).not.toMatch(new RegExp(`RT-secreto|${ticket}`))
    expect((await ask(env, 'claim', { ticket, verifier: 'z'.repeat(43) })).status).toBe(410)
    expect((await ask(env, 'token', {}, ticket)).status).toBe(401)
    const { token } = (await (await ask(env, 'claim', { ticket, verifier })).json()) as { token: string }
    expect((await ask(env, 'claim', { ticket, verifier })).status).toBe(410)
    expect(await (await ask(env, 'token', {}, token)).json()).toEqual({ accessToken: 'AT', expiresIn: 3599 })
    expect((await ask(env, 'token', {}, 'q'.repeat(43))).status).toBe(401)
    expect((await ask(env, 'disconnect', {}, token)).status).toBe(200)
    expect(calls.at(-1)).toContain('revoke')
    expect(env.rows.size).toBe(0)
  })
  it('avisa si no se marcó el permiso y olvida un permiso retirado', async () => {
    const env = fakeEnv()
    vi.stubGlobal('fetch', async () => Response.json({ refresh_token: 'RT', scope: 'openid' }))
    const state = encodeURIComponent(await makeState(env, await challengeOf(verifier), false))
    expect((await ask(env, `callback?code=abc&state=${state}`)).headers.get('Location')).toContain('sin-permiso')
    expect((await ask(env, `callback?error=access_denied&state=${state}`)).headers.get('Location')).toContain('cancelado')
    expect(env.rows.size).toBe(0)
  })
  it('crea carpeta y hoja, no duplica la fila y manda el texto sin ejecutar fórmulas', async () => {
    const files: Array<{ id: string; key: string }> = []
    const table: string[][] = []
    const raw: string[] = []
    let tab = 'Hoja 1'
    vi.stubGlobal('fetch', async (input: string, init: RequestInit = {}) => {
      const url = decodeURIComponent(input)
      const link = (id: string) => ({ id, webViewLink: `https://drive/${id}` })
      if (url.includes('/api/drive/token')) return Response.json({ accessToken: 'AT', expiresIn: 3600 })
      if (url.includes('files?q=')) { const key = url.replace(/\+/g, ' ').match(/value='([^']+)'/)![1]; return Response.json({ files: files.filter((file) => file.key === key).map((file) => link(file.id)) }) }
      if (url.includes('/upload/')) { files.push({ id: 'foto', key: `${incident.id}_f1` }); return Response.json(link('foto')) }
      if (url.includes('/drive/v3/files')) { const key = JSON.parse(String(init.body)).appProperties.sst as string; files.push({ id: key, key }); return Response.json(link(key)) }
      if (url.includes(':batchUpdate')) { tab = 'Incidencias'; table.push([...REPORT_COLUMNS]); return Response.json({}) }
      if (url.includes('fields=sheets')) return Response.json({ sheets: [{ properties: { sheetId: 0, title: tab } }] })
      if (init.method) raw.push(url)
      if (url.includes(':append')) { expect(url).toContain('insertDataOption=OVERWRITE'); table.push(JSON.parse(String(init.body)).values[0]); return Response.json({ updates: { updatedRange: `Incidencias!A${table.length}:X${table.length}` } }) }
      if (init.method === 'PUT') { table[Number(url.match(/!A(\d+)/)![1]) - 1] = JSON.parse(String(init.body)).values[0]; return Response.json({}) }
      return Response.json({ values: url.includes('A2:C') ? table.slice(1) : table.map((row) => [row[0]]) })
    })
    const { sendIncident } = await import('../src/movil/drive')
    const settings = { reporter: '', driveUrl: '', driveKey: '', googleToken: 't' }
    const photos = [{ id: 'f1', blob: new Blob(['x'], { type: 'image/jpeg' }), note: '' }]
    const first = await sendIncident(settings, { ...incident, photos }, risks, () => undefined)
    expect(first).toMatchObject({ sync: 'enviada', driveUrl: expect.stringContaining('range=A2') })
    await sendIncident(settings, { ...incident, photos, status: 'cerrada' }, risks, () => undefined) // Sin url: simula un corte tras subir.
    expect(table).toHaveLength(2)
    expect(table[1][2]).toBe('Cerrada')
    expect(table[1].at(-1)).toBe('https://drive/foto')
    expect(files.map((file) => file.key)).toEqual(['carpeta', 'evidencias', 'libro', `${incident.id}_f1`])
    expect(raw.every((url) => url.includes('valueInputOption=RAW'))).toBe(true)
  })
})
