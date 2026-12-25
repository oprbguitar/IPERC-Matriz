import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react'
import { Box, Maximize2, RotateCcw, RotateCw, Undo2, ZoomIn, ZoomOut } from 'lucide-react'
import { assetUrl } from '../lib/assets'
import type { SceneEngine, ScreenPoint } from '../three/engine'
import '../styles/viewer3d.css'

export interface Hotspot { id: string; label: string; tone?: string; badge?: ReactNode; active?: boolean }
export interface Viewer3DHandle { snapshot: () => string | null }

interface Props {
  scene: string
  label: string
  applied?: string[]
  hotspots?: Hotspot[]
  focus?: string | null
  onSelect?: (id: string) => void
  slotSign?: string
  autoRotate?: boolean
  /** «visible»: carga al entrar en pantalla; «idle»: además espera a que la página esté libre; «tap»: solo cuando la persona lo pide. */
  start?: 'visible' | 'idle' | 'tap'
  /** Solo giro y acercamiento, para espacios pequeños. */
  compact?: boolean
  hint?: boolean
  ref?: Ref<Viewer3DHandle>
}

const NONE: string[] = []

/** Visor 3D giratorio: póster inmediato, motor WebGL diferido y puntos de peligro como botones accesibles. */
export default function Viewer3D({ scene, label, applied = NONE, hotspots, focus = null, onSelect, slotSign, autoRotate, start = 'visible', compact, hint = true, ref }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const pins = useRef(new Map<string, HTMLButtonElement>())
  const engine = useRef<SceneEngine | null>(null)
  const beginRef = useRef<() => void>(() => undefined)
  const latest = useRef({ applied, focus, slotSign })
  const [state, setState] = useState<'poster' | 'loading' | 'ready' | 'error'>('poster')

  useEffect(() => {
    latest.current = { applied, focus, slotSign }
  })

  useImperativeHandle(ref, () => ({ snapshot: () => engine.current?.snapshot('image/png') ?? null }), [])

  useEffect(() => {
    const holder = box.current
    const surface = canvas.current
    if (!holder || !surface) return
    let cancelled = false
    let begun = false
    let current: SceneEngine | null = null

    const place = (points: ScreenPoint[]) => {
      for (const { id, x, y, visible } of points) {
        const pin = pins.current.get(id)
        if (!pin) continue
        pin.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
        pin.style.visibility = visible ? 'visible' : 'hidden'
      }
    }
    const begin = async () => {
      if (begun || cancelled) return
      begun = true
      setState('loading')
      try {
        const [{ SceneEngine: Engine }, { paintSign }] = await Promise.all([import('../three/engine'), import('../three/signPainter')])
        if (cancelled) return
        current = new Engine({ canvas: surface, sceneId: scene, signs: paintSign, slotSign: latest.current.slotSign, onFrame: place, autoRotate: autoRotate && !matchMedia('(prefers-reduced-motion: reduce)').matches })
        current.resize(holder.clientWidth, holder.clientHeight)
        current.setApplied(new Set(latest.current.applied))
        await current.load()
        if (cancelled) return
        engine.current = current
        current.setApplied(new Set(latest.current.applied))
        if (latest.current.focus) current.focus(latest.current.focus)
        setState('ready')
      } catch {
        if (!cancelled) setState('error')
      }
    }
    beginRef.current = () => void begin()
    const resize = new ResizeObserver(() => current?.resize(holder.clientWidth, holder.clientHeight))
    resize.observe(holder)
    const view = new IntersectionObserver(([entry]) => {
      current?.setRunning(entry.isIntersecting)
      if (!entry.isIntersecting || begun || start === 'tap') return
      if (start === 'idle' && 'requestIdleCallback' in window) requestIdleCallback(() => void begin(), { timeout: 2500 })
      else void begin()
    }, { rootMargin: '120px' })
    view.observe(holder)
    return () => {
      cancelled = true
      resize.disconnect()
      view.disconnect()
      engine.current = null
      current?.dispose()
      setState('poster')
    }
  }, [scene, start, autoRotate])

  const appliedKey = applied.join(' ')
  useEffect(() => {
    engine.current?.setApplied(new Set(appliedKey ? appliedKey.split(' ') : []))
  }, [appliedKey])
  const firstFocus = useRef(true)
  useEffect(() => {
    if (firstFocus.current) {
      firstFocus.current = false
      return
    }
    engine.current?.focus(focus)
  }, [focus])
  useEffect(() => {
    if (slotSign) engine.current?.setSlotSign(slotSign)
  }, [slotSign])

  const act = (run: (e: SceneEngine) => void) => () => engine.current && run(engine.current)

  return (
    <div ref={box} className={`v3d is-${state}`} role="group" aria-label={`Ambiente 3D: ${label}`}>
      <img className="v3d-poster" src={assetUrl(`3d/${scene}.webp`)} alt={state === 'error' ? `Vista del ambiente: ${label}` : ''} decoding="async" />
      {/* key: un canvas nuevo por escena, porque dispose() libera su contexto WebGL */}
      <canvas key={scene} ref={canvas} aria-hidden="true" />
      {hotspots && state === 'ready' && (
        <div className="v3d-pins">
          {hotspots.map((spot) => (
            <button
              key={spot.id}
              type="button"
              ref={(node) => {
                if (node) pins.current.set(spot.id, node)
                else pins.current.delete(spot.id)
              }}
              className={`v3d-pin${spot.active ? ' is-active' : ''}`}
              data-tone={spot.tone}
              aria-pressed={spot.active}
              onClick={() => onSelect?.(spot.id)}
            >
              <span>{spot.badge}</span>
              <em>{spot.label}</em>
            </button>
          ))}
        </div>
      )}
      {state === 'poster' && start === 'tap' && (
        <button type="button" className="v3d-start" onClick={() => beginRef.current()}><Box size={18} aria-hidden="true" /> Girar en 3D</button>
      )}
      {state === 'loading' && <p className="v3d-status" role="status"><Box size={15} /> Cargando 3D…</p>}
      {state === 'error' && <p className="v3d-status">Este dispositivo no pudo abrir el 3D; se muestra la vista fija.</p>}
      {state === 'ready' && (
        <>
          <div className="v3d-tools">
            <button type="button" onClick={act((e) => e.rotate(-45))} aria-label="Girar a la izquierda" title="Girar a la izquierda"><RotateCw size={16} /></button>
            <button type="button" onClick={act((e) => e.rotate(45))} aria-label="Girar a la derecha" title="Girar a la derecha"><RotateCcw size={16} /></button>
            <button type="button" onClick={act((e) => e.zoom(0.75))} aria-label="Acercar" title="Acercar"><ZoomIn size={16} /></button>
            <button type="button" onClick={act((e) => e.zoom(1.33))} aria-label="Alejar" title="Alejar"><ZoomOut size={16} /></button>
            {!compact && <button type="button" onClick={act((e) => e.home())} aria-label="Vista general" title="Vista general"><Undo2 size={16} /></button>}
            {!compact && typeof document !== 'undefined' && document.fullscreenEnabled && (
              <button type="button" onClick={() => (document.fullscreenElement ? void document.exitFullscreen() : void box.current?.requestFullscreen())} aria-label="Pantalla completa" title="Pantalla completa"><Maximize2 size={16} /></button>
            )}
          </div>
          {hint && <p className="v3d-hint">Arrastre para girar · rueda o pellizco para acercar</p>}
        </>
      )}
    </div>
  )
}
