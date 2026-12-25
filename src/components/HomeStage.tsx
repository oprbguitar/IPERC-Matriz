import { lazy, Suspense, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { assetUrl } from '../lib/assets'

const Viewer3D = lazy(() => import('./Viewer3D'))

/** Mismos identificadores que `data/simulatorScenes`; se repiten para no cargar sus textos en la portada. */
const SCENES = [
  { id: 'oficina', label: 'oficina administrativa', short: 'Oficina' },
  { id: 'almacen', label: 'almacén logístico', short: 'Almacén' },
  { id: 'metalmecanica', label: 'planta metalmecánica', short: 'Metalmecánica' },
  { id: 'confecciones', label: 'planta de confecciones', short: 'Confecciones' },
]

/** En celulares o con ahorro de datos, el 3D se descarga solo si la persona lo pide. */
const light = () => matchMedia('(max-width: 860px)').matches || Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData)

/** Visor 3D de la portada: cambia de ambiente y lleva al simulador con ese mismo ambiente. */
export function HomeStage() {
  const [scene, setScene] = useState(SCENES[0])
  const [start] = useState(() => (light() ? 'tap' as const : 'idle' as const))
  return (
    <section className="hv-hero-art hv-stage" aria-label="Ambientes de trabajo en 3D">
      <Suspense fallback={<img className="hv-stage-poster" src={assetUrl(`3d/${scene.id}.webp`)} alt="" />}>
        <Viewer3D key={scene.id} scene={scene.id} label={scene.label} start={start} autoRotate compact />
      </Suspense>
      <div className="hv-stage-bar">
        <div role="group" aria-label="Elegir ambiente">
          {SCENES.map((item) => (
            <button key={item.id} type="button" aria-pressed={item.id === scene.id} onClick={() => setScene(item)}>{item.short}</button>
          ))}
        </div>
        <a href={`#/simulador?a=${scene.id}`}>Evaluar riesgos <ArrowRight size={14} aria-hidden="true" /></a>
      </div>
    </section>
  )
}
