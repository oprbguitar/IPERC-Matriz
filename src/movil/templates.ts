import { FORMATS, NATURE_LABELS, type FormatField, type FormatItem } from '../catalog/formats'
import { evaluate, KINDS, normsFor, STATUSES, type Incident, type Risk } from './model'

/**
 * Plantillas del móvil: toma los formatos del catálogo y les agrega lo que falta en campo, que es saber cómo se escriben.
 * Cada campo lleva un ejemplo; son casos inventados y así se rotulan en el archivo.
 */
type Row = Record<string, string>
interface Help { when: string; tip: string; example: Row }

const HELP: Record<string, Help> = {
  'reg-inspecciones': {
    when: 'Al recorrer un área y encontrar una condición o un acto inseguro.',
    tip: 'Escriba lo que ve, no lo que supone: qué, dónde y cuánto.',
    example: { area: 'Taller de mantenimiento, banco 2', hallazgo: 'Extensión eléctrica con cobre expuesto, tendida sobre un charco de 1 m, en uso con un esmeril.', riesgo: 'Importante', accion: 'Se desconectó y retiró la extensión; se secó el piso.', responsable: 'Jefe de mantenimiento', cierre: '2026-12-25' },
  },
  'plan-accion-form': {
    when: 'Cuando una medida queda pendiente y alguien debe cumplirla.',
    tip: 'Una acción por fila, con una sola persona responsable y una fecha.',
    example: { hallazgo: 'Extensión eléctrica dañada en uso', causa: 'No se revisan las extensiones antes de usarlas', accion: 'Instalar interruptor diferencial en el tablero del taller', responsable: 'Jefe de mantenimiento', plazo: '2027-01-08', evidencia: 'Foto del tablero y prueba del diferencial', eficacia: 'Pendiente' },
  },
  'ats-form': {
    when: 'Antes de empezar una tarea, junto con quienes la harán.',
    tip: 'Divida la tarea en 4 a 8 pasos y dé a cada peligro su propio control.',
    example: { paso: 'Conectar el esmeril a la toma', peligro: 'Contacto eléctrico por cable dañado', control: 'Revisar el cable y el enchufe; usar toma con diferencial', responsable: 'Operario' },
  },
  'permiso-alto-riesgo': {
    when: 'Antes de trabajar en altura, en caliente, en espacio confinado, con energía peligrosa, en izaje o excavación.',
    tip: 'Se firma en el lugar y antes de empezar. Vence al terminar el turno o si cambian las condiciones.',
    example: { tipo: 'Energía peligrosa (LOTO)', verificaciones: 'Tablero T-2 desenergizado, con candado y tarjeta. Ausencia de tensión comprobada con multímetro.', equipo: '2 electricistas autorizados; guantes dieléctricos revisados hoy.', autoriza: 'Supervisor de turno', cierre: 'Trabajo terminado a las 16:20. Candados retirados y área ordenada.' },
  },
  'reg-accidentes': {
    when: 'Ante todo accidente, incidente peligroso, incidente o enfermedad ocupacional.',
    tip: 'Use un código en lugar del nombre y no anote diagnósticos médicos.',
    example: { fechaEvento: '2026-12-25', tipo: 'Incidente', trabajador: 'T-014', descripcion: 'El operario sintió un hormigueo al tomar la extensión. Soltó el equipo y no tuvo lesión.', causas: 'Aislamiento roto y piso mojado; no hubo revisión previa del equipo.', medidas: 'Retirar la extensión y revisar todas las del taller.', responsable: 'Jefe de mantenimiento', plazo: '2026-12-28' },
  },
  'investigacion-form': {
    when: 'Después de un accidente o incidente, para saber por qué ocurrió.',
    tip: 'Pregunte «¿por qué?» hasta llegar a una falla de gestión. «Descuido del trabajador» no es una causa básica.',
    example: { hechos: '25/12/2026, 10:15, taller. El operario T-014 tomó una extensión conectada, con el aislamiento roto, sobre piso mojado.', cronologia: '10:05 se derrama agua. 10:10 se tiende la extensión. 10:15 ocurre el evento. 10:16 se corta la energía.', inmediatas: 'Condición: cable sin aislamiento y piso mojado. Acto: uso de un equipo sin revisarlo.', basicas: 'No existe revisión periódica de extensiones; no hay repuestos disponibles.', sistema: 'La matriz IPERC no incluía extensiones eléctricas portátiles.', medidas: 'Crear lista de revisión semanal. Responsable: mantenimiento. Plazo: 08/01/2027.' },
  },
  'reg-equipos': {
    when: 'Al entregar EPP o revisar extintores, botiquines y otros equipos de emergencia.',
    tip: 'Anote modelo o talla. La firma confirma la entrega; el uso se verifica aparte.',
    example: { equipo: 'Guantes dieléctricos clase 0, talla 9', entregadoA: 'T-014, taller', fecha: '2026-12-26', estado: 'Nuevo; próxima revisión 26/06/2027', firma: '(firma)' },
  },
  'reg-capacitacion': {
    when: 'Al dar una inducción, charla, entrenamiento o simulacro.',
    tip: 'Adjunte la lista firmada y una pregunta de comprobación.',
    example: { tema: 'Revisión de extensiones y herramientas eléctricas', tipo: 'Capacitación', fecha: '2026-12-28', horas: '1', capacitador: 'Supervisor de SST', participantes: '12' },
  },
  'reg-monitoreo': {
    when: 'Al medir ruido, polvo, iluminación u otro agente, o al evaluar ergonomía.',
    tip: 'Sin método, instrumento y calibración, el resultado no se puede defender.',
    example: { agente: 'Ruido', puesto: 'Esmerilado', metodo: 'Dosimetría de jornada; dosímetro con calibración vigente', resultado: '88 dBA (ejemplo)', referencia: 'Valor de la norma aplicable', medida: 'Encerrar la fuente y reducir el tiempo de exposición' },
  },
  'reg-emo': {
    when: 'Al controlar que cada puesto tenga su examen médico al día.',
    tip: 'Solo la aptitud. El diagnóstico es confidencial y queda con el médico ocupacional.',
    example: { trabajador: 'T-014', tipo: 'Periódico', fecha: '2026-11-10', aptitud: 'Apto', proximo: '2028-11-10' },
  },
  'reg-estadisticas': {
    when: 'Al cierre de cada mes.',
    tip: 'Indique siempre la fórmula y la base usadas en los índices.',
    example: { mes: 'Diciembre 2026', hht: '9600', accidentes: '0', dias: '0', if: '0', is: '0' },
  },
  'reg-auditorias': {
    when: 'Al auditar el sistema de gestión.',
    tip: 'Cite el requisito incumplido y la evidencia que lo demuestra.',
    example: { fecha: '2026-12-15', auditor: 'Auditor externo registrado', noConformidad: 'La matriz IPERC del taller no incluye equipos eléctricos portátiles.', accion: 'Actualizar la matriz con participación de los trabajadores', cierre: '2027-01-15' },
  },
  'acta-comite-form': {
    when: 'En cada reunión del Comité o con el Supervisor de SST.',
    tip: 'Empiece por revisar los acuerdos anteriores.',
    example: { acuerdo: 'Revisar todas las extensiones eléctricas de la sede', responsable: 'Mantenimiento', plazo: '2027-01-08', estado: 'Pendiente' },
  },
  'politica-sst-form': {
    when: 'Al iniciar el sistema de gestión o cuando cambia la dirección.',
    tip: 'Breve, fechada y firmada por la máxima autoridad. Debe estar a la vista.',
    example: { compromisos: 'Proteger la vida y la salud de quienes trabajan aquí; cumplir la normativa; consultar a los trabajadores; mejorar cada año.', objetivos: 'Revisar el 100 % de los equipos eléctricos portátiles cada mes.', firmante: 'Gerente general' },
  },
  'linea-base': {
    when: 'Antes de planificar, para saber qué se cumple y qué falta.',
    tip: '«Cumple» solo si puede mostrar la evidencia.',
    example: { requisito: 'Matriz IPERC por puesto, actualizada en el último año', estado: 'Parcial', evidencia: 'Matriz de marzo de 2026; falta el taller', accion: 'Completar el taller antes del 15/01/2027' },
  },
  'contratistas-form': {
    when: 'Antes de que un tercero ingrese a trabajar.',
    tip: 'Revise que la cobertura incluya a las personas y las fechas del trabajo.',
    example: { contratista: 'Servicios Eléctricos Ejemplo S.A.C.', sctr: 'Sí', iperc: 'Sí', induccion: 'No', observaciones: 'No ingresa hasta completar la inducción' },
  },
  'ergonomia-form': {
    when: 'En puestos con carga, posturas forzadas, movimientos repetidos o pantallas.',
    tip: 'Elija el método según la tarea, no al revés.',
    example: { puesto: 'Almacén, descarga de sacos', factor: 'Carga manual', metodo: 'NIOSH', resultado: 'Índice 1,8 (ejemplo)', control: 'Mesa elevadora y rotación cada hora', reevaluacion: '2027-03-25' },
  },
  'teletrabajo-form': {
    when: 'Al iniciar el teletrabajo o cambiar de lugar.',
    tip: 'La llena quien teletrabaja; el empleador revisa y responde.',
    example: { item: 'La pantalla queda a la altura de los ojos', cumple: 'No', recomendacion: 'Elevar la portátil y usar teclado externo' },
  },
}

