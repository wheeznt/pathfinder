import { CellType, type Pos } from '../wasm/bridge'

type DragMode = 'start' | 'goal' | 'draw' | 'erase' | null

export interface GridCanvasCallbacks {
  onGridMutated: () => void
}

/**
 * Renderer HTML5 <canvas> 60 FPS untuk papan grid pathfinding.
 * Mendukung Tembok, Lumpur berbobot 5x, drag Start/Goal, dan animasi jalur.
 */
export class GridCanvas {
  public readonly cols: number
  public readonly rows: number
  public readonly cells: Uint8Array
  public start: Pos
  public goal: Pos
  public brush: CellType = CellType.Wall

  private readonly canvas: HTMLCanvasElement
  private readonly host: HTMLElement
  private readonly ctx: CanvasRenderingContext2D
  private readonly callbacks: GridCanvasCallbacks

  private cellSize = 26
  private dragMode: DragMode = null

  private visitedSet = new Set<number>()
  private pathSet = new Set<number>()
  private pathSequence: number[] = []
  private frontierIdx = -1

  constructor(
    canvas: HTMLCanvasElement,
    host: HTMLElement,
    cols: number,
    rows: number,
    callbacks: GridCanvasCallbacks,
  ) {
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Canvas 2D context tidak tersedia')
    }
    this.canvas = canvas
    this.host = host
    this.ctx = ctx
    this.cols = cols
    this.rows = rows
    this.callbacks = callbacks
    this.cells = new Uint8Array(cols * rows)

    this.start = { row: Math.floor(rows / 2), col: 3 }
    this.goal = { row: Math.floor(rows / 2), col: cols - 4 }

