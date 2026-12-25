import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, ArrowLeft, ChevronRight, Copy, FileSpreadsheet, FileUp, Plus, Printer, Save, Trash2, X } from 'lucide-react'
import { OrgPanel, useOrg } from '../components/AdaptedDownload'
import { RiskMap, RiskNumbers, ViewModeSwitch, type RiskItem } from '../components/RiskEngineering'
import { hazards as LIBRARY } from '../data/hazards'
import type { SiteViewId } from '../data/platformContent'
import { SCENES } from '../data/simulatorScenes'
import { printPdf } from '../lib/docgen'
import {
  blankRow, emptyMatrix, evaluate, isVerified, KINDS, MATRIX_KEY, matrixFromScene, newId, normalizeMatrix, review, rowFromLibrary, STATES, suggestions,
  type ControlState, type Matrix, type MatrixControl, type MatrixRow, type Score, type TaskKind,
} from '../lib/ipercMatrix'
import { HIER, IDX, IDX_KEYS, LEVELS, SEV_LEVELS, type Hier } from '../lib/ipercMethod'
import { useViewMode } from '../lib/viewMode'
import '../styles/iperc.css'

const EXAMPLE_PREFIX = 'Ejemplo: '

function load(): Matrix {
  try {
    return normalizeMatrix(JSON.parse(localStorage.getItem(MATRIX_KEY) ?? 'null'))
  } catch {
    return emptyMatrix()
  }
}

function markdownOf(matrix: Matrix, org: ReturnType<typeof useOrg>): string {
  const cell = (value: string) => (value || '—').replace(/\|/g, '/').replace(/\s*\n\s*/g, '; ')
  const rows = matrix.rows.map((row, index) => {
    const before = evaluate(row.initial)
    const after = evaluate(row.residual)
    return `| ${index + 1} | ${cell(row.position)} | ${cell(row.task)} | ${cell(row.hazard)} | ${cell(row.risk)} | ${before ? `${before.p} × ${before.sev} = ${before.r} (${before.level.label})` : 'Sin evaluar'} | ${cell(row.controls.map((control) => `[${HIER[control.hier]}] ${control.text}`).join('; '))} | ${cell(row.controls.map((control) => `${control.owner || 'sin responsable'} ${control.due}`).join('; '))} | ${after ? `${after.r} (${after.level.label}), ${isVerified(row) ? 'verificado' : 'proyectado'}` : '—'} |`
  })
  return `# ${matrix.title || 'Matriz IPERC'}

| Organización | ${cell(org.razonSocial ?? '')} |
|---|---|
| RUC | ${cell(org.ruc ?? '')} |
| Centro de trabajo | ${cell(org.centro ?? '')} |
| Elaborado por | ${cell(matrix.team)} |
| Fecha | ${cell(matrix.date)} |

## Método

Probabilidad = personas expuestas + procedimientos + capacitación + exposición (1 a 3 cada uno). Riesgo = probabilidad × severidad (1 a 3). ${LEVELS.map((level, index) => `${level.label} ${index ? `${LEVELS[index - 1].max + 1} a ${level.max}` : 4}`).join('; ')}. Método referencial 3 de la R.M. 050-2013-TR.

## Matriz

| N.° | Puesto | Tarea | Peligro | Riesgo | Inicial | Controles | Responsable y plazo | Residual |
|---|---|---|---|---|---|---|---|---|
${rows.join('\n')}

## Aprobación

| Elaboró | Revisó (Comité o Supervisor) | Aprobó |
|---|---|---|
| Nombre: | Nombre: | Nombre: |
| Firma y fecha: | Firma y fecha: | Firma y fecha: |

> La IPERC se elabora con personal competente y participación de los trabajadores (Ley 29783, art. 57; D.S. 005-2012-TR, art. 77).`
}

