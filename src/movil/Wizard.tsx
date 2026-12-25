import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Camera as CameraIcon, Check, Plus, Sparkles, Trash2, X } from 'lucide-react'
import { ApiError } from '../lib/api'
import { IDX, IDX_KEYS, SEV_LEVELS } from '../lib/ipercMethod'
import { Camera } from './Camera'
import { normalizePhoto, toDataUrl } from './image'
import { controlsFor, evaluate, KINDS, normsFor, suggestRisks, type Finding, type Incident, type Kind, type Risk } from './model'
import { Login } from './Login'
import { NormList } from './NormList'
import { PhotoView } from './PhotoView'

interface Props {
  initial: Incident
  risks: Risk[]
  onDraft?: (incident: Incident) => void
  onCancel: () => void
  onSave: (incident: Incident) => Promise<void>
}
interface Diagnosis { vision: { scene: string; hazards: Array<Finding & { controls: string[] }>; limitations?: string } }

const STEPS = ['Fotos', 'Peligros', 'Riesgo', 'Medidas', 'Revisar']
const QUESTIONS = { personas: '¿Cuántas personas están expuestas?', procedimientos: '¿Existen controles o procedimientos?', capacitacion: '¿El personal está capacitado?', exposicion: '¿Con qué frecuencia ocurre?' }

