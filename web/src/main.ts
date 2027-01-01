import './style.css'
import { AlgoId, CellType, PathfinderEngine } from './wasm/bridge'
import { Board3D } from './renderer/board3d'

// Odd dimensions (35 x 19) ensure crisp symmetric walls for Recursive Backtracker mazes
const GRID_COLS = 35
const GRID_ROWS = 19

interface AlgoSpec {
  code: string
  shortName: string
  caption: string
}

const ALGO_SPECS: Record<AlgoId, AlgoSpec> = {
  [AlgoId.AStar]: {
    code: '01',
    shortName: 'A*',
    caption: '01 / MIN-HEAP + MANHATTAN HEURISTIC — OPTIMAL WEIGHTED PATH',
  },
  [AlgoId.Dijkstra]: {
    code: '02',
    shortName: 'DIJKSTRA',
    caption: '02 / BINARY MIN-HEAP — UNIFORM WEIGHTED FRONTIER (AVOIDS MUD 5X)',
  },
  [AlgoId.BFS]: {
    code: '03',
    shortName: 'BFS',
    caption: '03 / FIFO QUEUE — SHORTEST UNWEIGHTED HOPS (IGNORES MUD 5X)',
  },
  [AlgoId.DFS]: {
    code: '04',
    shortName: 'DFS',
    caption: '04 / LIFO STACK — DEEP CORRIDOR PROBE (NON-OPTIMAL PATH)',
  },
}

function mustEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id)
  if (!el) throw new Error(`Element #${id} not found`)
  return el as T
}

function pad3(n: number): string {
  return String(n).padStart(3, '0')
}

function formatMs(ms: number): string {
  return ms < 1 ? `${Math.round(ms * 1000)} µS` : `${ms.toFixed(2)} MS`
}