    this.seedDemoObstacle()
    this.bindPointerEvents()
    this.resize()
    window.addEventListener('resize', () => this.resize())
  }

  public indexOf(row: number, col: number): number {
    return row * this.cols + col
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

    // Area lumpur di tengah agar perbandingan BFS vs Dijkstra/A* langsung terasa
    const midRow = Math.floor(this.rows / 2)
    for (let r = midRow - 2; r <= midRow + 2; r++) {
      for (let c = wallCol1 + 2; c <= wallCol2 - 2; c++) {
        this.cells[this.indexOf(r, c)] = CellType.Mud
      }
    }

    this.cells[this.indexOf(this.start.row, this.start.col)] = CellType.Empty
    this.cells[this.indexOf(this.goal.row, this.goal.col)] = CellType.Empty
  }

  public applyGeneratedMaze(mazeCells: Uint8Array): void {
    this.cells.set(mazeCells.subarray(0, this.cells.length))
    this.start = { row: 1, col: 1 }
    this.goal = { row: this.rows - 2, col: this.cols - 2 }
    this.cells[this.indexOf(this.start.row, this.start.col)] = CellType.Empty
    this.cells[this.indexOf(this.goal.row, this.goal.col)] = CellType.Empty
    this.clearOverlay()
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
    this.draw()
  }

  public markVisited(cellIdx: number): void {
    this.visitedSet.add(cellIdx)
    this.frontierIdx = cellIdx
  }

  public clearFrontier(): void {
    this.frontierIdx = -1
  }

  public markPathStep(cellIdx: number): void {
    this.pathSet.add(cellIdx)
    this.pathSequence.push(cellIdx)
  }

  public resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const availableW = Math.max(300, Math.floor(this.host.clientWidth))
    this.cellSize = Math.max(12, Math.min(30, Math.floor(availableW / this.cols)))

    const width = this.cellSize * this.cols
    const height = this.cellSize * this.rows

    this.canvas.width = width * dpr
    this.canvas.height = height * dpr
    this.canvas.style.width = `${width}px`
    this.canvas.style.height = `${height}px`

    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    this.draw()
  }

  public draw(): void {
    const ctx = this.ctx
    const s = this.cellSize
    const W = s * this.cols
    const H = s * this.rows
    const pad = s >= 18 ? 2 : 1

    // Background
    ctx.fillStyle = '#09090b'
    ctx.fillRect(0, 0, W, H)

    // Cells
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const i = this.indexOf(r, c)
        const x = c * s
        const y = r * s
        const cell = this.cells[i]

        if (cell === CellType.Wall) {
          ctx.fillStyle = '#cbd5e1'
          this.fillRoundedRect(x + pad, y + pad, s - pad * 2, s - pad * 2, 3)
          continue
        }

        if (cell === CellType.Mud) {
          ctx.fillStyle = '#78350f'
          this.fillRoundedRect(x + 1, y + 1, s - 2, s - 2, 2)
          // Tekstur titik halus supaya lumpur mudah dibedakan dari jalur emas
          ctx.fillStyle = 'rgba(251, 191, 36, 0.25)'
          const dot = Math.max(2, Math.floor(s * 0.14))
          ctx.fillRect(x + s * 0.24, y + s * 0.26, dot, dot)
          ctx.fillRect(x + s * 0.62, y + s * 0.58, dot, dot)
        }

        if (this.visitedSet.has(i) && !this.pathSet.has(i)) {
          ctx.fillStyle =
            i === this.frontierIdx
              ? '#38bdf8'
              : cell === CellType.Mud
                ? 'rgba(56, 189, 248, 0.42)'
                : 'rgba(56, 189, 248, 0.28)'
          ctx.fillRect(x + 1, y + 1, s - 2, s - 2)
        }

        if (this.pathSet.has(i)) {
          ctx.fillStyle = '#fbbf24'
          this.fillRoundedRect(x + pad, y + pad, s - pad * 2, s - pad * 2, 3)
        }
      }
    }

    // Subtle grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)'
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let c = 0; c <= this.cols; c++) {
      const x = c * s + 0.5
      ctx.moveTo(x, 0)
      ctx.lineTo(x, H)
    }
    for (let r = 0; r <= this.rows; r++) {
      const y = r * s + 0.5
      ctx.moveTo(0, y)
      ctx.lineTo(W, y)
    }
    ctx.stroke()

    // Smooth path connector line
    if (this.pathSequence.length >= 2) {
      ctx.strokeStyle = 'rgba(254, 243, 199, 0.9)'
      ctx.lineWidth = Math.max(2, Math.floor(s * 0.14))
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.beginPath()
      for (let k = 0; k < this.pathSequence.length; k++) {
        const idx = this.pathSequence[k]
        const cx = (idx % this.cols) * s + s / 2
        const cy = Math.floor(idx / this.cols) * s + s / 2
        if (k === 0) ctx.moveTo(cx, cy)
        else ctx.lineTo(cx, cy)
      }
      ctx.stroke()
    }

    // Start & Goal badges
    this.drawMarker(this.start, '#10b981', 'S')
    this.drawMarker(this.goal, '#f43f5e', 'G')
  }

  private fillRoundedRect(x: number, y: number, w: number, h: number, r: number): void {
    const ctx = this.ctx
    ctx.beginPath()
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, w, h, r)
    } else {
      ctx.rect(x, y, w, h)
    }
    ctx.fill()
  }

  private drawMarker(pos: Pos, color: string, label: string): void {
    const s = this.cellSize
    const x = pos.col * s
    const y = pos.row * s
    const pad = 2

    this.ctx.fillStyle = color
    this.fillRoundedRect(x + pad, y + pad, s - pad * 2, s - pad * 2, 5)

    if (s >= 14) {
      this.ctx.fillStyle = '#09090b'
      this.ctx.font = `700 ${Math.max(10, Math.floor(s * 0.52))}px ui-sans-serif, system-ui, sans-serif`
      this.ctx.textAlign = 'center'
      this.ctx.textBaseline = 'middle'
      this.ctx.fillText(label, x + s / 2, y + s / 2 + 0.5)
    }
  }

  private getCellFromEvent(e: PointerEvent): Pos | null {
    const rect = this.canvas.getBoundingClientRect()
    const col = Math.floor(((e.clientX - rect.left) / rect.width) * this.cols)
    const row = Math.floor(((e.clientY - rect.top) / rect.height) * this.rows)
    if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) return null
    return { row, col }
  }

  private samePos(a: Pos, b: Pos): boolean {
    return a.row === b.row && a.col === b.col
  }

  private applyDrag(cell: Pos | null): void {
    if (!cell || !this.dragMode) return

    if (this.dragMode === 'start') {
      if (!this.samePos(cell, this.goal) && this.cells[this.indexOf(cell.row, cell.col)] !== CellType.Wall) {
        this.start = cell
        this.callbacks.onGridMutated()
        this.draw()
      }
      return
    }

    if (this.dragMode === 'goal') {
      if (!this.samePos(cell, this.start) && this.cells[this.indexOf(cell.row, cell.col)] !== CellType.Wall) {
        this.goal = cell
        this.callbacks.onGridMutated()
        this.draw()
      }
      return
    }

    if (this.samePos(cell, this.start) || this.samePos(cell, this.goal)) return

    const i = this.indexOf(cell.row, cell.col)
    const nextVal = this.dragMode === 'erase' ? CellType.Empty : this.brush
    if (this.cells[i] !== nextVal) {
      this.cells[i] = nextVal
      this.callbacks.onGridMutated()
      this.draw()
    }
  }

  private bindPointerEvents(): void {
    this.canvas.addEventListener('pointerdown', (e) => {
      this.canvas.setPointerCapture(e.pointerId)
      const cell = this.getCellFromEvent(e)
      if (!cell) return

      if (this.samePos(cell, this.start)) {
        this.dragMode = 'start'
      } else if (this.samePos(cell, this.goal)) {
        this.dragMode = 'goal'
      } else {
        const cur = this.cells[this.indexOf(cell.row, cell.col)]
        this.dragMode = cur === this.brush ? 'erase' : 'draw'
        this.applyDrag(cell)
      }
    })

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.dragMode) return
      this.applyDrag(this.getCellFromEvent(e))
    })

    const finishDrag = () => {
      this.dragMode = null
    }
    this.canvas.addEventListener('pointerup', finishDrag)
    this.canvas.addEventListener('pointercancel', finishDrag)
  }
}