export function Wizard({ initial, risks, onDraft, onCancel, onSave }: Props) {
  const [data, setData] = useState(initial)
  const [step, setStep] = useState(0)
  const [camera, setCamera] = useState(false)
  const [login, setLogin] = useState(false)
  const [busy, setBusy] = useState('')
  const [notice, setNotice] = useState('')
  const [query, setQuery] = useState('')
  const [custom, setCustom] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const patch = (next: Partial<Incident>) => setData((current) => ({ ...current, ...next }))
  useEffect(() => { onDraft?.(data) }, [data, onDraft])
  useEffect(() => { scrollTo(0, 0); heading.current?.focus() }, [step])

  const suggested = useMemo(() => suggestRisks(data.description, risks), [data.description, risks])
  const chosen = new Set(data.findings.map((item) => item.riskId))
  const listed = query ? risks.filter((risk) => `${risk.name} ${risk.examples.join(' ')}`.toLowerCase().includes(query.toLowerCase())) : [...suggested, ...risks.filter((risk) => risk.frequency === 'alta' && !suggested.includes(risk))].slice(0, 10)
  const norms = normsFor(data, risks)
  const controls = [...new Set([...controlsFor(data, risks), ...data.applied, ...data.planned.map((item) => item.text)])]
  const result = evaluate(data.score)

  const toggleRisk = (risk: Risk) => patch({ findings: chosen.has(risk.id) ? data.findings.filter((item) => item.riskId !== risk.id) : [...data.findings, { riskId: risk.id, name: risk.name, evidence: '' }] })
  const setControl = (text: string, mode: 'applied' | 'planned') => {
    const applied = data.applied.filter((item) => item !== text)
    const planned = data.planned.filter((item) => item.text !== text)
    if (mode === 'applied' && !data.applied.includes(text)) applied.push(text)
    if (mode === 'planned' && !data.planned.some((item) => item.text === text)) planned.push({ text, owner: '', due: '' })
    patch({ applied, planned })
  }

  async function analyze() {
    if (!data.photos[0]) return
    setNotice('')
    setBusy('Analizando la foto…')
    try {
      const small = await normalizePhoto(data.photos[0].blob, 1280, 0.8)
      const response = await fetch(`${import.meta.env.BASE_URL}api/ai/diagnose`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: await toDataUrl(small), area: data.place, note: data.description }) })
      const body = (await response.json().catch(() => ({}))) as Diagnosis & { error?: string }
      if (response.status === 401) { setLogin(true); return }
      if (!response.ok || !body.vision) throw new Error(body.error ?? 'No se pudo analizar la foto.')
      const found: Finding[] = body.vision.hazards.map((item) => ({ riskId: item.riskId, name: risks.find((risk) => risk.id === item.riskId)?.name ?? item.name, evidence: item.evidence }))
      const names = new Set(found.map((item) => item.name))
      setData((current) => ({ ...current, source: 'ia', description: current.description || body.vision.scene, findings: [...current.findings.filter((item) => !names.has(item.name)), ...found] }))
      setNotice(found.length ? 'Son sugerencias de la IA: quite lo que no corresponda y agregue lo que falte.' : 'La IA no distinguió peligros claros. Elija abajo lo que observa.')
    } catch (error) {
      setNotice(error instanceof ApiError || error instanceof Error ? error.message : 'No se pudo analizar la foto.')
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="wizard">
      <header className="top">
        <button type="button" className="icon" onClick={() => (step ? setStep(step - 1) : onCancel())} aria-label={step ? 'Paso anterior' : 'Cancelar'}><ArrowLeft /></button>
        <h1 ref={heading} tabIndex={-1}>{STEPS[step]}</h1>
        <button type="button" className="icon" onClick={() => { if (window.confirm('¿Salir sin guardar los cambios?')) onCancel() }} aria-label="Salir"><X /></button>
      </header>
      <ol className="steps" aria-label="Avance">{STEPS.map((name, index) => <li key={name} aria-current={index === step ? 'step' : undefined} className={index < step ? 'ok' : ''}><span className="sr">{name}</span></li>)}</ol>

      {step === 0 && (
        <section>
          <div className="photos">
            {data.photos.map((photo) => (
              <figure key={photo.id}><PhotoView blob={photo.blob} alt="Evidencia" /><button type="button" aria-label="Quitar foto" onClick={() => patch({ photos: data.photos.filter((item) => item.id !== photo.id) })}><Trash2 /></button></figure>
            ))}
            <button type="button" className="addphoto" onClick={() => setCamera(true)}><CameraIcon aria-hidden="true" />{data.photos.length ? 'Otra foto' : 'Tomar foto'}</button>
          </div>
          <fieldset><legend>¿Qué está reportando?</legend><div className="chips">{(Object.keys(KINDS) as Kind[]).map((key) => <button key={key} type="button" aria-pressed={data.kind === key} onClick={() => patch({ kind: key })}>{KINDS[key]}</button>)}</div></fieldset>
          {data.kind === 'accidente' && <p className="note warn">Atienda primero a la persona y asegure el área. Si es mortal, notifique al MTPE dentro de 24 horas.</p>}
          <label className="field"><span>¿Dónde ocurre?</span><input value={data.place} onChange={(event) => patch({ place: event.target.value })} placeholder="Sede, área, equipo" /></label>
          <label className="field"><span>¿Qué observa?</span><textarea rows={3} value={data.description} onChange={(event) => patch({ description: event.target.value })} placeholder="Ej.: cable pelado cerca de un charco" /></label>
        </section>
      )}

      {step === 1 && (
        <section>
          {data.photos.length > 0 && (
            <div className="ai">
              <button type="button" className="b" disabled={Boolean(busy)} onClick={() => void analyze()}><Sparkles aria-hidden="true" />{busy || 'Detectar peligros en la foto'}</button>
              <small>Envía una copia reducida de la primera foto a la IA del Observatorio. Requiere cuenta premium.</small>
            </div>
          )}
          {login && <Login onDone={() => { setLogin(false); void analyze() }} onCancel={() => setLogin(false)} />}
          {notice && <p className="note" role="status">{notice}</p>}
          {data.findings.length > 0 && <ul className="found">{data.findings.map((item) => <li key={item.name}><span><b>{item.name}</b>{item.evidence && <small>{item.evidence}</small>}</span><button type="button" aria-label={`Quitar ${item.name}`} onClick={() => patch({ findings: data.findings.filter((other) => other !== item) })}><X /></button></li>)}</ul>}
          <label className="field"><span>Agregar un peligro</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Altura, eléctrico, químico…" /></label>
          <div className="options">{listed.filter((risk) => !chosen.has(risk.id)).map((risk) => <button key={risk.id} type="button" onClick={() => toggleRisk(risk)}><Plus aria-hidden="true" /><span><b>{risk.name}</b><small>{risk.examples[0]}</small></span></button>)}</div>
          {query.trim().length > 3 && !listed.length && <button type="button" className="b ghost" onClick={() => { patch({ findings: [...data.findings, { riskId: null, name: query.trim(), evidence: '' }] }); setQuery('') }}>Agregar «{query.trim()}» como otro peligro</button>}
        </section>
      )}

      {step === 2 && (
        <section>
          {IDX_KEYS.map((key) => (
            <fieldset key={key}><legend>{QUESTIONS[key]}</legend><div className="levels">{IDX[key].levels.map((label, index) => <button key={label} type="button" aria-pressed={data.score[key] === index + 1} onClick={() => setData((current) => ({ ...current, score: { ...current.score, [key]: index + 1 } }))}>{label}</button>)}</div></fieldset>
          ))}
          <fieldset><legend>¿Qué daño podría causar?</legend><div className="levels">{SEV_LEVELS.map((label, index) => <button key={label} type="button" aria-pressed={data.score.severidad === index + 1} onClick={() => setData((current) => ({ ...current, score: { ...current.score, severidad: index + 1 } }))}>{label}</button>)}</div></fieldset>
          {result && <p className={`verdict ${result.level.key}`} role="status"><b>{result.r}</b><span><strong>{result.level.label}</strong>P {result.p} × S {result.s}{result.level.key === 'intolerable' ? ' · Detenga la tarea' : ''}</span></p>}
        </section>
      )}

      {step === 3 && (
        <section>
          <p className="hint">Marque lo que ya hizo y lo que falta. Van en orden: primero eliminar el peligro, al final el EPP.</p>
          <ul className="controls">
            {controls.map((text) => {
              const planned = data.planned.find((item) => item.text === text)
              const change = (next: Partial<{ owner: string; due: string }>) => patch({ planned: data.planned.map((item) => (item.text === text ? { ...item, ...next } : item)) })
              return (
                <li key={text}>
                  <p>{text}</p>
                  <div className="chips"><button type="button" aria-pressed={data.applied.includes(text)} onClick={() => setControl(text, 'applied')}><Check aria-hidden="true" />Aplicada</button><button type="button" aria-pressed={Boolean(planned)} onClick={() => setControl(text, 'planned')}>Por hacer</button></div>
                  {planned && <div className="two"><label className="field"><span>Responsable</span><input value={planned.owner} onChange={(event) => change({ owner: event.target.value })} /></label><label className="field"><span>Plazo</span><input type="date" value={planned.due} onChange={(event) => change({ due: event.target.value })} /></label></div>}
                </li>
              )
            })}
          </ul>
          <form className="inline" onSubmit={(event) => { event.preventDefault(); if (custom.trim()) { setControl(custom.trim(), 'applied'); setCustom('') } }}><input aria-label="Otra medida" placeholder="Otra medida" value={custom} onChange={(event) => setCustom(event.target.value)} /><button type="submit" className="b ghost">Agregar</button></form>
        </section>
      )}

      {step === 4 && (
        <section>
          {!data.findings.length && <p className="note warn">Falta indicar el peligro: sin él no se sugieren normas.</p>}
          {!result && <p className="note warn">El riesgo quedará «Sin evaluar».</p>}
          <dl className="sum">
            <div><dt>Tipo</dt><dd>{KINDS[data.kind]}</dd></div><div><dt>Lugar</dt><dd>{data.place || '—'}</dd></div>
            <div><dt>Peligros</dt><dd>{data.findings.map((item) => item.name).join(', ') || '—'}</dd></div>
            <div><dt>Riesgo</dt><dd>{result ? <i className={`lv ${result.level.key}`}>{result.r} {result.level.label}</i> : 'Sin evaluar'}</dd></div>
            <div><dt>Medidas</dt><dd>{data.applied.length} aplicadas · {data.planned.length} por hacer</dd></div>
          </dl>
          <label className="field"><span>Reportado por</span><input value={data.reporter} onChange={(event) => patch({ reporter: event.target.value })} /></label>
          <h2>Normas que podrían aplicar</h2>
          <NormList norms={norms} />
        </section>
      )}

      <footer className="next">
        {step < STEPS.length - 1 ? <button type="button" className="b" onClick={() => setStep(step + 1)}>Continuar<ArrowRight aria-hidden="true" /></button> : (
          <button type="button" className="b" disabled={Boolean(busy)} onClick={async () => { setBusy('Guardando…'); try { await onSave(data) } catch { setNotice('No se pudo guardar: libere espacio en el teléfono.'); setBusy('') } }}><Check aria-hidden="true" />{busy || 'Guardar incidencia'}</button>
        )}
      </footer>
      {step === 4 && notice && <p className="note bad" role="alert">{notice}</p>}
      {camera && <Camera onClose={() => setCamera(false)} onPhoto={(blob) => patch({ photos: [...data.photos, { id: Math.random().toString(36).slice(2, 8), blob, note: '' }] })} />}
    </div>
  )
}
