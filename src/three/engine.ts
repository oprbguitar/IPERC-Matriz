import {
  Box3,
  CanvasTexture,
  Color,
  DoubleSide,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  NoColorSpace,
  Object3D,
  PerspectiveCamera,
  PMREMGenerator,
  RepeatWrapping,
  Scene,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  Vector3,
  WebGLRenderer,
  type Material,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import MATERIALS from '../data/materials3d.json'
import SCALES from '../data/scenes3d.json'
import { assetUrl } from '../lib/assets'
import { ruleMatches } from '../lib/sceneRules'

interface MaterialSpec { c: string; r?: number; m?: number; t?: string; s?: number; o?: number; e?: number; d?: string; x?: string }
export type SignPainter = (id: string) => Promise<HTMLCanvasElement | null>
export interface ScreenPoint { id: string; x: number; y: number; visible: boolean }
export interface EngineOptions {
  canvas: HTMLCanvasElement
  sceneId: string
  signs: SignPainter
  /** Señal que se pinta en los paneles «@» (visor de señales). */
  slotSign?: string
  onFrame?: (points: ScreenPoint[]) => void
  autoRotate?: boolean
}

/** Encuadre inicial por escena: azimut y elevación en grados, y factor de distancia. */
const VIEW: Record<string, { az: number; el: number; k?: number; ty?: number }> = {
  oficina: { az: 38, el: 34 },
  almacen: { az: 32, el: 28 },
  metalmecanica: { az: 34, el: 30 },
  confecciones: { az: 34, el: 34 },
  senal3d: { az: -14, el: 13, k: 0.78, ty: 1.15 },
}

const EASE = (t: number) => 1 - (1 - t) ** 3
const NORMALS = new Set(['bloque', 'carton', 'concreto', 'ladrillo', 'madera', 'porcelanato', 'tela', 'yeso'])

/** Motor del visor: carga el ambiente horneado, dibuja solo cuando algo cambia y responde a los controles. */
export class SceneEngine {
  private renderer: WebGLRenderer
  private scene = new Scene()
  private camera = new PerspectiveCamera(34, 1, 0.1, 120)
  private controls: OrbitControls
  private options: EngineOptions
  private root: Object3D | null = null
  private walls: { node: Object3D; side: string }[] = []
  private ruled: { node: Object3D; rule: string }[] = []
  private slots: Mesh[] = []
  private anchors = new Map<string, { at: Vector3; cam?: Vector3 }>()
  private applied: ReadonlySet<string> = new Set()
  private size = { w: 0, h: 0 }
  private center = new Vector3()
  private dims = new Vector3(10, 3, 8)
  private frame = 0
  private tween: { from: Vector3; to: Vector3; fromT: Vector3; toT: Vector3; start: number; ms: number } | null = null
  private textures = new Map<string, Texture>()
  private materials = new Map<string, Material>()
  private loader = new TextureLoader()
  private disposed = false
  private running = true
  private touched = false

  constructor(options: EngineOptions) {
    this.options = options
    const { canvas } = options
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
    this.renderer.toneMapping = NeutralToneMapping
    this.renderer.toneMappingExposure = 0.8
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, matchMedia('(pointer: coarse)').matches ? 1.75 : 2))
    const pmrem = new PMREMGenerator(this.renderer)
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture
    pmrem.dispose()
    this.controls = new OrbitControls(this.camera, canvas)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.09
    this.controls.enablePan = false
    this.controls.enableZoom = false
    this.controls.rotateSpeed = 0.75
    this.controls.minPolarAngle = MathUtils.degToRad(18)
    this.controls.maxPolarAngle = MathUtils.degToRad(86)
    this.controls.autoRotate = Boolean(options.autoRotate)
    this.controls.autoRotateSpeed = 0.55
    canvas.style.touchAction = 'pan-y'
    this.controls.addEventListener('start', this.onTouch)
    this.controls.addEventListener('change', this.invalidate)
    canvas.addEventListener('webglcontextrestored', this.invalidate)
  }

  private onTouch = () => {
    this.touched = true
    this.tween = null
    this.controls.autoRotate = false
    // El acercamiento con la rueda se activa tras tocar el visor: así la página no se «atasca» al desplazarse.
    this.controls.enableZoom = true
    this.invalidate()
  }

  invalidate = () => {
    if (!this.frame && !this.disposed && this.running) this.frame = requestAnimationFrame(this.tick)
  }

  private tick = (now: number) => {
    this.frame = 0
    if (this.disposed || !this.root) return
    if (this.tween) {
      const t = Math.min(1, (now - this.tween.start) / this.tween.ms)
      const k = EASE(Math.max(0, t))
      this.camera.position.lerpVectors(this.tween.from, this.tween.to, k)
      this.controls.target.lerpVectors(this.tween.fromT, this.tween.toT, k)
      if (t >= 1) this.tween = null
    }
    const moving = this.controls.update()
    this.updateWalls()
    this.renderer.render(this.scene, this.camera)
    this.emitPoints()
    if (this.tween || moving || this.controls.autoRotate) this.invalidate()
  }

  /** Oculta el muro que queda entre la cámara y el ambiente para poder girar 360°. */
  private updateWalls() {
    const { x, z } = this.camera.position
    const cut: Record<string, boolean> = { N: z < -this.dims.z + 0.05, S: z > -0.05, W: x < 0.05, E: x > this.dims.x - 0.05 }
    for (const { node, side } of this.walls) node.visible = !cut[side] && ruleMatches(node.userData.rule as string | undefined, this.applied)
  }

  private emitPoints() {
    const { onFrame } = this.options
    if (!onFrame) return
    const v = new Vector3()
    const points: ScreenPoint[] = []
    for (const [id, { at }] of this.anchors) {
      v.copy(at).project(this.camera)
      points.push({ id, x: (v.x * 0.5 + 0.5) * this.size.w, y: (-v.y * 0.5 + 0.5) * this.size.h, visible: v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.02 })
    }
    onFrame(points)
  }

  private texture(name: string, repeat = 0, srgb = true): Texture {
    const key = `${name}|${repeat}`
    const cached = this.textures.get(key)
    if (cached) return cached
    const texture = this.loader.load(assetUrl(`3d/tex/${name}.webp`), this.invalidate)
    texture.colorSpace = srgb ? SRGBColorSpace : NoColorSpace
    texture.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy())
    texture.flipY = false
    if (repeat) {
      texture.wrapS = texture.wrapT = RepeatWrapping
      texture.repeat.set(1 / repeat, 1 / repeat)
    }
    this.textures.set(key, texture)
    return texture
  }

  private material(name: string, light: Texture | null, intensity: number): Material {
    const key = `${name}|${light?.uuid ?? ''}`
    const cached = this.materials.get(key)
    if (cached) return cached
    const spec = (MATERIALS as Record<string, MaterialSpec>)[name] ?? { c: '#cccccc' }
    let material: Material
    if (spec.x === 'sombra') {
      material = new MeshBasicMaterial({ color: 0x000000, transparent: true, depthWrite: false, map: this.texture('sombra'), opacity: 0.8, polygonOffset: true, polygonOffsetFactor: -1 })
    } else if (spec.e && !spec.d) {
      material = new MeshBasicMaterial({ color: new Color(spec.c).multiplyScalar(Math.max(1, spec.e)), toneMapped: spec.e <= 1 })
    } else if (spec.e && spec.d) {
      material = new MeshBasicMaterial({ map: this.texture(spec.d), toneMapped: false })
    } else {
      const metal = spec.m ?? 0
      const color = new Color(spec.c)
      const hsl = color.getHSL({ h: 0, s: 0, l: 0 })
      color.setHSL(hsl.h, hsl.s * 0.84, hsl.l)
      const wet = (spec.r ?? 0.6) < 0.12 ? 0.9 : 0
      const m = new MeshStandardMaterial({ color, roughness: spec.r ?? 0.6, metalness: metal, envMapIntensity: 0.14 + metal * 0.8 + wet })
      if (spec.d) m.map = this.texture(spec.d)
      else if (spec.t) {
        m.map = this.texture(spec.t, spec.s ?? 1)
        if (NORMALS.has(spec.t)) {
          m.normalMap = this.texture(`${spec.t}_n`, spec.s ?? 1, false)
          m.normalScale.set(0.7, 0.7)
        }
      }
      if (light) {
        m.lightMap = light
        m.lightMapIntensity = intensity
      }
      if (spec.o !== undefined) {
        m.transparent = true
        m.opacity = spec.o
        m.depthWrite = false
        m.side = DoubleSide
      }
      material = m
    }
    this.materials.set(key, material)
    return material
  }

  async load(): Promise<void> {
    const { sceneId } = this.options
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    const lightmap = (atlas: string) =>
      this.loader.loadAsync(assetUrl(`3d/${sceneId}_${atlas}.webp`)).then((texture) => {
        texture.channel = 1
        texture.flipY = false
        texture.colorSpace = SRGBColorSpace
        texture.anisotropy = 4
        return texture
      })
    const [gltf, room, props] = await Promise.all([loader.loadAsync(assetUrl(`3d/${sceneId}.glb`)), lightmap('room'), lightmap('props')])
    if (this.disposed) return
    const scale = (SCALES as Record<string, { room: number; props: number }>)[sceneId]
    this.root = gltf.scene
    this.scene.add(gltf.scene)
    gltf.scene.updateMatrixWorld(true)
    const extras = (node: Object3D, key: string) => {
      for (let o: Object3D | null = node; o; o = o.parent) if (o.userData[key] !== undefined) return o.userData[key] as unknown
      return undefined
    }
    const seen = new Set<Object3D>()
    gltf.scene.traverse((node) => {
      if (node.userData.hz) {
        const cam = node.userData.cam as number[] | undefined
        this.anchors.set(String(node.userData.hz), { at: node.getWorldPosition(new Vector3()), cam: cam ? new Vector3(cam[0], cam[2], -cam[1]) : undefined })
      }
      if (node.userData.wall) this.walls.push({ node, side: String(node.userData.wall) })
      else if (node.userData.rule) this.ruled.push({ node, rule: String(node.userData.rule) })
      if (node instanceof Mesh && !seen.has(node)) {
        seen.add(node)
        const sign = extras(node, 'sign') as string | undefined
        if (sign) {
          node.material = new MeshStandardMaterial({ roughness: 0.42, metalness: 0, envMapIntensity: 0.85, transparent: true, alphaTest: 0.35, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })
          node.visible = false
          if (sign === '@') this.slots.push(node)
          else void this.paint(node, sign)
          return
        }
        const isRoom = extras(node, 'atlas') === 'room'
        node.material = this.material((node.material as Material).name, isRoom ? room : props, Math.PI * (isRoom ? scale.room : scale.props))
      }
    })
    const floor = gltf.scene.getObjectByName('PISO')
    const box = new Box3().setFromObject(floor ?? gltf.scene)
    this.dims.set(box.max.x - 0.14, new Box3().setFromObject(gltf.scene).max.y, -box.min.z - 0.14)
    this.center.set(this.dims.x / 2, VIEW[sceneId]?.ty ?? 0.9, -this.dims.z / 2)
    this.setApplied(this.applied)
    if (this.options.slotSign) this.setSlotSign(this.options.slotSign)
    this.home(0)
    this.invalidate()
  }

  private async paint(mesh: Mesh, id: string) {
    const canvas = await this.options.signs(id)
    if (!canvas || this.disposed) return
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy())
    texture.flipY = false
    const material = mesh.material as MeshStandardMaterial
    material.map?.dispose()
    material.map = texture
    material.needsUpdate = true
    mesh.visible = true
    this.invalidate()
  }

  setSlotSign(id: string) {
    this.options.slotSign = id
    for (const slot of this.slots) void this.paint(slot, id)
  }

  setApplied(applied: ReadonlySet<string>) {
    this.applied = applied
    for (const { node, rule } of this.ruled) node.visible = ruleMatches(rule, applied)
    this.invalidate()
  }

  private fly(position: Vector3, target: Vector3, ms: number) {
    if (!ms || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.camera.position.copy(position)
      this.controls.target.copy(target)
      this.controls.update()
    } else this.tween = { from: this.camera.position.clone(), to: position, fromT: this.controls.target.clone(), toT: target, start: performance.now(), ms }
    this.invalidate()
  }

  home(ms = 650) {
    const view = VIEW[this.options.sceneId] ?? { az: 35, el: 30 }
    const aspect = this.size.w / Math.max(1, this.size.h)
    const az = MathUtils.degToRad(view.az)
    const el = MathUtils.degToRad(view.el)
    const back = new Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
    const target = this.center.clone()
    let distance: number
    if (view.k) {
      distance = ((Math.hypot(this.dims.x, this.dims.z) / 2 + 0.6) / Math.sin(MathUtils.degToRad(this.camera.fov / 2) * Math.min(1, aspect * 0.8))) * view.k
    } else {
      // Encuadra las ocho esquinas del ambiente: aprovecha igual un visor ancho, uno alto o el de un celular.
      const right = new Vector3(Math.cos(az), 0, -Math.sin(az))
      const up = new Vector3().crossVectors(back, right)
      const ty = Math.tan(MathUtils.degToRad(this.camera.fov / 2)) * 0.93
      const tx = ty * aspect
      const corners = [0, this.dims.x].flatMap((x) => [0, -this.dims.z].flatMap((z) => [-0.2, this.dims.y].map((y) => new Vector3(x, y, z))))
      distance = 0
      for (let pass = 0; pass < 3; pass++) {
        const rel = corners.map((corner) => corner.clone().sub(target))
        distance = Math.max(...rel.map((v) => v.dot(back) + Math.max(Math.abs(v.dot(right)) / tx, Math.abs(v.dot(up)) / ty)))
        // Centra la silueta en la vista, no el piso.
        const mid = (axis: Vector3) => {
          const at = rel.map((v) => v.dot(axis) / (distance - v.dot(back)))
          return ((Math.max(...at) + Math.min(...at)) / 2) * distance
        }
        const [dx, dy] = [mid(right), mid(up)]
        if (pass < 2) target.addScaledVector(right, dx).addScaledVector(up, dy)
      }
    }
    this.controls.minDistance = 1.2
    this.controls.maxDistance = distance * 1.35
    this.fly(back.multiplyScalar(distance).add(target), target, ms)
  }

  focus(id: string | null) {
    const anchor = id ? this.anchors.get(id) : null
    if (!anchor) return this.home()
    this.touched = true
    this.controls.autoRotate = false
    const direction = (anchor.cam ?? this.camera.position).clone().sub(anchor.at)
    const aspect = this.size.w / Math.max(1, this.size.h)
    if (aspect < 1) direction.multiplyScalar(1.2)
    this.fly(anchor.at.clone().add(direction), anchor.at.clone(), 750)
  }

  rotate(degrees: number) {
    this.onTouch()
    const offset = this.camera.position.clone().sub(this.controls.target).applyAxisAngle(new Vector3(0, 1, 0), MathUtils.degToRad(degrees))
    this.fly(this.controls.target.clone().add(offset), this.controls.target.clone(), 320)
  }

  zoom(factor: number) {
    this.onTouch()
    const offset = this.camera.position.clone().sub(this.controls.target)
    offset.setLength(MathUtils.clamp(offset.length() * factor, this.controls.minDistance, this.controls.maxDistance))
    this.fly(this.controls.target.clone().add(offset), this.controls.target.clone(), 260)
  }

  setAutoRotate(value: boolean) {
    this.controls.autoRotate = value
    this.invalidate()
  }

  /** Detiene el dibujo cuando el visor sale de la pantalla. */
  setRunning(value: boolean) {
    this.running = value
    if (value) this.invalidate()
  }

  resize(w: number, h: number) {
    if (!w || !h) return
    this.size = { w, h }
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    if (this.root && !this.touched) this.home(0)
    this.invalidate()
  }

  /** Imagen del estado actual (pósteres y descarga). */
  snapshot(type = 'image/webp', quality = 0.86): string {
    this.updateWalls()
    this.renderer.render(this.scene, this.camera)
    return this.renderer.domElement.toDataURL(type, quality)
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.frame)
    this.controls.dispose()
    this.root?.traverse((node) => {
      if (node instanceof Mesh) {
        node.geometry.dispose()
        const material = node.material as MeshStandardMaterial
        material.lightMap?.dispose()
        material.map?.dispose()
        material.dispose()
      }
    })
    this.textures.forEach((texture) => texture.dispose())
    this.scene.environment?.dispose()
    this.renderer.dispose()
  }
}