function Badge({ score, tag }: { score: Score; tag?: string }) {
  const value = evaluate(score)
  return <span className={`ip-badge ${value ? value.level.key : 'none'}`}>{value ? <><b>{value.r}</b> {value.level.label}</> : 'Sin evaluar'}{tag && <small> {tag}</small>}</span>
}

/** Matriz IPERC: el usuario elige los peligros, evalúa con índices descritos y sigue los controles hasta verificarlos. */
export default function IpercView({ onNavigate, onOpenGuide }: { onNavigate: (view: SiteViewId) => void; onOpenGuide?: (id: string) => void }) {
  const [matrix, setMatrix] = useState<Matrix>(load)
  const [selected, setSelected] = useState<string | null>(() => (matchMedia('(min-width: 1000px)').matches ? (load().rows[0]?.id ?? null) : null))
  const [adding, setAdding] = useState(false)
  const [mode, setMode] = useViewMode()
  const [notice, setNotice] = useState('')
  const [undo, setUndo] = useState<Matrix | null>(null)
  const org = useOrg()
  const file = useRef<HTMLInputElement>(null)
  const editor = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(MATRIX_KEY, JSON.stringify(matrix))
      } catch {
        setNotice('El navegador no permitió guardar. Descargue un respaldo antes de salir.')
      }
    }, 250)
    return () => window.clearTimeout(timer)
  }, [matrix])

  const checks = useMemo(() => review(matrix), [matrix])
  const row = matrix.rows.find((item) => item.id === selected) ?? null
  const counts = LEVELS.map((level) => ({ ...level, n: matrix.rows.filter((item) => evaluate(item.initial)?.level.key === level.key).length }))
  const controls = matrix.rows.flatMap((item) => item.controls)
  const verified = controls.filter((control) => control.state === 'verificado').length
  const isExample = matrix.title.startsWith(EXAMPLE_PREFIX)

  const items = useMemo<RiskItem[]>(() => matrix.rows.flatMap((item) => {
    const before = evaluate(item.initial)
    if (!before) return []
    const after = evaluate(item.residual)
    const state = { idx: item.initial.idx, ...before }
    return [{ id: item.id, label: item.hazard, before: state, after: after ? { idx: item.residual.idx, ...after } : state }]
  }), [matrix.rows])

  const replace = (next: Matrix, message: string) => {
    if (matrix.rows.length) setUndo(matrix)
    setMatrix(next)
    setSelected(next.rows[0]?.id ?? null)
    setNotice(message)
  }
  const patch = (id: string, change: Partial<MatrixRow>) => setMatrix((prev) => ({ ...prev, rows: prev.rows.map((item) => (item.id === id ? { ...item, ...change } : item)) }))
  const choose = (id: string) => {
    setSelected(id)
    if (matchMedia('(max-width: 999px)').matches) window.setTimeout(() => editor.current?.scrollIntoView({ block: 'start' }), 0)
  }
  const add = (rows: MatrixRow[]) => {
    setMatrix((prev) => ({ ...(prev.title.startsWith(EXAMPLE_PREFIX) ? { ...prev, title: '' } : prev), date: prev.date || new Date().toISOString().slice(0, 10), rows: [...prev.rows, ...rows] }))
    setAdding(false)
    choose(rows[0].id)
  }
  const remove = (id: string) => {
    setUndo(matrix)
    setMatrix((prev) => ({ ...prev, rows: prev.rows.filter((item) => item.id !== id) }))
    setSelected(null)
    setNotice('Fila eliminada.')
  }
  const backup = () => {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([JSON.stringify(matrix, null, 2)], { type: 'application/json' }))
    link.download = 'respaldo-iperc.json'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(link.href), 2000)
  }
  const restore = async (picked: File | undefined) => {
    if (!picked) return
    try {
      const next = normalizeMatrix(JSON.parse(await picked.text()))
      if (!next.rows.length) throw new Error()
      replace(next, `Respaldo cargado: ${next.rows.length} filas.`)
    } catch {
      setNotice('El archivo no es un respaldo de esta matriz.')
    }
  }
  const excel = async () => {
    try {
      const { downloadMatrix } = await import('../lib/ipercExport')
      downloadMatrix(matrix, org)
    } catch {
      setNotice('No se pudo generar el Excel. Revise su conexión y vuelva a intentarlo.')
    }
  }

  return (
    <div className={`view-page iperc${mode === 'ingenieria' ? ' is-eng' : ''}`}>
      <header className="page-head">
        <div>
          <h1>Matriz IPERC</h1>
          <p>Elija la tarea y sus peligros, evalúe con el método de la R.M. 050-2013-TR y siga cada control hasta verificarlo. Se guarda en este navegador.</p>
        </div>
        <ViewModeSwitch mode={mode} onChange={setMode} />
      </header>

      {matrix.rows.length === 0 && !adding ? (
        <section className="ip-start">
          <h2>¿Por dónde empezamos?</h2>
          <p>La IPERC se hace por puesto y tarea, junto con quienes hacen el trabajo.</p>
          <button type="button" className="btn-primary" onClick={() => setAdding(true)}><Plus size={17} aria-hidden="true" /> Agregar mi primera tarea</button>
          <p className="ip-or">o abra un ejemplo ya evaluado y modifíquelo</p>
          <div className="ip-examples">
            {SCENES.map((scene) => <button key={scene.id} type="button" className="btn-secondary small" onClick={() => replace(matrixFromScene(scene), 'Ejemplo cargado con datos ficticios. Reemplácelos por los de su centro de trabajo.')}>{scene.name}</button>)}
          </div>
          <button type="button" className="link-button" onClick={() => file.current?.click()}>Cargar un respaldo</button>
        </section>
      ) : (
        <>
          <div className="ip-bar">
            <button type="button" className="btn-primary small" onClick={() => setAdding(true)}><Plus size={16} aria-hidden="true" /> Agregar tarea</button>
            <button type="button" className="btn-secondary small" onClick={excel} disabled={!matrix.rows.length}><FileSpreadsheet size={16} aria-hidden="true" /> Excel</button>
            <button type="button" className="btn-secondary small" onClick={() => printPdf('Matriz IPERC', markdownOf(matrix, org))} disabled={!matrix.rows.length}><Printer size={16} aria-hidden="true" /> PDF</button>
            <button type="button" className="btn-ghost small" onClick={backup} disabled={!matrix.rows.length}><Save size={16} aria-hidden="true" /> Respaldo</button>
            <button type="button" className="btn-ghost small" onClick={() => file.current?.click()}><FileUp size={16} aria-hidden="true" /> Cargar</button>
            <button type="button" className="btn-ghost small" onClick={() => replace(emptyMatrix(), 'Matriz nueva.')}><X size={16} aria-hidden="true" /> Nueva</button>
          </div>

          <dl className="ip-summary">
            {counts.map((level) => <div key={level.key} className={level.key}><dt>{level.label}</dt><dd>{level.n}</dd></div>)}
            <div><dt>Controles verificados</dt><dd>{verified}/{controls.length}</dd></div>
            <div className={checks.length ? 'warn' : ''}><dt>Observaciones</dt><dd>{checks.length}</dd></div>
          </dl>
        </>
      )}

      <input ref={file} type="file" accept="application/json,.json" hidden onChange={(event) => { void restore(event.target.files?.[0]); event.target.value = '' }} />
      <p className="ip-notice" role="status">
        {notice}
        {undo && <button type="button" className="link-button" onClick={() => { setMatrix(undo); setUndo(null); setNotice('Se deshizo el cambio.') }}>Deshacer</button>}
      </p>

      {adding && <TaskForm last={matrix.rows.at(-1)} onAdd={add} onCancel={() => setAdding(false)} />}

      {matrix.rows.length > 0 && mode === 'ingenieria' && (
        <section className="ip-eng" aria-label="Vista de ingeniería">
          <div className="ip-eng-top">
            <RiskMap items={items} selected={selected} onSelect={choose} />
            {row && items.some((item) => item.id === row.id) ? <RiskNumbers item={items.find((item) => item.id === row.id)!} /> : <p className="empty-note">Elija una fila evaluada para ver su cálculo.</p>}
          </div>
          <EngTable rows={matrix.rows} selected={selected} onSelect={choose} onPatch={patch} />
        </section>
      )}

      {matrix.rows.length > 0 && (
        <div className="ip-work">
          {mode === 'guiada' && (
            <ol className="ip-list" aria-label="Filas de la matriz">
              {matrix.rows.map((item, index) => {
                const alerts = checks.filter((check) => check.rowId === item.id).length
                return (
                  <li key={item.id}>
                    <button type="button" aria-current={item.id === selected} onClick={() => choose(item.id)}>
                      <i>{index + 1}</i>
                      <span><b>{item.hazard || 'Peligro por describir'}</b><small>{[item.position, item.task].filter(Boolean).join(' · ') || 'Sin puesto ni tarea'}</small>
                        <span className="ip-badges"><Badge score={item.initial} />{evaluate(item.residual) && <><ChevronRight size={14} aria-label="pasa a" /><Badge score={item.residual} /></>}</span>
                      </span>
                      {alerts > 0 && <em title={`${alerts} observaciones`}><AlertTriangle size={14} aria-hidden="true" /> {alerts}</em>}
                    </button>
                  </li>
                )
              })}
            </ol>
          )}
          <div ref={editor} className="ip-editor">
            {row
              ? <RowEditor key={row.id} row={row} checks={checks.filter((check) => check.rowId === row.id).map((check) => check.text.replace(/^Fila \d+: (.)/, (_, first: string) => first.toUpperCase()))} onPatch={(change) => patch(row.id, change)} onRemove={() => remove(row.id)} onBack={() => { setSelected(null); window.scrollTo({ top: 0 }) }}
                  onCopy={() => { const copy = { ...structuredClone(row), id: newId() }; setMatrix((prev) => ({ ...prev, rows: [...prev.rows, copy] })); setSelected(copy.id); setNotice('Fila duplicada.') }} />
              : <p className="empty-note">Elija una fila para evaluarla.</p>}
          </div>
        </div>
      )}

      {matrix.rows.length > 0 && (
        <details className="ip-data" open={isExample}>
          <summary>Datos del documento</summary>
          <div className="ip-fields">
            <Text label="Título" value={matrix.title} onChange={(title) => setMatrix({ ...matrix, title })} />
            <Text label="Equipo que elabora" value={matrix.team} onChange={(team) => setMatrix({ ...matrix, team })} />
            <label><span>Fecha</span><input type="date" value={matrix.date} onChange={(event) => setMatrix({ ...matrix, date: event.target.value })} /></label>
          </div>
          <OrgPanel compact />
        </details>
      )}

      <footer className="ip-foot">
        <button type="button" className="link-button" onClick={() => onNavigate('simulador')}>Practicar en ambientes 3D</button>
        {onOpenGuide && <button type="button" className="link-button" onClick={() => onOpenGuide('guia-iperc')}>Guía de la IPERC</button>}
        <a className="link-button" href="#/herramientas?clasico=1">Espacio anterior (proyectos guardados)</a>
      </footer>
    </div>
  )
}

