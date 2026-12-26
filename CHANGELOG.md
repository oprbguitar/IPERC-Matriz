# Registro de cambios

## 2026-12-25 · SST Móvil 1.1

- Política de privacidad pública en `/privacidad`, requerida por Google para conectar Drive.
- Google Drive con un solo botón: permiso limitado a los archivos de la app y guardado automático. Requiere activar una vez el cliente de Google (ver `docs/sst-movil.md`). El script propio queda como opción avanzada.
- Pestaña «Plantillas»: 18 formatos descargables, en blanco o con ejemplo, con la explicación de cada campo.
- Cada incidencia sugiere qué formatos llenar y los descarga con sus datos.
- Las normas sectoriales avisan que solo rigen en ese sector.

## 2026-12-25 · SST Móvil

- Aplicación instalable en `/movil` para celular y tableta: foto, peligros, evaluación P × S, medidas, normas aplicables y enlaces oficiales. Guarda en el equipo y funciona sin señal después de la primera visita.
- Envío opcional a una hoja de Google Drive propia, con fotos, mediante Apps Script. El Observatorio no recibe esas incidencias.
- Detección de peligros por foto con la IA premium existente; sin ella, sugerencias a partir de la descripción.
- `GET /api/v1/riesgos`: biblioteca de riesgos con controles y normas.
- Contenedor Android sin dependencias en `android-movil/`.
- La cinta superior solo muestra normas de seguridad y salud en el trabajo, con su sumario; antes incluía expedientes ambientales y trámites internos.

## 2026-12-25 · Ambientes 3D, reglamento en trámite y matriz IPERC

- Simulador en 3D modelado en Blender: oficina, almacén logístico, planta metalmecánica y planta de confecciones (26 peligros). Cada control aplicado cambia la escena y el riesgo.
- Visor 3D en la portada y vista «Instalada en 3D» para las señales.
- Vista de ingeniería opcional: mapa probabilidad × severidad, índices y variación.
- Proyecto de nuevo Reglamento de la Ley 29783 (R.M. 395-2026-TR) incorporado como **en trámite, no vigente**, con comparador «Rige hoy / Propone».
- Cinta superior con marco vigente, novedades y normas en trámite; toma novedades de `GET /api/novedades`.
- Nueve plantillas preparadas para el proyecto; la plantilla IPERC detallada usa ahora el método de la R.M. 050-2013-TR.
- «Implementar → Matriz IPERC» reemplaza al generador por palabras clave: evaluación completa, controles con responsable, plazo y evidencia, revisión técnica y Excel con fórmulas. El espacio anterior se conserva en `#/herramientas?clasico=1` para los proyectos guardados.

## 2026-11-07 · Explorador de Riesgos y Controles

### Incorporaciones

- Catálogo relacionado de 16 sectores, 9 familias de peligros, 5 perfiles de orientación y 16 fichas técnicas con controles, evidencias, instrumentos, EPP, límites y referencias del catálogo jurídico existente.
- Explorador con búsqueda y facetas, detalle de ficha, acceso desde portada y navegación, y consulta pública.
- Visor vectorial de ocho ambientes con puntos seleccionables, explicación en seis pasos y comparación educativa de controles.
- Herramientas educativas de ruido a nivel constante e interpretación de índice UV; sin mediciones reales ni diagnóstico.
- Práctica IPERC a partir de actividad y tarea: peligro, evento, daño, control, responsable y evidencia; tres ejemplos, borrador local y exportación. Diferencia línea base, matriz y formatos referenciales de la R.M. 050-2013-TR; tercerización no equivale a sustitución del peligro.
- Catálogo filtrable de 10 familias EPP y 8 instrumentos, ilustraciones y comparación de cascos contrastada con OSHA e INACAL.
- Dependencias de desarrollo actualizadas: Vitest y cobertura 5.1, correcciones compatibles de Vite y dependencias transitivas; auditoría completa sin vulnerabilidades al cierre.
- Selección repetida desde búsqueda, enlaces permanentes y navegación atrás corregidos; las animaciones pausadas mantienen legibilidad.
- Recursos orientativos mediante el generador documental existente, enlace permanente, QR y acceso al seguimiento existente.
- Documentación de arquitectura, alcance, trazabilidad y visor; pruebas unitarias del catálogo y funciones nuevas.

### Continuidad y límites

- Se conserva el portal existente, incluidos visor SSOMA, simulador, diagnóstico, IPERC, biblioteca y seguimiento. Sin migración de datos ni backend paralelo.
- Las referencias legales se reutilizan por identificador; las normas alimentarias específicas y los detalles de certificación EPP permanecen señalados como pendientes de validación.
- Instrumentos, controles y equipos son orientación técnica. Las ilustraciones y simulaciones no certifican cumplimiento ni reducen automáticamente un riesgo acreditado.
- La publicación y el resultado final de QA se registran por separado; esta entrada describe el alcance de la ampliación.
