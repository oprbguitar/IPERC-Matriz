import { useEffect, useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import type { NormRef, Risk } from './model'
import { suggestRisks } from './model'
import { fetchNews, fetchNorms, type PortalNorm } from './store'
import { NormList } from './NormList'

const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export function Norms({ risks }: { risks: Risk[] }) {
  const [norms, setNorms] = useState<PortalNorm[]>([])
  const [news, setNews] = useState<Array<{ url: string; title: string }>>([])
  const [query, setQuery] = useState('')
  const [error, setError] = useState(false)
  useEffect(() => {
    fetchNorms().then(setNorms).catch(() => setError(true))
    fetchNews().then(setNews).catch(() => undefined)
  }, [])
  const asRef = (norm: PortalNorm): NormRef => ({ id: norm.id, codigo: norm.shortName, titulo: norm.plainLanguageSummary || norm.title, estado: norm.effectiveStatus, enlace: norm.officialPageUrl })
  const found = useMemo(() => {
    const terms = plain(query).split(/\s+/).filter((term) => term.length > 1)
    const list = norms.filter((norm) => { const text = plain(`${norm.shortName} ${norm.title} ${norm.plainLanguageSummary} ${norm.keyTopics.join(' ')}`); return terms.every((term) => text.includes(term)) })
    return terms.length ? list : list.sort((a, b) => Number(b.effectiveStatus === 'en-tramite') - Number(a.effectiveStatus === 'en-tramite'))
  }, [norms, query])
  const related = useMemo(() => suggestRisks(query, risks, 2), [query, risks])
  return (
    <>
      <header className="top"><h1>Normas</h1></header>
      <label className="search"><Search aria-hidden="true" /><input type="search" placeholder="Ruido, comité, Ley 29783…" aria-label="Buscar normas" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      {error && !norms.length && <p className="note warn">Sin conexión y sin copia guardada todavía.</p>}
      {!query && news.length > 0 && <section><h2>Publicadas hace poco</h2><ul className="norms">{news.map((item) => <li key={item.url}><a href={item.url} target="_blank" rel="noreferrer">{item.title}</a></li>)}</ul></section>}
      {related.map((risk) => <section key={risk.id}><h2>{risk.name}</h2><NormList norms={risk.normas} /></section>)}
      <section>{query && <h2>{found.length} en el catálogo</h2>}{found.length > 0 && <NormList norms={found.slice(0, 40).map(asRef)} />}{norms.length > 0 && !found.length && <p className="empty">Sin resultados. Pruebe con otra palabra.</p>}</section>
    </>
  )
}
