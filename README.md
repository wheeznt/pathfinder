<div align="center">

<br />

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="web/public/brand/pathfinder-horizontal-color-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="web/public/brand/pathfinder-horizontal-color-light.svg" />
  <img alt="pathfinder" src="web/public/brand/pathfinder-horizontal-color-dark.svg" height="64" />
</picture>

<br />
<br />

**Draw walls, paint mud, and watch ten pathfinding algorithms work across the same 3D grid.**

<p>
  <a href="https://wheeznt.github.io/pathfinder/">
    <img src="https://img.shields.io/badge/LIVE_DEMO-OPEN_3D_STUDIO-FFBA19?style=for-the-badge&labelColor=1B1A18" alt="Live Demo" />
  </a>
</p>

<p>
  <img src="https://img.shields.io/badge/ALGORITHMS-10-1B1A18?style=flat-square&labelColor=0C0C0B&color=FFBA19" alt="10 Algorithms" />
  <img src="https://img.shields.io/badge/ENGINE-BLOOD_%E2%86%92_WASM_(34.7_KB)-1B1A18?style=flat-square&labelColor=0C0C0B" alt="Blood to WebAssembly" />
  <img src="https://img.shields.io/badge/FRONTEND-THREE.JS_%2B_TYPESCRIPT-1B1A18?style=flat-square&labelColor=0C0C0B" alt="Three.js and TypeScript" />
  <img src="https://img.shields.io/badge/TESTS-16%2F16_PASSING-1B1A18?style=flat-square&labelColor=0C0C0B&color=34D399" alt="16/16 Passing" />
  <img src="https://img.shields.io/badge/UI-EN_%7C_ID-1B1A18?style=flat-square&labelColor=0C0C0B" alt="English and Indonesian UI" />
</p>

