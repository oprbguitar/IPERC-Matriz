import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Grid3x3, Images, Smartphone, X, Zap } from 'lucide-react'
import { normalizePhoto, photoAdvice } from './image'

/** Funciones de cámara que TypeScript aún no describe. */
type Caps = MediaTrackCapabilities & { torch?: boolean; zoom?: { min: number; max: number; step: number }; focusMode?: string[]; pointsOfInterest?: unknown }
type StillCapture = { takePhoto: (options?: object) => Promise<Blob>; getPhotoCapabilities: () => Promise<{ imageWidth?: { max: number }; imageHeight?: { max: number } }> }
const tune = (track: MediaStreamTrack, set: Record<string, unknown>) => track.applyConstraints({ advanced: [set] } as MediaTrackConstraints).catch(() => undefined)
const deadline = <T,>(work: Promise<T>, ms: number) => Promise.race([work, new Promise<never>((_, reject) => setTimeout(() => reject(new Error('demora')), ms))])

export function Camera({ onPhoto, onClose }: { onPhoto: (blob: Blob) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const [caps, setCaps] = useState<Caps>({})
  const [zoom, setZoom] = useState(1)
  const [torch, setTorch] = useState(false)
  const [grid, setGrid] = useState(true)
  const [focus, setFocus] = useState<{ x: number; y: number } | null>(null)
  const [busy, setBusy] = useState(false)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [review, setReview] = useState<{ blob: Blob; url: string; advice: string } | null>(null)

  useEffect(() => {
    let cancelled = false
    const start = async () => {
      try {
        const media = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 } } })
        if (cancelled) return media.getTracks().forEach((item) => item.stop())
        stream.current = media
        const track = media.getVideoTracks()[0]
        const found = (track.getCapabilities?.() ?? {}) as Caps
        setCaps(found)
        if (found.focusMode?.includes('continuous')) void tune(track, { focusMode: 'continuous' })
        if (video.current) {
          video.current.srcObject = media
          await video.current.play().catch(() => undefined)
        }
        setReady(true)
      } catch {
        if (!cancelled) setError('No se pudo abrir la cámara. Dé permiso o use la cámara del teléfono.')
      }
    }
    void start()
    return () => {
      cancelled = true
      stream.current?.getTracks().forEach((item) => item.stop())
    }
  }, [])
  useEffect(() => () => { if (review) URL.revokeObjectURL(review.url) }, [review])

  const track = () => stream.current?.getVideoTracks()[0]
  async function accept(raw: Blob) {
    setBusy(true)
    try {
      const blob = await normalizePhoto(raw)
      setReview({ blob, url: URL.createObjectURL(blob), advice: await photoAdvice(blob) })
    } catch {
      setError('No se pudo leer esa imagen. Pruebe con otra foto.')
    } finally {
      setBusy(false)
    }
  }
  async function shoot() {
    const current = track()
    if (!current || !video.current || busy) return
    setBusy(true)
    navigator.vibrate?.(20)
    let raw: Blob | null = null
    const Still = (window as unknown as { ImageCapture?: new (item: MediaStreamTrack) => StillCapture }).ImageCapture
    if (Still) {
      // Foto con la resolución completa del sensor; el cuadro de video queda como respaldo.
      try {
        const capture = new Still(current)
        const limits = await deadline(capture.getPhotoCapabilities(), 1500).catch(() => null)
        const size = limits?.imageWidth?.max && limits.imageHeight?.max ? { imageWidth: limits.imageWidth.max, imageHeight: limits.imageHeight.max } : undefined
        raw = await deadline(capture.takePhoto(size), 6000)
      } catch {
        raw = null
      }
    }
    if (!raw) {
      const canvas = document.createElement('canvas')
      canvas.width = video.current.videoWidth
      canvas.height = video.current.videoHeight
      canvas.getContext('2d')!.drawImage(video.current, 0, 0)
      raw = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.95))
    }
    if (raw) await accept(raw)
    setBusy(false)
  }
  function focusAt(event: PointerEvent<HTMLVideoElement>) {
    const current = track()
    const box = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - box.left) / box.width
    const y = (event.clientY - box.top) / box.height
    if (!current || !(caps.focusMode?.includes('single-shot') || caps.pointsOfInterest)) return
    setFocus({ x, y })
    setTimeout(() => setFocus(null), 900)
    void tune(current, { ...(caps.pointsOfInterest ? { pointsOfInterest: [{ x, y }] } : {}), ...(caps.focusMode?.includes('single-shot') ? { focusMode: 'single-shot' } : {}) })
  }
  const pick = (file?: File) => { if (file) void accept(file) }

  return (
    <div className="cam" role="dialog" aria-modal="true" aria-label="Cámara">
      <video ref={video} playsInline muted onPointerDown={focusAt} />
      {grid && !review && <div className="cam-grid" aria-hidden="true" />}
      {focus && <i className="cam-focus" style={{ left: `${focus.x * 100}%`, top: `${focus.y * 100}%` }} />}
      <div className="cam-top">
        <button type="button" onClick={onClose} aria-label="Cerrar cámara"><X /></button>
        <span />
        <button type="button" aria-pressed={grid} onClick={() => setGrid(!grid)} aria-label="Cuadrícula"><Grid3x3 /></button>
        {caps.torch && <button type="button" aria-pressed={torch} aria-label="Linterna" onClick={() => { const current = track(); if (current) void tune(current, { torch: !torch }); setTorch(!torch) }}><Zap /></button>}
      </div>
      {error && <p className="cam-msg" role="alert">{error}</p>}
      {review ? (
        <div className="cam-review">
          <img src={review.url} alt="Foto tomada" />
          {review.advice && <p role="status">{review.advice}</p>}
          <div>
            <button type="button" className="b ghost" onClick={() => setReview(null)}>Repetir</button>
            <button type="button" className="b" onClick={() => { onPhoto(review.blob); onClose() }}>Usar foto</button>
          </div>
        </div>
      ) : (
        <div className="cam-bottom">
          {caps.zoom && caps.zoom.max > caps.zoom.min && (
            <label className="cam-zoom"><span>{zoom.toFixed(1)}×</span><input type="range" aria-label="Acercamiento" min={caps.zoom.min} max={Math.min(caps.zoom.max, 10)} step={caps.zoom.step || 0.1} value={zoom} onChange={(event) => { const value = Number(event.target.value); setZoom(value); const current = track(); if (current) void tune(current, { zoom: value }) }} /></label>
          )}
          <div className="cam-row">
            <label className="cam-side"><Images /><small>Galería</small><input type="file" accept="image/*" onChange={(event) => pick(event.target.files?.[0])} /></label>
            <button type="button" className="cam-shot" disabled={!ready || busy} onClick={() => void shoot()} aria-label={busy ? 'Procesando' : 'Tomar foto'} aria-busy={busy} />
            <label className="cam-side"><Smartphone /><small>Teléfono</small><input type="file" accept="image/*" capture="environment" onChange={(event) => pick(event.target.files?.[0])} /></label>
          </div>
        </div>
      )}
    </div>
  )
}
