import {
  BoxGeometry, BufferGeometry, Color, DirectionalLight, DoubleSide, EdgesGeometry, Group, HemisphereLight, LineBasicMaterial,
  LineSegments, Mesh, MeshLambertMaterial, Object3D, PerspectiveCamera, PlaneGeometry, Scene, Spherical, Vector2, Vector3, WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { houseBounds } from '../../../domain/house'
import type { Furniture, FurnitureColor, House, Rect } from '../../../domain/house'
import { blocksFloor } from '../../../domain/blocking'
import { wallSolids } from '../../../domain/solids'
import type { WallSolids } from '../../../domain/solids'
import { furnitureParts, mainTone } from './furniture-parts'
import { PALETTE, TONES } from '../colors'
import type { Tone } from './furniture-parts'
import { corners, fitDistance, floorCenter, M, OPENING } from './camera'
import { zoomAt } from './zoom'
import { meshesOf, pickFurniture } from './pick'
import { TapWatcher } from './tap'

/** Duração da ida da câmera até um cômodo. */
const TRAVEL_MS = 400


function boxMesh(x: number, y: number, bottom: number, width: number, depth: number, height: number, material: MeshLambertMaterial) {
  const mesh = new Mesh(new BoxGeometry(width * M, height * M, depth * M), material)
  mesh.position.set(x * M, (bottom + height / 2) * M, y * M)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

/** Posição e giro do móvel: horário na planta é negativo em torno do eixo y. */
export function placeFurniture(object: Object3D, f: Furniture): void {
  object.position.set(f.x * M, 0, f.y * M)
  object.rotation.y = (-f.rotation * Math.PI) / 180
}

export interface WallGroup extends Pick<WallSolids, 'horizontal' | 'at' | 'start' | 'end'> {
  readonly group: Group
}

/** Blocos da parede com contorno, mais as folhas das portas de correr. */
export function wallGroup(
  { solids, panels }: WallSolids,
  materials: { wall: MeshLambertMaterial; edge: LineBasicMaterial; frame: MeshLambertMaterial; glass: MeshLambertMaterial },
): Group {
  const group = new Group()
  for (const s of solids) {
    const mesh = boxMesh(s.x + s.width / 2, s.y + s.depth / 2, s.bottom, s.width, s.depth, s.height, materials.wall)
    const outline = new LineSegments(new EdgesGeometry(mesh.geometry), materials.edge)
    outline.position.copy(mesh.position)
    group.add(mesh, outline)
  }
  for (const p of panels) {
    const mesh = boxMesh(p.x + p.width / 2, p.y + p.depth / 2, p.bottom, p.width, p.depth, p.height, materials[p.tone])
    // Pelo vidro se toca no que está atrás.
    mesh.userData.passThrough = p.tone === 'glass'
    group.add(mesh)
  }
  return group
}

/** Parede entre a câmera e o centro da vista vira só contorno, para não esconder os móveis. */
export function hideNearWalls(walls: readonly WallGroup[], camera: Vector3, target: Vector3): void {
  for (const { horizontal, at, group } of walls) {
    const line = at * M
    const eye = (horizontal ? camera.z : camera.x) - line
    const focus = (horizontal ? target.z : target.x) - line
    standing(group, !(eye * focus < 0))
  }
}

/** Parede escondida vira só contorno. */
function standing(group: Group, visible: boolean): void {
  for (const child of group.children) if (child instanceof Mesh) child.visible = visible
}

/** Com um cômodo escolhido, some tudo o que estiver na frente do piso dele. */
export function hideBlockingWalls(walls: readonly WallGroup[], camera: Vector3, floors: readonly Rect[]): string[] {
  const eye = { x: camera.x / M, y: camera.z / M }
  return walls.flatMap((wall) => {
    const hides = blocksFloor(wall, eye, floors)
    standing(wall.group, !hides)
    return hides ? [`${wall.horizontal ? 'h' : 'v'}${wall.at}`] : []
  })
}

/** Cena 3D só de leitura. Desenha apenas quando algo muda, para poupar bateria. */
export class HouseScene {
  private readonly renderer: WebGLRenderer
  private readonly scene = new Scene()
  private readonly camera = new PerspectiveCamera(45, 1, 0.1, 500)
  private readonly controls: OrbitControls
  private readonly sun = new DirectionalLight(0xffffff, 1.9)
  private readonly materials = Object.fromEntries(
    Object.entries(TONES).map(([tone, color]) => [
      tone,
      new MeshLambertMaterial({ color, ...(tone === 'glass' && { transparent: true, opacity: 0.35 }) }),
    ]),
  ) as Record<Tone, MeshLambertMaterial>
  private readonly paints = Object.fromEntries(
    PALETTE.map(({ id, hex }) => [id, new MeshLambertMaterial({ color: hex })]),
  ) as Record<FurnitureColor, MeshLambertMaterial>
  private readonly wall = new MeshLambertMaterial({ color: 0xffffff })
  private readonly floor = new MeshLambertMaterial({ color: 0xdce7f8, side: DoubleSide })
  private readonly edge = new LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 })
  private content = new Group()
  private walls: WallGroup[] = []
  private focused: Rect | null = null
  private floors: readonly Rect[] = []
  private home: Rect | null = null
  private travel = 0
  private readonly fingers = new Map<number, { x: number; y: number }>()
  private readonly tap = new TapWatcher()
  /** A câmera antes do toque: um tremor do dedo não pode girá-la. */
  private pose = { position: new Vector3(), target: new Vector3() }
  private readonly pieces = new Map<string, { group: Group; size: Furniture }>()
  private selected: string | null = null
  private readonly outline = new LineBasicMaterial({ color: 0xffd23f, depthTest: false })
  /** Chamado num toque sobre o desenho, com o móvel sob o dedo ou null. */
  onTap: (furniture: string | null) => void = () => {}

  constructor(private readonly canvas: HTMLCanvasElement, background: string) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true })
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.autoUpdate = false
    this.scene.background = new Color(background)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(2048, 2048)
    this.sun.shadow.bias = -0.002
    this.scene.add(new HemisphereLight(0xffffff, 0x8fa8d6, 1.6), this.sun, this.sun.target)
    this.controls = new OrbitControls(this.camera, canvas)
    this.controls.maxPolarAngle = Math.PI / 2 - 0.05
    this.controls.minDistance = 1
    this.controls.maxDistance = 200
    // A pinça e a roda aproximam o que está sob os dedos (ver zoom.ts); a biblioteca gira e desloca.
    this.controls.enableZoom = false
    // Na captura: roda antes de a biblioteca parar a câmera, para saber se ela estava em movimento.
    canvas.addEventListener('pointerdown', this.begin, { capture: true })
    canvas.ownerDocument.addEventListener('pointerdown', this.elsewhere, { capture: true })
    canvas.addEventListener('pointerdown', this.press)
    canvas.addEventListener('pointermove', this.pinch)
    canvas.addEventListener('pointerup', this.lift)
    canvas.addEventListener('pointercancel', this.lift)
    canvas.addEventListener('wheel', this.roll, { passive: false })
    this.controls.addEventListener('change', this.render)
    // Um dedo no desenho interrompe o movimento onde ele estiver.
    this.controls.addEventListener('start', this.stop)
  }

  show(house: House): void {
    this.clear()
    for (const room of house.rooms) {
      const mesh = new Mesh(new PlaneGeometry(room.width * M, room.depth * M), this.floor)
      mesh.rotation.x = -Math.PI / 2
      mesh.position.set((room.x + room.width / 2) * M, 0, (room.y + room.depth / 2) * M)
      mesh.receiveShadow = true
      this.content.add(mesh)
    }
    this.walls = wallSolids(house).map((wall) => {
      const group = wallGroup(wall, { wall: this.wall, edge: this.edge, frame: this.materials.dark, glass: this.materials.glass })
      this.content.add(group)
      return { horizontal: wall.horizontal, at: wall.at, start: wall.start, end: wall.end, group }
    })
    const painted: string[] = []
    for (const f of house.furniture) {
      const group = new Group()
      const parts = furnitureParts(f)
      const main = mainTone(parts, f.type)
      for (const p of parts) {
        const material = f.color && p.tone === main ? this.paints[f.color] : this.materials[p.tone]
        group.add(boxMesh(p.x, p.y, p.bottom, p.width, p.depth, p.height, material))
      }
      painted.push(`${f.id}=${(f.color ? this.paints[f.color] : this.materials[main]).color.getHexString()}`)
      placeFurniture(group, f)
      group.userData.furniture = f.id
      this.pieces.set(f.id, { group, size: f })
      this.content.add(group)
    }
    this.mark()
    this.scene.add(this.content)
    this.home = houseBounds(house)
    this.canvas.dataset.tones = painted.join()
    this.canvas.dataset.furniture = String(house.furniture.length)
    this.canvas.dataset.rooms = String(house.rooms.length)
    this.renderer.shadowMap.needsUpdate = true
    this.render()
  }

  /** Contorno amarelo no móvel escolhido. */
  select(furniture: string | null): void {
    this.selected = furniture
    this.mark()
    this.render()
  }

  private mark(): void {
    for (const { group } of this.pieces.values()) {
      for (const child of group.children.filter((c) => c.userData.outline)) {
        ;(child as LineSegments).geometry.dispose()
        group.remove(child)
      }
    }
    const chosen = this.selected ? this.pieces.get(this.selected) : undefined
    this.canvas.dataset.picked = chosen ? this.selected! : ''
    if (!chosen) return
    const { width, depth, height } = chosen.size
    const box = new BoxGeometry(width * M, height * M, depth * M)
    const lines = new LineSegments(new EdgesGeometry(box), this.outline)
    box.dispose()
    lines.position.y = (height / 2) * M
    lines.renderOrder = 1
    lines.userData.outline = true
    chosen.group.add(lines)
  }

  /** O retângulo do cômodo escolhido e os pedaços dele; null é a casa toda. */
  focus(box: Rect | null, floors: readonly Rect[] = []): void {
    this.focused = box
    this.floors = floors
    this.render()
  }

  /** A menor distância em que o retângulo cabe abaixo da faixa de `top` px coberta pelos botões. */
  private fit(box: Rect, theta: number, top: number): number {
    const limits = { min: this.controls.minDistance, max: this.controls.maxDistance }
    const share = top / Math.max(1, this.canvas.clientHeight)
    return fitDistance(box, { phi: OPENING.phi, theta }, this.camera, share, limits)
  }

  /** A vista de abertura: do alto e de lado, com a casa inteira na tela. */
  private opening(house: House, top: number) {
    const b = houseBounds(house) ?? { x: 0, y: 0, width: 500, depth: 500 }
    const radius = (Math.hypot(b.width, b.depth) / 2) * M
    return { target: floorCenter(b), radius, view: new Spherical(this.fit(b, OPENING.theta, top), OPENING.phi, OPENING.theta) }
  }

  frame(house: House, top: number): void {
    this.stop()
    const { target, radius, view } = this.opening(house, top)
    this.sun.position.copy(target).add(new Vector3(-0.5, 1.6, 0.7).multiplyScalar(radius + 3))
    this.sun.target.position.copy(target)
    const reach = radius + 1
    Object.assign(this.sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, far: radius * 5 + 15 })
    this.sun.shadow.camera.updateProjectionMatrix()
    this.renderer.shadowMap.needsUpdate = true
    this.place(target, view)
  }

  /**
   * Leva a câmera até o cômodo, mantendo a direção; sem `box`, volta à vista de abertura.
   * `top` é a altura, em px, da faixa coberta pelos botões.
   */
  goTo(house: House, box: Rect | null, top: number, animate: boolean): void {
    this.stop()
    let end: { target: Vector3; view: Spherical }
    if (box) {
      const theta = this.controls.getAzimuthalAngle()
      end = { target: floorCenter(box), view: new Spherical(this.fit(box, theta, top), OPENING.phi, theta) }
    } else {
      end = this.opening(house, top)
    }
    if (!animate) return this.place(end.target, end.view)

    const from = this.controls.target.clone()
    const start = new Spherical().setFromVector3(this.camera.position.clone().sub(from))
    // Pelo lado mais curto.
    const turn = Math.atan2(Math.sin(end.view.theta - start.theta), Math.cos(end.view.theta - start.theta))
    const mix = (a: number, b: number, t: number) => a + (b - a) * t
    const began = performance.now()
    const step = () => {
      const t = Math.min(1, (performance.now() - began) / TRAVEL_MS)
      const eased = t * t * (3 - 2 * t)
      this.travel = t < 1 ? requestAnimationFrame(step) : 0
      this.canvas.dataset.frames = String(Number(this.canvas.dataset.frames ?? 0) + 1)
      this.place(
        from.clone().lerp(end.target, eased),
        new Spherical(mix(start.radius, end.view.radius, eased), mix(start.phi, end.view.phi, eased), start.theta + turn * eased),
      )
    }
    this.travel = requestAnimationFrame(step)
  }

  private readonly begin = (event: PointerEvent) => {
    this.pose = { position: this.camera.position.clone(), target: this.controls.target.clone() }
    this.tap.press(event.pointerId, event.clientX, event.clientY, event.timeStamp, !this.travel && event.button === 0)
  }

  private readonly elsewhere = (event: PointerEvent) => {
    if (event.target !== this.canvas) this.tap.spoil()
  }

  private readonly press = (event: PointerEvent) => {
    if (event.pointerType === 'touch') this.fingers.set(event.pointerId, { x: event.clientX, y: event.clientY })
  }

  private readonly lift = (event: PointerEvent) => {
    this.fingers.delete(event.pointerId)
    if (event.type === 'pointercancel') return this.tap.cancel(event.pointerId)
    const point = this.tap.lift(event.pointerId, event.clientX, event.clientY, event.timeStamp)
    if (!point) return
    this.camera.position.copy(this.pose.position)
    this.controls.target.copy(this.pose.target)
    this.controls.update()
    this.render()
    const box = this.canvas.getBoundingClientRect()
    const at = { x: point.x - box.left, y: point.y - box.top }
    this.onTap(pickFurniture(meshesOf(this.content), this.camera, at, box))
  }

  private readonly pinch = (event: PointerEvent) => {
    this.tap.move(event.pointerId, event.clientX, event.clientY)
    if (!this.fingers.has(event.pointerId)) return
    const spread = () => {
      const [a, b] = [...this.fingers.values()]
      return a && b ? { gap: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : null
    }
    const before = spread()
    this.fingers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const now = spread()
    if (before && now && this.fingers.size === 2 && now.gap > 0) this.zoom(now.x, now.y, before.gap / now.gap)
  }

  private readonly roll = (event: WheelEvent) => {
    event.preventDefault()
    this.stop()
    // A pinça de um touchpad chega como roda com Ctrl e passos pequenos.
    const pixels = event.deltaY * (event.deltaMode === 1 ? 16 : 1) * (event.ctrlKey ? 10 : 1)
    this.zoom(event.clientX, event.clientY, 0.95 ** (-pixels / 100))
  }

  private zoom(x: number, y: number, factor: number): void {
    const box = this.canvas.getBoundingClientRect()
    const at = new Vector2(((x - box.left) / box.width) * 2 - 1, 1 - ((y - box.top) / box.height) * 2)
    const limits = { min: this.controls.minDistance, max: this.controls.maxDistance }
    zoomAt(this.camera, this.controls.target, at, factor, limits)
    this.controls.update()
    this.render()
  }

  private readonly stop = () => {
    if (!this.travel) return
    cancelAnimationFrame(this.travel)
    this.travel = 0
    this.render()
  }

  private place(target: Vector3, view: Spherical): void {
    this.camera.position.copy(target).add(new Vector3().setFromSpherical(view))
    this.controls.target.copy(target)
    this.controls.update()
    this.render()
  }

  resize(width: number, height: number): void {
    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.render()
  }

  dispose(): void {
    this.canvas.ownerDocument.removeEventListener('pointerdown', this.elsewhere, { capture: true })
    this.stop()
    this.controls.dispose()
    this.clear()
    for (const material of [...Object.values(this.materials), ...Object.values(this.paints), this.wall, this.floor, this.edge, this.outline]) material.dispose()
    this.sun.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }

  private clear(): void {
    this.scene.remove(this.content)
    this.content.traverse((object) => {
      if ('geometry' in object && object.geometry instanceof BufferGeometry) object.geometry.dispose()
    })
    this.content = new Group()
    this.walls = []
    this.pieces.clear()
  }

  private readonly render = () => {
    const { position } = this.camera
    const { target } = this.controls
    if (this.focused) this.canvas.dataset.hidden = hideBlockingWalls(this.walls, position, this.floors).join()
    else {
      hideNearWalls(this.walls, position, target)
      delete this.canvas.dataset.hidden
    }
    this.canvas.dataset.angle = this.controls.getAzimuthalAngle().toFixed(3)
    this.canvas.dataset.distance = this.controls.getDistance().toFixed(3)
    this.canvas.dataset.polar = this.controls.getPolarAngle().toFixed(3)
    this.canvas.dataset.moving = this.travel ? '1' : ''
    this.renderer.render(this.scene, this.camera)
    this.report()
  }

  /** Onde o que está escolhido aparece na tela, em px do desenho (usado pelos roteiros de teste). */
  private report(): void {
    this.camera.updateMatrixWorld()
    const view = this.camera.projectionMatrix.clone().multiply(this.camera.matrixWorldInverse)
    this.canvas.dataset.view = view.elements.map((n) => n.toFixed(6)).join()
    this.canvas.dataset.eye = this.camera.position.toArray().map((n) => n.toFixed(3)).join()
    const box = this.focused ?? this.home
    if (!box) return
    const { clientWidth: width, clientHeight: height } = this.canvas
    const px = (point: Vector3) => {
      const p = point.project(this.camera)
      return [((p.x + 1) / 2) * width, ((1 - p.y) / 2) * height] as const
    }
    const points = corners(box).map(px)
    const [xs, ys] = [points.map((p) => p[0]), points.map((p) => p[1])]
    this.canvas.dataset.box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map(Math.round).join()
    this.canvas.dataset.center = px(floorCenter(box)).map(Math.round).join()
    this.canvas.dataset.target = [this.controls.target.x, this.controls.target.z].map((n) => n.toFixed(2)).join()
  }
}
