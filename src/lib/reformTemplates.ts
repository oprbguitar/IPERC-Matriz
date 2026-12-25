import { REFORM } from '../data/reform2026'
import { basisLines, blankRows, document, table, type AdvancedTemplate } from './templateBuilder'

/**
 * Plantillas preparadas para el PROYECTO de reglamento (R.M. 395-2026-TR).
 * Sirven hoy como buena práctica: cada una separa lo que ya rige de lo que solo propone el proyecto.
 */
const DRAFT = `Proyecto de Reglamento de la Ley 29783 (${REFORM.shortName}): en trámite, todavía no vigente. ${REFORM.page}`

/** Art. 64.2 del proyecto, resumido. */
const COMMITTEE_TOPICS = [
  'Conceptos básicos de SST y marco normativo aplicable; derechos y obligaciones',
  'Funciones, reglas de funcionamiento, derechos y obligaciones del Comité, Subcomité o Supervisor',
  'IPERC del empleador',
  'Documentos y registros obligatorios: elaboración, aprobación y seguimiento',
  'Metodología de inspecciones internas y su práctica en el lugar de trabajo',
  'Investigación de accidentes, incidentes peligrosos y enfermedades ocupacionales; seguimiento de recomendaciones',
  'Seguimiento de la vigilancia de la salud y del ambiente de trabajo',
]

const grid = (columns: string[], rows = 15) => ({ columns, rows: blankRows(columns, rows) })

interface Spec {
  id: string
  name: string
  summary: string
  articles: string[]
  objective: string
  today: string
  draft: string
  body: string
  sheet?: { columns: string[]; rows: string[][] }
  retention?: string
}

function make(spec: Spec): AdvancedTemplate {
  const basis = [...basisLines([], spec.articles), DRAFT]
  const status = `## 3. Qué rige y qué se propone\n\n| Estado | Contenido |\n|---|---|\n| Vigente | ${spec.today} |\n| Propuesto (en trámite) | ${spec.draft} |\n\n> Al publicarse el decreto supremo, contraste esta plantilla con el texto aprobado.`
  const register = spec.sheet ? `\n\n## Registro\n\n${table(spec.sheet.columns, spec.sheet.rows)}` : ''
  return {
    id: spec.id,
    name: spec.name,
    topic: 'reforma',
    summary: spec.summary,
    basis,
    markdown: document(spec.name, spec.objective, basis, `${status}\n\n${spec.body}${register}`, spec.retention),
    ...(spec.sheet ? { sheet: spec.sheet } : {}),
  }
}

