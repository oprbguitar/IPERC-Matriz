import type { Hazard } from '../lib/ipercMethod'

export const officeHazards: Hazard[] = [
  {
    id: 'cable',
    name: 'Cable atravesando la zona de paso',
    hazard: 'Cable de alimentación tendido sobre el piso, cruzando el pasillo entre el escritorio y el tomacorriente de pared.',
    risk: 'Caída a un mismo nivel por tropiezo (y daño del cable por pisadas).',
    consequences: 'Contusiones, esguinces, fracturas de muñeca o cadera; daño de equipos conectados.',
    base: { personas: 2, procedimientos: 3, capacitacion: 2, exposicion: 3 },
    sev: 2,
    refs: ['Ley 29783, art. 21 (jerarquía de medidas de prevención)', 'D.S. 005-2012-TR (Reglamento de la Ley 29783)', 'NTP 399.010-1:2016 (señales de seguridad)'],
    signal: { family: 'advertencia', text: 'Advertencia: «Cuidado, tropiezo / piso irregular».' },
    controls: [
      {
        id: 'cab-reubicar', hier: 'eliminacion', label: 'Reubicar el puesto o instalar un tomacorriente junto al escritorio',
        detail: 'El cable ya no cruza el pasillo.', effects: { personas: -1, exposicion: -1 },
        why: 'Al retirar el cable del paso, menos personas y con menor frecuencia se exponen al tropiezo.',
      },
      {
        id: 'cab-canaleta', hier: 'ingenieria', label: 'Canaleta cubrecable de piso',
        detail: 'Protege el cable y elimina el desnivel brusco.', effects: { exposicion: -1 },
        why: 'El cable sigue en el paso, pero el tropiezo es menos frecuente. No cambia a las personas expuestas.',
      },
      {
        id: 'cab-orden', hier: 'administrativo', label: 'Procedimiento de orden y limpieza e inspecciones semanales',
        detail: 'Regla de cableado y verificación periódica.', effects: { procedimientos: -1 },
        why: 'Mejora el procedimiento existente; no cambia la exposición física.',
      },
    ],
  },
  {
    id: 'regleta',
    name: 'Regleta sobrecargada',
    hazard: 'Calefactor, impresora y otros equipos conectados en una misma regleta, sin protección diferencial.',
    risk: 'Contacto eléctrico y sobrecalentamiento con inicio de incendio.',
    consequences: 'Quemaduras, electrocución, incendio de oficina y pérdida de información o equipos.',
    base: { personas: 2, procedimientos: 3, capacitacion: 2, exposicion: 2 },
    sev: 3,
    refs: ['Código Nacional de Electricidad – Utilización (R.M. 037-2006-MEM/DM)', 'D.S. 005-2012-TR', 'NTP 350.043-1 (extintores portátiles)'],
    signal: { family: 'advertencia', text: 'Advertencia: «Peligro, riesgo eléctrico». Complementar con prohibición de conexiones en cadena.' },
    controls: [
      {
        id: 'reg-retirar', hier: 'eliminacion', label: 'Retirar el calefactor de la regleta (equipos de alta carga en circuito dedicado)',
        detail: 'Se elimina la carga que causa el sobrecalentamiento.', effects: { procedimientos: -1, exposicion: -1 },
        why: 'Sin la carga excesiva, la condición insegura desaparece de forma permanente.',
      },
      {
        id: 'reg-dif', hier: 'ingenieria', label: 'Interruptor diferencial y térmico + tomacorrientes suficientes',
        detail: 'Corta la corriente ante fuga o sobrecarga.', effects: { severidad: -1 },
        why: 'No evita la sobrecarga, pero limita el contacto eléctrico y el calentamiento: reduce la severidad.',
      },
      {
        id: 'reg-adm', hier: 'administrativo', label: 'Prohibir conexiones en cadena y capacitar en seguridad eléctrica',
        detail: 'Regla clara y personal informado.', effects: { capacitacion: -1, procedimientos: -1 },
        why: 'Actúa sobre la conducta y el procedimiento, no sobre la instalación.',
      },
    ],
  },
  {
    id: 'ergonomia',
    name: 'Silla y monitor mal regulados',
    hazard: 'Monitor elevado sobre una pila de documentos y silla baja sin soporte lumbar.',
    risk: 'Posturas forzadas del cuello y la espalda en trabajo con pantalla de visualización.',
    consequences: 'Dolor cervical y lumbar, trastornos musculoesqueléticos, fatiga y ausentismo.',
    base: { personas: 2, procedimientos: 3, capacitacion: 3, exposicion: 3 },
    sev: 2,
    refs: ['R.M. 375-2008-TR (Norma Básica de Ergonomía)', 'Ley 29783, art. 21', 'D.S. 005-2012-TR'],
    signal: { family: 'obligacion', text: 'Obligación / información: cartel de pausas activas y ajuste del puesto de trabajo.' },
    controls: [
      {
        id: 'erg-silla', hier: 'sustitucion', label: 'Sustituir por silla ergonómica regulable',
        detail: 'Altura, respaldo y soporte lumbar ajustables.', effects: { procedimientos: -1 },
        why: 'Es un control existente en el puesto: cuenta como mejora de controles. No cambia el tiempo de uso.',
      },
      {
        id: 'erg-soporte', hier: 'ingenieria', label: 'Brazo o soporte regulable de monitor a la altura de los ojos',
        detail: 'Pantalla frente al usuario, sin flexión del cuello.', effects: { procedimientos: -1 },
        why: 'Corrige la postura en origen mediante el diseño del puesto.',
      },
      {
        id: 'erg-pausas', hier: 'administrativo', label: 'Pausas activas y capacitación en ergonomía',
        detail: 'Micropausas y autoajuste del puesto.', effects: { capacitacion: -1, exposicion: -1 },
        why: 'Entrena al personal y fracciona la exposición continua; el puesto mal regulado no cambia.',
      },
    ],
  },
  {
    id: 'archivador',
    name: 'Archivador con cajones abiertos y objetos en altura',
    hazard: 'Cajón abierto en zona de circulación y cajas apiladas sobre el archivador.',
    risk: 'Golpes contra el cajón y caída de objetos desde altura; vuelco del mueble.',
    consequences: 'Contusiones, heridas en la cabeza o piernas, atrapamiento de manos.',
    base: { personas: 2, procedimientos: 2, capacitacion: 2, exposicion: 2 },
    sev: 2,
    refs: ['Ley 29783, art. 21', 'D.S. 005-2012-TR', 'NTP 399.010-1:2016 (señales)'],
    signal: { family: 'advertencia', text: 'Advertencia: «Caída de objetos» y rótulo «Mantener cajones cerrados».' },
    controls: [
      {
        id: 'arch-altura', hier: 'eliminacion', label: 'Retirar las cajas de la parte superior y archivar en nivel bajo',
        detail: 'No quedan objetos que puedan caer.', effects: { procedimientos: -1 },
        why: 'Elimina la fuente de caída de objetos; la apertura de cajones sigue siendo posible.',
      },
      {
        id: 'arch-bloqueo', hier: 'ingenieria', label: 'Archivador con bloqueo de apertura simultánea (antivuelco)',
        detail: 'Un solo cajón abierto a la vez; cajones con cierre.', effects: { exposicion: -1 },
        why: 'El cajón abierto en el paso aparece con menor frecuencia.',
      },
      {
        id: 'arch-admin', hier: 'administrativo', label: 'Regla de «cajones cerrados» y orden semanal',
        detail: 'Hábito y supervisión del orden.', effects: { capacitacion: -1 },
        why: 'Modifica la conducta del personal; no cambia el mueble.',
      },
    ],
  },
  {
    id: 'salida',
    name: 'Salida de emergencia obstruida por cajas',
    hazard: 'Cajas almacenadas frente a la puerta de salida de emergencia.',
    risk: 'Imposibilidad o demora de evacuación ante incendio, sismo u otra emergencia.',
    consequences: 'Atrapamiento, pánico y aglomeración; lesiones graves o fatales por humo o colapso.',
    base: { personas: 3, procedimientos: 3, capacitacion: 2, exposicion: 3 },
    sev: 3,
    refs: ['A.130 RNE (Requisitos de seguridad: evacuación)', 'Ley 29783, art. 21', 'NTP 399.010-1:2016 (señales)', 'D.S. 005-2012-TR'],
    signal: { family: 'emergencia', text: 'Emergencia: «Salida de emergencia» (verde, con flecha) y rótulo «No obstruir».' },
    controls: [
      {
        id: 'sal-retirar', hier: 'eliminacion', label: 'Retirar las cajas y reubicarlas en un almacén',
        detail: 'La vía queda despejada de forma permanente.', effects: { exposicion: -1, procedimientos: -1 },
        why: 'La obstrucción deja de existir y la ruta cumple su función.',
      },
      {
        id: 'sal-puerta', hier: 'ingenieria', label: 'Barra antipánico y apertura hacia el sentido de la evacuación',
        detail: 'Apertura rápida sin llave.', effects: { procedimientos: -1 },
        why: 'Mejora el control existente de la salida; no cambia el número de personas.',
      },
      {
        id: 'sal-demarcar', hier: 'administrativo', label: 'Demarcar franja libre en el piso, inspecciones y simulacros',
        detail: 'Zona de no almacenamiento y práctica de evacuación.', effects: { capacitacion: -1, procedimientos: -1 },
        why: 'Mejora el procedimiento y el entrenamiento del personal.',
      },
    ],
  },
  {
    id: 'extintor',
    name: 'Extintor sin señalizar y obstruido',
    hazard: 'Extintor oculto tras una caja, sin señal ni ubicación visible desde el pasillo.',
    risk: 'Demora o imposibilidad de combatir un amago de incendio.',
    consequences: 'Propagación del fuego, daños materiales y lesiones por humo o quemaduras.',
    base: { personas: 2, procedimientos: 2, capacitacion: 2, exposicion: 1 },
    sev: 3,
    refs: ['NTP 350.043-1 (extintores portátiles)', 'A.130 RNE', 'NTP 399.010-1:2016 (señales)', 'Ley 29783, art. 21'],
    signal: { family: 'incendios', text: 'Incendios: señal «Extintor» (rojo) con flecha y número de ubicación, visible desde el pasillo.' },
    controls: [
      {
        id: 'ext-despejar', hier: 'eliminacion', label: 'Retirar la caja y mantener el acceso despejado',
        detail: 'El extintor queda al alcance en segundos.', effects: { procedimientos: -1 },
        why: 'Restituye la función del equipo existente.',
      },
      {
        id: 'ext-senal', hier: 'administrativo', label: 'Señal de extintor visible a la altura reglamentaria',
        detail: 'Se identifica el equipo desde el pasillo.', effects: { capacitacion: -1 },
        why: 'Informa; no cambia el estado del equipo ni la carga de fuego.',
      },
      {
        id: 'ext-insp', hier: 'administrativo', label: 'Inspección mensual y capacitación en uso de extintores',
        detail: 'Registro de inspección y práctica.', effects: { procedimientos: -1, capacitacion: -1 },
        why: 'Garantiza equipo operativo y personal con conocimiento práctico.',
      },
    ],
  },
  {
    id: 'luz',
    name: 'Iluminación deficiente y reflejos en pantalla',
    hazard: 'Luz solar directa que genera reflejos en el monitor y luminaria débil que parpadea.',
    risk: 'Fatiga visual y posturas compensatorias al trabajar con pantalla.',
    consequences: 'Cefalea, ardor ocular, disminución del rendimiento y errores de lectura.',
    base: { personas: 1, procedimientos: 3, capacitacion: 2, exposicion: 3 },
    sev: 1,
    refs: ['R.M. 375-2008-TR (Norma Básica de Ergonomía)', 'EM.110 RNE (confort lumínico y térmico)', 'D.S. 005-2012-TR'],
    signal: { family: 'obligacion', text: 'Obligación / información: cartel de orientación de pantallas y uso de persianas.' },
    controls: [
      {
        id: 'luz-reubicar', hier: 'eliminacion', label: 'Reubicar la pantalla perpendicular a la ventana',
        detail: 'El reflejo directo deja de incidir en la pantalla.', effects: { exposicion: -1 },
        why: 'Se elimina el deslumbramiento en ese puesto; el nivel de iluminación general no cambia.',
      },
      {
        id: 'luz-persiana', hier: 'ingenieria', label: 'Persianas o film regulable en la ventana',
        detail: 'Control de la luz natural durante el día.', effects: { procedimientos: -1 },
        why: 'Mejora el control existente sobre el deslumbramiento.',
      },
      {
        id: 'luz-led', hier: 'sustitucion', label: 'Sustituir por luminarias LED con nivel de iluminancia adecuado',
        detail: 'Luz estable, sin parpadeo.', effects: { procedimientos: -1 },
        why: 'Reemplaza la fuente deficiente por una adecuada.',
      },
    ],
  },
]

