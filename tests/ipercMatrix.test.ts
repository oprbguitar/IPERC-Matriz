import { describe, expect, it } from 'vitest'
import * as XLSX from 'xlsx-js-style'
import { hazards } from '../src/data/hazards'
import { SCENES } from '../src/data/simulatorScenes'
import { buildWorkbook } from '../src/lib/ipercExport'
import { blankRow, evaluate, isVerified, matrixFromScene, normalizeMatrix, review, rowFromLibrary, SHEET_COLUMNS, sheetRows, suggestions, type MatrixRow } from '../src/lib/ipercMatrix'

const base = { area: 'Almacén', position: 'Operador', task: 'Descargar', kind: 'rutinaria' as const }
const score = (n: number, sev: number) => ({ idx: { personas: n, procedimientos: n, capacitacion: n, exposicion: n }, sev })
const control = { id: 'c', hier: 'ingenieria' as const, text: 'Barrera', owner: 'Jefe', due: '2099-01-01', state: 'pendiente' as const, evidence: '' }
const texts = (row: MatrixRow) => review({ title: '', team: '', date: '', rows: [row] }, '2026-12-25').map((item) => item.text).join(' ')

describe('matriz IPERC', () => {
  it('no inventa puntajes: sin los cinco criterios no hay nivel', () => {
    const row = rowFromLibrary(hazards[0].id, base)!
    expect(evaluate(row.initial)).toBeNull()
    expect(evaluate(score(2, 3))).toMatchObject({ p: 8, r: 24, level: { key: 'importante' } })
    expect(suggestions(row).length).toBeGreaterThan(0)
  })

  it('la revisión señala contradicciones técnicas', () => {
    const row = { ...blankRow(base), hazard: 'Tránsito de montacargas' }
    expect(texts(row)).toContain('sin evaluación inicial')
    expect(texts({ ...row, initial: score(3, 3) })).toContain('sin controles propuestos')
    expect(texts({ ...row, initial: score(3, 3), residual: score(1, 1) })).toContain('sin ningún control que lo explique')
    expect(texts({ ...row, initial: score(3, 3), residual: score(2, 3), controls: [{ ...control, hier: 'epp' }] })).toContain('solo propone EPP')
    expect(texts({ ...row, initial: score(3, 3), residual: score(1, 2), controls: [{ ...control, due: '2026-01-01' }] })).toContain('vencidos')
    expect(texts({ ...row, initial: score(2, 2), residual: score(1, 2), controls: [control] })).toBe('')
  })

  it('el residual solo se verifica con evidencia', () => {
    const row = { ...blankRow(base), controls: [{ ...control, state: 'verificado' as const }] }
    expect(isVerified(row)).toBeFalsy()
    expect(isVerified({ ...row, controls: [{ ...row.controls[0], evidence: 'Acta 12' }] })).toBeTruthy()
  })

  it('normaliza respaldos dañados o ajenos', () => {
    for (const value of [null, [], 'x', { rows: 'no' }]) expect(normalizeMatrix(value).rows).toEqual([])
    const [row] = normalizeMatrix({ rows: [{ hazard: 5, kind: 'otra', initial: { sev: 9, idx: { personas: 2 } }, controls: [{ hier: '__proto__' }], extra: 1 }] }).rows
    expect(row).toMatchObject({ hazard: '', kind: 'rutinaria', initial: { sev: 0, idx: { personas: 2, exposicion: 0 } } })
    expect(row.controls[0].hier).toBe('administrativo')
    expect(row).not.toHaveProperty('extra')
  })

  it('el Excel lleva fórmulas y los mismos valores que la pantalla', () => {
    const matrix = matrixFromScene(SCENES[1])
    expect(review(matrix).filter((item) => item.severity === 'alta' && !item.text.includes('residual sigue'))).toEqual([])
    const sheet = buildWorkbook(matrix, {}).Sheets.IPERC
    const rows = sheetRows(matrix)
    for (const row of rows) expect(row.length).toBe(SHEET_COLUMNS.length)
    const cell = sheet[`${XLSX.utils.encode_col(SHEET_COLUMNS.indexOf('P × S'))}8`]
    expect(cell.f).toContain('*')
    expect(cell.v).toBe(rows[0][SHEET_COLUMNS.indexOf('P × S')])
  })
})