export interface MobileTemplate { format: FormatItem; help: Help; fields: FormatField[]; kind: 'excel' | 'word'; nature: string }
export const TEMPLATES: MobileTemplate[] = Object.entries(HELP).flatMap(([id, help]) => {
  const format = FORMATS.find((item) => item.id === id)
  const fields = format?.columns ?? format?.fields
  return format && fields ? [{ format, help, fields, kind: format.columns ? 'excel' : 'word', nature: NATURE_LABELS[format.nature] }] : []
})

const HIGH_RISK: Record<string, string> = { 'caida-distinto-nivel': 'Altura', 'espacios-confinados': 'Espacio confinado', 'trabajos-caliente': 'En caliente', 'contacto-electrico': 'Energía peligrosa (LOTO)' }
const ERGO = new Set(['manipulacion-cargas', 'posturas-forzadas', 'movimientos-repetitivos'])
const AGENTS = new Set(['ruido-ocupacional', 'exposicion-quimicos', 'polvo-silice', 'estres-termico', 'radiacion-uv'])

/** Qué formato conviene para esta incidencia y por qué. En orden de uso. */
export function formatsFor(incident: Incident): Array<{ id: string; why: string }> {
  const ids = incident.findings.map((item) => item.riskId ?? '')
  const out: Array<{ id: string; why: string }> = []
  if (incident.kind === 'accidente' || incident.kind === 'incidente') {
    out.push({ id: 'reg-accidentes', why: 'Todo accidente o incidente se anota en este registro obligatorio.' })
    out.push({ id: 'investigacion-form', why: 'Sirve para hallar las causas y evitar que se repita.' })
  } else out.push({ id: 'reg-inspecciones', why: 'Deja constancia del hallazgo en un registro obligatorio.' })
  if (incident.planned.length) out.push({ id: 'plan-accion-form', why: 'Tiene medidas por hacer: asigne responsable y plazo.' })
  const high = ids.find((id) => HIGH_RISK[id])
  if (high) out.push({ id: 'permiso-alto-riesgo', why: `Si la tarea es de alto riesgo (${HIGH_RISK[high].charAt(0).toLowerCase()}${HIGH_RISK[high].slice(1)}), autorícela por escrito antes de reanudarla.` })
  if (incident.kind === 'acto' || incident.score.capacitacion > 1) out.push({ id: 'reg-capacitacion', why: 'La capacitación es insuficiente: registre la charla o el entrenamiento.' })
  if (ids.some((id) => ERGO.has(id))) out.push({ id: 'ergonomia-form', why: 'Hay carga física: evalúe el puesto con un método.' })
  if (ids.some((id) => AGENTS.has(id))) out.push({ id: 'reg-monitoreo', why: 'Hay un agente que debe medirse.' })
  if (!out.some((item) => item.id === 'plan-accion-form')) out.push({ id: 'ats-form', why: 'Analice la tarea con el equipo antes de volver a hacerla.' })
  return out
}