export const warehouseHazards: Hazard[] = [
  {
    id: 'estanteria',
    name: 'Estantería sobrecargada y sin anclaje',
    hazard: 'Rack con cajas por encima de su capacidad, sin anclaje al piso ni rótulo de carga máxima.',
    risk: 'Colapso de la estantería y caída de la carga almacenada.',
    consequences: 'Aplastamiento, politraumatismos o muerte; pérdida de mercadería y paralización.',
    base: { personas: 2, procedimientos: 3, capacitacion: 2, exposicion: 2 },
    sev: 3,
    refs: ['Ley 29783, art. 21', 'D.S. 005-2012-TR', 'R.M. 375-2008-TR (manipulación de cargas)', 'NTP 399.010-1:2016 (señales)'],
    signal: { family: 'advertencia', text: 'Advertencia: «Carga máxima por nivel» y señal «Caída de objetos».' },
    controls: [
      {
        id: 'est-carga', hier: 'eliminacion', label: 'Retirar el exceso de carga y respetar la capacidad por nivel',
        detail: 'Se baja la carga del nivel superior.', effects: { procedimientos: -1 },
        why: 'Elimina la sobrecarga, pero la estantería sigue sin anclaje.',
      },
      {
        id: 'est-anclaje', hier: 'ingenieria', label: 'Anclaje al piso, arriostres y protectores de columna',
        detail: 'Estructura estable ante impactos.', effects: { procedimientos: -1 },
        why: 'Control físico que mejora el control existente. Un colapso seguiría siendo de alta severidad.',
      },
      {
        id: 'est-rotulo', hier: 'administrativo', label: 'Rótulo de capacidad, inspección periódica y capacitación',
        detail: 'Cada nivel con carga máxima visible.', effects: { capacitacion: -1 },
        why: 'Informa y entrena; no cambia la estructura.',
      },
    ],
  },
  {
    id: 'montacargas',
    name: 'Montacargas sin separación peatonal',
    hazard: 'Tránsito de montacargas por el mismo pasillo que usan los peatones, sin barreras ni límite de velocidad.',
    risk: 'Atropello o aprisionamiento de personas por el equipo móvil.',
    consequences: 'Fracturas, aplastamiento, muerte; daños a la carga y a la estructura.',
    base: { personas: 2, procedimientos: 3, capacitacion: 2, exposicion: 3 },
    sev: 3,
    refs: ['Ley 29783, art. 21', 'D.S. 005-2012-TR', 'NTP 399.010-1:2016 (señales)'],
    signal: { family: 'prohibicion', text: 'Prohibición: «Prohibido el paso de peatones» en vía de montacargas; advertencia de «Tránsito de montacargas».' },
    controls: [
      {
        id: 'mon-barrera', hier: 'ingenieria', label: 'Vía peatonal separada con barandas y bolardos',
        detail: 'Los peatones circulan por carril propio.', effects: { personas: -1, exposicion: -1 },
        why: 'Reduce a quienes comparten la vía del equipo y el tiempo de contacto.',
      },
      {
        id: 'mon-adm', hier: 'administrativo', label: 'Límite de velocidad, licencia interna y capacitación de operadores',
        detail: 'Procedimiento de tránsito y entrenamiento.', effects: { procedimientos: -1, capacitacion: -1 },
        why: 'Mejora el procedimiento y el entrenamiento; el equipo sigue en circulación.',
      },
      {
        id: 'mon-epp', hier: 'epp', label: 'Chaleco reflectivo y casco',
        detail: 'Mejora la visibilidad del peatón.', effects: {},
        why: 'No cambia ningún índice por sí solo: es complementario y no sustituye la separación física.',
      },
    ],
  },
  {
    id: 'manual',
    name: 'Manipulación manual de cajas pesadas',
    hazard: 'Levantamiento manual de cajas de unos 35 kg con flexión de la espalda y sin ayudas mecánicas.',
    risk: 'Sobreesfuerzo y posturas forzadas por manipulación manual de cargas.',
    consequences: 'Lumbalgia, hernias, lesiones musculoesqueléticas crónicas y descanso médico.',
    base: { personas: 2, procedimientos: 2, capacitacion: 2, exposicion: 3 },
    sev: 2,
    refs: ['R.M. 375-2008-TR (Norma Básica de Ergonomía; manipulación de cargas)', 'Ley 29783, art. 21', 'D.S. 005-2012-TR'],
    signal: { family: 'advertencia', text: 'Advertencia: «Carga pesada». Obligación: uso de ayudas mecánicas y levantamiento en equipo.' },
    controls: [
      {
        id: 'man-ayuda', hier: 'ingenieria', label: 'Transpaleta o carretilla para el traslado',
        detail: 'La carga se mueve con ayuda mecánica.', effects: { procedimientos: -1, exposicion: -1 },
        why: 'Reduce el esfuerzo físico y la frecuencia de levantamientos manuales.',
      },
      {
        id: 'man-adm', hier: 'administrativo', label: 'Límite de peso, levantamiento en equipo y capacitación en técnica',
        detail: 'Procedimiento de manipulación segura.', effects: { capacitacion: -1, procedimientos: -1 },
        why: 'Entrena y fija reglas; la carga sigue siendo pesada.',
      },
      {
        id: 'man-epp', hier: 'epp', label: 'Guantes antideslizantes y calzado de seguridad',
        detail: 'Agarre firme y protección de pies.', effects: {},
        why: 'No reduce el esfuerzo lumbar: complementario. Una faja lumbar no sustituye la ayuda mecánica.',
      },
    ],
  },
  {
    id: 'derrame',
    name: 'Derrame en el piso',
    hazard: 'Líquido derramado de un tambor con fuga, sin señalización ni material absorbente.',
    risk: 'Caída por resbalón al mismo nivel; contacto con el producto.',
    consequences: 'Fracturas, contusiones, golpes en la cabeza; irritación si el producto es químico.',
    base: { personas: 2, procedimientos: 2, capacitacion: 2, exposicion: 2 },
    sev: 2,
    refs: ['Ley 29783, art. 21', 'D.S. 005-2012-TR', 'NTP 399.010-1:2016 (señales)'],
    signal: { family: 'advertencia', text: 'Advertencia: «Piso mojado / superficie resbaladiza».' },
    controls: [
      {
        id: 'der-fuente', hier: 'eliminacion', label: 'Reparar la fuga del tambor y limpiar el derrame',
        detail: 'Se elimina la fuente del líquido.', effects: { exposicion: -1, procedimientos: -1 },
        why: 'Sin fuga ni charco, el peligro desaparece mientras no reaparezca.',
      },
      {
        id: 'der-kit', hier: 'ingenieria', label: 'Kit antiderrames y bandeja de contención',
        detail: 'Contención rápida y absorción.', effects: { procedimientos: -1 },
        why: 'Mejora la respuesta existente ante el derrame.',
      },
      {
        id: 'der-senal', hier: 'administrativo', label: 'Señal de piso mojado y procedimiento de limpieza inmediata',
        detail: 'Aviso y respuesta ordenada.', effects: { capacitacion: -1 },
        why: 'Advierte y entrena; la superficie sigue resbaladiza hasta limpiarla.',
      },
      {
        id: 'der-epp', hier: 'epp', label: 'Calzado antideslizante',
        detail: 'Mejor agarre al caminar.', effects: {},
        why: 'No elimina el resbalón: control complementario sin cambio de índices.',
      },
    ],
  },
  {
    id: 'apilamiento',
    name: 'Apilamiento inestable',
    hazard: 'Seis niveles de cajas desalineadas sobre una parihuela, sin film ni esquineros.',
    risk: 'Volcadura de la pila y caída de las cajas sobre las personas.',
    consequences: 'Golpes, contusiones, fracturas; daño de la mercadería.',
    base: { personas: 2, procedimientos: 3, capacitacion: 2, exposicion: 2 },
    sev: 2,
    refs: ['Ley 29783, art. 21', 'D.S. 005-2012-TR', 'R.M. 375-2008-TR (manipulación de cargas)'],
    signal: { family: 'advertencia', text: 'Advertencia: «Caída de objetos» y rótulo de altura máxima de estiba.' },
    controls: [
      {
        id: 'api-altura', hier: 'eliminacion', label: 'Reducir la altura de estiba a 4 niveles',
        detail: 'Menos carga en altura.', effects: { procedimientos: -1 },
        why: 'Elimina los niveles más inestables, pero la pila sigue sin amarre.',
      },
      {
        id: 'api-film', hier: 'ingenieria', label: 'Alinear las cajas, esquineros y film estirable',
        detail: 'La pila se comporta como una unidad.', effects: { procedimientos: -1 },
        why: 'Mejora el control físico de la carga.',
      },
      {
        id: 'api-proc', hier: 'administrativo', label: 'Procedimiento de estiba y capacitación',
        detail: 'Criterios de altura, orden y peso.', effects: { capacitacion: -1 },
        why: 'Entrena al personal; no modifica la pila existente por sí solo.',
      },
    ],
  },
  {
    id: 'senalizacion',
    name: 'Falta de señalización',
    hazard: 'Pasillos sin demarcar y sin señales de seguridad, evacuación o uso obligatorio de EPP.',
    risk: 'Desconocimiento de rutas y de obligaciones; circulación desordenada y retraso en la evacuación.',
    consequences: 'Accidentes por conducta insegura, evacuación deficiente, incumplimiento normativo.',
    base: { personas: 3, procedimientos: 3, capacitacion: 2, exposicion: 3 },
    sev: 2,
    refs: ['NTP 399.010-1:2016 (señales de seguridad)', 'A.130 RNE (evacuación)', 'Ley 29783, art. 21', 'D.S. 005-2012-TR'],
    signal: { family: 'emergencia', text: 'Conjunto: emergencia (salida), incendios (extintor), obligación (EPP) y prohibición según la zona.' },
    controls: [
      {
        id: 'sen-evac', hier: 'administrativo', label: 'Señales de evacuación y de extintor',
        detail: 'Rutas y equipos identificados.', effects: { procedimientos: -1 },
        why: 'Señalizar es un control administrativo: orienta, pero no elimina el peligro.',
      },
      {
        id: 'sen-epp', hier: 'administrativo', label: 'Señales de obligación y prohibición por zona',
        detail: 'Uso de EPP y conductas prohibidas visibles.', effects: { capacitacion: -1 },
        why: 'Refuerza el conocimiento del personal sobre las reglas de la zona.',
      },
      {
        id: 'sen-piso', hier: 'ingenieria', label: 'Demarcación de pasillos con pintura o bandas',
        detail: 'Separación visible entre vías y áreas de almacenamiento.', effects: { exposicion: -1, personas: -1 },
        why: 'Ordena la circulación y reduce el cruce de personas con las áreas de riesgo.',
      },
    ],
  },
]