export function reformTemplates(): AdvancedTemplate[] {
  return [
    make({
      id: 'tpl-iperc-reforma', name: 'Matriz IPERC con población sensible y fuente del dato',
      summary: 'Método de la R.M. 050-2013-TR con columnas de tipo de actividad, población sensible y origen del dato.',
      articles: ['ley29783-art57', 'ds005-art77-2020'],
      objective: 'Elaborar la IPERC por puesto con todos los insumos del art. 77 vigente, en el orden que propone el proyecto.',
      today: 'IPERC por puesto, actualizada sin exceder un año, con personal competente y consulta a los trabajadores (art. 77).',
      draft: 'Une los arts. 77 y 82; menciona expresamente a los adolescentes y los monitoreos ergonómicos y psicosociales (art. 77 del proyecto).',
      body: `## 4. Instrucciones

- **Tipo de actividad**: rutinaria, no rutinaria o emergencia.
- **Población sensible**: discapacidad, gestación o función de procreación, adolescentes, enfermedad preexistente. Anote solo si existe la condición en el puesto, nunca el nombre ni el diagnóstico.
- **Fuente del dato**: inspección, monitoreo, investigación de accidente o estadística de vigilancia de la salud.
- Probabilidad = personas + procedimientos + capacitación + exposición (1 a 3 cada uno). Riesgo = probabilidad × severidad (1 a 3).
- Niveles: trivial 4; tolerable 5 a 8; moderado 9 a 16; importante 17 a 24; intolerable 25 a 36.`,
      sheet: grid(['N.°', 'Puesto', 'Tarea', 'Tipo de actividad', 'Peligro', 'Riesgo', 'Población sensible en el puesto', 'Fuente del dato', 'Controles existentes', 'Personas (1-3)', 'Procedimientos (1-3)', 'Capacitación (1-3)', 'Exposición (1-3)', 'Probabilidad', 'Severidad (1-3)', 'P × S', 'Nivel', 'Control propuesto', 'Jerarquía', 'Responsable', 'Fecha', 'P × S residual'], 25),
    }),
    make({
      id: 'tpl-epp-certificado', name: 'Verificación técnica y entrega de EPP',
      summary: 'Ficha técnica en español, documento de cumplimiento de norma, organismo acreditado, talla y entrega.',
      articles: ['ley29783-art60', 'ds005-art35'],
      objective: 'Comprobar que cada EPP cuenta con respaldo técnico antes de comprarlo y entregarlo.',
      today: 'El empleador entrega EPP adecuado al riesgo, conforme a normas técnicas y sin costo para el trabajador (Ley 29783, art. 60).',
      draft: 'Ficha técnica del fabricante en español y documento de cumplimiento de la NTP, o de norma internacional si no existe NTP, emitido por organismo acreditado (art. 90). Exigible 360 días calendario después de la vigencia.',
      body: '## 4. Antes de comprar\n\n| Verificación | Sí | No | Evidencia |\n|---|---|---|---|\n| La ficha técnica del fabricante está en español | | | |\n| El documento indica la NTP o la norma internacional aplicada | | | |\n| El organismo que lo emite está acreditado y su alcance cubre ese EPP | | | |\n| El modelo y lote coinciden con lo entregado | | | |\n| Hay tallas para todas las personas del puesto | | | |',
      sheet: grid(['N.°', 'EPP', 'Marca y modelo', 'Riesgo que controla', 'Ficha técnica en español (S/N)', 'Norma aplicada', 'N.° de documento', 'Organismo emisor', 'Vence', 'Trabajador', 'Talla', 'Fecha de entrega', 'Reposición', 'Firma'], 25),
      retention: 'Conservar 5 años (D.S. 005-2012-TR, art. 35).',
    }),
    make({
      id: 'tpl-contratistas-art95', name: 'Expediente de control de contratistas',
      summary: 'Verificación previa, seguros, coordinación, seguimiento y correctivos con evidencia.',
      articles: ['ley29783-art68'],
      objective: 'Verificar y dejar evidencia de la gestión de SST de cada contratista antes, durante y al cierre del servicio.',
      today: 'El empleador principal coordina, vigila y verifica seguros de contratistas y subcontratistas (Ley 29783, art. 68).',
      draft: 'Detalla la verificación previa, los seguros, la coordinación, el seguimiento, los correctivos y la conservación de evidencias (art. 95). Exigible 90 días hábiles después de la vigencia.',
      body: '## 4. Verificación previa al ingreso\n\n| Requisito | Cumple | Documento | Vence |\n|---|---|---|---|\n| IPERC de las tareas contratadas | | | |\n| SCTR salud y pensión, si corresponde | | | |\n| Aptitud médica para el puesto (sin diagnóstico) | | | |\n| Inducción y capacitación específica | | | |\n| EPP con respaldo técnico | | | |\n| Procedimientos y permisos de alto riesgo | | | |\n\n## 5. Coordinación\n\n| Reunión | Fecha | Riesgos cruzados identificados | Acuerdo | Responsable |\n|---|---|---|---|---|\n| Inicio | | | | |\n| Seguimiento | | | | |\n| Cierre | | | | |',
      sheet: grid(['N.°', 'Contratista', 'RUC', 'Servicio', 'Fecha de inspección', 'Hallazgo', 'Nivel de riesgo', 'Correctivo', 'Responsable', 'Plazo', 'Fecha de cierre', 'Evidencia'], 20),
    }),
    make({
      id: 'tpl-emo-programacion', name: 'Programación de exámenes médicos ocupacionales',
      summary: 'Periodicidad por puesto definida por el médico, topes y control de exámenes de salida, sin diagnósticos.',
      articles: ['ley29783-art49', 'ds005-art101'],
      objective: 'Programar los exámenes médicos según el riesgo del puesto, sin registrar datos clínicos.',
      today: 'Exámenes acordes a las labores y a la exposición (D.S. 005-2012-TR, art. 101).',
      draft: 'El médico ocupacional fija la periodicidad: tope de dos años y de un año en alto riesgo. El de salida se solicita dentro de 30 días. Se realizan dentro de la jornada (art. 93). Registros por 40 años (art. 36).',
      body: '## 4. Periodicidad por puesto (la completa el médico ocupacional)\n\n| Puesto | Exposición principal | ¿Alto riesgo? | Periodicidad fijada | Sustento | Firma y CMP |\n|---|---|---|---|---|---|\n| | | | | | |\n| | | | | | |\n| | | | | | |\n\n> No registre diagnósticos ni resultados: solo la aptitud. Los datos de salud son sensibles (Ley 29733).',
      sheet: grid(['N.°', 'Código del trabajador', 'Puesto', 'Tipo (ingreso / periódico / salida)', 'Último examen', 'Próximo examen', 'Dentro de la jornada (S/N)', 'Aptitud', 'Entrega de resultados al trabajador', 'Solicitud de examen de salida'], 25),
    }),
    make({
      id: 'tpl-investigacion-10-dias', name: 'Investigación de accidente mortal en 10 días',
      summary: 'Cronograma día por día, causas, correctivos y evidencias.',
      articles: ['ley29783-art42', 'ds005-art35'],
      objective: 'Ordenar la investigación y los correctivos de un accidente mortal con plazos verificables.',
      today: 'Se notifica al MTPE dentro de 24 horas y se investigan las causas con participación del Comité o Supervisor.',
      draft: 'La investigación y los correctivos se realizan dentro de los 10 días de ocurrido el accidente (art. 82.3).',
      body: `## 4. Cronograma

${table(['Día', 'Actividad', 'Responsable', 'Hora / fecha', 'Evidencia'], [
        ['0', 'Atender la emergencia, aislar el área y detener la tarea', '', '', ''],
        ['0', 'Avisar a la autoridad competente y a la familia', '', '', ''],
        ['1', 'Notificar al MTPE por el sistema informático (24 horas)', '', '', ''],
        ['1', 'Convocar al Comité o Supervisor a sesión extraordinaria', '', '', ''],
        ['1 a 3', 'Reunir evidencias: fotos, mediciones, equipos y testimonios', '', '', ''],
        ['3 a 5', 'Reconstruir los hechos y analizar causas inmediatas y básicas', '', '', ''],
        ['5 a 7', 'Definir correctivos según la jerarquía de controles', '', '', ''],
        ['7 a 9', 'Ejecutar correctivos y revisar la IPERC', '', '', ''],
        ['10', 'Cerrar el informe, firmarlo y difundir lecciones', '', '', ''],
      ])}

## 5. Análisis de causas

| Nivel | Causa | Evidencia que la sustenta |
|---|---|---|
| Actos o condiciones subestándar | | |
| Factores personales o del trabajo | | |
| Falta de control del sistema de gestión | | |`,
      sheet: grid(['N.°', 'Causa que ataca', 'Correctivo', 'Jerarquía', 'Responsable', 'Plazo', 'Fecha de ejecución', 'Evidencia', 'Verificado por'], 12),
      retention: 'Conservar 10 años posteriores al suceso (D.S. 005-2012-TR, art. 35).',
    }),
    make({
      id: 'tpl-capacitacion-comite-60', name: 'Capacitación del Comité o Supervisor en 60 días',
      summary: 'Programa y constancia de la capacitación especializada desde la instalación.',
      articles: ['ley29783-art29', 'ds005-art27'],
      objective: 'Capacitar a los integrantes del Comité, Subcomité o Supervisor para ejercer sus funciones.',
      today: 'El empleador capacita al Comité o Supervisor, con licencia y a su cargo; no hay un plazo de inicio en el reglamento.',
      draft: 'La capacitación especializada se realiza en los primeros 60 días de asumido el cargo y cubre siete temas mínimos (art. 64 del proyecto).',
      body: `## 4. Fechas de control\n\n| Hito | Fecha |\n|---|---|\n| Instalación del Comité o inicio del Supervisor | |\n| Día 60 | |\n| Capacitación concluida | |\n\n## 5. Temario mínimo que propone el proyecto\n\n${COMMITTEE_TOPICS.map((topic, index) => `${index + 1}. ${topic}`).join('\n')}\n\n## 6. Asistencia\n\n${table(['N.°', 'Integrante', 'Representa a', 'Horas', 'Evaluación', 'Firma'], blankRows(['N.°', 'a', 'b', 'c', 'd', 'e'], 12))}`,
      sheet: { columns: ['N.°', 'Tema', 'Fecha', 'Horas', 'Modalidad (presencial / virtual)', 'Capacitador', 'Evidencia'], rows: COMMITTEE_TOPICS.map((topic, index) => [String(index + 1), topic, '', '', '', '', '']) },
    }),
    make({
      id: 'tpl-acta-instalacion-reforma', name: 'Acta de instalación y sesión del Comité (presencial, virtual o híbrida)',
      summary: 'Modalidad, quórum, elección de cargos, acuerdos y firma física o digital.',
      articles: ['ley29783-art29', 'ds005-art43'],
      objective: 'Dejar constancia de la instalación y las sesiones, cualquiera sea su modalidad.',
      today: 'El Comité se instala con representación paritaria y registra sus acuerdos en el libro de actas.',
      draft: 'Admite modalidad virtual o híbrida, sorteo de la presidencia si no hay consenso en dos sesiones y libro digital con firma digital (arts. 52 a 54, 65 y 67).',
      body: `## 4. Datos de la sesión\n\n| Campo | Detalle |\n|---|---|\n| Tipo | Instalación / Ordinaria / Extraordinaria |\n| Modalidad | Presencial / Virtual / Híbrida |\n| Lugar o plataforma | |\n| Hora de inicio y término | |\n| Quórum (la mitad más uno) | |\n\n## 5. Cargos\n\n| Cargo | Nombre | Forma de elección (consenso / sorteo) |\n|---|---|---|\n| Presidencia | | |\n| Secretaría | | |\n\n## 6. Asistencia\n\n${table(['N.°', 'Nombre', 'Representa a', 'Titular / suplente', 'Asistió (presencial / virtual)', 'Firma'], blankRows(['N.°', 'a', 'b', 'c', 'd', 'e'], 12))}`,
      sheet: grid(['N.°', 'Acuerdo', 'Responsable', 'Plazo', 'Cómo se verificará', 'Estado'], 10),
    }),
    make({
      id: 'tpl-exhibicion-plano', name: 'Control de documentos exhibidos y plano de evacuación',
      summary: 'Qué exhibir, dónde, en qué medio y cuándo se actualizó, por centro de trabajo.',
      articles: ['ds005-art32'],
      objective: 'Asegurar que los documentos del sistema de gestión estén visibles y actualizados en cada centro.',
      today: 'Política y objetivos, RISST, IPERC, mapa de riesgos, planificación preventiva y programa anual (art. 32).',
      draft: 'Agrega el plano de evacuación y el plan anual; admite medios tecnológicos (art. 32 del proyecto). Exigible 90 días hábiles después de la vigencia.',
      body: '## 4. Contenido mínimo sugerido del plano de evacuación\n\n| Elemento | Incluido |\n|---|---|\n| Rutas y salidas con sentido de circulación | |\n| Zonas seguras internas y punto de reunión | |\n| Extintores, gabinetes y pulsadores de alarma | |\n| Botiquín, camilla y tablero eléctrico | |\n| Ruta accesible para personas con discapacidad | |\n| Marca «Usted está aquí», escala y fecha | |',
      sheet: { columns: ['N.°', 'Documento', 'Estado legal', 'Centro / área', 'Medio (mural, pantalla, intranet, QR)', 'Versión', 'Última actualización', 'Responsable'], rows: [
        ['1', 'Política y objetivos de SST', 'Vigente', '', '', '', '', ''],
        ['2', 'Matriz IPERC', 'Vigente', '', '', '', '', ''],
        ['3', 'Mapa de riesgos', 'Vigente', '', '', '', '', ''],
        ['4', 'RISST (20 o más trabajadores)', 'Vigente', '', '', '', '', ''],
        ['5', 'Programa anual de SST', 'Vigente', '', '', '', '', ''],
        ['6', 'Plano de evacuación', 'Propuesto en el SGSST', '', '', '', '', ''],
        ['7', 'Plan anual de SST', 'Propuesto en el SGSST', '', '', '', '', ''],
      ] },
    }),
    make({
      id: 'tpl-conservacion-registros', name: 'Tabla de conservación de registros de SST',
      summary: 'Plazos vigentes y propuestos, custodio, soporte y fecha de eliminación.',
      articles: ['ds005-art35', 'ds005-art33'],
      objective: 'Definir cuánto tiempo, en qué soporte y quién conserva cada registro.',
      today: 'Enfermedades ocupacionales 20 años; accidentes e incidentes peligrosos 10 años; demás registros 5 años (art. 35).',
      draft: 'Mantiene esos plazos y agrega 40 años para los exámenes médicos ocupacionales (art. 36). Admite soporte digital (art. 34).',
      body: '## 4. Reglas de custodia\n\n- Los exámenes médicos los custodia el servicio médico, no Recursos Humanos.\n- Guarde copia de respaldo y registre quién accede.\n- Antes de eliminar, confirme que no exista un proceso, reclamo o inspección en curso.',
      sheet: { columns: ['N.°', 'Registro', 'Plazo vigente', 'Plazo propuesto', 'Custodio', 'Soporte', 'Ubicación', 'Fecha de eliminación prevista'], rows: [
        ['1', 'Accidentes de trabajo', '10 años', '10 años', '', '', '', ''],
        ['2', 'Incidentes peligrosos', '10 años', '10 años', '', '', '', ''],
        ['3', 'Enfermedades ocupacionales', '20 años', '20 años', '', '', '', ''],
        ['4', 'Exámenes médicos ocupacionales', '5 años (demás registros)', '40 años', '', '', '', ''],
        ['5', 'Monitoreo de agentes', '5 años', '5 años', '', '', '', ''],
        ['6', 'Inspecciones internas', '5 años', '5 años', '', '', '', ''],
        ['7', 'Estadísticas de SST', '5 años', '5 años', '', '', '', ''],
        ['8', 'Equipos de seguridad o emergencia', '5 años', '5 años', '', '', '', ''],
        ['9', 'Inducción, capacitación, entrenamiento y simulacros', '5 años', '5 años', '', '', '', ''],
        ['10', 'Auditorías', '5 años', '5 años', '', '', '', ''],
      ] },
    }),
  ]
}
