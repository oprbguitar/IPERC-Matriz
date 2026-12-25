# SST Móvil

Aplicación de campo que consume los datos del Observatorio y registra incidencias en el equipo y, si el usuario lo decide, en su propio Google Drive.

## Piezas

| Pieza | Ubicación |
|---|---|
| Interfaz | `movil.html`, `src/movil/` |
| Uso sin señal | `public/movil-sw.js`, `public/movil.webmanifest` |
| Datos | `GET /api/v1/riesgos`, `/api/v1/normas`, `/api/novedades` |
| Detección por foto | `POST /api/ai/diagnose` (sesión premium y consentimiento) |
| Registro en Drive | `public/movil-drive.gs.txt` (Apps Script) |
| Android | `android-movil/` |

## Conectar Google Drive

1. En una hoja de cálculo: **Extensiones → Apps Script**. Pegar el código (botón «Copiar código» en Ajustes) y guardar.
2. Recargar la hoja: menú **SST Móvil → Ver llave de conexión** y aceptar los permisos.
3. En Apps Script: **Implementar → Nueva implementación → Aplicación web**, ejecutar como el propietario, acceso «Cualquier usuario».
4. Pegar en Ajustes la URL `/exec` y la llave.

«Cualquier usuario» permite llamar a la dirección, pero el script rechaza todo pedido sin la llave. Si la llave se filtra, **SST Móvil → Cambiar la llave** invalida la anterior. Al actualizar el código hay que publicar una versión nueva de la misma implementación.

Reenviar una incidencia actualiza su fila. El estado (Abierta, En curso, Cerrada) puede cambiarse en la hoja: «Sincronizar» lo trae al teléfono.

## Compilar el APK

```bash
ANDROID_HOME=… JAVA_HOME=… android-movil/compilar.sh
```

Usa la firma de depuración. Para distribuirlo, indicar una llave propia con `FIRMA` y `CLAVE_FIRMA`.

## Límites

- Las normas y los peligros sugeridos son orientativos y deben confirmarse.
- La resolución, el enfoque táctil, la linterna y el acercamiento dependen de lo que el teléfono exponga al navegador.
- Las incidencias no enviadas se pierden si se borran los datos de la aplicación.
