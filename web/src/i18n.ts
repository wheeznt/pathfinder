import { AlgoId, PresetId } from './wasm/bridge'

export type Lang = 'en' | 'id'

export interface AlgoCopy {
  code: string
  shortName: string
  fullName: string
  tag: string
  caption: string
}

const LANG_STORAGE_KEY = 'pathfinder_lang'

export function getSavedLang(): Lang {
  const saved = localStorage.getItem(LANG_STORAGE_KEY)
  return saved === 'id' ? 'id' : 'en'
}

export function saveLang(lang: Lang): void {
  localStorage.setItem(LANG_STORAGE_KEY, lang)
}

export const ALGO_COPY: Record<Lang, Record<AlgoId, AlgoCopy>> = {
  en: {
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
  },
  id: {
    [AlgoId.AStar]: {
      code: '01',
      shortName: 'A*',
      fullName: 'A* (A-STAR)',
      tag: 'OPTIMAL BERBOBOT · MIN-HEAP + H',
      caption: '01 / MIN-HEAP + MANHATTAN (F = G + H) — JALUR BERBOBOT TERMURAH',
    },
    [AlgoId.WeightedAStar]: {
      code: '02',
      shortName: 'W-A*',
      fullName: 'WEIGHTED A*',
      tag: 'CEPAT · F = G + 2.5H',
      caption: '02 / HEURISTIK 2.5X (F = G + 2.5H) — PENCARIAN SEMPIT & SUPER CEPAT',
    },
    [AlgoId.BiAStar]: {
      code: '03',
      shortName: 'BI-A*',
      fullName: 'BIDIRECTIONAL A*',
      tag: 'OPTIMAL BERBOBOT · 2 MIN-HEAP',
      caption: '03 / DUA MIN-HEAP TERARAH — BERTEMU DI TENGAH, OPTIMAL BERBOBOT',
    },
    [AlgoId.Dijkstra]: {
      code: '04',
      shortName: 'DIJKSTRA',
      fullName: 'DIJKSTRA',
      tag: 'OPTIMAL BERBOBOT · MERATA',
      caption: '04 / BINARY MIN-HEAP (F = G) — MENYEBAR MERATA, HINDARI LUMPUR 5X',
    },
    [AlgoId.SPFA]: {
      code: '05',
      shortName: 'SPFA',
      fullName: 'SPFA (BELLMAN-FORD)',
      tag: 'OPTIMAL BERBOBOT · RELAKSASI',
      caption: '05 / BELLMAN-FORD BERBASIS ANTREAN — RELAKSASI SISI OPTIMAL',
    },
    [AlgoId.BiBFS]: {
      code: '06',
      shortName: 'BI-BFS',
      fullName: 'BIDIRECTIONAL BFS',
      tag: 'OPTIMAL LANGKAH · 2 QUEUE',
      caption: '06 / DUA QUEUE LAPIS DEMI LAPIS — LANGKAH TERSEDIKIT, SCAN LEBIH HEMAT',
    },
    [AlgoId.BFS]: {
      code: '07',
      shortName: 'BFS',
      fullName: 'BREADTH-FIRST (BFS)',
      tag: 'OPTIMAL LANGKAH · QUEUE FIFO',
      caption: '07 / QUEUE FIFO — LANGKAH TERSEDIKIT (ABAIKAN BOBOT LUMPUR 5X)',
    },
    [AlgoId.Greedy]: {
      code: '08',
      shortName: 'GREEDY',
      fullName: 'GREEDY BEST-FIRST',
      tag: 'CEPAT · HEURISTIK SAJA',
      caption: '08 / MIN-HEAP HEURISTIK (F = H) — CEPAT KE GOAL, TIDAK SELALU OPTIMAL',
    },
    [AlgoId.Beam]: {
      code: '09',
      shortName: 'BEAM',
      fullName: 'BEAM SEARCH (K=12)',
      tag: 'HEMAT MEMORI · TOP 12 GELOMBANG',
      caption: '09 / FRONTIER TERBATAS (K = 12) — SOROTAN SEMPIT, BISA BUNTU DI LABIRIN',
    },
    [AlgoId.DFS]: {
      code: '10',
      shortName: 'DFS',
      fullName: 'DEPTH-FIRST (DFS)',
      tag: 'UNINFORMED · STACK LIFO',
      caption: '10 / STACK LIFO — MENYELAM JAUH KE SATU LORONG (TIDAK OPTIMAL)',
    },
  },
}

