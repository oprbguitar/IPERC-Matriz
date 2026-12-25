import { toDataUrl } from './image'

/** Puente opcional que agrega la app Android: el WebView no sabe compartir ni descargar por sí solo. */
interface Bridge { share: (text: string) => void; save: (base64: string, name: string, mime: string) => void; connect?: (url: string) => void }
export const appBridge = () => (window as unknown as { SSTAndroid?: Bridge }).SSTAndroid

export async function share(title: string, text: string, photos: Blob[]): Promise<string> {
  const native = appBridge()
  if (native) { native.share(text); return '' }
  const files = photos.map((blob, index) => new File([blob], `foto-${index + 1}.jpg`, { type: 'image/jpeg' }))
  if (navigator.share) {
    try {
      await navigator.share(files.length && navigator.canShare?.({ files }) ? { title, text, files } : { title, text })
      return ''
    } catch (error) {
      if ((error as Error).name === 'AbortError') return ''
    }
  }
  await navigator.clipboard.writeText(text)
  return 'Resumen copiado. Péguelo donde quiera enviarlo.'
}

export async function download(blob: Blob, name: string) {
  const native = appBridge()
  if (native) {
    const url = await toDataUrl(blob)
    native.save(url.slice(url.indexOf(',') + 1), name, blob.type || 'application/octet-stream')
    return
  }
  const url = URL.createObjectURL(blob)
  Object.assign(document.createElement('a'), { href: url, download: name }).click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
