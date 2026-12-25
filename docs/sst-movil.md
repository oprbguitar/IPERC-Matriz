# SST Móvil

Aplicación de campo que consume los datos del Observatorio y registra incidencias en el equipo y, si el usuario lo decide, en su propio Google Drive.

## Piezas

| Pieza | Ubicación |
|---|---|
| Interfaz | `movil.html`, `src/movil/` |
| Uso sin señal | `public/movil-sw.js`, `public/movil.webmanifest` |
| Datos | `GET /api/v1/riesgos`, `/api/v1/normas`, `/api/novedades` |
| Detección por foto | `POST /api/ai/diagnose` (sesión premium y consentimiento) |
| Google Drive con un botón | `worker/driveOAuth.ts`, `src/movil/google.ts` |
| Google Drive con script propio (avanzado) | `public/movil-drive.gs.txt` (Apps Script) |
| Plantillas y guía de llenado | `src/movil/templates.ts`, `src/movil/TemplatesView.tsx` |
| Android | `android-movil/` |

## Conectar Google Drive con un botón

La persona toca **Conectar con Google Drive**, elige su correo y acepta. La app crea la carpeta «SST Móvil – Observatorio», con la hoja de registro y las evidencias, y guarda cada incidencia sola: al registrarla, al abrir la app o al volver la señal.

- Permiso único `drive.file`: la app solo ve los archivos que ella misma crea.
- Las incidencias van del teléfono a Google, sin pasar por el Observatorio. El servidor guarda cifrado el permiso de renovación y lo borra al desconectar.
- En Android el permiso se acepta en el navegador del teléfono y se vuelve a la app por `sstmovil://drive/…` (APK 1.1 o posterior).

### Activación (una sola vez, quien administra el portal)

1. En Google Cloud: activar **Google Drive API** y **Google Sheets API**.
2. Configurar la pantalla de consentimiento como externa y **publicarla**. En modo de prueba el permiso vence a los 7 días.
3. Crear un cliente OAuth de tipo **Aplicación web** con la URI de redirección `https://sst.andesnova.solutions/api/drive/callback`.
4. Cargar los secretos:

```bash
npx wrangler secret put GOOGLE_CLIENT_ID
npx wrangler secret put GOOGLE_CLIENT_SECRET
```

También requiere `AI_KEY_SECRET`, que ya usa el portal. Sin estos secretos el botón no aparece y la app ofrece Excel o el script propio.

## Script propio (avanzado)

1. En una hoja de cálculo: **Extensiones → Apps Script**. Pegar el código (botón «Copiar código» en Ajustes) y guardar.
2. Recargar la hoja: menú **SST Móvil → Ver llave de conexión** y aceptar los permisos.
3. En Apps Script: **Implementar → Nueva implementación → Aplicación web**, ejecutar como el propietario, acceso «Cualquier usuario».
4. Pegar en Ajustes la URL `/exec` y la llave.

«Cualquier usuario» permite llamar a la dirección, pero el script rechaza todo pedido sin la llave. Si la llave se filtra, **SST Móvil → Cambiar la llave** invalida la anterior. Al actualizar el código hay que publicar una versión nueva de la misma implementación.

Reenviar una incidencia actualiza su fila. El estado (Abierta, En curso, Cerrada) puede cambiarse en la hoja: «Sincronizar» lo trae al teléfono.

## Plantillas

Dieciocho plantillas en Excel o Word: en blanco, con ejemplo o con los datos de una incidencia. Cada una indica cuándo usarla y qué escribir en cada campo. Son propias del Observatorio, no oficiales.

## Compilar el APK

```bash
ANDROID_HOME=… JAVA_HOME=… android-movil/compilar.sh
```

Usa la firma de depuración. Para distribuirlo, indicar una llave propia con `FIRMA` y `CLAVE_FIRMA`.

## Límites

- Las normas y los peligros sugeridos son orientativos y deben confirmarse.
- La resolución, el enfoque táctil, la linterna y el acercamiento dependen de lo que el teléfono exponga al navegador.
- Las incidencias no enviadas se pierden si se borran los datos de la aplicación.
