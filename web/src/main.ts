import './style.css'
import { ALL_ALGO_ORDER, AlgoId, CellType, PathfinderEngine, PresetId, type Pos } from './wasm/bridge'
import { Board3D } from './renderer/board3d'

// Odd dimensions (35 x 19) ensure crisp symmetric walls for Recursive Backtracker mazes
const GRID_COLS = 35
const GRID_ROWS = 19

interface AlgoSpec {
  code: string
  shortName: string
  fullName: string
  tag: string
  caption: string
}

const ALGO_SPECS: Record<AlgoId, AlgoSpec> = {
  [AlgoId.AStar]: {
    code: '01',
    shortName: 'A*',
    fullName: 'A* (A-STAR)',
    tag: 'WEIGHTED OPTIMAL · MIN-HEAP + H',
    caption: '01 / MIN-HEAP + MANHATTAN (F = G + H) — OPTIMAL WEIGHTED PATH',
  },
  [AlgoId.WeightedAStar]: {
    code: '02',
    shortName: 'W-A*',
    fullName: 'WEIGHTED A*',
    tag: 'FAST · F = G + 2.5H',
    caption: '02 / INFLATED HEURISTIC (F = G + 2.5H) — LASER-FOCUSED FAST SEARCH',
  },
  [AlgoId.BiAStar]: {
    code: '03',
    shortName: 'BI-A*',
    fullName: 'BIDIRECTIONAL A*',
    tag: 'WEIGHTED OPTIMAL · DUAL HEAPS',
    caption: '03 / DUAL GUIDED MIN-HEAPS — CONVERGING OPTIMAL WEIGHTED SEARCH',
  },
  [AlgoId.Dijkstra]: {
    code: '04',
    shortName: 'DIJKSTRA',
    fullName: 'DIJKSTRA',
    tag: 'WEIGHTED OPTIMAL · UNIFORM',
    caption: '04 / BINARY MIN-HEAP (F = G) — UNIFORM WEIGHTED FRONTIER (AVOIDS MUD 5X)',
  },
  [AlgoId.SPFA]: {
    code: '05',
    shortName: 'SPFA',
    fullName: 'SPFA (BELLMAN-FORD)',
    tag: 'WEIGHTED OPTIMAL · RELAXATION',
    caption: '05 / QUEUE-ACCELERATED BELLMAN-FORD — OPTIMAL EDGE RELAXATION WAVE',
  },
  [AlgoId.BiBFS]: {
    code: '06',
    shortName: 'BI-BFS',
    fullName: 'BIDIRECTIONAL BFS',
    tag: 'UNWEIGHTED OPTIMAL · DUAL QUEUE',
    caption: '06 / DUAL LAYER-BY-LAYER QUEUES — SHORTEST HOPS, HALF THE SCAN',
  },
  [AlgoId.BFS]: {
    code: '07',
    shortName: 'BFS',
    fullName: 'BREADTH-FIRST (BFS)',
    tag: 'UNWEIGHTED OPTIMAL · FIFO QUEUE',
    caption: '07 / FIFO QUEUE — SHORTEST UNWEIGHTED HOPS (IGNORES MUD 5X)',
  },
  [AlgoId.Greedy]: {
    code: '08',
    shortName: 'GREEDY',
    fullName: 'GREEDY BEST-FIRST',
    tag: 'FAST · HEURISTIC ONLY',
    caption: '08 / HEURISTIC-ONLY MIN-HEAP (F = H) — FAST PROBE, NON-OPTIMAL',
  },
  [AlgoId.Beam]: {
    code: '09',
    shortName: 'BEAM',
    fullName: 'BEAM SEARCH (K=12)',
    tag: 'MEMORY-CAPPED · TOP 12 WAVE',
    caption: '09 / BOUNDED FRONTIER (K = 12) — NARROW SPOTLIGHT SEARCH, CAN DEAD-END',
  },
  [AlgoId.DFS]: {
    code: '10',
    shortName: 'DFS',
    fullName: 'DEPTH-FIRST (DFS)',
    tag: 'UNINFORMED · LIFO STACK',
    caption: '10 / LIFO STACK — DEEP CORRIDOR EXPLORATION (NON-OPTIMAL PATH)',
  },
}

const PRESET_META: Record<PresetId, { label: string; start: Pos; goal: Pos }> = {
  [PresetId.Swamp]: {
    label: 'WEIGHTED SWAMP',
    start: { row: 9, col: 1 },
    goal: { row: 9, col: GRID_COLS - 2 },
  },
  [PresetId.Spiral]: {
    label: 'ARCHITECTURAL SPIRAL',
    start: { row: 9, col: 1 },
    goal: { row: 9, col: Math.floor(GRID_COLS / 2) },
  },
  [PresetId.Rooms]: {
    label: 'CHOKEPOINT ROOMS',
    start: { row: 2, col: 2 },
    goal: { row: GRID_ROWS - 3, col: GRID_COLS - 3 },
  },
}

function mustEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id)
  if (!el) throw new Error(`Element #${id} not found`)
  return el as T
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function pad3(n: number): string {
  return String(n).padStart(3, '0')
}

function formatMs(ms: number): string {
  return ms < 1 ? `${Math.round(ms * 1000)} µS` : `${ms.toFixed(2)} MS`
}

async function bootstrap(): Promise<void> {
  const canvasEl = mustEl<HTMLCanvasElement>('gl')

  // Landing elements
  const landingEl = mustEl<HTMLDivElement>('landing')
  const studioHudEl = mustEl<HTMLDivElement>('studioHud')
  const landWasmBadge = mustEl<HTMLSpanElement>('landWasmBadge')
  const landMetricSize = mustEl<HTMLDivElement>('landMetricSize')
  const landLaunchTopBtn = mustEl<HTMLButtonElement>('landLaunchTopBtn')
  const landLaunchBtn = mustEl<HTMLButtonElement>('landLaunchBtn')
  const landLaunchBottomBtn = mustEl<HTMLButtonElement>('landLaunchBottomBtn')
  const landChaseBtn = mustEl<HTMLButtonElement>('landChaseBtn')
  const landChaseBottomBtn = mustEl<HTMLButtonElement>('landChaseBottomBtn')
  const backHomeBtn = mustEl<HTMLButtonElement>('backHomeBtn')
  const tryAlgoBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-try-algo]'))

  // Studio HUD elements
  const heroTitle = mustEl<HTMLHeadingElement>('heroTitle')
  const wasmBadge = mustEl<HTMLSpanElement>('wasmBadge')
  const algoPicker = mustEl<HTMLDivElement>('algoPicker')
  const algoPrevBtn = mustEl<HTMLButtonElement>('algoPrevBtn')
  const algoNextBtn = mustEl<HTMLButtonElement>('algoNextBtn')
  const algoMenuBtn = mustEl<HTMLButtonElement>('algoMenuBtn')
  const algoMenuLabel = mustEl<HTMLSpanElement>('algoMenuLabel')
  const algoMenu = mustEl<HTMLDivElement>('algoMenu')
  const algoCaption = mustEl<HTMLParagraphElement>('algoCaption')
  const compareBtn = mustEl<HTMLButtonElement>('compareBtn')
  const chaseBtn = mustEl<HTMLButtonElement>('chaseBtn')
  const viewBtn = mustEl<HTMLButtonElement>('viewBtn')
  const runBtn = mustEl<HTMLButtonElement>('runBtn')
  const guideBtn = mustEl<HTMLButtonElement>('guideBtn')

  // Guide modals
  const guideBackdrop = mustEl<HTMLDivElement>('guideBackdrop')
  const guideSkipBtn = mustEl<HTMLButtonElement>('guideSkipBtn')
  const guidePrevBtn = mustEl<HTMLButtonElement>('guidePrevBtn')
  const guideNextBtn = mustEl<HTMLButtonElement>('guideNextBtn')
  const guideCounter = mustEl<HTMLSpanElement>('guideCounter')
  const guideDontShow = mustEl<HTMLInputElement>('guideDontShow')
  const guideTabs = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-guide-step]'))
  const guidePanes = Array.from(document.querySelectorAll<HTMLElement>('[data-step-pane]'))

  const chaseGuideBackdrop = mustEl<HTMLDivElement>('chaseGuideBackdrop')
  const chaseGuideSkipBtn = mustEl<HTMLButtonElement>('chaseGuideSkipBtn')
  const chaseGuideCancelBtn = mustEl<HTMLButtonElement>('chaseGuideCancelBtn')
  const chaseGuideStartBtn = mustEl<HTMLButtonElement>('chaseGuideStartBtn')
  const chaseGuideDontShow = mustEl<HTMLInputElement>('chaseGuideDontShow')

  const comparePanel = mustEl<HTMLElement>('comparePanel')
  const compareBody = mustEl<HTMLTableSectionElement>('compareBody')
  const compareCloseBtn = mustEl<HTMLButtonElement>('compareCloseBtn')

  const toolDock = mustEl<HTMLElement>('toolDock')
  const chaseDock = mustEl<HTMLElement>('chaseDock')
  const chaseScoreEl = mustEl<HTMLElement>('chaseScore')
  const chaseBestEl = mustEl<HTMLElement>('chaseBest')
  const chaseStopBtn = mustEl<HTMLButtonElement>('chaseStopBtn')

  const chaseOverlay = mustEl<HTMLElement>('chaseOverlay')
  const finalScoreEl = mustEl<HTMLElement>('finalScore')
  const finalBestEl = mustEl<HTMLElement>('finalBest')
  const chaseRestartBtn = mustEl<HTMLButtonElement>('chaseRestartBtn')
  const chaseExitBtn = mustEl<HTMLButtonElement>('chaseExitBtn')

  const brushWallBtn = mustEl<HTMLButtonElement>('brushWallBtn')
  const brushMudBtn = mustEl<HTMLButtonElement>('brushMudBtn')
  const mazeBtn = mustEl<HTMLButtonElement>('mazeBtn')
  const speedRange = mustEl<HTMLInputElement>('speedRange')
  const clearPathBtn = mustEl<HTMLButtonElement>('clearPathBtn')
  const resetBtn = mustEl<HTMLButtonElement>('resetBtn')
  const cellReadout = mustEl<HTMLDivElement>('cellReadout')

  const statVisited = mustEl<HTMLElement>('statVisited')
  const statPath = mustEl<HTMLElement>('statPath')
  const statCost = mustEl<HTMLElement>('statCost')
  const statTime = mustEl<HTMLElement>('statTime')
  const statStatus = mustEl<HTMLSpanElement>('statStatus')

  const presetBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('.preset-btn'))

  let appMode: 'landing' | 'studio' = 'landing'
  let selectedAlgo: AlgoId = AlgoId.AStar
  let guideStep = 0
  const GUIDE_HIDE_KEY = 'pathfinder_studio_guide_hide'
  const CHASE_GUIDE_HIDE_KEY = 'pathfinder_chase_guide_hide'
  let chaseStarted = false
  let rafId: number | null = null
  let ambientTimer: number | null = null
  let ambientCycle = 0
  let isRunning = false
  let engine: PathfinderEngine | null = null

  // Chase Mode state
  let chaseActive = false
  let chaseCaught = false
  let chaseTimer: number | null = null
  let chaseScore = 0
  let chaseBest = Number(localStorage.getItem('pathfinder_chase_best') || '0')
  let chaseTarget: Pos | null = null
  let hunterMudDelay = 0
  let playerMoveCooldownUntil = 0

  function closeAlgoMenu(): void {
    algoMenu.hidden = true
    algoMenuBtn.setAttribute('aria-expanded', 'false')
  }

  function buildAlgoMenu(): void {
    algoMenu.innerHTML = ''
    for (const id of ALL_ALGO_ORDER) {
      const spec = ALGO_SPECS[id]
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'algo-opt'
      btn.dataset.algoId = String(id)
      btn.innerHTML = `
        <span class="algo-opt-top"><b>${spec.code}</b> ${spec.fullName}</span>
        <span class="algo-opt-tag">${spec.tag}</span>
      `
      btn.addEventListener('click', () => {
        selectAlgorithm(id)
        closeAlgoMenu()
      })
      algoMenu.appendChild(btn)
    }
  }

  function syncAlgoUI(): void {
    const spec = ALGO_SPECS[selectedAlgo]
    algoMenuLabel.innerHTML = `<b>${spec.code}</b> ${spec.fullName}`
    if (!chaseActive) {
      algoCaption.textContent = spec.caption
    }
    const items = algoMenu.querySelectorAll<HTMLButtonElement>('.algo-opt')
    for (const item of items) {
      item.classList.toggle('is-active', Number(item.dataset.algoId) === selectedAlgo)
    }
    if (!isRunning) {
      runBtn.textContent = `RUN ${spec.shortName}`
      runBtn.classList.remove('is-stop')
    }
  }

  function cycleAlgorithm(delta: number): void {
    const idx = ALL_ALGO_ORDER.indexOf(selectedAlgo)
    const nextIdx = (idx + delta + ALL_ALGO_ORDER.length) % ALL_ALGO_ORDER.length
    selectAlgorithm(ALL_ALGO_ORDER[nextIdx])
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

  function stopAmbientShowcase(): void {
    if (ambientTimer !== null) {
      clearTimeout(ambientTimer)
      ambientTimer = null
    }
    stopAnimation()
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
      if (!comparePanel.hidden) refreshCompareTable()
    },
    onHoverCell: (pos) => {
      if (appMode !== 'studio' || chaseActive) return
      if (!pos) {
        cellReadout.textContent = 'LEFT-DRAG DRAW · DRAG VOID TO ORBIT · SCROLL ZOOM'
        return
      }
      const r = pad2(pos.row)
      const c = pad2(pos.col)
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

  board.setAmbientMode(true)

  function syncScrollParallax(): void {
    if (appMode !== 'landing') return
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
    board.setScrollProgress(window.scrollY / maxScroll)
  }

  window.addEventListener('scroll', syncScrollParallax, { passive: true })

  // Live ambient 3D showcase alternating maps & algorithms behind the landing page
  const AMBIENT_ALGOS: readonly AlgoId[] = [AlgoId.BiAStar, AlgoId.AStar, AlgoId.BiBFS, AlgoId.Dijkstra]

  function runAmbientShowcaseCycle(): void {
    if (appMode !== 'landing' || !engine) return
    stopAnimation()

    const pick = ambientCycle % 3
    const demoAlgo = AMBIENT_ALGOS[ambientCycle % AMBIENT_ALGOS.length]
    ambientCycle += 1

    if (pick === 0) {
      const { cells } = engine.generateMaze(board.cols, board.rows)
      board.applyMapCells(cells, { row: 1, col: 1 }, { row: board.rows - 2, col: board.cols - 2 })
    } else if (pick === 1) {
      const { cells } = engine.generatePreset(PresetId.Swamp, board.cols, board.rows)
      board.applyMapCells(cells, PRESET_META[PresetId.Swamp].start, PRESET_META[PresetId.Swamp].goal)
    } else {
      const { cells } = engine.generatePreset(PresetId.Rooms, board.cols, board.rows)
      board.applyMapCells(cells, PRESET_META[PresetId.Rooms].start, PRESET_META[PresetId.Rooms].goal)
    }

    const res = engine.solve(
      demoAlgo,
      board.cols,
      board.rows,
      board.start,
      board.goal,
      board.cells,
    )

    let vi = 0
    let pi = 0
    let phase: 'visit' | 'path' = 'visit'

    const tick = (): void => {
      if (appMode !== 'landing') return
      if (phase === 'visit') {
        for (let k = 0; k < 4 && vi < res.visited.length; k++) {
          board.markVisited(res.visited[vi++])
        }
        if (vi >= res.visited.length) {
          board.clearFrontier()
          if (!res.found) {
            ambientTimer = window.setTimeout(runAmbientShowcaseCycle, 2200)
            return
          }
          phase = 'path'
        }
        rafId = requestAnimationFrame(tick)
      } else {
        for (let k = 0; k < 2 && pi < res.path.length; k++) {
          board.markPathStep(res.path[pi++])
        }
        if (pi >= res.path.length) {
          ambientTimer = window.setTimeout(runAmbientShowcaseCycle, 3200)
          return
        }
        rafId = requestAnimationFrame(tick)
      }
    }

    ambientTimer = window.setTimeout(() => {
      if (appMode === 'landing') {
        rafId = requestAnimationFrame(tick)
      }
    }, 600)
  }

  function renderGuideStep(): void {
    const totalSteps = guidePanes.length
    for (let i = 0; i < totalSteps; i++) {
      guidePanes[i].hidden = i !== guideStep
      guideTabs[i].classList.toggle('is-active', i === guideStep)
    }
    guideCounter.textContent = `${pad2(guideStep + 1)} / ${pad2(totalSteps)}`
    guidePrevBtn.disabled = guideStep === 0
    guideNextBtn.textContent = guideStep === totalSteps - 1 ? 'START STUDIO →' : 'NEXT →'
  }

  function openGuide(step = 0): void {
    closeAlgoMenu()
    guideStep = Math.max(0, Math.min(guidePanes.length - 1, step))
    guideDontShow.checked = localStorage.getItem(GUIDE_HIDE_KEY) === '1'
    renderGuideStep()
    guideBackdrop.hidden = false
    guideBtn.classList.add('is-on')
  }

  function closeGuide(): void {
    guideBackdrop.hidden = true
    guideBtn.classList.remove('is-on')
    if (guideDontShow.checked) {
      localStorage.setItem(GUIDE_HIDE_KEY, '1')
    } else {
      localStorage.removeItem(GUIDE_HIDE_KEY)
    }
  }

  function enterStudio(options?: { algo?: AlgoId; autoRun?: boolean; startChase?: boolean }): void {
    stopAmbientShowcase()
    closeAlgoMenu()
    appMode = 'studio'
    document.body.classList.remove('mode-landing')
    document.body.classList.add('mode-studio')
    landingEl.hidden = true
    studioHudEl.hidden = false
    window.scrollTo(0, 0)

    board.setAmbientMode(false)
    board.clearOverlay()
    resetStats()

    if (options?.algo !== undefined) {
      selectedAlgo = options.algo
      syncAlgoUI()
    }

    if (options?.startChase) {
      guideBackdrop.hidden = true
      guideBtn.classList.remove('is-on')
      startChaseSession()
    } else if (options?.autoRun) {
      guideBackdrop.hidden = true
      guideBtn.classList.remove('is-on')
      runSearch()
    } else if (localStorage.getItem(GUIDE_HIDE_KEY) !== '1') {
      openGuide(0)
    }
  }

  function enterLanding(): void {
    if (chaseActive) exitChaseMode()
    stopAnimation()
    closeCompare()
    closeAlgoMenu()
    guideBackdrop.hidden = true
    chaseGuideBackdrop.hidden = true
    guideBtn.classList.remove('is-on')

    appMode = 'landing'
    document.body.classList.remove('mode-studio')
    document.body.classList.add('mode-landing')
    studioHudEl.hidden = true
    landingEl.hidden = false
    window.scrollTo(0, 0)

    board.setAmbientMode(true)
    board.setScrollProgress(0)
    runAmbientShowcaseCycle()
  }

  function setBrush(type: CellType): void {
    board.brush = type
    brushWallBtn.className = type === CellType.Wall ? 'dock-btn is-active' : 'dock-btn'
    brushMudBtn.className = type === CellType.Mud ? 'dock-btn is-mud-active' : 'dock-btn'
  }

  function selectAlgorithm(algo: AlgoId): void {
    if (chaseActive) return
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

  // ---- Benchmark Compare Overlay ----
  function closeCompare(): void {
    comparePanel.hidden = true
    compareBtn.classList.remove('is-on')
  }

  function refreshCompareTable(): void {
    if (!engine) return
    const rows = engine.benchmarkAll(
      board.cols,
      board.rows,
      board.start,
      board.goal,
      board.cells,
    )

    const maxVisited = Math.max(1, ...rows.map((r) => r.visitedCount))
    const foundRows = rows.filter((r) => r.found)
    const minCost = foundRows.length > 0 ? Math.min(...foundRows.map((r) => r.totalCost)) : -1
    const minVisited = foundRows.length > 0 ? Math.min(...foundRows.map((r) => r.visitedCount)) : -1

    compareBody.innerHTML = ''
    for (const row of rows) {
      const spec = ALGO_SPECS[row.algoId]
      const tr = document.createElement('tr')
      if (row.algoId === selectedAlgo) tr.classList.add('is-selected')

      const pct = Math.max(4, Math.round((row.visitedCount / maxVisited) * 100))
      const isBestVisit = row.found && row.visitedCount === minVisited
      const isBestCost = row.found && row.totalCost === minCost

      tr.innerHTML = `
        <td><span class="muted">${spec.code}</span> ${spec.shortName}</td>
        <td>
          <span class="bench-bar-wrap">
            <span class="bench-bar"><i class="${isBestVisit ? 'is-best' : ''}" style="width:${pct}%"></i></span>
            <span>${pad3(row.visitedCount)}</span>
          </span>
        </td>
        <td>${row.found ? pad3(row.steps) : '—'}</td>
        <td class="${isBestCost ? 'amber' : ''}">${row.found ? pad3(row.totalCost) : 'NO PATH'}</td>
        <td class="muted">${formatMs(row.computeMs)}</td>
      `
      tr.addEventListener('click', () => {
        selectAlgorithm(row.algoId)
        closeCompare()
        runSearch()
      })
      compareBody.appendChild(tr)
    }
  }

  function toggleCompare(): void {
    if (!engine || chaseActive) return
    closeAlgoMenu()
    if (!comparePanel.hidden) {
      closeCompare()
      return
    }
    refreshCompareTable()
    comparePanel.hidden = false
    compareBtn.classList.add('is-on')
  }

  // ---- Chase Mini-Game Mode ----
  function spawnChaseTarget(): void {
    const candidates: Pos[] = []
    for (let r = 0; r < board.rows; r++) {
      for (let c = 0; c < board.cols; c++) {
        if (!board.isWalkable(r, c)) continue
        const dPlayer = Math.abs(r - board.start.row) + Math.abs(c - board.start.col)
        const dHunter = Math.abs(r - board.goal.row) + Math.abs(c - board.goal.col)
        if (dPlayer >= 6 && dHunter >= 4) {
          candidates.push({ row: r, col: c })
        }
      }
    }
    const pool = candidates.length > 0 ? candidates : [{ row: 1, col: 1 }]
    chaseTarget = pool[Math.floor(Math.random() * pool.length)]
    board.setTarget(chaseTarget)
  }

  function updateHunterPathDisplay(): Uint32Array {
    if (!engine) return new Uint32Array(0)
    const res = engine.solve(
      AlgoId.AStar,
      board.cols,
      board.rows,
      board.goal,
      board.start,
      board.cells,
    )
    statVisited.textContent = pad3(res.visited.length)
    statPath.textContent = pad3(Math.max(0, res.path.length - 1))
    statCost.textContent = pad3(res.totalCost)
    statTime.textContent = formatMs(res.computeMs)
    if (res.found) {
      board.setInstantPath(res.path, true)
    } else {
      board.clearOverlay()
    }
    return res.path
  }

  function handleCaught(): void {
    chaseCaught = true
    if (chaseTimer !== null) {
      clearInterval(chaseTimer)
      chaseTimer = null
    }
    if (chaseScore > chaseBest) {
      chaseBest = chaseScore
      localStorage.setItem('pathfinder_chase_best', String(chaseBest))
    }
    chaseBestEl.textContent = pad2(chaseBest)
    finalScoreEl.textContent = pad2(chaseScore)
    finalBestEl.textContent = pad2(chaseBest)
    statStatus.textContent = 'INTERCEPTED'
    chaseOverlay.hidden = false
  }

  function stepHunterAI(): void {
    if (!chaseActive || chaseCaught || !engine) return
    if (hunterMudDelay > 0) {
      hunterMudDelay -= 1
      updateHunterPathDisplay()
      return
    }

    const path = updateHunterPathDisplay()
    if (path.length >= 2) {
      const nextIdx = path[1]
      const nr = Math.floor(nextIdx / board.cols)
      const nc = nextIdx % board.cols
      board.goal = { row: nr, col: nc }

      if (board.cells[nextIdx] === CellType.Mud) {
        hunterMudDelay = 1
      }

      if (board.goal.row === board.start.row && board.goal.col === board.start.col) {
        handleCaught()
        return
      }
      updateHunterPathDisplay()
    }
  }

  function openChaseGuide(): void {
    if (chaseTimer !== null) {
      clearInterval(chaseTimer)
      chaseTimer = null
    }
    chaseGuideDontShow.checked = localStorage.getItem(CHASE_GUIDE_HIDE_KEY) === '1'
    chaseGuideStartBtn.textContent = chaseStarted ? 'RESUME CHASE →' : 'START CHASE →'
    chaseGuideCancelBtn.textContent = chaseStarted ? 'CLOSE' : 'EXIT'
    chaseGuideSkipBtn.textContent = chaseStarted ? 'RESUME [ESC]' : 'EXIT [ESC]'
    chaseGuideBackdrop.hidden = false
    guideBtn.classList.add('is-on')
    statStatus.textContent = 'BRIEFING'
  }

  function persistChaseGuideOptOut(): void {
    if (chaseGuideDontShow.checked) {
      localStorage.setItem(CHASE_GUIDE_HIDE_KEY, '1')
    } else {
      localStorage.removeItem(CHASE_GUIDE_HIDE_KEY)
    }
  }

  function beginChaseLoop(): void {
    persistChaseGuideOptOut()
    chaseGuideBackdrop.hidden = true
    guideBtn.classList.remove('is-on')
    chaseStarted = true
    if (!chaseCaught && chaseTimer === null) {
      statStatus.textContent = 'HUNTING'
      chaseTimer = window.setInterval(stepHunterAI, 430)
    }
  }

  function startChaseSession(skipBriefing = false): void {
    if (!engine) return
    stopAnimation()
    closeCompare()
    closeAlgoMenu()

    if (chaseTimer !== null) {
      clearInterval(chaseTimer)
      chaseTimer = null
    }

    chaseActive = true
    chaseCaught = false
    chaseStarted = false
    chaseScore = 0
    hunterMudDelay = 0
    playerMoveCooldownUntil = 0

    if (
      Math.abs(board.start.row - board.goal.row) + Math.abs(board.start.col - board.goal.col) < 8 ||
      !board.isWalkable(board.start.row, board.start.col) ||
      !board.isWalkable(board.goal.row, board.goal.col)
    ) {
      const { cells } = engine.generatePreset(PresetId.Rooms, board.cols, board.rows)
      board.applyMapCells(cells, PRESET_META[PresetId.Rooms].start, PRESET_META[PresetId.Rooms].goal)
    }

    board.editingLocked = true
    board.clearOverlay()
    spawnChaseTarget()
    updateHunterPathDisplay()

    heroTitle.textContent = 'chase'
    algoCaption.textContent = 'LIVE A* PURSUIT — DODGE THE RED HUNTER, COLLECT AMBER NODES'
    algoPicker.hidden = true
    toolDock.hidden = true
    chaseDock.hidden = false
    chaseOverlay.hidden = true
    runBtn.disabled = true
    compareBtn.disabled = true
    chaseBtn.textContent = 'EXIT PLAY'
    chaseBtn.classList.add('is-chase')

    chaseScoreEl.textContent = pad2(chaseScore)
    chaseBestEl.textContent = pad2(chaseBest)
    cellReadout.textContent = 'WASD / ARROWS MOVE · DRAG TO ORBIT · MUD SLOWS BOTH SIDES'

    if (skipBriefing || localStorage.getItem(CHASE_GUIDE_HIDE_KEY) === '1') {
      beginChaseLoop()
    } else {
      openChaseGuide()
    }
  }

  function exitChaseMode(): void {
    if (!chaseActive) return
    if (chaseTimer !== null) {
      clearInterval(chaseTimer)
      chaseTimer = null
    }
    chaseActive = false
    chaseCaught = false
    chaseStarted = false
    chaseTarget = null

    chaseGuideBackdrop.hidden = true
    guideBtn.classList.remove('is-on')
    board.editingLocked = false
    board.setTarget(null)
    board.clearOverlay()

    heroTitle.textContent = 'pathfinder'
    algoPicker.hidden = false
    toolDock.hidden = false
    chaseDock.hidden = true
    chaseOverlay.hidden = true
    runBtn.disabled = false
    compareBtn.disabled = false
    chaseBtn.textContent = 'PLAY'
    chaseBtn.classList.remove('is-chase')

    resetStats()
    syncAlgoUI()
    cellReadout.textContent = 'LEFT-DRAG DRAW · DRAG VOID TO ORBIT · SCROLL ZOOM'
  }

  function movePlayer(dr: number, dc: number): void {
    if (!chaseActive || chaseCaught || !chaseGuideBackdrop.hidden) return
    const now = performance.now()
    if (now < playerMoveCooldownUntil) return

    const nr = board.start.row + dr
    const nc = board.start.col + dc
    if (!board.isWalkable(nr, nc)) return

    board.start = { row: nr, col: nc }
    const cellIdx = board.indexOf(nr, nc)
    playerMoveCooldownUntil = now + (board.cells[cellIdx] === CellType.Mud ? 260 : 75)

    if (board.start.row === board.goal.row && board.start.col === board.goal.col) {
      handleCaught()
      return
    }

    if (chaseTarget && nr === chaseTarget.row && nc === chaseTarget.col) {
      chaseScore += 1
      if (chaseScore > chaseBest) {
        chaseBest = chaseScore
        localStorage.setItem('pathfinder_chase_best', String(chaseBest))
      }
      chaseScoreEl.textContent = pad2(chaseScore)
      chaseBestEl.textContent = pad2(chaseBest)
      board.pulseCell(board.start, 0.65)
      spawnChaseTarget()
    }

    updateHunterPathDisplay()
  }

  function runSearch(): void {
    if (!engine || chaseActive || appMode !== 'studio') return
    closeAlgoMenu()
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
    if (!engine || chaseActive) return
    stopAnimation()
    const { cells, computeMs } = engine.generateMaze(board.cols, board.rows)
    board.applyMapCells(cells, { row: 1, col: 1 }, { row: board.rows - 2, col: board.cols - 2 })
    resetStats()
    statTime.textContent = formatMs(computeMs)
    statStatus.textContent = 'MAZE GENERATED'
    if (!comparePanel.hidden) refreshCompareTable()
  }

  function loadPreset(presetId: PresetId): void {
    if (!engine || chaseActive) return
    stopAnimation()
    const meta = PRESET_META[presetId]
    const { cells, computeMs } = engine.generatePreset(presetId, board.cols, board.rows)
    board.applyMapCells(cells, meta.start, meta.goal)
    resetStats()
    statTime.textContent = formatMs(computeMs)
    statStatus.textContent = meta.label
    if (!comparePanel.hidden) refreshCompareTable()
  }

  buildAlgoMenu()
  syncAlgoUI()

  // Load Blood WebAssembly engine
  try {
    engine = await PathfinderEngine.load('./wasm/pathfinder.wasm')
    const kb = (engine.binarySizeBytes / 1024).toFixed(1)
    const badgeHtml = `<i class="dot-ok"></i>BLOOD WASM ${kb} KB`
    wasmBadge.className = 'ready'
    wasmBadge.innerHTML = badgeHtml
    landWasmBadge.className = 'ready'
    landWasmBadge.innerHTML = badgeHtml
    landMetricSize.textContent = `${kb} KB`

    runBtn.disabled = false
    compareBtn.disabled = false
    chaseBtn.disabled = false
    mazeBtn.disabled = false

    if (window.location.hash === '#studio') {
      enterStudio()
    } else if (window.location.hash === '#chase') {
      enterStudio({ startChase: true })
    } else {
      runAmbientShowcaseCycle()
    }
  } catch (err) {
    wasmBadge.textContent = 'ENGINE LOAD FAILED'
    landWasmBadge.textContent = 'ENGINE LOAD FAILED'
    statStatus.textContent = err instanceof Error ? err.message.toUpperCase() : 'WASM ERROR'
    return
  }

  // Landing Page CTA wiring
  const openStudio = () => enterStudio()
  const openChase = () => enterStudio({ startChase: true })

  landLaunchTopBtn.addEventListener('click', openStudio)
  landLaunchBtn.addEventListener('click', openStudio)
  landLaunchBottomBtn.addEventListener('click', openStudio)
  landChaseBtn.addEventListener('click', openChase)
  landChaseBottomBtn.addEventListener('click', openChase)
  backHomeBtn.addEventListener('click', enterLanding)

  for (const btn of tryAlgoBtns) {
    btn.addEventListener('click', () => {
      const algo = Number(btn.dataset.tryAlgo) as AlgoId
      enterStudio({ algo, autoRun: true })
    })
  }

  // Algorithm picker wiring
  algoMenuBtn.addEventListener('click', (e) => {
    e.stopPropagation()
    const nextOpen = algoMenu.hidden
    algoMenu.hidden = !nextOpen
    algoMenuBtn.setAttribute('aria-expanded', String(nextOpen))
  })
  algoPrevBtn.addEventListener('click', () => cycleAlgorithm(-1))
  algoNextBtn.addEventListener('click', () => cycleAlgorithm(1))
  document.addEventListener('click', (e) => {
    if (!algoMenu.hidden && !algoPicker.contains(e.target as Node)) {
      closeAlgoMenu()
    }
  })

  for (const btn of presetBtns) {
    btn.addEventListener('click', () => {
      loadPreset(Number(btn.dataset.preset) as PresetId)
    })
  }

  // Guide modal wiring
  guideBtn.addEventListener('click', () => {
    if (chaseActive) {
      if (chaseGuideBackdrop.hidden) openChaseGuide()
      else beginChaseLoop()
      return
    }
    if (guideBackdrop.hidden) openGuide(0)
    else closeGuide()
  })

  const dismissChaseGuide = () => {
    persistChaseGuideOptOut()
    if (chaseStarted) beginChaseLoop()
    else exitChaseMode()
  }

  chaseGuideStartBtn.addEventListener('click', beginChaseLoop)
  chaseGuideSkipBtn.addEventListener('click', dismissChaseGuide)
  chaseGuideCancelBtn.addEventListener('click', dismissChaseGuide)
  chaseGuideBackdrop.addEventListener('click', (e) => {
    if (e.target === chaseGuideBackdrop) dismissChaseGuide()
  })

  guideSkipBtn.addEventListener('click', closeGuide)
  guideBackdrop.addEventListener('click', (e) => {
    if (e.target === guideBackdrop) closeGuide()
  })
  guidePrevBtn.addEventListener('click', () => {
    if (guideStep > 0) {
      guideStep -= 1
      renderGuideStep()
    }
  })
  guideNextBtn.addEventListener('click', () => {
    if (guideStep < guidePanes.length - 1) {
      guideStep += 1
      renderGuideStep()
    } else {
      closeGuide()
    }
  })
  for (const tab of guideTabs) {
    tab.addEventListener('click', () => {
      guideStep = Number(tab.dataset.guideStep)
      renderGuideStep()
    })
  }

  compareBtn.addEventListener('click', toggleCompare)
  compareCloseBtn.addEventListener('click', closeCompare)
  chaseBtn.addEventListener('click', () => (chaseActive ? exitChaseMode() : startChaseSession()))
  chaseStopBtn.addEventListener('click', exitChaseMode)
  chaseExitBtn.addEventListener('click', exitChaseMode)
  chaseRestartBtn.addEventListener('click', () => startChaseSession(true))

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
    if (!comparePanel.hidden) refreshCompareTable()
  })

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (appMode !== 'studio') return
    if (e.target instanceof HTMLInputElement) return

    if (e.key === 'Escape') {
      if (!algoMenu.hidden) {
        closeAlgoMenu()
        return
      }
      if (!chaseGuideBackdrop.hidden) {
        dismissChaseGuide()
        return
      }
      if (!guideBackdrop.hidden) {
        closeGuide()
        return
      }
      if (chaseActive) {
        exitChaseMode()
        return
      }
      if (!comparePanel.hidden) {
        closeCompare()
        return
      }
    }

    if (!chaseGuideBackdrop.hidden) {
      if (e.key === 'Enter' || e.code === 'Space') {
        e.preventDefault()
        beginChaseLoop()
      }
      return
    }

    if (!guideBackdrop.hidden) {
      if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault()
        if (guideStep < guidePanes.length - 1) {
          guideStep += 1
          renderGuideStep()
        } else {
          closeGuide()
        }
      } else if (e.key === 'ArrowLeft' && guideStep > 0) {
        e.preventDefault()
        guideStep -= 1
        renderGuideStep()
      }
      return
    }

    if (chaseActive) {
      if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') {
        e.preventDefault()
        movePlayer(-1, 0)
      } else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') {
        e.preventDefault()
        movePlayer(1, 0)
      } else if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
        e.preventDefault()
        movePlayer(0, -1)
      } else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') {
        e.preventDefault()
        movePlayer(0, 1)
      } else if (e.key === 'r' || e.key === 'R') {
        startChaseSession(true)
      } else if (e.key === '?') {
        openChaseGuide()
      } else if (e.key === 'v' || e.key === 'V') {
        toggleCameraView()
      }
      return
    }

    if (e.code === 'Space') {
      e.preventDefault()
      runSearch()
    } else if (e.key === 'b' || e.key === 'B') {
      toggleCompare()
    } else if (e.key === 'g' || e.key === 'G') {
      startChaseSession()
    } else if (e.key === 'm' || e.key === 'M') {
      triggerMaze()
    } else if (e.key === 'v' || e.key === 'V') {
      toggleCameraView()
    } else if (e.key === 'c' || e.key === 'C') {
      stopAnimation()
      board.clearOverlay()
      resetStats()
    } else if (e.key === '?') {
      openGuide(0)
    } else if (e.key === '[') {
      cycleAlgorithm(-1)
    } else if (e.key === ']') {
      cycleAlgorithm(1)
    } else if (e.key >= '1' && e.key <= '9') {
      selectAlgorithm(ALL_ALGO_ORDER[Number(e.key) - 1])
    } else if (e.key === '0') {
      selectAlgorithm(ALL_ALGO_ORDER[9])
    }
  })
}

void bootstrap()
