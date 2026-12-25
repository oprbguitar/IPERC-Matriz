import { useState } from 'react'
import { ExternalLink, FileText, Hourglass } from 'lucide-react'
import { REFORM, REFORM_CHANGES, reformStage, type ReformImpact } from '../data/reform2026'
import { AdaptedDownload, useOrg } from './AdaptedDownload'
import { advancedTemplates } from '../lib/templateBuilder'
import '../styles/reform.css'

const IMPACT: Record<ReformImpact, string> = { alto: 'Impacto alto', medio: 'Impacto medio', bajo: 'Impacto bajo' }

/** Proyecto de nuevo Reglamento: qué rige hoy, qué cambiaría y qué conviene preparar. */
export function ReformPanel({ open: initial = false }: { open?: boolean }) {
  const [open, setOpen] = useState(initial)
  const [active, setActive] = useState(REFORM_CHANGES[0].id)
  const org = useOrg()
  const change = REFORM_CHANGES.find((item) => item.id === active) ?? REFORM_CHANGES[0]
  const template = open && change.templateId ? advancedTemplates(org).find((item) => item.id === change.templateId) : undefined

  return (
    <section className="reform" aria-labelledby="reform-title">
      <header>
        <span className="reform-tag"><Hourglass size={14} aria-hidden="true" /> Nuevo · en trámite</span>
        <h2 id="reform-title">Proyecto de nuevo Reglamento de la Ley 29783</h2>
        <p>
          Publicado con la {REFORM.shortName} el 17/12/2026; {reformStage()}. <b>Aún no está aprobado: sigue vigente el D.S. 005-2012-TR</b>, que quedaría derogado.
        </p>
        <div className="reform-actions">
          <button type="button" className="btn-primary small" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Ocultar comparación' : `Comparar ${REFORM_CHANGES.length} cambios`}</button>
          <a className="btn-ghost small" href={REFORM.text} target="_blank" rel="noopener noreferrer"><FileText size={15} aria-hidden="true" /> Texto del proyecto</a>
          <a className="btn-ghost small" href={REFORM.gazette} target="_blank" rel="noopener noreferrer"><ExternalLink size={15} aria-hidden="true" /> El Peruano</a>
        </div>
      </header>
      {open && (
        <div className="reform-body">
          <div className="reform-topics" role="group" aria-label="Temas que cambiarían">
            {REFORM_CHANGES.map((item) => (
              <button key={item.id} type="button" aria-pressed={item.id === active} onClick={() => setActive(item.id)}>
                <i className={`impact ${item.impact}`} aria-hidden="true" /> {item.topic} <small>{item.article}</small>
              </button>
            ))}
          </div>
          <article aria-live="polite">
            <h3>{change.topic} <span className={`impact-label ${change.impact}`}>{IMPACT[change.impact]}</span></h3>
            <dl>
              <div className="now"><dt>Rige hoy</dt><dd>{change.now}</dd></div>
              <div className="next"><dt>Propone el proyecto ({change.article.toLowerCase()})</dt><dd>{change.proposed}</dd></div>
              <div><dt>Qué preparar</dt><dd>{change.prepare}</dd></div>
              <div><dt>Sería exigible</dt><dd>{change.when}</dd></div>
            </dl>
            {template && (
              <div className="reform-template">
                <b>{template.name}</b>
                <AdaptedDownload template={template} />
              </div>
            )}
          </article>
        </div>
      )}
    </section>
  )
}