const LEVEL: Record<string, string> = { trivial: 'Bajo', tolerable: 'Bajo', moderado: 'Moderado', importante: 'Importante', intolerable: 'Intolerable' }
/** 2026-12-25 → 25/12/2026, solo en campos de fecha. */
export const show = (field: FormatField, value = '') => (field.type === 'date' ? value.replace(/^(\d{4})-(\d\d)-(\d\d)$/, '$3/$2/$1') : value)
const day = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/Lima' })

/** Filas ya llenas con lo registrado. Lo que la incidencia no dice queda en blanco: no se inventa. */
export function rowsFrom(id: string, incident: Incident): Row[] {
  const result = evaluate(incident.score)
  const hazards = incident.findings.map((item) => item.name).join('; ')
  const found = [incident.description, incident.findings.map((item) => item.evidence).filter(Boolean).join(' ')].filter(Boolean).join(' ') || hazards
  const applied = incident.applied.join('; ')
  const planned = incident.planned.map((item) => [item.text, item.owner && `Responsable: ${item.owner}`, item.due && `Plazo: ${item.due}`].filter(Boolean).join('. ')).join('\n')
  const owner = incident.planned.find((item) => item.owner)?.owner ?? ''
  switch (id) {
    case 'reg-inspecciones': return [{ area: incident.place, hallazgo: found, riesgo: result ? LEVEL[result.level.key] ?? '' : '', accion: applied || planned, responsable: owner, cierre: incident.status === 'cerrada' ? day(incident.updatedAt) : '' }]
    case 'plan-accion-form': return incident.planned.map((item) => ({ hallazgo: hazards || incident.description, accion: item.text, responsable: item.owner, plazo: item.due, eficacia: 'Pendiente' }))
    case 'reg-accidentes': return [{ fechaEvento: day(incident.createdAt), tipo: incident.kind === 'incidente' ? 'Incidente' : '', descripcion: found, medidas: [applied, planned].filter(Boolean).join('\n'), responsable: owner, plazo: incident.planned.find((item) => item.due)?.due ?? '' }]
    case 'investigacion-form': return [{ hechos: `${new Date(incident.createdAt).toLocaleString('es-PE', { timeZone: 'America/Lima' })} (fecha del registro). ${incident.place}. ${found}`, medidas: [applied, planned].filter(Boolean).join('\n') }]
    case 'permiso-alto-riesgo': return [{ tipo: incident.findings.map((item) => HIGH_RISK[item.riskId ?? '']).find(Boolean) ?? '' }]
    case 'ats-form': return incident.findings.map((item) => ({ peligro: item.name }))
    case 'reg-capacitacion': return [{ tema: hazards && `Prevención: ${hazards}` }]
    case 'reg-monitoreo': return incident.findings.filter((item) => AGENTS.has(item.riskId ?? '')).map((item) => ({ agente: item.name, puesto: incident.place }))
    case 'ergonomia-form': return incident.findings.filter((item) => ERGO.has(item.riskId ?? '')).map((item) => ({ puesto: incident.place, factor: item.name }))
    default: return []
  }
}

