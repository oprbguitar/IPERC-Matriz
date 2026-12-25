// Compacta los GLB (cuantización + meshopt) conservando nombres y extras. Uso: node comprimir.mjs <carpeta_horneado> [escenas...]
import { readdirSync, statSync } from 'node:fs'
import { Logger, NodeIO } from '@gltf-transform/core'
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions'
import { quantize, reorder, weld } from '@gltf-transform/functions'
import { MeshoptEncoder } from 'meshoptimizer'

const [src, ...names] = process.argv.slice(2)
const ids = names.length ? names : readdirSync(src).filter((f) => f.endsWith('.glb')).map((f) => f.slice(0, -4))
await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
for (const id of ids) {
  const doc = await io.read(`${src}/${id}.glb`)
  doc.setLogger(new Logger(Logger.Verbosity.ERROR))
  await doc.transform(weld(), reorder({ encoder: MeshoptEncoder }), quantize({ quantizationVolume: 'scene', quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 14 }))
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER })
  const out = `public/3d/${id}.glb`
  await io.write(out, doc)
  console.log(id, Math.round(statSync(`${src}/${id}.glb`).size / 1024), '→', Math.round(statSync(out).size / 1024), 'KB')
}
