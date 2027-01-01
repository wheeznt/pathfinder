<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="web/public/brand/pathfinder-horizontal-color-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="web/public/brand/pathfinder-horizontal-color-light.svg" />
    <img alt="Pathfinder" src="web/public/brand/pathfinder-horizontal-color-dark.svg" height="56" />
  </picture>
</p>

# Pathfinder — 3D Pathfinding Algorithm Visualizer

An interactive **3D Pathfinding Algorithm Visualizer, Benchmark Suite, and A\* Chase Arena** that demonstrates how **10 classic graph search algorithms** explore grids, handle walls & weighted terrain, and discover paths—powered under the hood by **[Blood](https://github.com/anomalyco/blood)** (`v0.0.30`) compiled to standalone **WebAssembly** and rendered with **Three.js + TypeScript**.

> **Live Demo:** `https://wheeznt.github.io/pathfinder/`

---

## 10 Algorithms Included

| # | Algorithm | Data Structure | Guarantee |
|---|---|---|---|
| **01** | **A\* (A-Star)** | Binary Min-Heap ($f = g + h$) | Weighted optimal |
| **02** | **Weighted A\*** | Binary Min-Heap ($f = g + 2.5h$) | Fast, bounded near-optimal |
| **03** | **Bidirectional A\*** | Dual guided Min-Heaps | Weighted optimal |
| **04** | **Dijkstra** | Binary Min-Heap ($f = g$) | Weighted optimal |
| **05** | **SPFA (Bellman-Ford)** | Queue edge relaxation | Weighted optimal |
| **06** | **Bidirectional BFS** | Dual layer-by-layer queues | Unweighted shortest hops |
| **07** | **Breadth-First (BFS)** | FIFO Queue | Unweighted shortest hops |
| **08** | **Greedy Best-First** | Heuristic-only Min-Heap ($f = h$) | Fast probe, non-optimal |
| **09** | **Beam Search** | Memory-capped frontier ($k = 12$) | Narrow heuristic spotlight |
| **10** | **Depth-First (DFS)** | LIFO Stack | Deep corridor probe |

---

## Key Features

- **Interactive 3D Stage (Three.js `InstancedMesh`):** Draw solid walls & weighted **Mud (5×)** tiles, drag Start/Goal beacons, orbit/zoom freely in 3D, or toggle smoothly to **TOP 2D**.
- **Compare All 10 Mode (`COMPARE` / `B`):** Runs all 10 algorithms simultaneously on the current grid and compares **Visited**, **Steps**, **Total Cost**, and **Compute Time (`µs`)**. Click any row to visualize it on the 3D board.
- **Map Presets & Maze Generator:** Instant **Weighted Swamp**, **Architectural Spiral**, **Chokepoint Rooms**, and seeded **Random Mazes** (Recursive Backtracker).
- **3D A\* Chase Mode (`PLAY` / `G`):** Move the green beacon (`WASD` / Arrows) to collect amber targets while outrunning a red Hunter AI that recalculates its shortest A\* route on every move.
- **Guided Tutorials:** Built-in interactive English guides for both the 3D Studio (`GUIDE` / `?`) and Chase Arena.
- **Blood → WebAssembly Core (`16/16` unit tests passing, `0` lint findings):** All data structures and search algorithms live in `engine/*.blood` and compile to a standalone `.wasm` module with zero external imports.

---

## Controls & Shortcuts

| Action | Control |
|---|---|
| Draw / erase Walls or Mud | **Left-click & drag** on the board |
| Move Start (`S`) or Goal (`G`) | **Drag** the green or red beacon |
| Orbit 3D camera | **Right-drag**, **Shift + drag**, or drag empty space |
| Zoom | **Scroll wheel** |
| Run / Stop Visualizer | `Space` |
| Switch algorithms (`01` – `10`) | `1`–`9`, `0`, or `[` / `]` |
| Open / Close 10-Algo Compare | `B` |
| Start / Exit 3D Chase Mode | `G` / `Esc` |
| Move Player in Chase Mode | `W A S D` or Arrow keys (`R` to restart) |
| Generate Maze / Toggle 3D-2D / Clear / Guide | `M` / `V` / `C` / `?` |

---

## Local Development

### 1. Run Frontend (uses prebuilt `pathfinder.wasm`)
```bash
cd web
npm install
npm run dev
```

### 2. Test & Rebuild Blood Engine *(requires Blood `v0.0.30` + LLVM/Clang)*
```bash
cd engine
blood check
blood lint
blood test --engine vm

# Compile Blood to WebAssembly
cd ../web
npm run build:wasm
```
