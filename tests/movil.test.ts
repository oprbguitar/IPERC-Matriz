import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { validDriveUrl } from '../src/movil/drive'
import { measure } from '../src/movil/image'
import { controlsFor, evaluate, newIncident, normsFor, REPORT_COLUMNS, suggestRisks, toRow, type Risk } from '../src/movil/model'
import { riskLibrary } from '../worker/catalogApi'

const risks = riskLibrary() as unknown as Risk[]

describe('SST Móvil', () => {
  it('cada riesgo del portal llega con normas y controles', () => {
    expect(risks.length).toBeGreaterThan(15)
    for (const risk of risks) {
      expect(risk.normas.length, risk.id).toBeGreaterThan(0)
      expect(risk.controls.length, risk.id).toBeGreaterThan(0)
      for (const norm of risk.normas) expect(norm.enlace, `${risk.id} ${norm.id}`).toMatch(/^https:\/\/|^$/)
    }
  })
  it('sugiere por la descripción y no inventa cuando no hay palabras útiles', () => {
    expect(suggestRisks('cable eléctrico pelado', risks)[0].name).toMatch(/eléctric/i)
    expect(suggestRisks('trabajador en andamio sin baranda', risks).map((item) => item.id)).toContain('caida-distinto-nivel')
    expect(suggestRisks('', risks)).toEqual([])
    expect(suggestRisks('xyzw qwrt', risks)).toEqual([])
  })
  it('normas sin repetir, controles del peligro y fila completa', () => {
    const incident = { ...newIncident('Ana', new Date('2026-12-25T15:00:00Z')), findings: [{ riskId: 'caida-distinto-nivel', name: 'Caídas a distinto nivel', evidence: '' }], score: { personas: 2, procedimientos: 3, capacitacion: 2, exposicion: 3, severidad: 3 } }
    const ids = normsFor(incident, risks).map((norm) => norm.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.length).toBeGreaterThan(0)
    expect(controlsFor(incident, risks).length).toBeGreaterThan(3)
    expect(evaluate(incident.score)).toMatchObject({ p: 10, r: 30, level: { key: 'intolerable' } })
    const row = toRow(incident, risks)
    expect(row).toHaveLength(REPORT_COLUMNS.length)
    expect(row[REPORT_COLUMNS.indexOf('Estado')]).toBe('Abierta')
    expect(incident.id).toMatch(/^INC-[0-9A-Z-]{10,40}$/)
    expect(evaluate(newIncident().score)).toBeNull()
  })
  it('solo envía a despliegues de Apps Script', () => {
    expect(validDriveUrl('https://script.google.com/macros/s/AKfycbx1234567890abcdefgh/exec')).toBe(true)
    for (const bad of ['http://script.google.com/macros/s/AKfycbx1234567890abcdefgh/exec', 'https://script.google.com.evil.io/macros/s/AKfycbx1234567890abcdefgh/exec', 'https://evil.io/?https://script.google.com/macros/s/AKfycbx1234567890abcdefgh/exec']) expect(validDriveUrl(bad)).toBe(false)
  })
  it('distingue una imagen nítida de una borrosa', () => {
    const size = 32
    const sharp = Float32Array.from({ length: size * size }, (_, i) => ((i % size) % 2 ? 255 : 0))
    const flat = new Float32Array(size * size).fill(120)
    expect(measure(sharp, size, size).sharpness).toBeGreaterThan(1000)
    expect(measure(flat, size, size)).toEqual({ sharpness: 0, light: 120 })
  })
  it('el script de Drive exige llave, valida el identificador y neutraliza fórmulas', () => {
    const rows: unknown[][] = []
    const range = (r: number) => ({ setValues: (v: unknown[][]) => { rows[r - 1] = v[0]; return range(r) }, setVerticalAlignment: () => range(r), setWrap: () => range(r), setFontWeight: () => range(r), setBackground: () => range(r), setFontColor: () => range(r), getValues: () => rows.slice(r - 1) })
    const sheet = { getLastRow: () => rows.length, appendRow: (v: unknown[]) => rows.push(v), getRange: range, setFrozenRows() {}, setFrozenColumns() {}, getSheetId: () => 7 }
    const env = {
      PropertiesService: { getScriptProperties: () => ({ getProperty: (k: string) => (k === 'LLAVE' ? 'buena' : 'x') }) },
      SpreadsheetApp: { getActive: () => ({ getSheetByName: () => sheet, getUrl: () => 'https://hoja/edit' }) },
      LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
      ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (text: string) => ({ setMimeType: () => text }) },
    }
    const doPost = new Function(...Object.keys(env), `${readFileSync('public/movil-drive.gs.txt', 'utf8')}\nreturn doPost`)(...Object.values(env)) as (e: object) => string
    const send = (body: object) => JSON.parse(doPost({ postData: { contents: JSON.stringify(body) } }))
    const id = 'INC-20261225-100000-ABC'
    expect(send({ key: 'mala', action: 'list' })).toMatchObject({ ok: false })
    expect(send({ key: 'buena', action: 'constructor' })).toMatchObject({ ok: false })
    expect(send({ key: 'buena', action: 'save', id: '../x', columns: ['ID'], row: ['x'] })).toMatchObject({ ok: false })
    expect(send({ key: 'buena', action: 'save', id, columns: ['ID', 'Fecha', 'Estado'], row: [id, '=IMPORTXML(1)', 'Abierta'], photos: [] })).toMatchObject({ ok: true })
    expect(rows[1][1]).toBe("'=IMPORTXML(1)")
    send({ key: 'buena', action: 'save', id, columns: ['ID', 'Fecha', 'Estado'], row: [id, 'x', 'Cerrada'], photos: [] })
    expect(rows).toHaveLength(2)
    expect(send({ key: 'buena', action: 'list' }).items).toEqual([{ id, status: 'Cerrada' }])
  })
})
