import './style.css'
import { AlgoId, CellType, PathfinderEngine } from './wasm/bridge'
import { GridCanvas } from './renderer/gridCanvas'

// Dimensi ganjil (35 x 19) agar algoritma Recursive Backtracker labirin menghasilkan dinding yang simetris
const GRID_COLS = 35
const GRID_ROWS = 19

interface AlgoMeta {
  shortName: string
  descriptionHtml: string
}

const ALGO_INFO: Record<AlgoId, AlgoMeta> = {
  [AlgoId.BFS]: {
    shortName: 'BFS',
    descriptionHtml:
      '<span class="text-sky-400 font-semibold">BFS (Breadth-First Search):</span> Memakai Queue (FIFO). Selalu menemukan jumlah langkah paling sedikit, tetapi mengabaikan bobot Lumpur (5×).',
  },
  [AlgoId.DFS]: {
    shortName: 'DFS',
    descriptionHtml:
      '<span class="text-sky-400 font-semibold">DFS (Depth-First Search):</span> Memakai Stack (LIFO). Menyelam sedalam mungkin ke satu arah dulu — cepat, namun tidak menjamin jalur terpendek.',
  },
  [AlgoId.Dijkstra]: {
    shortName: 'Dijkstra',
    descriptionHtml:
      '<span class="text-sky-400 font-semibold">Dijkstra:</span> Memakai Binary Min-Heap. Menjelajah menyebar berdasarkan total bobot — dijamin menemukan jalur termurah dan menghindari Lumpur (5×).',
  },
  [AlgoId.AStar]: {
    shortName: 'A*',
    descriptionHtml:
      '<span class="text-sky-400 font-semibold">A* (A-Star):</span> Memakai Binary Min-Heap + heuristik Manhattan Distance. Dijamin menemukan jalur termurah sambil mengecek kotak jauh lebih sedikit daripada Dijkstra.',
  },
}

function mustEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id)
  if (!el) throw new Error(`Element #${id} tidak ditemukan`)
  return el as T
}

function formatMs(ms: number): string {
  return ms < 1 ? `${Math.round(ms * 1000)} µs` : `${ms.toFixed(2)} ms`
}