const LEY = 'Ley 29783, art. 21 (jerarquía de medidas de prevención)'
const REG = 'D.S. 005-2012-TR (Reglamento de la Ley 29783)'
const NTP = 'NTP 399.010-1:2016 (señales de seguridad)'
const ERGO = 'R.M. 375-2008-TR (Norma básica de ergonomía)'

export const metalHazards: Hazard[] = [
  {
    id: 'torno', name: 'Torno sin guarda en el plato',
    hazard: 'Plato giratorio y pieza en movimiento accesibles, sin guarda ni parada de emergencia al alcance.',
    risk: 'Atrapamiento por partes en movimiento y proyección de viruta.',
    consequences: 'Amputación, fracturas, lesión ocular; puede ser mortal si engancha la ropa o el cabello.',
    base: { personas: 1, procedimientos: 3, capacitacion: 2, exposicion: 3 }, sev: 3,
    refs: [LEY, REG, 'R.M. 050-2013-TR (registros e IPERC)', NTP],
    signal: { family: 'advertencia', text: 'Advertencia: «Peligro, riesgo de atrapamiento». Complementar con uso obligatorio de lentes.' },
    controls: [
      { id: 'tor-guarda', hier: 'ingenieria', label: 'Guarda abatible en el plato con enclavamiento y parada de emergencia', detail: 'El torno no gira con la guarda abierta.', effects: { procedimientos: -1, exposicion: -1 }, why: 'Separa a la persona de la parte móvil: reduce la frecuencia de contacto posible. La severidad de un atrapamiento no cambia.' },
      { id: 'tor-loto', hier: 'administrativo', label: 'Bloqueo y etiquetado (LOTO) para limpieza y mantenimiento', detail: 'Candado y tarjeta en el interruptor antes de intervenir.', effects: { procedimientos: -1, capacitacion: -1 }, why: 'Ordena la intervención y exige personal entrenado; no protege durante la operación normal.' },
      { id: 'tor-epp', hier: 'epp', label: 'Lentes de seguridad, casco y ropa ceñida; sin guantes ni joyas', detail: 'Los guantes están contraindicados junto a partes giratorias.', effects: {}, why: 'Protege los ojos de la viruta, pero no evita el atrapamiento: los índices no cambian.' },
    ],
  },
  {
    id: 'esmeril', name: 'Esmeril de banco sin protección',
    hazard: 'Piedras abrasivas descubiertas, sin pantalla ni apoyo regulado; las chispas alcanzan el pasillo.',
    risk: 'Proyección de partículas y rotura de la piedra abrasiva.',
    consequences: 'Lesión ocular grave, cortes y quemaduras.',
    base: { personas: 2, procedimientos: 3, capacitacion: 2, exposicion: 2 }, sev: 3,
    refs: [LEY, REG, 'NTP 399.010-1:2016 (uso obligatorio de protección ocular)'],
    signal: { family: 'obligacion', text: 'Obligación: «Uso obligatorio de lentes de seguridad y careta facial».' },
    controls: [
      { id: 'esm-guarda', hier: 'ingenieria', label: 'Guardas envolventes, pantalla y apoyo regulado', detail: 'Contienen fragmentos y dirigen las chispas hacia abajo.', effects: { procedimientos: -1, severidad: -1 }, why: 'Contiene los fragmentos si la piedra se rompe: reduce la severidad esperable.' },
      { id: 'esm-biombo', hier: 'ingenieria', label: 'Biombos laterales', detail: 'Aíslan el puesto del tránsito.', effects: { personas: -1 }, why: 'Solo el operador queda expuesto a las partículas.' },
      { id: 'esm-epp', hier: 'epp', label: 'Careta facial sobre lentes, orejeras, guantes y mandil de cuero', detail: 'Barrera para la persona que opera.', effects: {}, why: 'Es la última barrera; no reduce la probabilidad de proyección.' },
    ],
  },
  {
    id: 'soldadura', name: 'Soldadura sin extracción ni biombos',
    hazard: 'Humos metálicos y radiación del arco que alcanzan a la persona que suelda y a quienes pasan cerca.',
    risk: 'Inhalación de humos de soldadura y exposición a radiación ultravioleta.',
    consequences: 'Enfermedad respiratoria, fiebre de humos metálicos, queratoconjuntivitis y quemaduras. La IARC clasifica los humos de soldadura como cancerígenos (grupo 1).',
    base: { personas: 2, procedimientos: 3, capacitacion: 2, exposicion: 3 }, sev: 3,
    refs: [LEY, REG, 'D.S. 015-2005-SA (valores límite permisibles para agentes químicos)', 'R.M. 312-2011/MINSA (vigilancia médica)'],
    signal: { family: 'obligacion', text: 'Obligación: «Uso obligatorio de careta de soldar» y advertencia de radiación óptica.' },
    controls: [
      { id: 'sol-extractor', hier: 'ingenieria', label: 'Extracción localizada con brazo articulado', detail: 'Captura el humo en la fuente, antes de la zona respiratoria.', effects: { exposicion: -1, procedimientos: -1 }, why: 'Reduce la concentración respirada; debe verificarse con monitoreo ocupacional.' },
      { id: 'sol-biombo', hier: 'ingenieria', label: 'Biombos o cortinas para arco', detail: 'Bloquean la radiación hacia los demás puestos.', effects: { personas: -1 }, why: 'Los demás dejan de estar expuestos al arco.' },
      { id: 'sol-epp', hier: 'epp', label: 'Careta con filtro adecuado, respirador, guantes y mandil de cuero', detail: 'Tono del filtro según el proceso y la corriente.', effects: { capacitacion: -1 }, why: 'Su entrega exige entrenar en uso y ajuste; no elimina el humo ni el arco.' },
    ],
  },
  {
    id: 'ruido', name: 'Compresor ruidoso junto a los puestos',
    hazard: 'Compresor sin encerramiento ni mantenimiento, en el mismo ambiente que los puestos de trabajo.',
    risk: 'Exposición a ruido por encima del límite para la jornada.',
    consequences: 'Pérdida auditiva inducida por ruido, estrés y errores de comunicación.',
    base: { personas: 2, procedimientos: 2, capacitacion: 2, exposicion: 3 }, sev: 2,
    refs: [`${ERGO}: 85 dB(A) para 8 horas`, LEY, 'R.M. 312-2011/MINSA (audiometría)'],
    signal: { family: 'obligacion', text: 'Obligación: «Uso obligatorio de protección auditiva».' },
    controls: [
      { id: 'rui-encierro', hier: 'ingenieria', label: 'Encerramiento acústico ventilado', detail: 'Reduce el ruido en la fuente y su transmisión.', effects: { personas: -1, exposicion: -1 }, why: 'Baja el nivel para todas las personas; confirme con sonometría y dosimetría.' },
      { id: 'rui-rotacion', hier: 'administrativo', label: 'Mantenimiento, límites de tiempo y vigilancia auditiva', detail: 'Programa publicado y controles médicos.', effects: { procedimientos: -1, capacitacion: -1 }, why: 'Organiza el tiempo de exposición y detecta daño temprano.' },
      { id: 'rui-epp', hier: 'epp', label: 'Orejeras o tapones con atenuación calculada', detail: 'Señal en el acceso y verificación del ajuste.', effects: {}, why: 'Protege solo si se usa todo el tiempo; no reduce el ruido del ambiente.' },
    ],
  },
  {
    id: 'tablero', name: 'Tablero eléctrico abierto',
    hazard: 'Tablero de fuerza con la puerta abierta, conductores expuestos y sin zona despejada.',
    risk: 'Contacto eléctrico directo y arco eléctrico.',
    consequences: 'Electrocución, quemaduras graves e incendio.',
    base: { personas: 2, procedimientos: 3, capacitacion: 2, exposicion: 2 }, sev: 3,
    refs: ['Código Nacional de Electricidad – Utilización (R.M. 037-2006-MEM/DM)', 'R.M. 111-2013-MEM/DM (RESESATE)', LEY],
    signal: { family: 'advertencia', text: 'Advertencia: «Peligro, riesgo eléctrico».' },
    controls: [
      { id: 'tab-cerrar', hier: 'ingenieria', label: 'Cerrar con llave, reponer tapas y ordenar conductores', detail: 'Las partes energizadas dejan de ser accesibles.', effects: { exposicion: -1, procedimientos: -1 }, why: 'La barrera impide el contacto directo en la operación normal.' },
      { id: 'tab-loto', hier: 'administrativo', label: 'Bloqueo, etiquetado y permiso de trabajo eléctrico', detail: 'Solo personal calificado y autorizado.', effects: { procedimientos: -1, capacitacion: -1 }, why: 'Controla las intervenciones; no protege si el tablero permanece abierto.' },
      { id: 'tab-senal', hier: 'administrativo', label: 'Señal y franja de piso despejada frente al tablero', detail: 'Mantiene libre el acceso y advierte del riesgo.', effects: { personas: -1 }, why: 'Aleja a quienes no necesitan acercarse.' },
    ],
  },
  {
    id: 'izaje', name: 'Carga suspendida sobre la zona de paso',
    hazard: 'Paquete de acero izado con polipasto mientras una persona cruza debajo.',
    risk: 'Aplastamiento por caída o balanceo de la carga.',
    consequences: 'Muerte, politraumatismo y daño de equipos.',
    base: { personas: 2, procedimientos: 3, capacitacion: 2, exposicion: 2 }, sev: 3,
    refs: [LEY, REG, 'NTP 399.010-1:2016 (advertencia de carga suspendida)'],
    signal: { family: 'advertencia', text: 'Advertencia: «Peligro, carga suspendida».' },
    controls: [
      { id: 'iza-ruta', hier: 'ingenieria', label: 'Baranda y zona de exclusión con ruta peatonal separada', detail: 'Nadie transita bajo la carga.', effects: { personas: -1, exposicion: -1 }, why: 'Quita a las personas de la zona de caída: es lo que más reduce el riesgo.' },
      { id: 'iza-eslinga', hier: 'administrativo', label: 'Eslingas certificadas, inspección previa y plan de izaje', detail: 'Etiqueta de capacidad visible y rigger designado.', effects: { procedimientos: -1, capacitacion: -1 }, why: 'Reduce la posibilidad de falla del aparejo.' },
      { id: 'iza-epp', hier: 'epp', label: 'Casco, chaleco, guantes y calzado de seguridad', detail: 'Protección ante golpes menores.', effects: {}, why: 'Un casco no protege del aplastamiento: los índices no cambian.' },
    ],
  },
  {
    id: 'cilindros', name: 'Cilindros de gas sueltos',
    hazard: 'Oxígeno y acetileno juntos, sin cadena ni tapa, y un cilindro tendido en el piso.',
    risk: 'Caída con rotura de válvula, fuga, incendio y explosión.',
    consequences: 'Muerte, quemaduras, proyección del cilindro y daño estructural.',
    base: { personas: 2, procedimientos: 3, capacitacion: 2, exposicion: 2 }, sev: 3,
    refs: [LEY, REG, 'NTP 399.013 (identificación de gases contenidos en cilindros)', 'NTP 350.043-1 (extintores portátiles)'],
    signal: { family: 'prohibicion', text: 'Prohibición: «Prohibido llama abierta».' },
    controls: [
      { id: 'cil-separar', hier: 'ingenieria', label: 'Separar oxígeno de combustibles con muro resistente al fuego', detail: 'Cilindros de pie, con tapa y segregados.', effects: { exposicion: -1, procedimientos: -1 }, why: 'Evita que una fuga de combustible se alimente con oxígeno.' },
      { id: 'cil-cadena', hier: 'ingenieria', label: 'Soporte con doble cadena', detail: 'Impide la caída y la rotura de la válvula.', effects: { procedimientos: -1 }, why: 'Controla la causa mecánica de la fuga.' },
      { id: 'cil-senal', hier: 'administrativo', label: 'Señal, inventario y capacitación en gases comprimidos', detail: 'Prohibición de llama y verificación de fugas.', effects: { capacitacion: -1 }, why: 'Mejora la conducta y la respuesta; no evita por sí sola la caída.' },
    ],
  },
]

