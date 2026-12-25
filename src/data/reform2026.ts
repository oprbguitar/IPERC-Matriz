/**
 * Norma EN TRÁMITE: proyecto del nuevo Reglamento de la Ley 29783 (R.M. 395-2026-TR).
 *
 * No está aprobado. Mientras no se publique el decreto supremo rige el D.S. 005-2012-TR.
 * Cada fila se contrastó el 2026-12-25 con el PDF del proyecto publicado por el MTPE.
 * El artículo citado es el del PROYECTO y puede cambiar en el texto final.
 */
export const REFORM = {
  id: 'rm-395-2026-tr',
  shortName: 'R.M. N.° 395-2026-TR',
  published: '2026-12-17',
  /** 15 días calendario desde el día siguiente de la publicación (cálculo propio). */
  commentsUntil: '2027-01-01',
  verifiedAt: '2026-12-25',
  page: 'https://www.gob.pe/institucion/mtpe/normas-legales/8948269-395-2026-tr',
  gazette: 'https://busquedas.elperuano.pe/dispositivo/NL/2584553-1',
  text: 'https://cdn.www.gob.pe/uploads/document/file/11144026/8948269-reglamento-ley-29783-sst.pdf',
  motives: 'https://cdn.www.gob.pe/uploads/document/file/11147695/8948269-em-reglamento-ley-29783-sst__.pdf',
  mailbox: 'sat@trabajo.gob.pe',
} as const

export type ReformImpact = 'alto' | 'medio' | 'bajo'

export interface ReformChange {
  id: string
  topic: string
  /** Artículo del proyecto. */
  article: string
  impact: ReformImpact
  now: string
  proposed: string
  /** Qué conviene adelantar aunque no sea exigible. */
  prepare: string
  /** Desde cuándo sería exigible, según las disposiciones transitorias del proyecto. */
  when: string
  templateId?: string
}

const ON_ENTRY = 'Con la entrada en vigencia'
const IN_90 = '90 días hábiles después'

