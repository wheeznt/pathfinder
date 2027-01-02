import * as THREE from 'three'
import { CellType, type Pos } from '../wasm/bridge'

type DragMode = 'start' | 'goal' | 'draw' | 'erase' | 'orbit' | 'pinch' | null
export type CameraMode = 'iso' | 'top'

export interface Board3DCallbacks {
  onGridMutated: () => void
  onHoverCell?: (pos: Pos | null) => void
}

const STAGE_HEX = 0x1b1a18
const COL_EMPTY = new THREE.Color(0x262522)
const COL_WALL = new THREE.Color(0xe8e6df)
const COL_MUD = new THREE.Color(0x6d421f)
const COL_VISITED = new THREE.Color(0x3a5260)
const COL_VISITED_MUD = new THREE.Color(0x5a4c3b)
const COL_FRONTIER = new THREE.Color(0xedece7)
const COL_PATH = new THREE.Color(0xffba19)
const COL_HUNTER_PATH = new THREE.Color(0x7a2b29)
const COL_START = new THREE.Color(0x34d399)
const COL_GOAL = new THREE.Color(0xf0544f)
const COL_TARGET = new THREE.Color(0xffba19)

/**
 * Renderer 3D Three.js bergaya maket arsitektur editorial (terinspirasi estetika skarvo).
 * Mendukung mode Visualizer (6 algoritma + preset + maze) dan mode Chase Mini-Game 3D
 * dengan gerak beacon halus, target emas yang bisa dikumpulkan, dan jalur AI A* real-time.
 */
export class Board3D {
  public readonly cols: number
  public readonly rows: number
  public readonly cells: Uint8Array
  public start: Pos
  public goal: Pos
  public brush: CellType = CellType.Wall
  public cameraMode: CameraMode = 'iso'
  public editingLocked = false
  public ambientMode = true
  private scrollProgress = 0

  private readonly canvas: HTMLCanvasElement
  private readonly callbacks: Board3DCallbacks
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene: THREE.Scene
  private readonly camera: THREE.PerspectiveCamera

  private readonly total: number
  private readonly tileMesh: THREE.InstancedMesh
  private readonly curHeights: Float32Array
  private readonly pulseBoost: Float32Array
  private readonly curColors: THREE.Color[]

  private readonly startBeacon: THREE.Group
  private readonly goalBeacon: THREE.Group
  private readonly targetBeacon: THREE.Group
  private targetPos: Pos | null = null

  private readonly hoverRing: THREE.LineSegments
  private pathBeam: THREE.Mesh | null = null
  private readonly pathBeamAmberMat: THREE.MeshStandardMaterial
  private readonly pathBeamHunterMat: THREE.MeshStandardMaterial
  private hunterBeamActive = false

  private readonly visitedSet = new Set<number>()
  private readonly pathSet = new Set<number>()
  private pathSequence: number[] = []
  private frontierIdx = -1

  // Camera spherical coordinates (damped interpolation)
  private theta = -0.34
  private phi = 0.78
  private radius = 34
  private targetTheta = -0.34
  private targetPhi = 0.78
  private targetRadius = 34
  private readonly targetLook = new THREE.Vector3(0, 0.2, 0.6)

  // Interaction state
  private readonly raycaster = new THREE.Raycaster()
  private readonly groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  private readonly pointerNdc = new THREE.Vector2()
  private readonly hitPoint = new THREE.Vector3()
  private dragMode: DragMode = null
  private lastPointerX = 0
  private lastPointerY = 0
  private hoverPos: Pos | null = null
  private readonly activePointers = new Map<number, { x: number; y: number }>()
  private lastPinchDist = 0

  // Reusable scratch objects
  private readonly dummy = new THREE.Object3D()
  private readonly tmpColor = new THREE.Color()
  private readonly clock = new THREE.Clock()
  private loopId = 0