export type Fill = 'blanco' | 'ejemplo' | { incident: Incident; risks: Risk[] }
export interface Sheet { title: string; kind: MobileTemplate['kind']; head: Array<[string, string]>; labels: string[]; rows: string[][]; guide: string[][]; notes: string[] }

/** Contenido del archivo, sin formato: de aquí salen el Excel y el Word. */
export function sheetFor(template: MobileTemplate, fill: Fill): Sheet {
  const { format, help, fields } = template
  const incident = typeof fill === 'object' ? fill.incident : null
  const rows = fill === 'ejemplo' ? [help.example] : incident ? rowsFrom(format.id, incident) : []
  const head: Array<[string, string]> = [['Razón social / entidad', ''], ['RUC', ''], ['Centro de trabajo / sede', incident?.place ?? ''], ['Responsable del registro', incident?.reporter ?? ''], ['Fecha', incident ? show({ key: '', label: '', type: 'date' }, day(incident.createdAt)) : '']]
  if (incident) head.push(['Incidencia', `${incident.id} · ${KINDS[incident.kind]} · ${STATUSES[incident.status]}`])
  const norms = typeof fill === 'object' ? normsFor(fill.incident, fill.risks).map((norm) => `${norm.codigo}${norm.enlace ? ` · ${norm.enlace}` : ''}`) : []
  return {
    title: format.name, kind: template.kind, head, labels: fields.map((field) => field.label),
    rows: rows.map((row) => fields.map((field) => show(field, row[field.key]))),
    guide: fields.map((field) => [field.label, field.options ? `Elija: ${field.options.join(' / ')}` : field.type === 'date' ? 'Fecha' : field.type === 'number' ? 'Número' : 'Texto', show(field, help.example[field.key])]),
    notes: [
      ...(fill === 'ejemplo' ? ['EJEMPLO con datos inventados: bórrelos antes de usar el documento.'] : []),
      `Cuándo usarla: ${help.when}`, `Consejo: ${help.tip}`,
      ...(format.retentionYears ? [`Conservar ${format.retentionYears} años (D.S. 005-2012-TR, art. 35).`] : []),
      ...(norms.length ? [`Normas que podrían aplicar: ${norms.join('; ')}`] : []),
      'Plantilla propia del Observatorio Prevenir Perú, no oficial. Compare los campos mínimos con la R.M. 050-2013-TR y confirme el texto vigente.',
    ],
  }
}

