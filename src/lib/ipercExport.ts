import * as XLSX from 'xlsx-js-style'
import { SHEET_COLUMNS, sheetRows, type Matrix } from './ipercMatrix'
import type { OrgData } from './orgStore'

const FILL: Record<string, string> = { Trivial: 'C6E7CF', Tolerable: 'DDECC4', Moderado: 'FBE3A3', Importante: 'F6C09C', Intolerable: 'F0A7A2' }
const WIDTHS = [5, 16, 18, 26, 12, 30, 28, 26, 18, 26, 9, 12, 12, 11, 6, 6, 8, 13, 12, 46, 20, 14, 14, 9, 12, 12, 11, 7, 7, 9, 14, 12]
const HEAD = 7

/** Excel con fórmulas vivas: al cambiar un índice en la hoja se recalculan P, P × S y el nivel. */
export function buildWorkbook(matrix: Matrix, org: OrgData): XLSX.WorkBook {
  const rows = sheetRows(matrix)
  const sheet = XLSX.utils.aoa_to_sheet([
    [matrix.title || 'Matriz IPERC'],
    ['Organización', '', org.razonSocial ?? '', '', 'RUC', org.ruc ?? '', 'Centro de trabajo', org.centro ?? ''],
    ['Elaborado por', '', matrix.team, '', 'Fecha', matrix.date],
    ['Método', '', 'P = personas + procedimientos + capacitación + exposición (1 a 3). Riesgo = P × S (1 a 3). R.M. 050-2013-TR, método referencial 3.'],
    ['Niveles', '', 'Trivial 4 · Tolerable 5-8 · Moderado 9-16 · Importante 17-24 · Intolerable 25-36'],
    [],
    [...SHEET_COLUMNS],
    ...rows,
  ])
  const col = (name: (typeof SHEET_COLUMNS)[number]) => XLSX.utils.encode_col(SHEET_COLUMNS.indexOf(name))
  const border = Object.fromEntries(['top', 'bottom', 'left', 'right'].map((side) => [side, { style: 'thin', color: { rgb: 'C9D3E0' } }]))
  const band = (cell: string) => `IF(${cell}="","",IF(${cell}<=4,"Trivial",IF(${cell}<=8,"Tolerable",IF(${cell}<=16,"Moderado",IF(${cell}<=24,"Importante","Intolerable")))))`
  rows.forEach((row, index) => {
    const n = HEAD + 1 + index
    const formula = (name: (typeof SHEET_COLUMNS)[number], f: string) => {
      const value = row[SHEET_COLUMNS.indexOf(name)]
      sheet[`${col(name)}${n}`] = { t: typeof value === 'number' ? 'n' : 's', v: value, f }
    }
    const block = (first: string, last: string, sev: string, p: Parameters<typeof formula>[0], risk: Parameters<typeof formula>[0], level: Parameters<typeof formula>[0]) => {
      formula(p, `IF(COUNT(${first}${n}:${last}${n})=4,SUM(${first}${n}:${last}${n}),"")`)
      formula(risk, `IF(OR(${col(p)}${n}="",${sev}${n}=""),"",${col(p)}${n}*${sev}${n})`)
      formula(level, band(`${col(risk)}${n}`))
    }
    block(col('Personas'), col('Exposición'), col('S'), 'P', 'P × S', 'Nivel')
    block(col('Personas (res.)'), col('Exposición (res.)'), col('S (res.)'), 'P (res.)', 'P × S (res.)', 'Nivel residual')
    formula('Significativo', `IF(${col('P × S')}${n}="","",IF(${col('P × S')}${n}>=9,"Sí","No"))`)
    SHEET_COLUMNS.forEach((name, c) => {
      const cell = (sheet[XLSX.utils.encode_cell({ r: n - 1, c })] ??= { t: 's', v: '' })
      const level = name === 'Nivel' || name === 'Nivel residual' ? FILL[String(row[c])] : undefined
      cell.s = { alignment: { wrapText: true, vertical: 'top' }, border, font: { sz: 10 }, ...(level ? { fill: { fgColor: { rgb: level } } } : {}) }
    })
  })
  SHEET_COLUMNS.forEach((_, c) => {
    sheet[XLSX.utils.encode_cell({ r: HEAD - 1, c })].s = { font: { bold: true, color: { rgb: 'FFFFFF' }, sz: 10 }, fill: { fgColor: { rgb: '16324D' } }, alignment: { wrapText: true, vertical: 'center' }, border }
  })
  sheet.A1.s = { font: { bold: true, sz: 15 } }
  sheet['!cols'] = WIDTHS.map((wch) => ({ wch }))
  sheet['!autofilter'] = { ref: `A${HEAD}:${XLSX.utils.encode_col(SHEET_COLUMNS.length - 1)}${HEAD + Math.max(1, rows.length)}` }
  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, sheet, 'IPERC')
  return book
}

export function downloadMatrix(matrix: Matrix, org: OrgData): void {
  XLSX.writeFile(buildWorkbook(matrix, org), 'matriz-iperc.xlsx')
}