export const REFORM_CHANGES: ReformChange[] = [
  {
    id: 'iperc', topic: 'Matriz IPERC', article: 'Art. 77', impact: 'medio',
    now: 'Ya se elabora por puesto y se actualiza cada año, con tareas rutinarias y no rutinarias, emergencias, trabajadores sensibles, género, monitoreos e investigaciones (D.S. 005-2012-TR, art. 77, texto de 2020).',
    proposed: 'Une los arts. 77 y 82 en uno solo. Menciona expresamente a los adolescentes y los monitoreos físicos, químicos, biológicos, ergonómicos y psicosociales. No cambia la frecuencia anual.',
    prepare: 'Si su matriz ya cumple el art. 77 vigente, solo complete las columnas de población sensible y fuente del dato.',
    when: ON_ENTRY, templateId: 'tpl-iperc-reforma',
  },
  {
    id: 'emo', topic: 'Exámenes médicos ocupacionales', article: 'Art. 93', impact: 'alto',
    now: 'Se practican como mínimo cada dos años; en alto riesgo, antes, durante y al término de la relación laboral (D.S. 005-2012-TR, art. 101).',
    proposed: 'El médico ocupacional fija la periodicidad, con tope de dos años; en alto riesgo el tope es un año. El examen de salida se solicita dentro de 30 días y los exámenes se realizan dentro de la jornada.',
    prepare: 'Pida al médico ocupacional la periodicidad por puesto y regístrela.',
    when: ON_ENTRY, templateId: 'tpl-emo-programacion',
  },
  {
    id: 'registros', topic: 'Conservación de registros', article: 'Arts. 34 y 36', impact: 'alto',
    now: 'Enfermedades ocupacionales 20 años, accidentes e incidentes peligrosos 10 años, los demás 5 años (D.S. 005-2012-TR, art. 35).',
    proposed: 'Se mantienen esos plazos y se agrega uno nuevo: los exámenes médicos ocupacionales se conservan 40 años. Los registros pueden ser físicos o digitales.',
    prepare: 'Defina dónde y quién custodia los exámenes médicos a largo plazo.',
    when: ON_ENTRY, templateId: 'tpl-conservacion-registros',
  },
  {
    id: 'epp', topic: 'Equipos de protección personal', article: 'Art. 90', impact: 'alto',
    now: 'El empleador entrega EPP adecuado al riesgo y a las medidas del trabajador, conforme a las normas técnicas peruanas (Ley 29783, art. 60).',
    proposed: 'Cada EPP debe contar con ficha técnica del fabricante en español y documento de cumplimiento de la NTP (o norma internacional si no existe NTP) emitido por un organismo acreditado.',
    prepare: 'Exija ficha técnica y certificado en la próxima compra de EPP.',
    when: '360 días calendario después', templateId: 'tpl-epp-certificado',
  },
  {
    id: 'contratistas', topic: 'Contratistas y tercerización', article: 'Art. 95', impact: 'alto',
    now: 'El empleador principal vigila el cumplimiento de contratistas y verifica sus seguros (Ley 29783, art. 68).',
    proposed: 'Detalla las tareas: verificación previa, seguros, coordinación, seguimiento y correctivos, y conservar evidencia de cada una.',
    prepare: 'Abra un expediente por contratista antes de que ingrese.',
    when: IN_90, templateId: 'tpl-contratistas-art95',
  },
  {
    id: 'mortal', topic: 'Accidente mortal', article: 'Art. 82.3', impact: 'alto',
    now: 'Se investiga con el Comité o Supervisor y se adoptan medidas correctivas (Ley 29783, arts. 42 y 58).',
    proposed: 'La investigación y los correctivos deben realizarse dentro de los 10 días de ocurrido el accidente.',
    prepare: 'Tenga listo el equipo investigador y un cronograma de 10 días.',
    when: ON_ENTRY, templateId: 'tpl-investigacion-10-dias',
  },
  {
    id: 'comite-capacitacion', topic: 'Capacitación del Comité o Supervisor', article: 'Art. 64', impact: 'medio',
    now: 'Reciben capacitación especializada a cargo del empleador (D.S. 005-2012-TR, art. 66).',
    proposed: 'La capacitación especializada debe realizarse en los primeros 60 días de asumido el cargo, con siete temas mínimos.',
    prepare: 'Programe la capacitación apenas se instale el Comité.',
    when: ON_ENTRY, templateId: 'tpl-capacitacion-comite-60',
  },
  {
    id: 'comite-digital', topic: 'Sesiones y libro de actas', article: 'Arts. 51 a 53, 65 y 67', impact: 'medio',
    now: 'Reunión mensual y acuerdos en libro de actas (D.S. 005-2012-TR, arts. 68 a 70).',
    proposed: 'Admite elecciones no presenciales, instalación y sesiones virtuales o híbridas, y libro de actas digital con firma digital. El Supervisor se reúne con la máxima autoridad.',
    prepare: 'Defina la modalidad de sesión y cómo se firmará el acta.',
    when: IN_90, templateId: 'tpl-acta-instalacion-reforma',
  },
  {
    id: 'comite-numero', topic: 'Número de miembros del Comité', article: 'Arts. 43 y 46', impact: 'medio',
    now: 'Entre 4 y 12 miembros por acuerdo; sin acuerdo, no menos de 6 en empleadores con más de 100 trabajadores (D.S. 005-2012-TR, art. 43).',
    proposed: 'Sin acuerdo: mínimo 4 miembros hasta 100 trabajadores y dos más por cada 100 adicionales, con tope de 12. Ordena los Subcomités (centros con 20 o más trabajadores) y Supervisores de centro (menos de 20).',
    prepare: 'Revise qué centros necesitan Subcomité o Supervisor propio.',
    when: ON_ENTRY,
  },
  {
    id: 'exhibicion', topic: 'Documentos y exhibición', article: 'Art. 32', impact: 'medio',
    now: 'Política y objetivos, RISST, IPERC, mapa de riesgos, planificación preventiva y programa anual (D.S. 005-2012-TR, art. 32).',
    proposed: 'Suma el plano de evacuación y el plan anual a la documentación; permite exhibir por medios tecnológicos.',
    prepare: 'Actualice el plano de evacuación y publíquelo junto al mapa de riesgos.',
    when: IN_90, templateId: 'tpl-exhibicion-plano',
  },
  {
    id: 'capacitacion', topic: 'Capacitación presencial', article: 'Arts. 28 y 29', impact: 'medio',
    now: 'La capacitación se realiza dentro de la jornada y se centra en el puesto (D.S. 005-2012-TR, arts. 27 y 28).',
    proposed: 'Presencial al contratar y ante cambios de función, puesto, tarea o tecnología; en los demás casos puede ser por otros medios. Si excede la jornada, se remunera.',
    prepare: 'Clasifique sus cursos en presenciales obligatorios y virtuales.',
    when: 'La remuneración fuera de jornada, 90 días hábiles después',
  },
  {
    id: 'sugerencias', topic: 'Respuesta a los trabajadores', article: 'Arts. 26.3, 38 y 39', impact: 'bajo',
    now: 'El empleador consulta y atiende sugerencias de los trabajadores.',
    proposed: 'Las sugerencias se responden de manera oportuna y por escrito; se conserva constancia de entrega de las recomendaciones de SST.',
    prepare: 'Use un buzón numerado con fecha de respuesta.',
    when: IN_90,
  },
]

export type RadarTone = 'vigente' | 'tramite' | 'nuevo' | 'pendiente'
export interface RadarItem {
  id: string
  tone: RadarTone
  tag: string
  text: string
  normId?: string
  url?: string
}

/** Etapa del trámite según la fecha: el texto cambia solo al cerrar el plazo de comentarios. */
export function reformStage(today = new Date()): string {
  const open = today.toISOString().slice(0, 10) <= REFORM.commentsUntil
  return open ? 'recibe comentarios hasta el 01/01/2027' : 'plazo de comentarios cerrado, a la espera de aprobación'
}

/** Contenido fijo de la cinta superior; las novedades del día se agregan desde /api/novedades. */
export function radarItems(today = new Date()): RadarItem[] {
  return [
    { id: 'marco', tone: 'vigente', tag: 'Marco vigente', text: 'Ley N.° 29783, D.S. N.° 005-2012-TR y formatos R.M. N.° 050-2013-TR', normId: 'law-29783' },
    { id: 'reforma', tone: 'tramite', tag: 'En trámite', text: `Proyecto de nuevo Reglamento de la Ley 29783 (R.M. 395-2026-TR): ${reformStage(today)}`, normId: REFORM.id },
    { id: 'descanso', tone: 'nuevo', tag: 'Nuevo 2026', text: 'Ley N.° 32721: descanso sentado y alternancia de postura', normId: 'law-32721' },
    { id: 'uv', tone: 'nuevo', tag: 'Nuevo 2026', text: 'D.S. N.° 003-2026-SA: protección frente a la radiación solar', normId: 'ds-003-2026-sa' },
    { id: 'teletrabajo', tone: 'nuevo', tag: 'Nuevo 2026', text: 'D.S. N.° 009-2026-TR: cambios al reglamento de teletrabajo', normId: 'ds-009-2026-tr' },
  ]
}