[Live Demo](https://wheeznt.github.io/pathfinder/) · [Algorithms](#the-10-algorithms) · [Architecture](#under-the-hood) · [Controls](#controls--shortcuts) · [Local Development](#local-development)

<br />

</div>

---

## What It Does

**Pathfinder** is an interactive 3D graph-search visualizer, side-by-side benchmark tool, and playable A\* Chase Arena. Every algorithm runs on the exact same grid so you can watch how different search strategies behave around walls, bottlenecks, and **5× weighted mud**—in real time at 60 FPS.

Under the hood, the grid, binary Min-Heap, queues, maze generator, and all 10 algorithms are written in **[Blood](https://github.com/anomalyco/blood)** (`v0.0.30`), compiled via LLVM `wasm-ld` into a standalone **34.7 KB WebAssembly** binary with zero external imports, and rendered on a Three.js `InstancedMesh` stage.

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>Interactive 3D Stage</h3>
      Draw solid walls or 5× mud directly on the grid, drag Start &amp; Goal beacons anywhere, orbit freely in <strong>ISO 3D</strong>, or switch cleanly to <strong>TOP 2D</strong>.
    </td>
    <td width="50%" valign="top">
      <h3>Compare All 10 Mode</h3>
      Run all ten algorithms simultaneously on your current map and inspect <strong>Visited</strong>, <strong>Steps</strong>, <strong>Total Cost</strong>, and <strong>Compute Time (µs)</strong> side by side.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>3D A* Chase Arena</h3>
      Switch from visualizer to game mode: steer the emerald beacon (<code>WASD</code>) to grab amber targets while a crimson A* Hunter recalculates the shortest route every step.
    </td>
    <td width="50%" valign="top">
      <h3>Presets, Mazes &amp; Bilingual UI</h3>
      Test algorithms on <strong>Weighted Swamp</strong>, <strong>Spiral</strong>, <strong>Rooms</strong>, or seeded <strong>Recursive Backtracker</strong> mazes—with built-in guides and instant <strong>EN / ID</strong> language switching.
    </td>
  </tr>
</table>

---

## The 10 Algorithms

| # | Algorithm | Core Structure / Rule | Weighted | Optimal | How It Behaves |
| :-: | :--- | :--- | :-: | :-: | :--- |
| `01` | **A\* (A-Star)** | Binary Min-Heap · $f = g + h$ | Yes | Yes | Uses Manhattan distance to stay focused toward the goal while respecting 5× mud. |
| `02` | **Weighted A\*** | Binary Min-Heap · $f = g + 2.5h$ | Yes | Near | Trades strict optimality for much faster, narrower expansion. |
| `03` | **Bidirectional A\*** | Dual Guided Min-Heaps | Yes | Yes | Expands simultaneously from Start and Goal until the two frontiers meet. |
| `04` | **Dijkstra** | Binary Min-Heap · $f = g$ | Yes | Yes | Spreads evenly by path cost without a heuristic—guaranteed shortest weighted path. |
| `05` | **SPFA (Bellman-Ford)** | Queue Edge Relaxation | Yes | Yes | Relaxes tile distances iteratively through a FIFO queue until costs settle. |
| `06` | **Bidirectional BFS** | Dual Layer Queues | No | Hops | Two unweighted wavefronts expanding from both ends; cuts search area dramatically. |
| `07` | **Breadth-First (BFS)** | FIFO Queue | No | Hops | Explores ring by ring in equal hops; ignores mud weight. |
| `08` | **Greedy Best-First** | Min-Heap · $f = h$ | No | No | Charges straight toward the goal by heuristic alone; fast on open maps, easily trapped by walls. |
| `09` | **Beam Search** | Capped Frontier ($k = 12$) | No | No | Keeps only the 12 best-looking frontier nodes per step—fast and memory-bounded. |
| `10` | **Depth-First (DFS)** | LIFO Stack | No | No | Dives deep down a single corridor before backtracking; produces long, winding trails. |

---

## Under the Hood

```mermaid
flowchart LR
  A["Blood Engine<br/>10 Algos · Min-Heap · Maze<br/>(engine/*.blood)"] -->|blood build --release| B["LLVM wasm-ld<br/>wasm32-unknown-unknown"]
  B -->|34.7 KB · 0 imports| C["pathfinder.wasm<br/>(web/public/wasm/)"]
  C -->|TypedArray Memory| D["TypeScript Bridge<br/>(web/src/wasm/bridge.ts)"]
  D -->|60 FPS InstancedMesh| E["Three.js 3D Stage<br/>(web/src/renderer/board3d.ts)"]
```

### Project Layout

```text
pathfinder/
├── engine/                     # Blood v0.0.30 core (16/16 VM tests, 0 lint findings)
│   ├── package.blood           # Package manifest & WASM cdylib exports
│   ├── grid.blood              # Grid memory layout, tile costs, bounds helpers
│   ├── heap.blood              # Binary Min-Heap priority queue
│   ├── bfs.blood               # Breadth-First Search
│   ├── algo.blood              # DFS, Dijkstra, A*, Weighted/Bi-A*, SPFA, Bi-BFS, Greedy, Beam
│   ├── maze.blood              # Recursive Backtracker + xorshift64 PRNG
│   ├── presets.blood           # Swamp, Spiral, and Rooms benchmark maps
│   ├── wasm_api.blood          # C-ABI exports: wasm_solve, wasm_generate_maze, wasm_generate_preset
│   └── *_tests.blood           # Unit test suite (blood test --engine vm)
└── web/                        # Vite + TypeScript + Three.js frontend
    ├── index.html              # Landing page, 3D Studio HUD, Guides & Compare panel
    ├── src/
    │   ├── main.ts             # App state, playback loop, Chase Mode, keyboard shortcuts
    │   ├── i18n.ts             # Instant EN | ID bilingual dictionary
    │   ├── style.css           # Editorial charcoal/paper/amber UI styles
    │   ├── wasm/bridge.ts      # Type-safe WebAssembly loader & benchmark runner
    │   └── renderer/board3d.ts # Three.js 3D board, raycasting, camera orbit, Chase visuals
    └── public/
        ├── wasm/pathfinder.wasm
        └── brand/              # Detour SVG logo kit & BRAND_GUIDELINES.md
```

---

## Controls & Shortcuts

<details>
<summary><strong>Click to view all mouse &amp; keyboard shortcuts</strong></summary>

<br />

| Action | Control |
| :--- | :--- |
| Draw / erase Walls or 5× Mud | **Left-click & drag** on the grid |
| Move Start (`S`) or Goal (`G`) | **Drag** the green or red beacon |
| Orbit 3D camera | **Right-drag**, **Shift + drag**, or drag empty space |
| Zoom camera | **Scroll wheel** |
| Run / stop animation | `Space` |
| Switch algorithm (`01`–`10`) | `1`–`9`, `0`, or `[` / `]` |
| Open / close Compare All 10 | `B` |
| Start / exit 3D A\* Chase Mode | `G` / `Esc` |
| Move player in Chase Mode | `W A S D` or Arrow keys (`R` to restart) |
| Generate random maze | `M` |
| Toggle `ISO 3D` / `TOP 2D` view | `V` |
| Clear walls &amp; mud / Open Guide | `C` / `?` |

</details>

---

## Local Development

### 1. Run the Web App *(uses the prebuilt `pathfinder.wasm`)*

```bash
cd web
npm install
npm run dev
```

### 2. Test & Rebuild the Blood Engine *(optional — requires [Blood](https://github.com/anomalyco/blood) `v0.0.30` + LLVM `wasm-ld`)*

```bash
cd engine
blood check
blood lint
blood test --engine vm

# Compile Blood -> web/public/wasm/pathfinder.wasm
cd ../web
npm run build:wasm
```

### 3. Production Build

```bash
cd web
npm run build
```

---

## Brand & Assets

The **Detour** logo kit (dark/light SVG masters, monochrome variants, favicons, and usage rules) lives in [`web/public/brand/`](web/public/brand/BRAND_GUIDELINES.md).

<div align="center">
  <br />
  <sub>Built with <strong>Blood</strong>, <strong>WebAssembly</strong>, <strong>Three.js</strong>, and <strong>TypeScript</strong>.</sub>
</div>
