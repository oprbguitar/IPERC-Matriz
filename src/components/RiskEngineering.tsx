import { Ruler, Sparkles } from 'lucide-react'
import { IDX, IDX_KEYS, LEVELS, levelOf, SEV_LEVELS, type IdxKey } from '../lib/ipercMethod'
import type { ViewMode } from '../lib/viewMode'
import '../styles/engineering.css'

export interface RiskState { idx: Record<IdxKey, number>; p: number; sev: number; r: number }
export interface RiskItem { id: string; label: string; before: RiskState; after: RiskState }

export function ViewModeSwitch({ mode, onChange }: { mode: ViewMode; onChange: (mode: ViewMode) => void }) {
  return (
    <div className="eng-switch" role="radiogroup" aria-label="Tipo de vista">
      <button type="button" role="radio" aria-checked={mode === 'guiada'} onClick={() => onChange('guiada')}><Sparkles size={15} aria-hidden="true" /> Guiada</button>
      <button type="button" role="radio" aria-checked={mode === 'ingenieria'} onClick={() => onChange('ingenieria')}><Ruler size={15} aria-hidden="true" /> Ingeniería</button>
    </div>
  )
}

const P_VALUES = [4, 5, 6, 7, 8, 9, 10, 11, 12]
const CELL = 38
const LEFT = 26
const X = (p: number) => LEFT + (p - 4) * CELL
const Y = (s: number) => 6 + (3 - s) * CELL

/** Mapa P × S del Anexo 3: círculo vacío = inicial, círculo lleno = residual. */
export function RiskMap({ items, selected, onSelect }: { items: RiskItem[]; selected?: string | null; onSelect?: (id: string) => void }) {
  // Los puntos que caen en la misma celda se reparten en una cuadrícula para que todos se lean.
  const slots = new Map<string, number>()
  const place = (state: RiskState) => {
    const key = `${state.p}-${state.sev}`
    const n = slots.get(key) ?? 0
    slots.set(key, n + 1)
    return { x: X(state.p) + 10 + (n % 2) * 18, y: Y(state.sev) + 10 + (Math.floor(n / 2) % 2) * 18 }
  }
  const dots = items.map((item, index) => ({ item, index, to: place(item.after) }))
  return (
    <figure className="eng-map">
      <svg viewBox={`0 0 ${LEFT + 9 * CELL + 4} ${3 * CELL + 34}`} role="img" aria-label="Mapa de riesgo: probabilidad de 4 a 12 por severidad de 1 a 3">
        {[1, 2, 3].map((s) => (
          <g key={s}>
            <text x="18" y={Y(s) + CELL / 2 + 4} textAnchor="end" className="eng-axis">{s}</text>
            {P_VALUES.map((p) => (
              <g key={p}>
                <rect x={X(p)} y={Y(s)} width={CELL - 2} height={CELL - 2} rx="4" className={`eng-cell lv-${levelOf(p * s).key}`} />
                <text x={X(p) + CELL - 6} y={Y(s) + CELL - 7} textAnchor="end" className="eng-cell-n">{p * s}</text>
              </g>
            ))}
          </g>
        ))}
        {P_VALUES.map((p) => <text key={p} x={X(p) + CELL / 2 - 1} y={3 * CELL + 18} textAnchor="middle" className="eng-axis">{p}</text>)}
        <text x={X(8) + CELL / 2} y={3 * CELL + 31} textAnchor="middle" className="eng-axis-t">Probabilidad (P)</text>
        <text transform={`translate(7 ${Y(2) + CELL / 2}) rotate(-90)`} textAnchor="middle" className="eng-axis-t">Severidad</text>
        {dots.map(({ item, index, to }) => {
          const active = item.id === selected
          const from = { x: X(item.before.p) + CELL / 2 - 1, y: Y(item.before.sev) + CELL / 2 - 1 }
          const moved = item.before.p !== item.after.p || item.before.sev !== item.after.sev
          return (
            <g key={item.id} className={`eng-dot${active ? ' is-active' : ''}`} onClick={onSelect && (() => onSelect(item.id))}>
              <title>{`${index + 1}. ${item.label}: ${item.before.r} → ${item.after.r}`}</title>
              {moved && active && <><circle cx={from.x} cy={from.y} r="8" className="eng-ghost" /><line x1={from.x} y1={from.y} x2={to.x} y2={to.y} className="eng-move" /></>}
              <circle cx={to.x} cy={to.y} r="8.5" />
              <text x={to.x} y={to.y + 3.3} textAnchor="middle">{index + 1}</text>
            </g>
          )
        })}
      </svg>
      <figcaption>{LEVELS.map((level, index) => <span key={level.key} className={`lv-${level.key}`}>{level.label} {index ? LEVELS[index - 1].max + 1 : 4}{index ? `-${level.max}` : ''}</span>)}</figcaption>
    </figure>
  )
}

/** Ficha numérica de un peligro: índices, fórmula y variación. */
export function RiskNumbers({ item }: { item: RiskItem }) {
  const { before, after } = item
  const drop = Math.round((1 - after.r / before.r) * 100)
  return (
    <div className="eng-numbers">
      <div className="eng-kpis">
        <div><small>R inicial</small><b>{before.r}</b><span>{before.p} × {before.sev}</span></div>
        <div className={`lv-${levelOf(after.r).key}`}><small>R residual</small><b>{after.r}</b><span>{after.p} × {after.sev}</span></div>
        <div><small>Variación</small><b>{drop > 0 ? `−${drop}` : 0} %</b><span>{levelOf(before.r).label} → {levelOf(after.r).label}</span></div>
      </div>
      <table>
        <thead><tr><th>Índice</th><th>Ini.</th><th>Res.</th><th><span className="sr-only">Gráfico</span></th></tr></thead>
        <tbody>
          {IDX_KEYS.map((key) => <Row key={key} name={IDX[key].label} a={before.idx[key]} b={after.idx[key]} help={IDX[key].levels[after.idx[key] - 1]} />)}
          <Row name="Σ Probabilidad" a={before.p} b={after.p} max={12} strong />
          <Row name="Severidad" a={before.sev} b={after.sev} help={SEV_LEVELS[after.sev - 1]} />
        </tbody>
      </table>
    </div>
  )
}

function Row({ name, a, b, max = 3, strong, help }: { name: string; a: number; b: number; max?: number; strong?: boolean; help?: string }) {
  return (
    <tr className={strong ? 'is-total' : ''} title={help}>
      <th scope="row">{name}</th>
      <td>{a}</td>
      <td className={b < a ? 'is-down' : ''}>{b}</td>
      <td><span className="eng-bar"><i style={{ width: `${(a / max) * 100}%` }} /><b style={{ width: `${(b / max) * 100}%` }} /></span></td>
    </tr>
  )
}
