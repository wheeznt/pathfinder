import './style.css'
import { AlgoId, PathfinderEngine } from './wasm/bridge'
import { GridCanvas } from './renderer/gridCanvas'

const GRID_COLS = 35
const GRID_ROWS = 19

function mustEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id)
  if (!el) throw new Error(`Element #${id} tidak ditemukan`)
  return el as T
}

async function bootstrap(): Promise<void> {
  const wasmBadge = mustEl<HTMLSpanElement>('wasmBadge')
  const algoSelect = mustEl<HTMLSelectElement>('algoSelect')
  const speedRange = mustEl<HTMLInputElement>('speedRange')
  const runBtn = mustEl<HTMLButtonElement>('runBtn')
  const clearPathBtn = mustEl<HTMLButtonElement>('clearPathBtn')
  const resetBtn = mustEl<HTMLButtonElement>('resetBtn')

  const statVisited = mustEl<HTMLSpanElement>('statVisited')
  const statPath = mustEl<HTMLSpanElement>('statPath')
  const statTime = mustEl<HTMLSpanElement>('statTime')
  const statStatus = mustEl<HTMLDivElement>('statStatus')

  const canvasEl = mustEl<HTMLCanvasElement>('gridCanvas')
  const canvasHost = mustEl<HTMLDivElement>('canvasHost')

  let rafId: number | null = null
  let isRunning = false
  let engine: PathfinderEngine | null = null

  function stopAnimation(): void {
    if (rafId !== null) {
      cancelAnimationFrame(rafId)
      rafId = null
    }
    isRunning = false
    runBtn.textContent = '▶ Jalankan BFS'
  }

  function resetStats(): void {
    statVisited.textContent = '0'
    statPath.textContent = '0'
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

  // Load Blood WebAssembly module
  try {
    engine = await PathfinderEngine.load('./wasm/pathfinder.wasm')
    const kb = (engine.binarySizeBytes / 1024).toFixed(1)
    wasmBadge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>Blood WASM Ready (${kb} KB)`
    runBtn.disabled = false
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
    const algoId = Number(algoSelect.value) as AlgoId
    const result = engine.solve(
      algoId,
      grid.cols,
      grid.rows,
      grid.start,
      grid.goal,
      grid.cells,
    )

    // Tampilkan waktu eksekusi murni Blood WASM
    statTime.textContent =
      result.computeMs < 1
        ? `${Math.round(result.computeMs * 1000)} µs`
        : `${result.computeMs.toFixed(2)} ms`

    isRunning = true
    runBtn.textContent = '■ Stop'
    statStatus.textContent = 'Mencari jalur...'

    let vi = 0
    let pi = 0
    let phase: 'visit' | 'path' = 'visit'

    const tick = (): void => {
      const speed = Number(speedRange.value) // 1..10
      const visitBatch = Math.max(1, Math.floor(speed * 1.2))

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
          statStatus.textContent = 'Menggambar jalur terpendek...'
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
          stopAnimation()
          statStatus.textContent = 'Selesai'
          return
        }
        rafId = requestAnimationFrame(tick)
      }
    }

    rafId = requestAnimationFrame(tick)
  }

  runBtn.addEventListener('click', runSearch)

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
