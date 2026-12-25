import { useEffect, useRef, useState } from 'react'
import { BookOpen, Check, Download, Eye, Printer, RotateCcw, TriangleAlert } from 'lucide-react'
import { RiskMap, RiskNumbers, ViewModeSwitch, type RiskItem } from '../components/RiskEngineering'
import Viewer3D from '../components/Viewer3D'
import { SCENES, type SimScene } from '../data/simulatorScenes'
import { calc, EFFECT_LABEL, FAMILY, HIER, IDX, IDX_KEYS, levelOf, probLevel, SEV_LEVELS, type EffectKey } from '../lib/ipercMethod'
import { useViewMode } from '../lib/viewMode'
import '../styles/simulator.css'

/* ------------------------------------------------------------------ */
/* Reporte                                                             */
/* ------------------------------------------------------------------ */

const DISCLAIMER =
  'Escenario educativo con datos ficticios. No reemplaza el IPERC real ni la evaluación en campo por personal competente.'
const RESIDUAL_NOTE = 'Residual proyectado: debe verificarse en campo.'
const METHOD_LINE =
  'Probabilidad (P) = personas expuestas + procedimientos + capacitación + exposición (1 a 3 cada uno). Riesgo = P × Severidad (1 a 3). Trivial 4 · Tolerable 5-8 · Moderado 9-16 · Importante 17-24 · Intolerable 25-36 (Anexo 3, R.M. 050-2013-TR / D.S. 005-2012-TR).'

function buildMarkdown(sc: SimScene, applied: Record<string, string[]>, seen: string[]) {
  const date = new Date().toLocaleDateString('es-PE')
  const L: string[] = []
  L.push(`# Reporte del simulador de ambientes: ${sc.name}`, '', `Fecha: ${date}`, '', `> ${DISCLAIMER}`, '')
  L.push(`Peligros identificados: ${sc.hazards.filter(h => seen.includes(h.id)).length} de ${sc.hazards.length}`, '')
  L.push('## Metodología', '', METHOD_LINE, '')
  L.push('## Resumen inicial vs. residual', '', '| N.º | Peligro | Riesgo inicial | Controles aplicados | Riesgo residual |', '|---|---|---|---|---|')
  sc.hazards.forEach((h, i) => {
    if (!seen.includes(h.id)) {
      L.push(`| ${i + 1} | ${h.name} | sin identificar | - | - |`)
      return
    }
    const a = applied[h.id] ?? []
    const ini = calc(h, [])
    const res = calc(h, a)
    L.push(`| ${i + 1} | ${h.name} | ${ini.r} (${ini.level.label}) | ${a.length} | ${res.r} (${res.level.label}) |`)
  })
  L.push('', `*${RESIDUAL_NOTE}*`, '', '## Detalle por peligro', '')
  sc.hazards.forEach((h, i) => {
    if (!seen.includes(h.id)) return
    const a = applied[h.id] ?? []
    const ini = calc(h, [])
    const res = calc(h, a)
    L.push(`### ${i + 1}. ${h.name}`, '', `- Peligro: ${h.hazard}`, `- Riesgo: ${h.risk}`, `- Consecuencias: ${h.consequences}`)
    L.push(`- Evaluación inicial: P = ${IDX_KEYS.map(k => ini.idx[k]).join(' + ')} = ${ini.p} (${probLevel(ini.p)}); S = ${ini.sev}; riesgo = ${ini.r} (${ini.level.label})`)
    L.push(`- Evaluación residual: P = ${IDX_KEYS.map(k => res.idx[k]).join(' + ')} = ${res.p}; S = ${res.sev}; riesgo = ${res.r} (${res.level.label})`)
    L.push('- Controles aplicados:')
    if (a.length === 0) L.push('  - Ninguno')
    h.controls
      .filter(c => a.includes(c.id))
      .forEach(c => {
        const eff = Object.entries(c.effects).map(([k, v]) => `${EFFECT_LABEL[k as EffectKey]} ${v}`).join(', ') || 'sin cambio de índices'
        L.push(`  - [${HIER[c.hier]}] ${c.label} (${eff})`)
      })
    L.push(`- Señal recomendada (${FAMILY[h.signal.family]}): ${h.signal.text}`)
    L.push(`- Referencias: ${h.refs.join('; ')}`, '')
  })
  L.push('---', '', `*${RESIDUAL_NOTE}* ${DISCLAIMER}`, '')
  return L.join('\n')
}

/* ------------------------------------------------------------------ */
/* Vista                                                               */
/* ------------------------------------------------------------------ */

function LevelBadge({ r }: { r: number }) {
  const l = levelOf(r)
  return <span className={`sim-level lv-${l.key}`}>{r} · {l.label}</span>
}