export const PRESET_LABELS: Record<Lang, Record<PresetId, string>> = {
  en: {
    [PresetId.Swamp]: 'WEIGHTED SWAMP',
    [PresetId.Spiral]: 'ARCHITECTURAL SPIRAL',
    [PresetId.Rooms]: 'CHOKEPOINT ROOMS',
  },
  id: {
    [PresetId.Swamp]: 'RAWA LUMPUR 5X',
    [PresetId.Spiral]: 'LORONG SPIRAL',
    [PresetId.Rooms]: 'RUANG BERSEKAT',
  },
}

export const TEXT: Record<Lang, Record<string, string>> = {
  en: {
    // Landing nav & hero
    'nav.intro': 'INTRO',
    'nav.algorithms': 'ALGORITHMS',
    'nav.hood': 'UNDER THE HOOD',
    'nav.launch': 'LAUNCH STUDIO',
    'hero.copy':
      'Draw walls, paint mud, and watch ten pathfinding algorithms<br />work across the same 3D grid.',
    'hero.ctaStudio': 'LAUNCH 3D STUDIO',
    'hero.ctaChase': 'PLAY A* CHASE',
    'hero.metaLeft': '(01) LIVE 3D GRID',
    'hero.metaMid': 'SCROLL TO EXPLORE ↓',
    'hero.metaRight': '10 ALGORITHMS · ENGINE: BLOOD WASM',

    // Section 02
    'sec2.kicker': '(02) / ALGORITHMS',
    'sec2.title': 'How each algorithm<br />searches the grid.',
    'sec2.try': 'VISUALIZE →',
    'sec2.optWeighted': 'WEIGHTED OPTIMAL',
    'sec2.optFastNear': 'FAST · NEAR-OPTIMAL',
    'sec2.optUnweighted': 'UNWEIGHTED OPTIMAL',
    'sec2.optFastNon': 'FAST · NON-OPTIMAL',
    'sec2.optMem': 'MEMORY-CAPPED',
    'sec2.optProbe': 'CORRIDOR PROBE',

    // Section 03
    'sec3.kicker': '(03) / UNDER THE HOOD',
    'sec3.title': 'Built in Blood,<br />rendered in 3D.',
    'sec3.m1Val': '10 ALGOS',
    'sec3.m1Lbl': 'WEIGHTED, UNWEIGHTED, BIDIRECTIONAL & BOUNDED',
    'sec3.m2Lbl': 'AVG SEARCH TIME ACROSS 665 TILES IN WASM',
    'sec3.m3Lbl': 'BLOOD UNIT TESTS PASSING · 0 LINT WARNINGS',
    'sec3.m4Lbl': 'SINGLE BLOOD → WASM BINARY · ZERO IMPORTS',
    'sec3.pipe1': '10 ALGORITHMS (BLOOD)',
    'sec3.pipe5': 'THREE.JS 3D VIEW',
    'sec3.p1Title': 'HOW THEY DIFFER',
    'sec3.p1Body':
      'Put A*, Dijkstra, BFS, Greedy, Beam, and DFS on the same map and their habits show up right away. Some route around 5× mud, some cut straight through it, and some dive into dead ends.',
    'sec3.p2Title': 'COMPARE OR PLAY',
    'sec3.p2Body':
      'Compare Mode runs all ten algorithms on your current board at once so you can check visited tiles, steps, total cost, and run time side by side. If you want a game instead, Chase Mode puts an A* hunter on your tail.',
    'sec3.p3Title': 'BLOOD + WEBASSEMBLY',
    'sec3.p3Body':
      'The grid, binary Min-Heap, queues, maze generator, and presets are all written in Blood and compiled to a single WebAssembly file. Three.js handles the 60 FPS 3D board on top of it.',

    // Section 04
    'sec4.kicker': '(04) / TRY IT',
    'sec4.title': 'Clear grid ahead.',
    'sec4.ctaStudio': 'OPEN 3D STUDIO',
    'sec4.ctaChase': 'START CHASE MODE',
    'sec4.ctaSource': 'VIEW SOURCE ↗',
    'sec4.footerLeft': 'PATHFINDER — 3D ALGORITHM VISUALIZER · ENGINE BUILT WITH BLOOD & WEBASSEMBLY',

    // Studio HUD
    'studio.guide': 'GUIDE',
    'studio.compare': 'COMPARE',
    'studio.play': 'PLAY',
    'studio.exitPlay': 'EXIT PLAY',
    'studio.wall': 'WALL',
    'studio.mud': 'MUD 5X',
    'studio.swamp': 'SWAMP',
    'studio.spiral': 'SPIRAL',
    'studio.rooms': 'ROOMS',
    'studio.maze': 'MAZE',
    'studio.spd': 'SPD',
    'studio.clear': 'CLEAR',
    'studio.reset': 'RESET',
    'studio.visited': 'VISITED',
    'studio.steps': 'STEPS',
    'studio.cost': 'COST',
    'studio.time': 'TIME',
    'studio.lgWall': 'WALL',
    'studio.lgMud': 'MUD',
    'studio.lgScan': 'SCAN',
    'studio.lgPath': 'PATH',
    'studio.hintIdle': 'LEFT-DRAG DRAW · DRAG VOID TO ORBIT · SCROLL ZOOM',
    'studio.hintChase': 'WASD / ARROWS MOVE · DRAG TO ORBIT · MUD SLOWS BOTH SIDES',

    // Compare panel
    'cmp.title': 'BENCHMARK · ALL 10 ALGORITHMS',
    'cmp.close': 'CLOSE [ESC]',
    'cmp.colAlgo': 'ALGO',
    'cmp.colVisited': 'VISITED',
    'cmp.colSteps': 'STEPS',
    'cmp.colCost': 'COST',
    'cmp.colTime': 'TIME',
    'cmp.foot': 'CLICK ANY ROW TO VISUALIZE ON THE 3D BOARD · AMBER = OPTIMAL COST',
    'cmp.noPath': 'NO PATH',

    // Studio Guide Modal (4 steps)
    'g.tab1': '<b>01</b> TERRAIN',
    'g.tab2': '<b>02</b> ALGORITHMS',
    'g.tab3': '<b>03</b> MAPS & TOOLS',
    'g.tab4': '<b>04</b> MODES',
    'g.skip': 'SKIP [ESC]',
    'g.dontShow': "DON'T SHOW AGAIN",
    'g.prev': '← PREV',
    'g.next': 'NEXT →',
    'g.start': 'START STUDIO →',

    'g.s1Kicker': 'STEP 01 / 04 — 3D BOARD & TERRAIN',
    'g.s1Title': 'Shape the terrain.',
    'g.s1i1':
      '<strong>Start (Green) &amp; Goal (Red):</strong> Click and drag either beacon directly across the 3D board to reposition the start and destination nodes.',
    'g.s1i2':
      '<strong>Solid Wall:</strong> Impassable obstacle blocks. Left-click and drag on floor tiles to draw walls, or drag over existing walls to erase them.',
    'g.s1i3':
      '<strong>Weighted Mud (5×):</strong> Walkable terrain with a movement cost of <strong>5 per tile</strong> (normal floor = 1). Ideal for seeing which algorithms smartly route around heavy terrain.',
    'g.s1i4Tag': '3D CAMERA',
    'g.s1i4':
      '<strong>Orbit &amp; Zoom:</strong> Drag empty space (or right-drag) to orbit the 3D board, scroll to zoom, or click <strong>ISO 3D / TOP 2D</strong> for a flat overhead view.',

    'g.s2Kicker': 'STEP 02 / 04 — TEN PATHFINDING ALGORITHMS',
    'g.s2Title': 'Choose how it searches.',
    'g.s2a1': 'Min-Heap + Manhattan (<em>g + h</em>). Guarantees the <strong>lowest-cost path</strong> while scanning far fewer tiles than Dijkstra.',
    'g.s2a2': 'Inflated heuristic (<em>g + 2.5h</em>). Much narrower, faster search toward Goal—trades strict optimality for speed.',
    'g.s2a3': 'Two A* searches converging from Start and Goal simultaneously. Guarantees <strong>lowest weighted cost</strong>.',
    'g.s2a4': 'Uniform weighted Min-Heap (<em>g</em>). Expands evenly in all directions and guarantees the <strong>lowest-cost path</strong>.',
    'g.s2a5': 'Queue-accelerated Bellman-Ford edge relaxation. Re-relaxes tiles around Mud 5× to guarantee <strong>optimal weighted cost</strong>.',
    'g.s2a6': 'Dual layer-by-layer BFS queues meeting in the middle. Guarantees <strong>fewest unweighted hops</strong> with half the scan.',
    'g.s2a7': 'Classic FIFO Queue expanding evenly. Guarantees fewest steps, but <strong>ignores</strong> Mud 5× terrain weights.',
    'g.s2a8': 'Heuristic-only Min-Heap (<em>h</em>). Races straight toward Goal, but easily fooled by walls or mud (non-optimal).',
    'g.s2a9': 'Memory-capped frontier keeping only the <strong>top 12</strong> closest tiles per wave—fast spotlight, can dead-end in mazes.',
    'g.s2a10': 'Classic LIFO Stack diving deep down one corridor before backtracking. Produces winding, non-optimal paths.',

    'g.s3Kicker': 'STEP 03 / 04 — MAP PRESETS & CONTROLS',
    'g.s3Title': 'Instant maps & tools.',
    'g.s3i1':
      '<strong>Weighted Swamp:</strong> A large Mud 5× basin in the center—highlights how A*, Bi-A*, Dijkstra &amp; SPFA detour around mud while BFS &amp; Greedy cut straight through.',
    'g.s3i2':
      '<strong>Architectural Spiral:</strong> Nested concentric corridors built to test long-range traversal and bidirectional search efficiency.',
    'g.s3i3':
      '<strong>Chokepoint Rooms:</strong> Three chambers linked by narrow doorways and mud traps—great for benchmarks and Chase Mode.',
    'g.s3i4':
      '<strong>Random Maze:</strong> Carves a fresh solvable labyrinth on demand inside the WebAssembly engine.',
    'g.s3i5':
      '<strong>CLEAR</strong> removes only the search scan &amp; path overlay (keeps your walls and mud). <strong>RESET</strong> wipes the entire board clean. Use <strong>SPD</strong> to tune playback speed.',

    'g.s4Kicker': 'STEP 04 / 04 — BENCHMARK & CHASE ARENA',
    'g.s4Title': 'Compare or play.',
    'g.s4i1':
      'Runs <strong>all 10 algorithms simultaneously</strong> on the current board and opens a live comparison table of <strong>Visited · Steps · Cost · Compute Time (µs)</strong>. Click any row to visualize it on the 3D board.',
    'g.s4i2':
      '<strong>3D Chase Mode:</strong> Move the green beacon with <strong>WASD / Arrow keys</strong> to collect amber targets while escaping the red Hunter AI—recalculating its pursuit path in real time with <strong>A*</strong>.',
    'g.s4i3':
      '<strong>Space</strong> Run/Stop · <strong>1–9, 0</strong> or <strong>[ / ]</strong> Switch algorithm · <strong>M</strong> Maze · <strong>B</strong> Compare · <strong>G</strong> Play Chase · <strong>V</strong> 3D/2D · <strong>C</strong> Clear · <strong>?</strong> Reopen Guide.',

    // Chase Briefing & HUD
    'cg.head': 'CHASE ARENA BRIEFING · LIVE A* PURSUIT',
    'cg.kicker': 'HOW TO PLAY — REAL-TIME 3D SURVIVAL',
    'cg.title': 'Outrun the AI.',
    'cg.youTag': 'YOU (GREEN)',
    'cg.youBody':
      'You control the <strong>green beacon</strong>. Move around the 3D board using <strong>W A S D</strong> or the <strong>Arrow keys</strong>.',
    'cg.hunterTag': 'HUNTER (RED)',
    'cg.hunterBody':
      'The <strong>red beacon</strong> is an AI hunter running the <strong>A* algorithm</strong> (via Blood WASM). After every move, it recalculates the shortest optimal path straight toward you (shown by the crimson pursuit beam). Stay out of its reach.',
    'cg.targetTag': 'TARGET (AMBER)',
    'cg.targetBody':
      'Collect as many glowing <strong>amber beacons</strong> as possible. Each pickup adds <strong>+1</strong> to your score and spawns a new target elsewhere on the board.',
    'cg.terrainTag': 'TERRAIN & VIEW',
    'cg.terrainBody':
      'Walls block both you and the hunter, while <strong>Mud (5×)</strong> slows down whoever steps into it—use corners and mud traps to buy time. Drag the board to orbit or press <strong>V</strong> for <strong>TOP 2D</strong> view.',
    'cg.start': 'START CHASE →',
    'cg.resume': 'RESUME CHASE →',
    'cg.exit': 'EXIT',
    'cg.close': 'CLOSE',
    'cg.exitEsc': 'EXIT [ESC]',
    'cg.resumeEsc': 'RESUME [ESC]',

    'chase.live': 'CHASE MODE',
    'chase.score': 'SCORE',
    'chase.best': 'BEST',
    'chase.controls': 'WASD / ARROWS MOVE · COLLECT AMBER · AVOID RED HUNTER',
    'chase.caption': 'LIVE A* PURSUIT — DODGE THE RED HUNTER, COLLECT AMBER NODES',
    'chase.caughtKicker': 'A* HUNTER INTERCEPTED',
    'chase.caughtTitle': 'caught.',
    'chase.playAgain': 'PLAY AGAIN [R]',

    // Dynamic statuses & labels
    'dyn.runPrefix': 'RUN',
    'dyn.stop': 'STOP',
    'dyn.ready': 'READY',
    'dyn.paused': 'PAUSED',
    'dyn.scanning': 'SCANNING',
    'dyn.tracing': 'TRACING ROUTE',
    'dyn.complete': 'COMPLETE',
    'dyn.noPath': 'NO PATH',
    'dyn.mazeReady': 'MAZE GENERATED',
    'dyn.briefing': 'BRIEFING',
    'dyn.hunting': 'HUNTING',
    'dyn.intercepted': 'INTERCEPTED',
    'dyn.floor': 'FLOOR',
    'dyn.startNode': 'START NODE',
    'dyn.goalNode': 'GOAL NODE',
    'dyn.wallBlock': 'WALL BLOCK',
    'dyn.mudCost': 'MUD 5X COST',
    'dyn.cell': 'CELL',
  },

  id: {
    // Landing nav & hero
    'nav.intro': 'BERANDA',
    'nav.algorithms': 'ALGORITMA',
    'nav.hood': 'DI BALIK LAYAR',
    'nav.launch': 'BUKA STUDIO',
    'hero.copy':
      'Gambar tembok, tambah lumpur, lalu lihat bagaimana sepuluh algoritma pathfinding<br />mencari jalan di papan 3D yang sama.',
    'hero.ctaStudio': 'BUKA 3D STUDIO',
    'hero.ctaChase': 'MAIN A* CHASE',
    'hero.metaLeft': '(01) VISUALISASI 3D LIVE',
    'hero.metaMid': 'SCROLL KE BAWAH ↓',
    'hero.metaRight': '10 ALGORITMA · ENGINE: BLOOD WASM',

    // Section 02
    'sec2.kicker': '(02) / ALGORITMA',
    'sec2.title': 'Cara tiap algoritma<br />menjelajahi papan.',
    'sec2.try': 'VISUALISASI →',
    'sec2.optWeighted': 'OPTIMAL BERBOBOT',
    'sec2.optFastNear': 'CEPAT · HAMPIR OPTIMAL',
    'sec2.optUnweighted': 'OPTIMAL LANGKAH',
    'sec2.optFastNon': 'CEPAT · NON-OPTIMAL',
    'sec2.optMem': 'BATAS MEMORI',
    'sec2.optProbe': 'TELUSUR LORONG',

    // Section 03
    'sec3.kicker': '(03) / DI BALIK LAYAR',
    'sec3.title': 'Ditulis pakai Blood,<br />tampil dalam 3D.',
    'sec3.m1Val': '10 ALGO',
    'sec3.m1Lbl': 'BERBOBOT, TANPA BOBOT, DUA ARAH & BATAS MEMORI',
    'sec3.m2Lbl': 'RATA-RATA HITUNG 665 KOTAK DI WASM',
    'sec3.m3Lbl': 'UNIT TEST BLOOD LOLOS · 0 PERINGATAN LINT',
    'sec3.m4Lbl': 'FILE BLOOD → WASM TUNGGAL · TANPA DEPENDENSI',
    'sec3.pipe1': '10 ALGORITMA (BLOOD)',
    'sec3.pipe5': 'TAMPILAN 3D THREE.JS',
    'sec3.p1Title': 'BEDA CARA KERJANYA',
    'sec3.p1Body':
      'Taruh A*, Dijkstra, BFS, Greedy, Beam, dan DFS di peta yang sama, nanti bedanya langsung kelihatan. Ada yang pintar memutar menghindari lumpur 5×, ada yang nekat menerobos, ada juga yang tersesat ke jalan buntu.',
    'sec3.p2Title': 'BANDINGKAN ATAU MAIN',
    'sec3.p2Body':
      'Mode Compare menjalankan kesepuluh algoritma sekaligus di peta yang sama untuk melihat jumlah sel dicek, langkah, total cost, dan waktunya. Kalau lagi pengin main, Chase Mode membiarkanmu kabur dari pengejar A* secara langsung.',
    'sec3.p3Title': 'BLOOD + WEBASSEMBLY',
    'sec3.p3Body':
      'Grid, binary Min-Heap, queue, generator labirin, dan preset peta ditulis langsung pakai bahasa Blood lalu di-compile jadi satu file WebAssembly. Di atasnya, Three.js mengurus tampilan 3D 60 FPS.',

    // Section 04
    'sec4.kicker': '(04) / COBA LANGSUNG',
    'sec4.title': 'Langsung coba di papan.',
    'sec4.ctaStudio': 'BUKA 3D STUDIO',
    'sec4.ctaChase': 'MULAI CHASE MODE',
    'sec4.ctaSource': 'LIHAT KODE ↗',
    'sec4.footerLeft': 'PATHFINDER — VISUALISASI ALGORITMA 3D · ENGINE DIBANGUN DENGAN BLOOD & WEBASSEMBLY',

    // Studio HUD
    'studio.guide': 'PANDUAN',
    'studio.compare': 'BANDINGKAN',
    'studio.play': 'MAIN',
    'studio.exitPlay': 'KELUAR MAIN',
    'studio.wall': 'TEMBOK',
    'studio.mud': 'LUMPUR 5X',
    'studio.swamp': 'RAWA',
    'studio.spiral': 'SPIRAL',
    'studio.rooms': 'RUANG',
    'studio.maze': 'LABIRIN',
    'studio.spd': 'KEC',
    'studio.clear': 'HAPUS JEJAK',
    'studio.reset': 'RESET',
    'studio.visited': 'DICEK',
    'studio.steps': 'LANGKAH',
    'studio.cost': 'COST',
    'studio.time': 'WAKTU',
    'studio.lgWall': 'TEMBOK',
    'studio.lgMud': 'LUMPUR',
    'studio.lgScan': 'CEK',
    'studio.lgPath': 'JALUR',
    'studio.hintIdle': 'KLIK-KIRI GAMBAR · DRAG AREA KOSONG ORBIT · SCROLL ZOOM',
    'studio.hintChase': 'WASD / PANAH GERAK · DRAG UNTUK ORBIT · LUMPUR MEMPERLAMBAT',

    // Compare panel
    'cmp.title': 'BENCHMARK · SEMUA 10 ALGORITMA',
    'cmp.close': 'TUTUP [ESC]',
    'cmp.colAlgo': 'ALGO',
    'cmp.colVisited': 'DICEK',
    'cmp.colSteps': 'LANGKAH',
    'cmp.colCost': 'COST',
    'cmp.colTime': 'WAKTU',
    'cmp.foot': 'KLIK BARIS MANA SAJA UNTUK VISUALISASI 3D · AMBER = COST TERMURAH',
    'cmp.noPath': 'BUNTU',

    // Studio Guide Modal (4 steps)
    'g.tab1': '<b>01</b> MEDAN',
    'g.tab2': '<b>02</b> ALGORITMA',
    'g.tab3': '<b>03</b> PETA & ALAT',
    'g.tab4': '<b>04</b> MODE',
    'g.skip': 'LEWATI [ESC]',
    'g.dontShow': 'JANGAN TAMPILKAN LAGI',
    'g.prev': '← SEBELUMNYA',
    'g.next': 'LANJUT →',
    'g.start': 'MULAI STUDIO →',

    'g.s1Kicker': 'LANGKAH 01 / 04 — PAPAN 3D & MEDAN',
    'g.s1Title': 'Bentuk medanmu.',
    'g.s1i1':
      '<strong>Start (Hijau) &amp; Goal (Merah):</strong> Klik dan geser langsung di papan 3D untuk memindahkan titik awal dan tujuan.',
    'g.s1i2':
      '<strong>Tembok Solid:</strong> Penghalang yang tidak bisa dilewati algoritma. Klik-kiri dan drag di lantai untuk menggambar tembok, atau drag ulang untuk menghapusnya.',
    'g.s1i3':
      '<strong>Lumpur Berbobot (5×):</strong> Bisa dilewati, tapi biayanya <strong>5 cost per kotak</strong> (lantai biasa = 1). Cocok untuk melihat algoritma mana yang pintar memutar.',
    'g.s1i4Tag': 'KAMERA 3D',
    'g.s1i4':
      '<strong>Orbit &amp; Zoom:</strong> Drag area kosong (atau klik-kanan) untuk memutar kamera 3D, scroll untuk zoom, atau klik <strong>ISO 3D / TOP 2D</strong> untuk tampak atas.',

    'g.s2Kicker': 'LANGKAH 02 / 04 — SEPULUH ALGORITMA PATHFINDING',
    'g.s2Title': 'Pilih cara mencarinya.',
    'g.s2a1': 'Min-Heap + Manhattan (<em>g + h</em>). Dijamin jalur <strong>termurah</strong> sambil mengecek jauh lebih sedikit sel dari Dijkstra.',
    'g.s2a2': 'Heuristik diperbesar (<em>g + 2.5h</em>). Eksplorasi jauh lebih sempit &amp; cepat ke Goal—mengorbankan optimalitas ketat demi kecepatan.',
    'g.s2a3': 'Dua pencarian A* berjalan bersamaan dari Start &amp; Goal hingga bertemu. Dijamin <strong>total cost termurah</strong>.',
    'g.s2a4': 'Min-Heap berbobot merata (<em>g</em>). Menyebar seimbang ke segala arah dan dijamin menemukan jalur <strong>termurah</strong>.',
    'g.s2a5': 'Relaksasi sisi Bellman-Ford berbasis antrean. Merelaksasi ulang kotak sekitar Lumpur 5× untuk menjamin <strong>cost optimal</strong>.',
    'g.s2a6': 'Dua gelombang BFS bertemu di tengah. Dijamin <strong>jumlah langkah tersedikit</strong> dengan setengah sel yang dicek.',
    'g.s2a7': 'Queue FIFO klasik menyebar lapis demi lapis. Dijamin langkah tersedikit, tetapi <strong>mengabaikan</strong> bobot Lumpur 5×.',
    'g.s2a8': 'Min-Heap heuristik saja (<em>h</em>). Melaju lurus ke arah Goal, tapi mudah terkecoh tembok/lumpur (tidak selalu optimal).',
    'g.s2a9': 'Frontier hemat memori yang hanya menyimpan <strong>12 sel terdekat</strong> tiap gelombang—fokus sempit, bisa buntu di labirin sulit.',
    'g.s2a10': 'Stack LIFO klasik—menyelam sedalam mungkin ke satu lorong sebelum mundur. Jalur sering berkelok panjang.',

    'g.s3Kicker': 'LANGKAH 03 / 04 — PRESET PETA & KONTROL',
    'g.s3Title': 'Peta instan & alat.',
    'g.s3i1':
      '<strong>Rawa Lumpur (Swamp):</strong> Cekungan Lumpur 5× besar di tengah—memperlihatkan A*, Bi-A*, Dijkstra &amp; SPFA memutar sementara BFS &amp; Greedy menerobos.',
    'g.s3i2':
      '<strong>Lorong Spiral:</strong> Koridor melingkar bertingkat untuk menguji penelusuran jarak jauh dan efisiensi pencarian dua arah.',
    'g.s3i3':
      '<strong>Ruang Bersekat (Rooms):</strong> Tiga ruangan berpintu sempit dengan jebakan lumpur—seru untuk benchmark maupun Chase Mode.',
    'g.s3i4':
      '<strong>Labirin Acak (Maze):</strong> Membentuk labirin baru yang selalu punya jalan keluar secara instan di engine WebAssembly.',
    'g.s3i5':
      '<strong>HAPUS JEJAK</strong> hanya membersihkan warna pencarian (tembok &amp; lumpur tetap aman). <strong>RESET</strong> mengosongkan seluruh papan. Slider <strong>KEC</strong> mengatur kecepatan animasi.',

    'g.s4Kicker': 'LANGKAH 04 / 04 — BENCHMARK & CHASE ARENA',
    'g.s4Title': 'Bandingkan atau mainkan.',
    'g.s4i1':
      'Menjalankan <strong>semua 10 algoritma sekaligus</strong> di peta aktif dan menampilkan tabel perbandingan <strong>Dicek · Langkah · Cost · Waktu (µs)</strong>. Klik baris mana saja untuk langsung memutarnya di papan 3D.',
    'g.s4i2':
      '<strong>3D Chase Mode:</strong> Gerakkan beacon hijau pakai <strong>WASD / Panah</strong> untuk mengumpulkan target emas sambil kabur dari Hunter merah yang menghitung jalur kejaran real-time memakai <strong>A*</strong>.',
    'g.s4i3':
      '<strong>Space</strong> Jalan/Stop · <strong>1–9, 0</strong> atau <strong>[ / ]</strong> Ganti algoritma · <strong>M</strong> Labirin · <strong>B</strong> Bandingkan · <strong>G</strong> Main Chase · <strong>V</strong> 3D/2D · <strong>C</strong> Hapus Jejak · <strong>?</strong> Panduan.',

    // Chase Briefing & HUD
    'cg.head': 'BRIEFING CHASE ARENA · KEJARAN A* LIVE',
    'cg.kicker': 'CARA BERMAIN — SURVIVAL 3D REAL-TIME',
    'cg.title': 'Kalahkan AI pengejar.',
    'cg.youTag': 'KAMU (HIJAU)',
    'cg.youBody':
      'Kamu mengendalikan <strong>beacon hijau</strong>. Bergeraklah di papan 3D memakai tombol <strong>W A S D</strong> atau <strong>Panah</strong>.',
    'cg.hunterTag': 'HUNTER (MERAH)',
    'cg.hunterBody':
      '<strong>Beacon merah</strong> adalah AI pengejar bertenaga <strong>algoritma A*</strong> (lewat Blood WASM). Setiap kali kamu bergerak, ia menghitung ulang jalur tercepat menuju posisimu (ditunjukkan pita merah 3D). Jangan sampai tertangkap!',
    'cg.targetTag': 'TARGET (KUNING)',
    'cg.targetBody':
      'Ambil <strong>beacon kuning/emas</strong> sebanyak mungkin. Setiap target memberi <strong>+1 skor</strong> dan memunculkan target baru di tempat lain.',
    'cg.terrainTag': 'MEDAN & KAMERA',
    'cg.terrainBody':
      'Tembok menghalangi kamu dan Hunter, sedangkan <strong>Lumpur (5×)</strong> memperlambat siapa pun yang menginjaknya—manfaatkan tikungan dan jebakan lumpur! Drag papan untuk orbit atau tekan <strong>V</strong> untuk <strong>TOP 2D</strong>.',
    'cg.start': 'MULAI KEJAR →',
    'cg.resume': 'LANJUTKAN →',
    'cg.exit': 'KELUAR',
    'cg.close': 'TUTUP',
    'cg.exitEsc': 'KELUAR [ESC]',
    'cg.resumeEsc': 'LANJUT [ESC]',

    'chase.live': 'CHASE MODE',
    'chase.score': 'SKOR',
    'chase.best': 'TERBAIK',
    'chase.controls': 'WASD / PANAH GERAK · AMBIL KUNING · HINDARI MERAH',
    'chase.caption': 'KEJARAN A* LIVE — HINDARI HUNTER MERAH, KUMPULKAN TARGET KUNING',
    'chase.caughtKicker': 'TERTANGKAP HUNTER A*',
    'chase.caughtTitle': 'tertangkap.',
    'chase.playAgain': 'MAIN LAGI [R]',

    // Dynamic statuses & labels
    'dyn.runPrefix': 'JALANKAN',
    'dyn.stop': 'STOP',
    'dyn.ready': 'SIAP',
    'dyn.paused': 'DIJEDA',
    'dyn.scanning': 'MEMINDAI',
    'dyn.tracing': 'MENGGAMBAR JALUR',
    'dyn.complete': 'SELESAI',
    'dyn.noPath': 'BUNTU',
    'dyn.mazeReady': 'LABIRIN SIAP',
    'dyn.briefing': 'BRIEFING',
    'dyn.hunting': 'MENGEJAR',
    'dyn.intercepted': 'TERTANGKAP',
    'dyn.floor': 'LANTAI',
    'dyn.startNode': 'TITIK START',
    'dyn.goalNode': 'TITIK GOAL',
    'dyn.wallBlock': 'TEMBOK',
    'dyn.mudCost': 'LUMPUR 5X',
    'dyn.cell': 'SEL',
  },
}

export function t(lang: Lang, key: string): string {
  return TEXT[lang][key] ?? TEXT.en[key] ?? key
}

export function applyDomTranslations(lang: Lang): void {
  document.documentElement.lang = lang
  for (const el of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
    const key = el.dataset.i18n
    if (key) el.textContent = t(lang, key)
  }
  for (const el of document.querySelectorAll<HTMLElement>('[data-i18n-html]')) {
    const key = el.dataset.i18nHtml
    if (key) el.innerHTML = t(lang, key)
  }
}