async function bootstrap(): Promise<void> {
  const wasmBadge = mustEl<HTMLSpanElement>('wasmBadge')
  const algoSelect = mustEl<HTMLSelectElement>('algoSelect')
  const algoDesc = mustEl<HTMLDivElement>('algoDesc')
  const brushWallBtn = mustEl<HTMLButtonElement>('brushWallBtn')
  const brushMudBtn = mustEl<HTMLButtonElement>('brushMudBtn')
  const speedRange = mustEl<HTMLInputElement>('speedRange')
  const runBtn = mustEl<HTMLButtonElement>('runBtn')
  const mazeBtn = mustEl<HTMLButtonElement>('mazeBtn')
  const clearPathBtn = mustEl<HTMLButtonElement>('clearPathBtn')
  const resetBtn = mustEl<HTMLButtonElement>('resetBtn')

  const statVisited = mustEl<HTMLSpanElement>('statVisited')
  const statPath = mustEl<HTMLSpanElement>('statPath')
  const statCost = mustEl<HTMLSpanElement>('statCost')
  const statTime = mustEl<HTMLSpanElement>('statTime')
  const statStatus = mustEl<HTMLDivElement>('statStatus')

  const canvasEl = mustEl<HTMLCanvasElement>('gridCanvas')
  const canvasHost = mustEl<HTMLDivElement>('canvasHost')

  let rafId: number | null = null
  let isRunning = false
  let engine: PathfinderEngine | null = null

  function currentAlgo(): AlgoId {
    return Number(algoSelect.value) as AlgoId
  }

  function syncAlgoUI(): void {
    const meta = ALGO_INFO[currentAlgo()]
    algoDesc.innerHTML = meta.descriptionHtml
    if (!isRunning) {
      runBtn.textContent = `▶ Jalankan ${meta.shortName}`
    }
  }

  function stopAnimation(): void {
    if (rafId !== null) {
      cancelAnimationFrame(rafId)
      rafId = null
    }
    isRunning = false
    runBtn.textContent = `▶ Jalankan ${ALGO_INFO[currentAlgo()].shortName}`
  }

  function resetStats(): void {
    statVisited.textContent = '0'
    statPath.textContent = '0'
    statCost.textContent = '0'
    statTime.textContent = '-'
    statStatus.textContent = 'Siap'
  }

  const grid = new GridCanvas(canvasEl, canvasHost, GRID_COLS, GRID_ROWS, {
    onGridMutated: () => {
      if (isRunning) stopAnimation()
      grid.clearOverlay()
      resetStats()
    },
  })

  function setBrush(type: CellType): void {
    grid.brush = type
    const activeWall = 'px-2.5 py-1.5 font-medium bg-slate-200 text-zinc-950 transition-colors cursor-pointer'
    const activeMud = 'px-2.5 py-1.5 font-medium bg-amber-600 text-zinc-950 transition-colors cursor-pointer'
    const inactive = 'px-2.5 py-1.5 font-medium bg-zinc-950 text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer'

    brushWallBtn.className = type === CellType.Wall ? activeWall : inactive
    brushMudBtn.className = type === CellType.Mud ? activeMud : inactive
  }

  syncAlgoUI()

  // Load Blood WebAssembly module
  try {
    engine = await PathfinderEngine.load('./wasm/pathfinder.wasm')
    const kb = (engine.binarySizeBytes / 1024).toFixed(1)
    wasmBadge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>Blood WASM Ready (${kb} KB)`
    runBtn.disabled = false
    mazeBtn.disabled = false
  } catch (err) {
    wasmBadge.className =
      'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-500/10 text-rose-400 border border-rose-500/25'
    wasmBadge.textContent = 'Gagal memuat Blood WASM'
    statStatus.textContent = err instanceof Error ? err.message : 'WASM error'
    return
  }

  function runSearch(): void {
    if (!engine) return
    if (isRunning) {
      stopAnimation()
      statStatus.textContent = 'Dijeda'
      return
    }

    grid.clearOverlay()
    const algoId = currentAlgo()
    const result = engine.solve(
      algoId,
      grid.cols,
      grid.rows,
      grid.start,
      grid.goal,
      grid.cells,
    )

    statTime.textContent = formatMs(result.computeMs)
    statCost.textContent = '0'

    isRunning = true
    runBtn.textContent = '■ Stop'
    statStatus.textContent = `Menjalankan ${ALGO_INFO[algoId].shortName}...`

    let vi = 0
    let pi = 0
    let phase: 'visit' | 'path' = 'visit'

    const tick = (): void => {
      const speed = Number(speedRange.value)
      const visitBatch = Math.max(1, Math.floor(speed * 1.3))

      if (phase === 'visit') {
        for (let k = 0; k < visitBatch && vi < result.visited.length; k++) {
          grid.markVisited(result.visited[vi++])
        }
        statVisited.textContent = String(vi)

        if (vi >= result.visited.length) {
          grid.clearFrontier()
          if (!result.found) {
            grid.draw()
            stopAnimation()
            statStatus.textContent = 'Jalan buntu (tidak ditemukan)'
            return
          }
          phase = 'path'
          statStatus.textContent = 'Menggambar jalur...'
        }
        grid.draw()
        rafId = requestAnimationFrame(tick)
      } else {
        const pathBatch = speed >= 8 ? 2 : 1
        for (let k = 0; k < pathBatch && pi < result.path.length; k++) {
          grid.markPathStep(result.path[pi++])
        }
        statPath.textContent = String(Math.max(0, pi - 1))
        grid.draw()

        if (pi >= result.path.length) {
          statCost.textContent = String(result.totalCost)
          stopAnimation()
          statStatus.textContent = 'Selesai'
          return
        }
        rafId = requestAnimationFrame(tick)
      }
    }

    rafId = requestAnimationFrame(tick)
  }

  algoSelect.addEventListener('change', () => {
    if (isRunning) stopAnimation()
    grid.clearOverlay()
    resetStats()
    syncAlgoUI()
  })

  brushWallBtn.addEventListener('click', () => setBrush(CellType.Wall))
  brushMudBtn.addEventListener('click', () => setBrush(CellType.Mud))
  runBtn.addEventListener('click', runSearch)

  mazeBtn.addEventListener('click', () => {
    if (!engine) return
    stopAnimation()
    const { cells, computeMs } = engine.generateMaze(grid.cols, grid.rows)
    grid.applyGeneratedMaze(cells)
    resetStats()
    statTime.textContent = formatMs(computeMs)
    statStatus.textContent = 'Labirin baru siap!'
  })

  clearPathBtn.addEventListener('click', () => {
    stopAnimation()
    grid.clearOverlay()
    resetStats()
  })

  resetBtn.addEventListener('click', () => {
    stopAnimation()
    grid.clearWalls()
    resetStats()
  })
}

void bootstrap()