export default function SimulatorView({ onOpenVisor }: { onOpenVisor?: () => void }) {
  const [scId, setScId] = useState(() => {
    const wanted = new URLSearchParams(window.location.hash.split('?')[1]).get('a')
    return SCENES.some((item) => item.id === wanted) ? wanted! : 'oficina'
  })
  const [mode, setMode] = useViewMode()
  const [applied, setApplied] = useState<Record<string, string[]>>({})
  const [seen, setSeen] = useState<string[]>([])
  const [sel, setSel] = useState<string | null>(null)
  const panelRef = useRef<HTMLElement>(null)

  const sc = SCENES.find(s => s.id === scId) ?? SCENES[0]
  const hz = sc.hazards.find(h => h.id === sel) ?? null

  useEffect(() => {
    if (!sel || window.innerWidth >= 900) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    panelRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' })
  }, [sel])

  const choose = (id: string) => {
    setSel(id)
    setSeen(s => (s.includes(id) ? s : [...s, id]))
  }
  const toggle = (hid: string, cid: string) =>
    setApplied(a => {
      const cur = a[hid] ?? []
      return { ...a, [hid]: cur.includes(cid) ? cur.filter(x => x !== cid) : [...cur, cid] }
    })
  const reset = () => {
    setApplied({})
    setSeen([])
    setSel(null)
  }
  const changeScenario = (id: string) => {
    setScId(id)
    setSel(null)
  }

  const identified = sc.hazards.filter(h => seen.includes(h.id)).length

  const download = () => {
    const blob = new Blob([buildMarkdown(sc, applied, seen)], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `reporte-simulador-${sc.id}.md`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  const appliedIds = sc.hazards.flatMap(h => applied[h.id] ?? [])
  const riskItems: RiskItem[] = sc.hazards.map(h => ({ id: h.id, label: h.name, before: calc(h, []), after: calc(h, applied[h.id] ?? []) }))
  const totals = riskItems.reduce((sum, item) => ({ a: sum.a + item.before.r, b: sum.b + item.after.r }), { a: 0, b: 0 })
  const selItem = riskItems.find(item => item.id === sel)

  const summaryRows = sc.hazards.map((h, i) => {
    const known = seen.includes(h.id)
    const a = applied[h.id] ?? []
    return { h, i, known, n: a.length, ini: calc(h, []), res: calc(h, a) }
  })

  const summaryTable = (
    <div className="sim-table-wrap">
      <table className="sim-table">
        <thead>
          <tr><th>N.º</th><th>Peligro</th><th>Inicial</th><th>Controles</th><th>Residual</th></tr>
        </thead>
        <tbody>
          {summaryRows.map(({ h, i, known, n, ini, res }) => (
            <tr key={h.id}>
              <td>{i + 1}</td>
              <td>{known ? h.name : 'Sin identificar'}</td>
              <td>{known ? <LevelBadge r={ini.r} /> : '—'}</td>
              <td>{known ? n : '—'}</td>
              <td>{known ? <LevelBadge r={res.r} /> : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )

  const hApplied = hz ? applied[hz.id] ?? [] : []
  const ini = hz ? calc(hz, []) : null
  const res = hz ? calc(hz, hApplied) : null

  return (
    <div className="view-page simulator">
      <header className="page-head">
        <div>
          <h1>Simulador de ambientes</h1>
          <p>Gire el ambiente, toque un peligro y aplique controles: la escena y el riesgo cambian al instante.</p>
        </div>
        <ViewModeSwitch mode={mode} onChange={setMode} />
      </header>

      <div className="sim-notice" role="note">
        <TriangleAlert size={16} aria-hidden="true" />
        <span>{DISCLAIMER}</span>
      </div>

      <div className="tab-switch" role="tablist" aria-label="Escenarios">
        {SCENES.map(s => (
          <button key={s.id} type="button" role="tab" aria-selected={s.id === scId} className={s.id === scId ? 'active' : ''} title={s.blurb} onClick={() => changeScenario(s.id)}>
            {s.name}
          </button>
        ))}
      </div>

      <p className="sim-blurb">{sc.blurb}</p>

      <div className="sim-toolbar">
        <div className="sim-progress">
          <strong>{identified} de {sc.hazards.length} peligros identificados</strong>
          <progress value={identified} max={sc.hazards.length} aria-label="Progreso de identificación de peligros" />
        </div>
        <div className="sim-actions">
          <button type="button" className="sim-btn" onClick={download}><Download size={15} aria-hidden="true" /> Descargar reporte</button>
          <button type="button" className="sim-btn" onClick={() => window.print()}><Printer size={15} aria-hidden="true" /> Imprimir / PDF</button>
          <button type="button" className="sim-btn ghost" onClick={reset}><RotateCcw size={15} aria-hidden="true" /> Reiniciar</button>
          {onOpenVisor && (
            <button type="button" className="sim-btn ghost" onClick={onOpenVisor}><BookOpen size={15} aria-hidden="true" /> Ver normas en el Visor SSOMA</button>
          )}
        </div>
      </div>

      <div className="sim-layout">
        <div className="sim-scene-col">
          <div className="sim-scene">
            <Viewer3D
              scene={sc.id}
              label={sc.name}
              applied={appliedIds}
              focus={sel}
              onSelect={choose}
              hotspots={sc.hazards.map((h, i) => {
                const a = applied[h.id] ?? []
                return { id: h.id, label: h.name, tone: calc(h, a).level.key, badge: a.length > 0 ? '✓' : i + 1, active: sel === h.id }
              })}
            />
          </div>
          <p className="sim-hint"><Eye size={14} aria-hidden="true" /> El color del marcador indica el nivel de riesgo actual; el visto, que ya tiene controles.</p>

          <ul className="sim-list" aria-label="Lista de peligros">
            {sc.hazards.map((h, i) => (
              <li key={h.id}>
                <button type="button" className={sel === h.id ? 'on' : ''} onClick={() => choose(h.id)}>
                  <span className={`sim-dot lv-${calc(h, applied[h.id] ?? []).level.key}`}>{i + 1}</span>
                  <span>{h.name}</span>
                  {seen.includes(h.id) && <Check size={14} aria-label="Identificado" />}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <aside className="sim-panel" ref={panelRef} aria-live="polite">
          {mode === 'ingenieria' ? (
            <div className="sim-eng">
              <p className="sim-eng-total">Σ riesgo del ambiente: <b>{totals.a}</b> → <b>{totals.b}</b> ({totals.a ? Math.round((1 - totals.b / totals.a) * 100) : 0} % menos)</p>
              <RiskMap items={riskItems} selected={sel} onSelect={choose} />
              {hz && selItem ? (
                <>
                  <h2>{hz.name}</h2>
                  <div className="sim-eng-ctl">
                    {hz.controls.map(c => {
                      const on = hApplied.includes(c.id)
                      return (
                        <label key={c.id}>
                          <input type="checkbox" checked={on} onChange={() => toggle(hz.id, c.id)} />
                          <span><b>{HIER[c.hier]}</b> {c.label} <em>{Object.entries(c.effects).map(([k, v]) => `${EFFECT_LABEL[k as EffectKey]} ${v}`).join(' · ') || 'Δ 0'}</em></span>
                        </label>
                      )
                    })}
                  </div>
                  <RiskNumbers item={selItem} />
                </>
              ) : <p className="sim-eng-empty">Elija un punto del mapa o un marcador del ambiente para ver sus índices.</p>}
            </div>
          ) : !hz || !ini || !res ? (
            <div className="sim-empty">
              <h2>Seleccione un peligro</h2>
              <p>Al elegir un marcador verá el peligro, el riesgo, las consecuencias, la evaluación IPERC inicial y los controles disponibles.</p>
              <MethodBlock />
            </div>
          ) : (
            <div className="sim-detail">
              <h2>{hz.name}</h2>
              <dl className="sim-dl">
                <dt>Peligro</dt><dd>{hz.hazard}</dd>
                <dt>Riesgo</dt><dd>{hz.risk}</dd>
                <dt>Consecuencias</dt><dd>{hz.consequences}</dd>
              </dl>

              <h3>Evaluación IPERC inicial</h3>
              <IndexTable cur={ini} base={ini} />
              <p className="sim-formula">
                P = {IDX_KEYS.map(k => ini.idx[k]).join(' + ')} = <b>{ini.p}</b> ({probLevel(ini.p)}) · Riesgo = {ini.p} × {ini.sev} = <b>{ini.r}</b> <LevelBadge r={ini.r} />
              </p>

              <h3>Controles (elige y combina)</h3>
              <ul className="sim-controls">
                {hz.controls.map(c => {
                  const on = hApplied.includes(c.id)
                  const eff = Object.entries(c.effects)
                  return (
                    <li key={c.id} className={on ? 'on' : ''}>
                      <button type="button" aria-pressed={on} onClick={() => toggle(hz.id, c.id)}>
                        <span className={`sim-hier h-${c.hier}`}>{HIER[c.hier]}</span>
                        <span className="sim-ctl-label">{c.label}</span>
                        <span className="sim-ctl-detail">{c.detail}</span>
                        <span className="sim-effects">
                          {eff.length === 0 ? <em>Sin cambio de índices (complementario)</em> : eff.map(([k, v]) => <em key={k}>{EFFECT_LABEL[k as EffectKey]} {v}</em>)}
                        </span>
                      </button>
                      <small className="sim-why">{c.why}</small>
                    </li>
                  )
                })}
              </ul>

              <h3>Riesgo residual proyectado</h3>
              <IndexTable cur={res} base={ini} />
              <p className="sim-formula">
                P = {IDX_KEYS.map(k => res.idx[k]).join(' + ')} = <b>{res.p}</b> ({probLevel(res.p)}) · Riesgo = {res.p} × {res.sev} = <b>{res.r}</b> <LevelBadge r={res.r} />
              </p>
              <p className="sim-warn" role="note"><TriangleAlert size={14} aria-hidden="true" /> {RESIDUAL_NOTE} El riesgo nunca es cero: siempre queda un residual.</p>

              <h3>Señal recomendada</h3>
              <p><span className={`sim-fam sg-${hz.signal.family}`}>{FAMILY[hz.signal.family]}</span> {hz.signal.text}</p>

              <h3>Referencias normativas</h3>
              <ul className="sim-refs">{hz.refs.map(r => <li key={r}>{r}</li>)}</ul>
              <MethodBlock />
            </div>
          )}
        </aside>
      </div>

      <section className="sim-summary" aria-label="Resumen inicial vs. residual">
        <h2>Resumen inicial vs. residual</h2>
        {summaryTable}
        <p className="sim-warn"><TriangleAlert size={14} aria-hidden="true" /> {RESIDUAL_NOTE}</p>
      </section>

      <section className="sim-report" aria-hidden="true">
        <h1>Reporte del simulador de ambientes: {sc.name}</h1>
        <p>Fecha: {new Date().toLocaleDateString('es-PE')} · {identified} de {sc.hazards.length} peligros identificados</p>
        <p><b>{DISCLAIMER}</b></p>
        <p>{METHOD_LINE}</p>
        {summaryTable}
        <p>{RESIDUAL_NOTE}</p>
        {summaryRows.filter(r => r.known).map(({ h, i, ini: a0, res: a1 }) => (
          <article key={h.id}>
            <h3>{i + 1}. {h.name}</h3>
            <p>{h.hazard} Riesgo: {h.risk}</p>
            <p>Inicial: P {a0.p} × S {a0.sev} = {a0.r} ({a0.level.label}). Residual: P {a1.p} × S {a1.sev} = {a1.r} ({a1.level.label}).</p>
            <p>Controles: {h.controls.filter(c => (applied[h.id] ?? []).includes(c.id)).map(c => `[${HIER[c.hier]}] ${c.label}`).join('; ') || 'ninguno'}</p>
            <p>Señal ({FAMILY[h.signal.family]}): {h.signal.text}</p>
            <p>Referencias: {h.refs.join('; ')}</p>
          </article>
        ))}
      </section>
    </div>
  )
}

function IndexTable({ cur, base }: { cur: ReturnType<typeof calc>; base: ReturnType<typeof calc> }) {
  return (
    <div className="sim-table-wrap">
      <table className="sim-table sim-idx">
        <tbody>
          {IDX_KEYS.map(k => (
            <tr key={k} className={cur.idx[k] !== base.idx[k] ? 'chg' : ''}>
              <th scope="row">{IDX[k].label}</th>
              <td className="n">{cur.idx[k]}</td>
              <td>{IDX[k].levels[cur.idx[k] - 1]}</td>
            </tr>
          ))}
          <tr className={cur.sev !== base.sev ? 'chg' : ''}>
            <th scope="row">Severidad (consecuencia)</th>
            <td className="n">{cur.sev}</td>
            <td>{SEV_LEVELS[cur.sev - 1]}</td>
          </tr>
        </tbody>
      </table>
    </div>
  )
}

function MethodBlock() {
  return (
    <details className="sim-method">
      <summary>Metodología IPERC del simulador</summary>
      <p>{METHOD_LINE}</p>
      <p>Probabilidad: Baja 4-6, Media 7-9, Alta 10-12. Severidad: 1 ligeramente dañino, 2 dañino, 3 extremadamente dañino.</p>
      <p>
        Criterio didáctico: eliminación, sustitución e ingeniería mejoran los controles existentes o reducen personas y
        frecuencia de exposición; los controles administrativos actúan sobre procedimientos y capacitación; el EPP casi
        nunca reduce la probabilidad. Cada índice baja como mínimo a 1, por lo que el riesgo mínimo es 4 (trivial), nunca cero.
      </p>
    </details>
  )
}