  constructor(
    canvas: HTMLCanvasElement,
    cols: number,
    rows: number,
    callbacks: Board3DCallbacks,
  ) {
    this.canvas = canvas
    this.cols = cols
    this.rows = rows
    this.total = cols * rows
    this.callbacks = callbacks
    this.cells = new Uint8Array(this.total)

    this.start = { row: Math.floor(rows / 2), col: 3 }
    this.goal = { row: Math.floor(rows / 2), col: cols - 4 }

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.setSize(window.innerWidth, window.innerHeight, false)
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.08

    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(STAGE_HEX)
    this.scene.fog = new THREE.FogExp2(STAGE_HEX, this.isPortrait() ? 0.0045 : 0.011)

    this.camera = new THREE.PerspectiveCamera(
      36,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.5,
      240,
    )
    this.setCameraMode('iso', true)

    const hemi = new THREE.HemisphereLight(0xf6f4ee, 0x262420, 0.95)
    this.scene.add(hemi)

    const keyLight = new THREE.DirectionalLight(0xfff7e8, 1.55)
    keyLight.position.set(16, 30, 18)
    keyLight.castShadow = true
    keyLight.shadow.mapSize.set(2048, 2048)
    keyLight.shadow.camera.near = 5
    keyLight.shadow.camera.far = 75
    keyLight.shadow.camera.left = -24
    keyLight.shadow.camera.right = 24
    keyLight.shadow.camera.top = 18
    keyLight.shadow.camera.bottom = -18
    keyLight.shadow.bias = -0.0005
    this.scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight(0x9bc4e2, 0.45)
    rimLight.position.set(-20, 14, -18)
    this.scene.add(rimLight)

    this.buildArchitecturalPlinth()

    const tileGeo = new THREE.BoxGeometry(0.91, 1, 0.91)
    tileGeo.translate(0, 0.5, 0)
    const tileMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.62,
      metalness: 0.06,
    })
    this.tileMesh = new THREE.InstancedMesh(tileGeo, tileMat, this.total)
    this.tileMesh.castShadow = true
    this.tileMesh.receiveShadow = true
    this.tileMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    this.scene.add(this.tileMesh)

    this.curHeights = new Float32Array(this.total).fill(0.08)
    this.pulseBoost = new Float32Array(this.total)
    this.curColors = Array.from({ length: this.total }, () => COL_EMPTY.clone())

    this.pathBeamAmberMat = new THREE.MeshStandardMaterial({
      color: 0xffba19,
      emissive: 0xffba19,
      emissiveIntensity: 0.55,
      roughness: 0.3,
      metalness: 0.1,
    })
    this.pathBeamHunterMat = new THREE.MeshStandardMaterial({
      color: 0xf0544f,
      emissive: 0xf0544f,
      emissiveIntensity: 0.5,
      roughness: 0.35,
      metalness: 0.1,
      transparent: true,
      opacity: 0.72,
    })

    this.startBeacon = this.createBeacon(COL_START, 0.36)
    this.goalBeacon = this.createBeacon(COL_GOAL, 0.36)
    this.targetBeacon = this.createBeacon(COL_TARGET, 0.3)
    this.targetBeacon.visible = false
    this.scene.add(this.startBeacon, this.goalBeacon, this.targetBeacon)

    const hoverBox = new THREE.BoxGeometry(0.98, 0.06, 0.98)
    const hoverEdges = new THREE.EdgesGeometry(hoverBox)
    this.hoverRing = new THREE.LineSegments(
      hoverEdges,
      new THREE.LineBasicMaterial({ color: 0xffba19, transparent: true, opacity: 0.9 }),
    )
    this.hoverRing.visible = false
    this.scene.add(this.hoverRing)

    this.seedDemoObstacle()
    this.snapBeacons()
    this.syncInitialInstances()
    this.bindEvents()
    this.startLoop()
  }

  private buildArchitecturalPlinth(): void {
    const plinthW = this.cols + 1.2
    const plinthD = this.rows + 1.2
    const plinthGeo = new THREE.BoxGeometry(plinthW, 0.7, plinthD)
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x131210,
      roughness: 0.9,
      metalness: 0.05,
    })
    const plinth = new THREE.Mesh(plinthGeo, plinthMat)
    plinth.position.set(0, -0.355, 0)
    plinth.receiveShadow = true
    this.scene.add(plinth)

    const frameGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(plinthW + 0.02, 0.71, plinthD + 0.02))
    const frameMat = new THREE.LineBasicMaterial({
      color: 0xedece7,
      transparent: true,
      opacity: 0.16,
    })
    const frame = new THREE.LineSegments(frameGeo, frameMat)
    frame.position.copy(plinth.position)
    this.scene.add(frame)

    const floorGeo = new THREE.PlaneGeometry(180, 180)
    floorGeo.rotateX(-Math.PI / 2)
    const floorMat = new THREE.MeshStandardMaterial({
      color: STAGE_HEX,
      roughness: 0.98,
      metalness: 0,
    })
    const floor = new THREE.Mesh(floorGeo, floorMat)
    floor.position.y = -0.71
    floor.receiveShadow = true
    this.scene.add(floor)
  }

  private createBeacon(color: THREE.Color, radius: number): THREE.Group {
    const group = new THREE.Group()

    const crystalGeo = new THREE.OctahedronGeometry(radius, 0)
    const crystalMat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.15,
    })
    const crystal = new THREE.Mesh(crystalGeo, crystalMat)
    crystal.castShadow = true
    crystal.position.y = 0.95
    crystal.name = 'crystal'
    group.add(crystal)

    const baseGeo = new THREE.RingGeometry(0.28, 0.42, 4)
    baseGeo.rotateX(-Math.PI / 2)
    baseGeo.rotateY(Math.PI / 4)
    const baseMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    })
    const baseRing = new THREE.Mesh(baseGeo, baseMat)
    baseRing.position.y = 0.14
    group.add(baseRing)

    return group
  }

  private isPortrait(): boolean {
    return window.innerWidth < window.innerHeight
  }

  private computeFitRadius(mode: CameraMode = this.cameraMode): number {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight)
    const tanHalfV = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5))
    const tanHalfH = tanHalfV * aspect

    const plinthW = this.cols + 1.2
    const plinthD = this.rows + 1.2

    if (aspect < 1) {
      // Portrait mobile: board stands vertically (90° rotated around Y)
      // Horizontal screen span uses short axis (plinthD); vertical uses long axis (plinthW)
      const phi = mode === 'top' ? 0.02 : 0.52
      const twist = mode === 'top' ? 0 : 0.16
      const boardScreenW = plinthD * Math.cos(twist) + plinthW * Math.sin(twist)
      const boardScreenH = plinthW * Math.cos(phi) + 1.4 * Math.sin(phi)

      const distH = (boardScreenW * 0.5) / (tanHalfH * 0.9)
      const distV = (boardScreenH * 0.5) / (tanHalfV * 0.6)
      const frontBuffer = mode === 'iso' ? (plinthW * 0.18) * Math.sin(phi) : 0
      return THREE.MathUtils.clamp(Math.max(distH, distV) + frontBuffer, 42, 112)
    }

    const base = 34 / Math.min(1.35, Math.max(0.75, aspect / 1.5))
    return THREE.MathUtils.clamp(base, 26, 62)
  }

  private fitDefaultRadius(immediate = false): void {
    const r = this.computeFitRadius(this.cameraMode)
    this.targetRadius = r
    if (immediate) this.radius = r
  }

  public setCameraMode(mode: CameraMode, immediate = false): void {
    this.cameraMode = mode
    const portrait = this.isPortrait()

    if (mode === 'top') {
      this.targetTheta = portrait ? Math.PI / 2 : 0
      this.targetPhi = portrait ? 0.02 : 0.04
      this.targetLook.set(portrait ? 1.1 : 0, 0, 0)
    } else {
      this.targetTheta = portrait ? Math.PI / 2 - 0.16 : -0.34
      this.targetPhi = portrait ? 0.52 : 0.78
      this.targetLook.set(portrait ? 1.2 : 0, 0.2, portrait ? 0 : 0.6)
    }

    this.fitDefaultRadius(immediate)
    if (immediate) {
      this.theta = this.targetTheta
      this.phi = this.targetPhi
    }
  }

  public setAmbientMode(enabled: boolean): void {
    this.ambientMode = enabled
    this.editingLocked = enabled
    this.canvas.style.pointerEvents = enabled ? 'none' : 'auto'
    if (!enabled) {
      this.setCameraMode('iso')
      this.canvas.style.cursor = 'crosshair'
    }
  }

  public setScrollProgress(progress: number): void {
    this.scrollProgress = THREE.MathUtils.clamp(progress, 0, 1)
  }

  public indexOf(row: number, col: number): number {
    return row * this.cols + col
  }

  public isWalkable(row: number, col: number): boolean {
    if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) return false
    return this.cells[this.indexOf(row, col)] !== CellType.Wall
  }

  private cellToWorld(row: number, col: number): { x: number; z: number } {
    return {
      x: col - (this.cols - 1) / 2,
      z: row - (this.rows - 1) / 2,
    }
  }

  private snapBeacons(): void {
    const s = this.cellToWorld(this.start.row, this.start.col)
    this.startBeacon.position.set(s.x, 0, s.z)
    const g = this.cellToWorld(this.goal.row, this.goal.col)
    this.goalBeacon.position.set(g.x, 0, g.z)
  }

  public seedDemoObstacle(): void {
    this.cells.fill(CellType.Empty)
    this.start = { row: Math.floor(this.rows / 2), col: 3 }
    this.goal = { row: Math.floor(this.rows / 2), col: this.cols - 4 }

    const wallCol1 = Math.floor(this.cols * 0.36)
    const wallCol2 = Math.floor(this.cols * 0.64)

    for (let r = 2; r < this.rows - 2; r++) {
      if (r !== this.rows - 4) {
        this.cells[this.indexOf(r, wallCol1)] = CellType.Wall
      }
      if (r !== 3) {
        this.cells[this.indexOf(r, wallCol2)] = CellType.Wall
      }
    }

    const midRow = Math.floor(this.rows / 2)
    for (let r = midRow - 2; r <= midRow + 2; r++) {
      for (let c = wallCol1 + 2; c <= wallCol2 - 2; c++) {
        this.cells[this.indexOf(r, c)] = CellType.Mud
      }
    }

    this.cells[this.indexOf(this.start.row, this.start.col)] = CellType.Empty
    this.cells[this.indexOf(this.goal.row, this.goal.col)] = CellType.Empty
  }

  public applyMapCells(newCells: Uint8Array, start: Pos, goal: Pos): void {
    this.cells.set(newCells.subarray(0, this.total))
    this.start = { ...start }
    this.goal = { ...goal }
    this.cells[this.indexOf(this.start.row, this.start.col)] = CellType.Empty
    this.cells[this.indexOf(this.goal.row, this.goal.col)] = CellType.Empty
    this.clearOverlay()
    for (let i = 0; i < this.total; i++) {
      if (this.cells[i] === CellType.Wall) {
        this.curHeights[i] = 0.08
      }
    }
  }

  public clearWalls(): void {
    this.cells.fill(CellType.Empty)
    this.start = { row: Math.floor(this.rows / 2), col: 3 }
    this.goal = { row: Math.floor(this.rows / 2), col: this.cols - 4 }
    this.clearOverlay()
  }

  public clearOverlay(): void {
    this.visitedSet.clear()
    this.pathSet.clear()
    this.pathSequence = []
    this.frontierIdx = -1
    this.hunterBeamActive = false
    this.pulseBoost.fill(0)
    this.rebuildPathBeam()
  }

  public setTarget(pos: Pos | null): void {
    this.targetPos = pos ? { ...pos } : null
    if (pos) {
      const { x, z } = this.cellToWorld(pos.row, pos.col)
      this.targetBeacon.position.set(x, 0, z)
      this.targetBeacon.visible = true
      this.pulseBoost[this.indexOf(pos.row, pos.col)] = 0.45
    } else {
      this.targetBeacon.visible = false
    }
  }

  public pulseCell(pos: Pos, strength = 0.45): void {
    const i = this.indexOf(pos.row, pos.col)
    if (i >= 0 && i < this.total) {
      this.pulseBoost[i] = strength
    }
  }

  /**
   * Menampilkan jalur instan (dipakai di Chase Mode agar jalur kejaran AI Blood A*
   * langsung terlihat berubah secara real-time di papan 3D).
   */
  public setInstantPath(path: Uint32Array, hunterStyle = false): void {
    this.visitedSet.clear()
    this.pathSet.clear()
    this.pathSequence = []
    this.frontierIdx = -1
    this.hunterBeamActive = hunterStyle

    for (let k = 0; k < path.length; k++) {
      const idx = path[k]
      this.pathSet.add(idx)
      this.pathSequence.push(idx)
    }
    this.rebuildPathBeam()
  }

  public markVisited(cellIdx: number): void {
    this.visitedSet.add(cellIdx)
    this.frontierIdx = cellIdx
    this.pulseBoost[cellIdx] = 0.42
  }

  public clearFrontier(): void {
    this.frontierIdx = -1
  }

  public markPathStep(cellIdx: number): void {
    this.hunterBeamActive = false
    this.pathSet.add(cellIdx)
    this.pathSequence.push(cellIdx)
    this.pulseBoost[cellIdx] = 0.35
    this.rebuildPathBeam()
  }

  private rebuildPathBeam(): void {
    if (this.pathBeam) {
      this.scene.remove(this.pathBeam)
      this.pathBeam.geometry.dispose()
      this.pathBeam = null
    }
    if (this.pathSequence.length < 2) return

    const beamY = this.hunterBeamActive ? 0.48 : 0.72
    const beamRadius = this.hunterBeamActive ? 0.075 : 0.11
    const points = this.pathSequence.map((idx) => {
      const r = Math.floor(idx / this.cols)
      const c = idx % this.cols
      const { x, z } = this.cellToWorld(r, c)
      return new THREE.Vector3(x, beamY, z)
    })

    const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.15)
    const tubularSegments = Math.min(240, points.length * 4)
    const geo = new THREE.TubeGeometry(curve, tubularSegments, beamRadius, 8, false)
    this.pathBeam = new THREE.Mesh(
      geo,
      this.hunterBeamActive ? this.pathBeamHunterMat : this.pathBeamAmberMat,
    )
    this.pathBeam.castShadow = !this.hunterBeamActive
    this.scene.add(this.pathBeam)
  }

  private targetHeightFor(i: number): number {
    const cell = this.cells[i]
    if (cell === CellType.Wall) return 1.25
    if (this.pathSet.has(i)) return this.hunterBeamActive ? 0.16 : 0.44
    if (this.visitedSet.has(i)) return cell === CellType.Mud ? 0.12 : 0.21
    if (cell === CellType.Mud) return 0.04
    return 0.08
  }

  private targetColorFor(i: number): THREE.Color {
    const cell = this.cells[i]
    if (cell === CellType.Wall) return COL_WALL
    if (this.pathSet.has(i)) return this.hunterBeamActive ? COL_HUNTER_PATH : COL_PATH
    if (this.visitedSet.has(i)) {
      if (i === this.frontierIdx) return COL_FRONTIER
      return cell === CellType.Mud ? COL_VISITED_MUD : COL_VISITED
    }
    if (cell === CellType.Mud) return COL_MUD
    return COL_EMPTY
  }

  private syncInitialInstances(): void {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const i = this.indexOf(r, c)
        const h = this.targetHeightFor(i)
        this.curHeights[i] = h
        this.curColors[i].copy(this.targetColorFor(i))
        const { x, z } = this.cellToWorld(r, c)
        this.dummy.position.set(x, 0, z)
        this.dummy.scale.set(1, h, 1)
        this.dummy.updateMatrix()
        this.tileMesh.setMatrixAt(i, this.dummy.matrix)
        this.tileMesh.setColorAt(i, this.curColors[i])
      }
    }
    this.tileMesh.instanceMatrix.needsUpdate = true
    if (this.tileMesh.instanceColor) this.tileMesh.instanceColor.needsUpdate = true
  }

  private startLoop(): void {
    const frame = (): void => {
      this.loopId = requestAnimationFrame(frame)
      const dt = Math.min(this.clock.getDelta(), 0.05)
      const elapsed = this.clock.elapsedTime

      const camEase = 1 - Math.exp(-8 * dt)
      if (this.ambientMode) {
        const portrait = this.isPortrait()
        const baseTheta = portrait ? Math.PI / 2 - 0.25 : -0.45
        const baseRadius = portrait ? this.computeFitRadius('iso') * 0.88 : 35
        const desiredTheta = baseTheta + elapsed * 0.09 + this.scrollProgress * 1.15
        const desiredPhi = (portrait ? 0.66 : 0.88) - this.scrollProgress * 0.28
        const desiredRadius = baseRadius - this.scrollProgress * (portrait ? 10 : 6)
        this.theta += (desiredTheta - this.theta) * (1 - Math.exp(-3.5 * dt))
        this.phi += (desiredPhi - this.phi) * (1 - Math.exp(-4 * dt))
        this.radius += (desiredRadius - this.radius) * (1 - Math.exp(-4 * dt))
      } else {
        this.theta += (this.targetTheta - this.theta) * camEase
        this.phi += (this.targetPhi - this.phi) * camEase
        this.radius += (this.targetRadius - this.radius) * camEase
      }

      const sinPhi = Math.sin(this.phi)
      this.camera.position.set(
        this.targetLook.x + this.radius * sinPhi * Math.sin(this.theta),
        this.targetLook.y + this.radius * Math.cos(this.phi),
        this.targetLook.z + this.radius * sinPhi * Math.cos(this.theta),
      )
      this.camera.lookAt(this.targetLook)

      const spring = 1 - Math.exp(-13 * dt)
      const decay = Math.exp(-9 * dt)
      let matrixDirty = false
      let colorDirty = false

      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const i = this.indexOf(r, c)
          const boost = this.pulseBoost[i]
          if (boost > 0.001) {
            this.pulseBoost[i] = boost * decay
          } else if (boost !== 0) {
            this.pulseBoost[i] = 0
          }

          const targetH = this.targetHeightFor(i) + this.pulseBoost[i]
          const prevH = this.curHeights[i]
          const nextH = prevH + (targetH - prevH) * spring

          if (Math.abs(nextH - prevH) > 0.0005 || boost > 0.001) {
            this.curHeights[i] = nextH
            const { x, z } = this.cellToWorld(r, c)
            this.dummy.position.set(x, 0, z)
            this.dummy.scale.set(1, Math.max(0.02, nextH), 1)
            this.dummy.updateMatrix()
            this.tileMesh.setMatrixAt(i, this.dummy.matrix)
            matrixDirty = true
          }

          const targetCol = this.targetColorFor(i)
          this.tmpColor.copy(targetCol)
          if (this.pulseBoost[i] > 0.02 && this.cells[i] !== CellType.Wall) {
            this.tmpColor.lerp(COL_FRONTIER, Math.min(0.85, this.pulseBoost[i] * 2))
          }

          const curCol = this.curColors[i]
          const dr = this.tmpColor.r - curCol.r
          const dg = this.tmpColor.g - curCol.g
          const db = this.tmpColor.b - curCol.b
          if (Math.abs(dr) + Math.abs(dg) + Math.abs(db) > 0.0015) {
            curCol.r += dr * spring
            curCol.g += dg * spring
            curCol.b += db * spring
            this.tileMesh.setColorAt(i, curCol)
            colorDirty = true
          }
        }
      }

      if (matrixDirty) this.tileMesh.instanceMatrix.needsUpdate = true
      if (colorDirty && this.tileMesh.instanceColor) this.tileMesh.instanceColor.needsUpdate = true

      // Smooth gliding beacons (makes Chase Mode movement feel tactile & alive)
      const beaconEase = 1 - Math.exp(-18 * dt)
      this.updateBeacon(this.startBeacon, this.start, elapsed, 0, beaconEase)
      this.updateBeacon(this.goalBeacon, this.goal, elapsed, Math.PI, beaconEase)
      if (this.targetPos && this.targetBeacon.visible) {
        this.updateBeacon(this.targetBeacon, this.targetPos, elapsed * 1.4, 1.5, beaconEase)
      }

      if (this.hoverPos && !this.editingLocked) {
        const { x, z } = this.cellToWorld(this.hoverPos.row, this.hoverPos.col)
        const h = this.curHeights[this.indexOf(this.hoverPos.row, this.hoverPos.col)]
        this.hoverRing.position.set(x, h + 0.04, z)
        this.hoverRing.visible = true
      } else {
        this.hoverRing.visible = false
      }

      this.renderer.render(this.scene, this.camera)
    }

    this.loopId = requestAnimationFrame(frame)
  }

  private updateBeacon(
    group: THREE.Group,
    pos: Pos,
    elapsed: number,
    phase: number,
    ease: number,
  ): void {
    const { x, z } = this.cellToWorld(pos.row, pos.col)
    group.position.x += (x - group.position.x) * ease
    group.position.z += (z - group.position.z) * ease
    const crystal = group.getObjectByName('crystal')
    if (crystal) {
      crystal.position.y = 0.95 + Math.sin(elapsed * 2.4 + phase) * 0.12
      crystal.rotation.y = elapsed * 0.9 + phase
    }
  }

  private pickCell(e: PointerEvent): Pos | null {
    const rect = this.canvas.getBoundingClientRect()
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1

    this.raycaster.setFromCamera(this.pointerNdc, this.camera)
    if (!this.raycaster.ray.intersectPlane(this.groundPlane, this.hitPoint)) {
      return null
    }

    const col = Math.round(this.hitPoint.x + (this.cols - 1) / 2)
    const row = Math.round(this.hitPoint.z + (this.rows - 1) / 2)
    if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) {
      return null
    }
    return { row, col }
  }

  private samePos(a: Pos, b: Pos): boolean {
    return a.row === b.row && a.col === b.col
  }

  private applyCellAction(cell: Pos | null): void {
    if (!cell || !this.dragMode || this.dragMode === 'orbit' || this.dragMode === 'pinch') return

    if (this.dragMode === 'start') {
      if (!this.samePos(cell, this.goal) && this.cells[this.indexOf(cell.row, cell.col)] !== CellType.Wall) {
        this.start = cell
        this.callbacks.onGridMutated()
      }
      return
    }

    if (this.dragMode === 'goal') {
      if (!this.samePos(cell, this.start) && this.cells[this.indexOf(cell.row, cell.col)] !== CellType.Wall) {
        this.goal = cell
        this.callbacks.onGridMutated()
      }
      return
    }

    if (this.samePos(cell, this.start) || this.samePos(cell, this.goal)) return

    const i = this.indexOf(cell.row, cell.col)
    const nextVal = this.dragMode === 'erase' ? CellType.Empty : this.brush
    if (this.cells[i] !== nextVal) {
      this.cells[i] = nextVal
      this.pulseBoost[i] = 0.22
      this.callbacks.onGridMutated()
    }
  }

  private bindEvents(): void {
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault())

    this.canvas.addEventListener('pointerdown', (e) => {
      this.canvas.setPointerCapture(e.pointerId)
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY })

      // Two-finger pinch gesture on touch devices → zoom in / zoom out
      if (this.activePointers.size === 2) {
        const pts = Array.from(this.activePointers.values())
        this.lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)
        this.dragMode = 'pinch'
        this.hoverPos = null
        this.callbacks.onHoverCell?.(null)
        return
      }

      if (this.activePointers.size > 2) return

      this.lastPointerX = e.clientX
      this.lastPointerY = e.clientY

      // In Chase Mode or right-click/Shift-click, dragging orbits the 3D camera
      if (this.editingLocked || e.button === 2 || e.button === 1 || e.shiftKey) {
        this.dragMode = 'orbit'
        this.canvas.style.cursor = 'grabbing'
        return
      }

      const cell = this.pickCell(e)
      if (!cell) {
        this.dragMode = 'orbit'
        this.canvas.style.cursor = 'grabbing'
        return
      }

      if (this.samePos(cell, this.start)) {
        this.dragMode = 'start'
      } else if (this.samePos(cell, this.goal)) {
        this.dragMode = 'goal'
      } else {
        const cur = this.cells[this.indexOf(cell.row, cell.col)]
        this.dragMode = cur === this.brush ? 'erase' : 'draw'
        this.applyCellAction(cell)
      }
    })

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.activePointers.has(e.pointerId)) {
        this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      }

      if (this.dragMode === 'pinch' && this.activePointers.size >= 2) {
        const pts = Array.from(this.activePointers.values())
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)
        if (this.lastPinchDist > 4 && dist > 4) {
          const ratio = this.lastPinchDist / dist
          this.targetRadius = THREE.MathUtils.clamp(this.targetRadius * ratio, 16, 118)
        }
        this.lastPinchDist = dist
        return
      }

      if (this.dragMode === 'orbit') {
        const dx = e.clientX - this.lastPointerX
        const dy = e.clientY - this.lastPointerY
        this.lastPointerX = e.clientX
        this.lastPointerY = e.clientY

        this.targetTheta -= dx * 0.0065
        this.targetPhi = THREE.MathUtils.clamp(this.targetPhi - dy * 0.0055, 0.04, 1.32)
        this.cameraMode = this.targetPhi < 0.14 ? 'top' : 'iso'
        return
      }

      if (this.editingLocked || this.dragMode === 'pinch') return

      const cell = this.pickCell(e)
      this.hoverPos = cell
      this.callbacks.onHoverCell?.(cell)

      if (this.dragMode) {
        this.applyCellAction(cell)
      }
    })

    const endDrag = (e: PointerEvent) => {
      this.activePointers.delete(e.pointerId)
      if (this.activePointers.size < 2) {
        this.lastPinchDist = 0
      }
      if (this.dragMode === 'pinch') {
        if (this.activePointers.size === 0) {
          this.dragMode = null
        }
        return
      }
      this.dragMode = null
      this.canvas.style.cursor = this.editingLocked ? 'grab' : 'crosshair'
    }
    this.canvas.addEventListener('pointerup', endDrag)
    this.canvas.addEventListener('pointercancel', endDrag)
    this.canvas.addEventListener('pointerleave', () => {
      if (!this.dragMode) {
        this.hoverPos = null
        this.callbacks.onHoverCell?.(null)
      }
    })

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault()
        this.targetRadius = THREE.MathUtils.clamp(this.targetRadius + e.deltaY * 0.025, 16, 118)
      },
      { passive: false },
    )

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / Math.max(1, window.innerHeight)
      this.camera.updateProjectionMatrix()
      this.renderer.setSize(window.innerWidth, window.innerHeight, false)
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.density = this.isPortrait() ? 0.0045 : 0.011
      }
      if (!this.ambientMode) {
        this.setCameraMode(this.cameraMode)
      }
    })
  }

  public dispose(): void {
    cancelAnimationFrame(this.loopId)
    this.renderer.dispose()
  }
}