type Xlsx = typeof import('xlsx-js-style')
const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
const DOCX_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

function excel(XLSX: Xlsx, sheet: Sheet): Uint8Array {
  const width = sheet.labels.length
  const blank = Array.from({ length: Math.max(0, 15 - sheet.rows.length) }, () => sheet.labels.map(() => ''))
  const start = sheet.head.length + 2
  const table = XLSX.utils.aoa_to_sheet([[sheet.title], ...sheet.head, [], sheet.labels, ...sheet.rows, ...blank])
  const border = Object.fromEntries(['top', 'bottom', 'left', 'right'].map((side) => [side, { style: 'thin', color: { rgb: 'B8C2D3' } }]))
  const range = XLSX.utils.decode_range(table['!ref']!)
  for (let r = 0; r <= range.e.r; r++) {
    for (let c = 0; c < width; c++) {
      const at = XLSX.utils.encode_cell({ r, c })
      if (r >= start) table[at] = { t: 's', v: '', ...table[at], s: { border, alignment: { wrapText: true, vertical: 'top' }, ...(r === start && { font: { bold: true, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: '0B192C' } } }) } }
      else if (table[at]) table[at].s = r === 0 ? { font: { bold: true, sz: 14 } } : c === 0 ? { font: { bold: true } } : {}
    }
  }
  table['!cols'] = sheet.labels.map((label) => ({ wch: Math.max(18, Math.min(38, label.length + 12)) }))
  table['!margins'] = { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 }
  const help = XLSX.utils.aoa_to_sheet([['Cómo llenarla'], ...sheet.notes.map((note) => [note]), [], ['Campo', 'Qué poner', 'Ejemplo'], ...sheet.guide])
  help['!cols'] = [{ wch: 34 }, { wch: 34 }, { wch: 70 }]
  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, table, 'Plantilla')
  XLSX.utils.book_append_sheet(book, help, 'Cómo llenarla')
  return new Uint8Array(XLSX.write(book, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer)
}

const xml = (text: string) => text.replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]!)
const run = (text: string, style = '') => text.split('\n').map((line, index) => `<w:r>${style && `<w:rPr>${style}</w:rPr>`}${index ? '<w:br/>' : ''}<w:t xml:space="preserve">${xml(line)}</w:t></w:r>`).join('')
const paragraph = (text: string, style = '', space = 120) => `<w:p><w:pPr><w:spacing w:after="${space}"/></w:pPr>${run(text, style)}</w:p>`