export const garmentHazards: Hazard[] = [
  {
    id: 'aguja', name: 'Máquina de coser sin guardadedos',
    hazard: 'Aguja y prensatelas accesibles, con iluminación insuficiente en el punto de costura.',
    risk: 'Punzonamiento y atrapamiento de dedos.',
    consequences: 'Heridas punzantes, fragmentos de aguja alojados e infección.',
    base: { personas: 2, procedimientos: 2, capacitacion: 2, exposicion: 3 }, sev: 2,
    refs: [LEY, REG, `${ERGO}: iluminación de tareas de precisión`],
    signal: { family: 'advertencia', text: 'Advertencia: «Cuidado con sus manos».' },
    controls: [
      { id: 'agu-guarda', hier: 'ingenieria', label: 'Guardadedos y pantalla protectora', detail: 'Mantiene los dedos fuera del recorrido de la aguja.', effects: { exposicion: -1 }, why: 'Reduce la posibilidad de contacto en cada costura.' },
      { id: 'agu-luz', hier: 'ingenieria', label: 'Lámpara localizada en el punto de costura', detail: 'Verifique el nivel con luxómetro.', effects: { procedimientos: -1 }, why: 'Mejora la visibilidad y el control de la tarea.' },
      { id: 'agu-proc', hier: 'administrativo', label: 'Apagar para enhebrar o cambiar la aguja y capacitar', detail: 'Instrucción visible en la línea.', effects: { capacitacion: -1, procedimientos: -1 }, why: 'Evita el arranque involuntario durante el cambio.' },
    ],
  },
  {
    id: 'corte', name: 'Cortadora vertical sin protección',
    hazard: 'Cuchilla recta en movimiento, sin guarda regulada al espesor de la tela y operada sin guante de malla.',
    risk: 'Corte por contacto con la cuchilla.',
    consequences: 'Cortes profundos, sección de tendones y amputación de dedos.',
    base: { personas: 1, procedimientos: 3, capacitacion: 2, exposicion: 3 }, sev: 3,
    refs: [LEY, REG, NTP],
    signal: { family: 'obligacion', text: 'Obligación: «Uso obligatorio de guantes» (malla metálica en la mano que guía la tela).' },
    controls: [
      { id: 'cor-guarda', hier: 'ingenieria', label: 'Guarda de cuchilla ajustada al espesor del tendido', detail: 'Deja expuesta solo la altura de corte.', effects: { exposicion: -1, procedimientos: -1 }, why: 'Reduce la zona de contacto en cada pasada.' },
      { id: 'cor-cap', hier: 'administrativo', label: 'Operadores autorizados y procedimiento de corte', detail: 'Incluye afilado y cambio de cuchilla sin energía.', effects: { capacitacion: -1, procedimientos: -1 }, why: 'Limita el uso a personal entrenado.' },
      { id: 'cor-guante', hier: 'epp', label: 'Guante de malla metálica y lentes', detail: 'En la mano que sujeta la tela, del tamaño correcto.', effects: { severidad: -1 }, why: 'Excepción didáctica: la malla limita la profundidad del corte, por eso baja la severidad y no la probabilidad.' },
    ],
  },
  {
    id: 'pelusa', name: 'Pelusa y retazos acumulados',
    hazard: 'Fibra textil en piso y luminarias, junto a tomacorrientes y sin extintor visible.',
    risk: 'Incendio de propagación rápida e inhalación de polvo textil.',
    consequences: 'Quemaduras, intoxicación por humo, muerte y pérdida del taller; irritación respiratoria.',
    base: { personas: 3, procedimientos: 3, capacitacion: 2, exposicion: 3 }, sev: 3,
    refs: ['NTP 350.043-1 (extintores portátiles)', 'Norma A.130 del RNE (seguridad)', LEY, REG],
    signal: { family: 'prohibicion', text: 'Prohibición: «Prohibido fumar». Complementar con señal de extintor.' },
    controls: [
      { id: 'pel-extraccion', hier: 'ingenieria', label: 'Extracción localizada de pelusa en cada línea', detail: 'Captura la fibra antes de que se deposite.', effects: { exposicion: -1, procedimientos: -1 }, why: 'Reduce de forma continua el combustible y el polvo respirable.' },
      { id: 'pel-limpieza', hier: 'administrativo', label: 'Limpieza por turno y retiro de retazos', detail: 'Contenedor cerrado; evitar aire comprimido.', effects: { procedimientos: -1 }, why: 'Disminuye la carga de fuego si se cumple todos los días.' },
      { id: 'pel-extintor', hier: 'administrativo', label: 'Extintor señalizado, brigada y prohibición de fumar', detail: 'Inspección mensual y práctica de uso.', effects: { capacitacion: -1 }, why: 'Mejora la respuesta inicial; no evita que se inicie el fuego.' },
    ],
  },
  {
    id: 'postura', name: 'Costura con postura forzada',
    hazard: 'Banco de madera sin respaldo, espalda y cuello flexionados durante la jornada.',
    risk: 'Posturas forzadas y movimientos repetitivos.',
    consequences: 'Lumbalgia, cervicalgia, tendinitis y síndrome del túnel carpiano.',
    base: { personas: 2, procedimientos: 2, capacitacion: 2, exposicion: 3 }, sev: 2,
    refs: [ERGO, LEY, 'R.M. 312-2011/MINSA (vigilancia médica)'],
    signal: { family: 'obligacion', text: 'No corresponde una señal normalizada: use una guía visual de postura y pausas.' },
    controls: [
      { id: 'pos-silla', hier: 'ingenieria', label: 'Silla regulable con respaldo y altura de mesa ajustada', detail: 'Codos al nivel del plano de trabajo.', effects: { exposicion: -1, procedimientos: -1 }, why: 'Corrige la causa de la flexión del tronco.' },
      { id: 'pos-pie', hier: 'ingenieria', label: 'Reposapiés y pedal bien ubicado', detail: 'Apoyo estable para ambos pies.', effects: {}, why: 'Complementa el ajuste; por sí solo no cambia los índices.' },
      { id: 'pos-pausas', hier: 'administrativo', label: 'Pausas activas y rotación de tareas', detail: 'Programadas y registradas.', effects: { capacitacion: -1 }, why: 'Reduce la carga acumulada; no corrige el puesto.' },
    ],
  },
  {
    id: 'vapor', name: 'Plancha y línea de vapor sin aislar',
    hazard: 'Tubería de cobre y cuerpo del generador calientes al alcance de la mano; plancha sin soporte.',
    risk: 'Contacto con superficies calientes y escape de vapor a presión.',
    consequences: 'Quemaduras de segundo grado; estallido si falla la válvula de seguridad.',
    base: { personas: 1, procedimientos: 3, capacitacion: 2, exposicion: 3 }, sev: 2,
    refs: [LEY, REG, NTP],
    signal: { family: 'advertencia', text: 'Advertencia: «Superficie caliente» y acceso restringido al generador.' },
    controls: [
      { id: 'vap-aislar', hier: 'ingenieria', label: 'Aislar tubería y generador; probar la válvula de seguridad', detail: 'Aislamiento térmico y mantenimiento registrado.', effects: { exposicion: -1, procedimientos: -1 }, why: 'Elimina el contacto con la mayor parte de la superficie caliente.' },
      { id: 'vap-soporte', hier: 'ingenieria', label: 'Soporte de plancha y manguera protegida', detail: 'Lugar fijo para dejar la plancha.', effects: { exposicion: -1 }, why: 'Evita el contacto accidental entre prendas.' },
      { id: 'vap-senal', hier: 'administrativo', label: 'Señales, procedimiento y acceso restringido', detail: 'Purga y encendido por personal entrenado.', effects: { capacitacion: -1 }, why: 'Actúa sobre la conducta, no sobre la temperatura.' },
    ],
  },
  {
    id: 'pasillo', name: 'Salida bloqueada con rollos de tela',
    hazard: 'Rollos y cajas en el pasillo que lleva a la puerta de emergencia.',
    risk: 'Tropiezo y evacuación obstruida.',
    consequences: 'Caídas; en incendio, atrapamiento y muerte.',
    base: { personas: 3, procedimientos: 3, capacitacion: 2, exposicion: 3 }, sev: 3,
    refs: ['Norma A.130 del RNE (medios de evacuación)', NTP, LEY],
    signal: { family: 'emergencia', text: 'Emergencia: «Salida» y «Ruta de evacuación».' },
    controls: [
      { id: 'pas-retirar', hier: 'eliminacion', label: 'Retirar los rollos a una estantería cantiléver', detail: 'El pasillo queda libre en todo su ancho.', effects: { exposicion: -2, procedimientos: -1 }, why: 'Elimina el obstáculo; debe mantenerse con inspecciones.' },
      { id: 'pas-demarcar', hier: 'administrativo', label: 'Demarcar la ruta y prohibir el almacenamiento', detail: 'Franjas verdes continuas hasta la puerta.', effects: { procedimientos: -1 }, why: 'Hace visible el incumplimiento, pero no retira los rollos.' },
      { id: 'pas-senal', hier: 'administrativo', label: 'Señales de ruta y simulacros', detail: 'Visibles desde cada línea de costura.', effects: { capacitacion: -1 }, why: 'Mejora la respuesta en la evacuación.' },
    ],
  },
]

export interface SimScene { id: string; name: string; blurb: string; hazards: Hazard[] }

export const SCENES: SimScene[] = [
  { id: 'oficina', name: 'Oficina administrativa', blurb: 'Siete peligros: ergonomía, electricidad, evacuación e incendios.', hazards: officeHazards },
  { id: 'almacen', name: 'Almacén logístico', blurb: 'Seis peligros: estanterías, montacargas, cargas, derrames y señalización.', hazards: warehouseHazards },
  { id: 'metalmecanica', name: 'Planta metalmecánica', blurb: 'Siete peligros: máquinas, soldadura, ruido, izaje, electricidad y gases.', hazards: metalHazards },
  { id: 'confecciones', name: 'Planta de confecciones', blurb: 'Seis peligros: costura, corte, pelusa, posturas, vapor y evacuación.', hazards: garmentHazards },
]
