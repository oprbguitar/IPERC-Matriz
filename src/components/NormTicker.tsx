import { useEffect, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { radarItems, type RadarItem } from '../data/reform2026'

interface Novelty { url: string; title: string; published: string | null }

const clip = (text: string) => (text.length > 110 ? `${text.slice(0, text.lastIndexOf(' ', 110))}…` : text)

/** Cinta superior: marco vigente, normas en trámite y novedades oficiales del día. Se detiene al pasar el cursor, al enfocar o con el botón. */
export function NormTicker({ onOpenNorm }: { onOpenNorm: (normId: string) => void }) {
  const [paused, setPaused] = useState(false)
  const [items, setItems] = useState<RadarItem[]>(() => radarItems())

  useEffect(() => {
    const abort = new AbortController()
    fetch('/api/novedades', { signal: abort.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { novedades?: Novelty[] } | null) => {
        const fresh = (body?.novedades ?? []).map<RadarItem>((item) => ({ id: item.url, tone: 'nuevo', tag: item.published ? `Publicado ${item.published.slice(0, 10).split('-').reverse().join('/')}` : 'Publicado', text: clip(item.title), url: item.url }))
        if (fresh.length) setItems([...radarItems(), ...fresh])
      })
      .catch(() => undefined) // Sin servidor (GitHub Pages) queda el contenido fijo.
    return () => abort.abort()
  }, [])

  const row = (copy: boolean) => (
    <ul aria-hidden={copy || undefined}>
      {items.map((item) => {
        const content = <><b className={`radar-tag ${item.tone}`}>{item.tag}</b> {item.text}</>
        const tabIndex = copy ? -1 : undefined
        return (
          <li key={item.id}>
            {item.url
              ? <a href={item.url} target="_blank" rel="noopener noreferrer" tabIndex={tabIndex}>{content}</a>
              : <button type="button" tabIndex={tabIndex} onClick={() => item.normId && onOpenNorm(item.normId)}>{content}</button>}
          </li>
        )
      })}
    </ul>
  )

  return (
    <div className={`site-ticker radar${paused ? ' is-paused' : ''}`} role="region" aria-label="Marco normativo y novedades">
      <div className="radar-window">
        <div className="radar-track" style={{ animationDuration: `${items.length * 9}s` }}>
          {row(false)}
          {row(true)}
        </div>
      </div>
      <button type="button" className="radar-toggle" onClick={() => setPaused(!paused)} aria-label={paused ? 'Reanudar la cinta de normas' : 'Detener la cinta de normas'}>
        {paused ? <Play size={12} aria-hidden="true" /> : <Pause size={12} aria-hidden="true" />}
      </button>
    </div>
  )
}
