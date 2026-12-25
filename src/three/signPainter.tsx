import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { SignSvg } from '../components/SignSvg'
import { SIGNS } from '../data/signs'

const cache = new Map<string, Promise<HTMLCanvasElement | null>>()

/** Dibuja la señal del catálogo en un lienzo 4:5, listo para usarse como lámina en el ambiente 3D. */
export function paintSign(id: string): Promise<HTMLCanvasElement | null> {
  const cached = cache.get(id)
  if (cached) return cached
  const job = new Promise<HTMLCanvasElement | null>((resolve) => {
    const sign = SIGNS.find((item) => item.id === id)
    if (!sign) return resolve(null)
    // Fuera del ciclo de render de React para que flushSync sea válido.
    setTimeout(() => {
      const holder = document.createElement('div')
      const root = createRoot(holder)
      flushSync(() => root.render(<SignSvg sign={sign} qr={false} />))
      const svg = holder.querySelector('svg')
      if (!svg) return resolve(null)
      const { width, height } = svg.viewBox.baseVal
      svg.setAttribute('width', String(width))
      svg.setAttribute('height', String(height))
      const image = new Image()
      image.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = 640
        canvas.height = 800
        const scale = Math.min(624 / width, 784 / height)
        const w = width * scale
        const h = height * scale
        const context = canvas.getContext('2d')
        if (!context) return resolve(null)
        context.beginPath()
        context.roundRect((640 - w) / 2, (800 - h) / 2, w, h, 18)
        context.clip()
        context.drawImage(image, (640 - w) / 2, (800 - h) / 2, w, h)
        resolve(canvas)
        root.unmount()
      }
      image.onerror = () => resolve(null)
      image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`
    }, 0)
  })
  cache.set(id, job)
  return job
}
