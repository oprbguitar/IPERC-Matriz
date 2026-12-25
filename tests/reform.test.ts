import { publicHeadline } from '../worker/alerts'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { findArticle } from '../src/catalog'
import { OBLIGATIONS } from '../src/catalog/obligations'
import { findNorm, generalNormIds } from '../src/data/legalDatabase'
import { radarItems, REFORM, REFORM_CHANGES, reformStage } from '../src/data/reform2026'
import { SCENES } from '../src/data/simulatorScenes'
import { SIGNS } from '../src/data/signs'
import { calc, levelOf } from '../src/lib/ipercMethod'
import { ruleMatches } from '../src/lib/sceneRules'
import { reformTemplates } from '../src/lib/reformTemplates'
import { advancedTemplates } from '../src/lib/templateBuilder'
import scenes from '../src/data/scenes3d.json'

describe('norma en trámite', () => {
  it('nunca se presenta como vigente ni genera obligaciones', () => {
    expect(findNorm(REFORM.id)?.effectiveStatus).toBe('en-tramite')
    expect(generalNormIds).not.toContain(REFORM.id)
    expect(OBLIGATIONS.some((item) => item.normIds.includes(REFORM.id))).toBe(false)
  })

  it('la etapa cambia al vencer el plazo de comentarios', () => {
    expect(reformStage(new Date('2026-12-25T12:00:00Z'))).toContain('hasta el 01/01/2027')
    expect(reformStage(new Date('2027-01-05T12:00:00Z'))).toContain('cerrado')
  })

  it('la cinta y las plantillas apuntan a contenido existente', () => {
    for (const item of radarItems()) expect(findNorm(item.normId!), item.id).toBeTruthy()
    const templates = new Map(advancedTemplates().map((item) => [item.id, item]))
    expect(templates.size).toBe(advancedTemplates().length)
    for (const change of REFORM_CHANGES) if (change.templateId) expect(templates.has(change.templateId), change.id).toBe(true)
    for (const template of reformTemplates()) {
      expect(template.markdown).toContain('todavía no vigente')
      expect(template.basis.length, template.id).toBeGreaterThan(1)
      for (const row of template.sheet?.rows ?? []) expect(row.length, template.id).toBe(template.sheet!.columns.length)
    }
    expect(findArticle('ds005-art77-2020')).toBeTruthy()
  })
})

describe('ambientes 3D', () => {
  const list = scenes as unknown as Record<string, unknown>
  it('cada ambiente del simulador tiene modelo publicado', () => {
    for (const scene of SCENES) expect(list[scene.id], scene.id).toBeTruthy()
  })

  it('las reglas de visibilidad combinan condiciones y alternativas', () => {
    expect(ruleMatches('+a', new Set(['a']))).toBe(true)
    expect(ruleMatches('-a', new Set(['a']))).toBe(false)
    expect(ruleMatches('+a -b', new Set(['a', 'b']))).toBe(false)
    expect(ruleMatches('+a|+b', new Set(['b']))).toBe(true)
  })

  it('las reglas, señales y peligros del modelo existen en los datos', () => {
    const signs = new Set(SIGNS.map((sign) => sign.id))
    for (const scene of SCENES) {
      const controls = scene.hazards.flatMap((hazard) => hazard.controls.map((control) => control.id))
      expect(new Set(controls).size, scene.id).toBe(controls.length)
      const file = readFileSync(`public/3d/${scene.id}.glb`)
      const gltf = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)).toString('utf8')) as { nodes: Array<{ name?: string; extras?: Record<string, unknown> }> }
      const extras = gltf.nodes.map((node) => node.extras ?? {})
      expect(extras.some((item) => item.rule), scene.id).toBe(true)
      for (const item of extras) {
        for (const token of String(item.rule ?? '').split(/[\s|]+/).filter(Boolean)) expect(controls, `${scene.id}: ${token}`).toContain(token.slice(1))
        if (item.sign && item.sign !== '@') expect(signs.has(String(item.sign)), `${scene.id}: ${item.sign}`).toBe(true)
      }
      for (const hazard of scene.hazards) expect(extras.some((item) => item.hz === hazard.id), `${scene.id}: ${hazard.id}`).toBe(true)
    }
  })
})

describe('método IPERC (R.M. 050-2013-TR)', () => {
  it('clasifica en los rangos del anexo', () => {
    expect([4, 8, 9, 16, 17, 24, 25, 36].map((value) => levelOf(value).label.toLowerCase())).toEqual(['trivial', 'tolerable', 'moderado', 'moderado', 'importante', 'importante', 'intolerable', 'intolerable'])
  })

  it('un control nunca aumenta el riesgo', () => {
    for (const scene of SCENES) for (const hazard of scene.hazards) {
      const base = calc(hazard, [])
      const best = calc(hazard, hazard.controls.map((control) => control.id))
      expect(best.r, hazard.id).toBeLessThanOrEqual(base.r)
    }
  })
})

describe('titulares de la cinta', () => {
  it('muestra normas de SST con su sumario y descarta expedientes', () => {
    expect(publicHeadline('395-2026-TR', 'Disponen la publicación del proyecto de Reglamento de la Ley de Seguridad y Salud en el Trabajo')).toMatch(/^395-2026-TR: Disponen/)
    expect(publicHeadline('00317-2026-PRODUCE/DGAAMPA', 'Admitir a trámite la solicitud para la evaluación del Programa de Adecuación y Manejo Ambiental')).toBeNull()
    expect(publicHeadline('507-2026-OGA-MINSA', 'APROBAR el reconocimiento de deuda por el seguro de accidentes de trabajo')).toBeNull()
  })
})
