import { ExternalLink } from 'lucide-react'
import { LEGAL_LABEL } from './labels'
import type { NormRef } from './model'

/** Una norma sectorial no rige en cualquier empresa: se avisa para que nadie la cite por error. */
const sectorOf = (title: string) => title.match(/construcci[oó]n|miner[ií]a/i)?.[0].toLowerCase()

export function NormList({ norms }: { norms: NormRef[] }) {
  if (!norms.length) return <p className="empty">Elija un peligro para ver sus normas.</p>
  return (
    <ul className="norms">
      {norms.map((norm) => (
        <li key={norm.id}>
          <b>{norm.codigo}</b>{norm.estado && <i className={norm.estado === 'en-tramite' ? 'st new' : 'st'}>{LEGAL_LABEL[norm.estado] ?? norm.estado}</i>}
          <p>{norm.titulo}</p>
          {sectorOf(norm.titulo) && <p><b>Solo si su actividad es {sectorOf(norm.titulo)}.</b></p>}
          {norm.enlace && <a href={norm.enlace} target="_blank" rel="noreferrer">Texto oficial <ExternalLink aria-hidden="true" /></a>}
        </li>
      ))}
    </ul>
  )
}