async function bootstrap(): Promise<void> {
  const canvasEl = mustEl<HTMLCanvasElement>('gl')
  const wasmBadge = mustEl<HTMLSpanElement>('wasmBadge')
  const algoCaption = mustEl<HTMLParagraphElement>('algoCaption')
  const viewBtn = mustEl<HTMLButtonElement>('viewBtn')
  const mazeBtn = mustEl<HTMLButtonElement>('mazeBtn')
  const runBtn = mustEl<HTMLButtonElement>('runBtn')
  const brushWallBtn = mustEl<HTMLButtonElement>('brushWallBtn')
  const brushMudBtn = mustEl<HTMLButtonElement>('brushMudBtn')
  const speedRange = mustEl<HTMLInputElement>('speedRange')
  const clearPathBtn = mustEl<HTMLButtonElement>('clearPathBtn')
  const resetBtn = mustEl<HTMLButtonElement>('resetBtn')
  const cellReadout = mustEl<HTMLDivElement>('cellReadout')

  const statVisited = mustEl<HTMLElement>('statVisited')
  const statPath = mustEl<HTMLElement>('statPath')
  const statCost = mustEl<HTMLElement>('statCost')
  const statTime = mustEl<HTMLElement>('statTime')
  const statStatus = mustEl<HTMLSpanElement>('statStatus')
  const algoTabs = Array.from(document.querySelectorAll<HTMLButtonElement>('.algo-tab'))

  let selectedAlgo: AlgoId = AlgoId.AStar
  let rafId: number | null = null
  let isRunning = false
  let engine: PathfinderEngine | null = null

  function syncAlgoUI(): void {
    const spec = ALGO_SPECS[selectedAlgo]
    algoCaption.textContent = spec.caption
    for (const tab of algoTabs) {
      tab.classList.toggle('is-active', Number(tab.dataset.algo) === selectedAlgo)
    }
    if (!isRunning) {
      runBtn.textContent = `RUN ${spec.shortName}`
      runBtn.classList.remove('is-stop')
    }
  }

  function stopAnimation(): void {
    if (rafId !== null) {
      cancelAnimationFrame(rafId)
      rafId = null
    }
    isRunning = false
    runBtn.textContent = `RUN ${ALGO_SPECS[selectedAlgo].shortName}`
    runBtn.classList.remove('is-stop')
  }

  function resetStats(): void {
    statVisited.textContent = '000'
    statPath.textContent = '000'
    statCost.textContent = '000'
    statTime.textContent = '—'
    statStatus.textContent = 'READY'
  }

  const board = new Board3D(canvasEl, GRID_COLS, GRID_ROWS, {
    onGridMutated: () => {
      if (isRunning) stopAnimation()
      board.clearOverlay()
      resetStats()
    },
    onHoverCell: (pos) => {
      if (!pos) {
        cellReadout.textContent = 'LEFT-DRAG DRAW · DRAG VOID TO ORBIT · SCROLL ZOOM'
        return
      }
      const r = String(pos.row).padStart(2, '0')
      const c = String(pos.col).padStart(2, '0')
      let tag = 'FLOOR'
      if (pos.row === board.start.row && pos.col === board.start.col) {
        tag = 'START NODE'
      } else if (pos.row === board.goal.row && pos.col === board.goal.col) {
        tag = 'GOAL NODE'
      } else {
        const cell = board.cells[board.indexOf(pos.row, pos.col)]
        if (cell === CellType.Wall) tag = 'WALL BLOCK'
        else if (cell === CellType.Mud) tag = 'MUD 5X COST'
      }
      cellReadout.textContent = `CELL [R${r} · C${c}] — ${tag}`
    },
  })

  function setBrush(type: CellType): void {
    board.brush = type
    brushWallBtn.className = type === CellType.Wall ? 'dock-btn is-active' : 'dock-btn'
    brushMudBtn.className = type === CellType.Mud ? 'dock-btn is-mud-active' : 'dock-btn'
  }

  function selectAlgorithm(algo: AlgoId): void {
    selectedAlgo = algo
    if (isRunning) stopAnimation()
    board.clearOverlay()
    resetStats()
    syncAlgoUI()
  }

  function toggleCameraView(): void {
    const next = board.cameraMode === 'iso' ? 'top' : 'iso'
    board.setCameraMode(next)
    viewBtn.textContent = next === 'top' ? 'TOP 2D' : 'ISO 3D'
    viewBtn.classList.toggle('is-on', next === 'top')
  }

  syncAlgoUI()

  // Load Blood WebAssembly engine
  try {
    engine = await PathfinderEngine.load('./wasm/pathfinder.wasm')
    const kb = (engine.binarySizeBytes / 1024).toFixed(1)
    wasmBadge.className = 'ready'
    wasmBadge.innerHTML = `<i class="dot-ok"></i>BLOOD WASM ${kb} KB`
    runBtn.disabled = false
    mazeBtn.disabled = false
  } catch (err) {
    wasmBadge.textContent = 'WASM LOAD FAILED'
    statStatus.textContent = err instanceof Error ? err.message.toUpperCase() : 'WASM ERROR'
    return
  }

  function runSearch(): void {
    if (!engine) return
    if (isRunning) {
      stopAnimation()
      statStatus.textContent = 'PAUSED'
      return
    }

    board.clearOverlay()
    const algo = selectedAlgo
    const result = engine.solve(
      algo,
      board.cols,
      board.rows,
      board.start,
      board.goal,
      board.cells,
    )

    statTime.textContent = formatMs(result.computeMs)
    statCost.textContent = '000'

    isRunning = true
    runBtn.textContent = 'STOP'
    runBtn.classList.add('is-stop')
    statStatus.textContent = `SCANNING ${ALGO_SPECS[algo].shortName}`

    let vi = 0
    let pi = 0
    let phase: 'visit' | 'path' = 'visit'

    const tick = (): void => {
      const speed = Number(speedRange.value)
      const visitBatch = Math.max(1, Math.floor(speed * 1.4))

      if (phase === 'visit') {
        for (let k = 0; k < visitBatch && vi < result.visited.length; k++) {
          board.markVisited(result.visited[vi++])
        }
        statVisited.textContent = pad3(vi)

        if (vi >= result.visited.length) {
          board.clearFrontier()
          if (!result.found) {
            stopAnimation()
            statStatus.textContent = 'NO PATH'
            return
          }
          phase = 'path'
          statStatus.textContent = 'TRACING ROUTE'
        }
        rafId = requestAnimationFrame(tick)
      } else {
        const pathBatch = speed >= 8 ? 2 : 1
        for (let k = 0; k < pathBatch && pi < result.path.length; k++) {
          board.markPathStep(result.path[pi++])
        }
        statPath.textContent = pad3(Math.max(0, pi - 1))

        if (pi >= result.path.length) {
          statCost.textContent = pad3(result.totalCost)
          stopAnimation()
          statStatus.textContent = 'COMPLETE'
          return
        }
        rafId = requestAnimationFrame(tick)
      }
    }

    rafId = requestAnimationFrame(tick)
  }

  function triggerMaze(): void {
    if (!engine) return
    stopAnimation()
    const { cells, computeMs } = engine.generateMaze(board.cols, board.rows)
    board.applyGeneratedMaze(cells)
    resetStats()
    statTime.textContent = formatMs(computeMs)
    statStatus.textContent = 'MAZE GENERATED'
  }

  for (const tab of algoTabs) {
    tab.addEventListener('click', () => {
      selectAlgorithm(Number(tab.dataset.algo) as AlgoId)
    })
  }

  viewBtn.addEventListener('click', toggleCameraView)
  brushWallBtn.addEventListener('click', () => setBrush(CellType.Wall))
  brushMudBtn.addEventListener('click', () => setBrush(CellType.Mud))
  runBtn.addEventListener('click', runSearch)
  mazeBtn.addEventListener('click', triggerMaze)

  clearPathBtn.addEventListener('click', () => {
    stopAnimation()
    board.clearOverlay()
    resetStats()
  })

  resetBtn.addEventListener('click', () => {
    stopAnimation()
    board.clearWalls()
    resetStats()
  })

  // Keyboard shortcuts for fast exploration
  window.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement) return
    if (e.code === 'Space') {
      e.preventDefault()
      runSearch()
    } else if (e.key === 'm' || e.key === 'M') {
      triggerMaze()
    } else if (e.key === 'v' || e.key === 'V') {
      toggleCameraView()
    } else if (e.key === 'c' || e.key === 'C') {
      stopAnimation()
      board.clearOverlay()
      resetStats()
    } else if (e.key === '1') {
      selectAlgorithm(AlgoId.AStar)
    } else if (e.key === '2') {
      selectAlgorithm(AlgoId.Dijkstra)
    } else if (e.key === '3') {
      selectAlgorithm(AlgoId.BFS)
    } else if (e.key === '4') {
      selectAlgorithm(AlgoId.DFS)
    }
  })
}

void bootstrap()