function Text({ label, value, onChange, area, placeholder }: { label: string; value: string; onChange: (value: string) => void; area?: boolean; placeholder?: string }) {
  return (
    <label className={area ? 'wide' : ''}>
      <span>{label}</span>
      {area ? <textarea rows={2} value={value} maxLength={600} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} /> : <input value={value} maxLength={300} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />}
    </label>
  )
}

function TaskForm({ last, onAdd, onCancel }: { last?: MatrixRow; onAdd: (rows: MatrixRow[]) => void; onCancel: () => void }) {
  const [area, setArea] = useState(last?.area ?? '')
  const [position, setPosition] = useState(last?.position ?? '')
  const [task, setTask] = useState('')
  const [kind, setKind] = useState<TaskKind>('rutinaria')
  const [picked, setPicked] = useState<string[]>([])
  const ready = position.trim() && task.trim()
  const submit = () => {
    const base = { area, position, task, kind }
    onAdd(picked.length ? picked.flatMap((id) => rowFromLibrary(id, base) ?? []) : [blankRow(base)])
  }
  return (
    <form className="ip-form" onSubmit={(event) => { event.preventDefault(); if (ready) submit() }}>
      <h2>Nueva tarea</h2>
      <div className="ip-fields">
        <Text label="Área" value={area} onChange={setArea} placeholder="Ej.: Almacén" />
        <Text label="Puesto" value={position} onChange={setPosition} placeholder="Ej.: Operador de montacargas" />
        <Text label="Tarea" value={task} onChange={setTask} placeholder="Ej.: Descargar parihuelas del camión" />
        <label><span>Tipo de actividad</span><select value={kind} onChange={(event) => setKind(event.target.value as TaskKind)}>{Object.entries(KINDS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      </div>
      <fieldset>
        <legend>¿Qué peligros hay en esta tarea? Marque todos los que observe.</legend>
        <div className="ip-chips">
          {LIBRARY.map((hazard) => {
            const on = picked.includes(hazard.id)
            return <button key={hazard.id} type="button" aria-pressed={on} title={hazard.commonSources.join(', ')} onClick={() => setPicked(on ? picked.filter((id) => id !== hazard.id) : [...picked, hazard.id])}>{hazard.name}</button>
          })}
        </div>
      </fieldset>
      <div className="ip-form-actions">
        <button type="submit" className="btn-primary" disabled={!ready}>{picked.length > 1 ? `Agregar ${picked.length} filas` : picked.length ? 'Agregar fila' : 'Agregar y describir otro peligro'}</button>
        <button type="button" className="btn-ghost" onClick={onCancel}>Cancelar</button>
        {!ready && <small>Complete el puesto y la tarea.</small>}
      </div>
    </form>
  )
}

function ScorePicker({ score, onChange, name }: { score: Score; onChange: (score: Score) => void; name: string }) {
  const criterion = ({ id, label, levels, value, set }: { id: string; label: string; levels: string[]; value: number; set: (value: number) => void }) => (
    <div key={id} className="ip-index" role="radiogroup" aria-label={`${label} (${name})`}>
      <b>{label}</b>
      <div>
        {levels.map((text, index) => (
          <button key={id + text} type="button" role="radio" aria-checked={value === index + 1} onClick={() => set(index + 1)}><i>{index + 1}</i>{text}</button>
        ))}
      </div>
    </div>
  )
  return (
    <div className="ip-score">
      {IDX_KEYS.map((key) => criterion({ id: key, label: IDX[key].label, levels: IDX[key].levels, value: score.idx[key], set: (value) => onChange({ ...score, idx: { ...score.idx, [key]: value } }) }))}
      {criterion({ id: 'sev', label: 'Severidad', levels: SEV_LEVELS, value: score.sev, set: (sev) => onChange({ ...score, sev }) })}
    </div>
  )
}

function Result({ score, tag }: { score: Score; tag?: string }) {
  const value = evaluate(score)
  const missing = IDX_KEYS.filter((key) => !score.idx[key]).length + (score.sev ? 0 : 1)
  return <p className={`ip-result ${value?.level.key ?? 'none'}`} aria-live="polite">{value ? <><b>{value.r}</b><span><strong>{value.level.label}</strong> P {value.p} × S {value.sev}{tag ? ` · ${tag}` : ''}</span></> : <span>Faltan {missing} de 5 criterios</span>}</p>
}

function RowEditor({ row, checks, onPatch, onRemove, onCopy, onBack }: { row: MatrixRow; checks: string[]; onPatch: (change: Partial<MatrixRow>) => void; onRemove: () => void; onCopy: () => void; onBack: () => void }) {
  const ideas = suggestions(row)
  const setControl = (id: string, change: Partial<MatrixControl>) => onPatch({ controls: row.controls.map((control) => (control.id === id ? { ...control, ...change } : control)) })
  const addControl = (hier: Hier, text: string) => onPatch({ controls: [...row.controls, { id: newId(), hier, text, owner: '', due: '', state: 'pendiente', evidence: '' }] })
  const initial = evaluate(row.initial)
  return (
    <article>
      <div className="ip-editor-head">
        <button type="button" className="btn-ghost small ip-back" onClick={onBack}><ArrowLeft size={16} aria-hidden="true" /> Lista</button>
        <h2>{row.hazard || 'Peligro por describir'}</h2>
        <button type="button" className="btn-ghost small" onClick={onCopy}><Copy size={15} aria-hidden="true" /> Duplicar</button>
        <button type="button" className="btn-ghost small" onClick={onRemove}><Trash2 size={15} aria-hidden="true" /> Eliminar</button>
      </div>
      {checks.length > 0 && <ul className="ip-checks" aria-label="Observaciones técnicas">{checks.map((text) => <li key={text}><AlertTriangle size={14} aria-hidden="true" /> {text}</li>)}</ul>}

      <details className="ip-step" open={!row.hazard || !row.task || !row.position}>
        <summary>Peligro y tarea</summary>
        <div className="ip-fields">
          <Text label="Área" value={row.area} onChange={(area) => onPatch({ area })} />
          <Text label="Puesto" value={row.position} onChange={(position) => onPatch({ position })} />
          <Text label="Tarea" value={row.task} onChange={(task) => onPatch({ task })} />
          <label><span>Tipo de actividad</span><select value={row.kind} onChange={(event) => onPatch({ kind: event.target.value as TaskKind })}>{Object.entries(KINDS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
          <Text area label="Peligro (fuente o situación)" value={row.hazard} onChange={(hazard) => onPatch({ hazard })} />
          <Text area label="Riesgo (qué puede ocurrir)" value={row.risk} onChange={(risk) => onPatch({ risk })} />
          <Text area label="Consecuencia" value={row.harm} onChange={(harm) => onPatch({ harm })} />
          <Text area label="Controles que ya existen" value={row.existing} onChange={(existing) => onPatch({ existing })} />
          <Text label="Población sensible en el puesto" value={row.sensitive} onChange={(sensitive) => onPatch({ sensitive })} placeholder="Ej.: gestantes, adolescentes (sin nombres)" />
        </div>
      </details>

      <section className="ip-step">
        <h3>Evaluación inicial, con los controles que ya existen</h3>
        <ScorePicker name="inicial" score={row.initial} onChange={(next) => onPatch({ initial: next })} />
        <Result score={row.initial} />
      </section>

      <section className="ip-step">
        <h3>Controles propuestos</h3>
        {row.controls.map((control) => (
          <div key={control.id} className="ip-control">
            <div className="ip-fields">
              <label><span>Jerarquía</span><select value={control.hier} onChange={(event) => setControl(control.id, { hier: event.target.value as Hier })}>{Object.entries(HIER).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
              <label><span>Estado</span><select value={control.state} onChange={(event) => setControl(control.id, { state: event.target.value as ControlState })}>{Object.entries(STATES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
              <Text area label="Medida" value={control.text} onChange={(text) => setControl(control.id, { text })} />
              <Text label="Responsable" value={control.owner} onChange={(owner) => setControl(control.id, { owner })} />
              <label><span>Plazo</span><input type="date" value={control.due} onChange={(event) => setControl(control.id, { due: event.target.value })} /></label>
              <Text area label="Evidencia" value={control.evidence} onChange={(evidence) => setControl(control.id, { evidence })} placeholder="Acta, foto, medición o informe" />
            </div>
            <button type="button" className="btn-ghost small" onClick={() => onPatch({ controls: row.controls.filter((item) => item.id !== control.id) })}><Trash2 size={15} aria-hidden="true" /> Quitar control</button>
          </div>
        ))}
        <div className="ip-ideas">
          {ideas.map((idea) => <button key={idea.text} type="button" onClick={() => addControl(idea.hier, idea.text)}><Plus size={15} aria-hidden="true" /><span><b>{HIER[idea.hier]}</b> {idea.text}</span></button>)}
          <button type="button" onClick={() => addControl('ingenieria', '')}><Plus size={15} aria-hidden="true" /><span><b>Otro control</b></span></button>
        </div>
      </section>

      {row.controls.length > 0 && (
        <section className="ip-step">
          <h3>Riesgo residual, si se cumplen los controles</h3>
          {initial && !evaluate(row.residual) && <button type="button" className="btn-ghost small" onClick={() => onPatch({ residual: structuredClone(row.initial) })}><Copy size={15} aria-hidden="true" /> Partir de la evaluación inicial</button>}
          <ScorePicker name="residual" score={row.residual} onChange={(next) => onPatch({ residual: next })} />
          <Result score={row.residual} tag={isVerified(row) ? 'verificado' : 'proyectado'} />
        </section>
      )}
    </article>
  )
}

/** Tabla densa: todos los números a la vista y editables con el teclado. */
function EngTable({ rows, selected, onSelect, onPatch }: { rows: MatrixRow[]; selected: string | null; onSelect: (id: string) => void; onPatch: (id: string, change: Partial<MatrixRow>) => void }) {
  const Cells = (row: MatrixRow, key: 'initial' | 'residual') => {
    const score = row[key]
    const value = evaluate(score)
    const name = key === 'initial' ? 'inicial' : 'residual'
    const num = (label: string, current: number, set: (value: number) => Score) => (
      <td key={label}><select aria-label={`${label} ${name}: ${row.hazard}`} value={current} onChange={(event) => onPatch(row.id, { [key]: set(Number(event.target.value)) })}><option value={0}>–</option><option>1</option><option>2</option><option>3</option></select></td>
    )
    return [
      ...IDX_KEYS.map((index) => num(IDX[index].label, score.idx[index], (n) => ({ ...score, idx: { ...score.idx, [index]: n } }))),
      <td key="p" className="num">{value?.p ?? '–'}</td>,
      num('Severidad', score.sev, (sev) => ({ ...score, sev })),
      <td key="r" className={`num risk ${value?.level.key ?? ''}`}>{value?.r ?? '–'}</td>,
    ]
  }
  return (
    <div className="ip-table" tabIndex={0} role="region" aria-label="Tabla de cálculo (desplazable)">
      <table>
        <thead>
          <tr><th rowSpan={2}>N.°</th><th rowSpan={2}>Peligro</th><th rowSpan={2}>Puesto</th><th colSpan={7}>Inicial</th><th colSpan={7}>Residual</th><th rowSpan={2}>Ctrl.</th></tr>
          <tr>{['i', 'r'].flatMap((block) => ['A', 'B', 'C', 'D', 'P', 'S', 'P×S'].map((label) => <th key={block + label}>{label}</th>))}</tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.id} className={row.id === selected ? 'is-active' : ''}>
              <td>{index + 1}</td>
              <th scope="row"><button type="button" onClick={() => onSelect(row.id)}>{row.hazard || 'Por describir'}</button></th>
              <td>{row.position}</td>
              {Cells(row, 'initial')}
              {Cells(row, 'residual')}
              <td className="num">{row.controls.filter((control) => control.state === 'verificado').length}/{row.controls.length}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>A personas · B procedimientos · C capacitación · D exposición · P = A + B + C + D</p>
    </div>
  )
}