/** Word real (.docx): un ZIP con tres piezas, para que abra también en el teléfono. */
function word(sheet: Sheet): Uint8Array {
  const size = 9638
  const cell = (text: string, width: number, style = '', fill = '') => `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/>${fill && `<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>`}</w:tcPr>${paragraph(text, style, 40)}</w:tc>`
  const borders = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((side) => `<w:${side} w:val="single" w:sz="4" w:space="0" w:color="B8C2D3"/>`).join('')
  const table = (rows: string[], widths: number[]) => `<w:tbl><w:tblPr><w:tblW w:w="${size}" w:type="dxa"/><w:tblBorders>${borders}</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${widths.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${rows.map((row) => `<w:tr><w:trPr><w:cantSplit/></w:trPr>${row}</w:tr>`).join('')}</w:tbl>${paragraph('')}`
  const heading = '<w:b/><w:color w:val="0B2545"/><w:sz w:val="26"/>'
  const muted = '<w:i/><w:color w:val="52627A"/><w:sz w:val="19"/>'
  const values = sheet.rows[0] ?? []
  const third = Math.floor(size / 3)
  const body = [
    paragraph(sheet.title, '<w:b/><w:color w:val="0B2545"/><w:sz w:val="36"/>'),
    table(sheet.head.map(([label, value]) => cell(label, 3200, '<w:b/>', 'F4F6FA') + cell(value, size - 3200)), [3200, size - 3200]),
    ...sheet.labels.flatMap((label, index) => [
      paragraph(`${index + 1}. ${label}`, heading, 60),
      ...(values[index] ? [] : [paragraph(`${sheet.guide[index][1] === 'Texto' ? '' : `${sheet.guide[index][1]}. `}Ejemplo: ${sheet.guide[index][2]}`, muted)]),
      table([cell(values[index] ? values[index] : '\n\n', size)], [size]),
    ]),
    table([cell('Elaborado por\n\n\nFirma y fecha', third) + cell('Revisado por\n\n\nFirma y fecha', third) + cell('Aprobado por\n\n\nFirma y fecha', third)], [third, third, third]),
    paragraph('Cómo llenarla', heading, 60),
    ...sheet.notes.map((note) => paragraph(note, '<w:sz w:val="19"/>')),
  ].join('')
  const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
  const files: Record<string, string> = {
    '[Content_Types].xml': `${head}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`,
    '_rels/.rels': `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`,
    'word/document.xml': `${head}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`,
  }
  return zip(files)
}

/** ZIP sin compresión: evita sumar una dependencia para tres archivos de texto. */
function zip(files: Record<string, string>): Uint8Array {
  const table = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
  const crc = (data: Uint8Array) => { let c = 0xffffffff; for (const byte of data) c = table[(c ^ byte) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
  const encoder = new TextEncoder()
  const parts: Uint8Array[] = []
  const central: Uint8Array[] = []
  let offset = 0
  const record = (size: number, write: (view: DataView) => void) => { const bytes = new Uint8Array(size); write(new DataView(bytes.buffer)); return bytes }
  for (const [name, text] of Object.entries(files)) {
    const path = encoder.encode(name)
    const data = encoder.encode(text)
    const sum = crc(data)
    const common = (view: DataView, at: number) => { view.setUint16(at, 20, true); view.setUint16(at + 2, 0x0800, true); view.setUint16(at + 8, 0x5c99, true); view.setUint32(at + 10, sum, true); view.setUint32(at + 14, data.length, true); view.setUint32(at + 18, data.length, true); view.setUint16(at + 22, path.length, true) }
    parts.push(record(30, (view) => { view.setUint32(0, 0x04034b50, true); common(view, 4) }), path, data)
    central.push(record(46, (view) => { view.setUint32(0, 0x02014b50, true); view.setUint16(4, 20, true); common(view, 6); view.setUint32(42, offset, true) }), path)
    offset += 30 + path.length + data.length
  }
  const size = central.reduce((sum, item) => sum + item.length, 0)
  const count = Object.keys(files).length
  const end = record(22, (view) => { view.setUint32(0, 0x06054b50, true); view.setUint16(8, count, true); view.setUint16(10, count, true); view.setUint32(12, size, true); view.setUint32(16, offset, true) })
  const out = new Uint8Array(offset + size + 22)
  let at = 0
  for (const item of [...parts, ...central, end]) { out.set(item, at); at += item.length }
  return out
}

export async function buildFile(template: MobileTemplate, fill: Fill): Promise<{ blob: Blob; name: string }> {
  const sheet = sheetFor(template, fill)
  const suffix = fill === 'blanco' ? '' : fill === 'ejemplo' ? '-ejemplo' : `-${fill.incident.id}`
  const isExcel = template.kind === 'excel'
  const bytes = isExcel ? excel(await import('xlsx-js-style'), sheet) : word(sheet)
  return { blob: new Blob([bytes as BlobPart], { type: isExcel ? XLSX_TYPE : DOCX_TYPE }), name: `${template.format.id.replace(/-form$/, '')}${suffix}.${isExcel ? 'xlsx' : 'docx'}` }
}
