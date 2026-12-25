/** Endereza, reduce y vuelve a codificar: también elimina los metadatos (ubicación, equipo) de la foto. */
export async function normalizePhoto(blob: Blob, max = 3200, quality = 0.9): Promise<Blob> {
  const bitmap = await createImageBitmap(blob)
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const context = canvas.getContext('2d')!
  context.imageSmoothingQuality = 'high'
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return new Promise((resolve, reject) => canvas.toBlob((out) => (out ? resolve(out) : reject(new Error('No se pudo procesar la foto.'))), 'image/jpeg', quality))
}

export const toDataUrl = (blob: Blob): Promise<string> => new Promise((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = () => resolve(String(reader.result))
  reader.onerror = () => reject(reader.error)
  reader.readAsDataURL(blob)
})

/** Nitidez (varianza del laplaciano) y luz media de una imagen en grises. */
export function measure(gray: Float32Array, width: number, height: number) {
  let sum = 0
  let square = 0
  let light = 0
  let count = 0
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x
      const value = gray[i - 1] + gray[i + 1] + gray[i - width] + gray[i + width] - 4 * gray[i]
      sum += value
      square += value * value
      light += gray[i]
      count++
    }
  }
  const mean = sum / count
  return { sharpness: square / count - mean * mean, light: light / count }
}

export async function photoAdvice(blob: Blob): Promise<string> {
  const bitmap = await createImageBitmap(blob)
  const width = 480
  const height = Math.max(3, Math.round((bitmap.height / bitmap.width) * width))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  context.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  const { data } = context.getImageData(0, 0, width, height)
  const gray = new Float32Array(width * height)
  for (let i = 0; i < gray.length; i++) gray[i] = data[i * 4] * 0.299 + data[i * 4 + 1] * 0.587 + data[i * 4 + 2] * 0.114
  const { sharpness, light } = measure(gray, width, height)
  if (light < 45) return 'La foto salió oscura. Active la linterna o acérquese a la luz.'
  if (light > 225) return 'La foto salió con demasiada luz. Cambie de ángulo.'
  if (sharpness < 60) return 'La foto puede estar movida o desenfocada. Revise si se distinguen los detalles.'
  return ''
}
