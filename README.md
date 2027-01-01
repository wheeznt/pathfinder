# Pathfinder — Blood WebAssembly 3D Visualizer & Chase Arena

An interactive **3D Pathfinding Visualizer, Benchmark Suite, and Real-Time A\* Chase Mini-Game** whose entire algorithmic engine is written in **[Blood](https://github.com/anomalyco/blood)** (`v0.0.30`), compiled to a standalone **~28 KB WebAssembly** module, and rendered on an editorial 3D architectural stage with **Three.js + TypeScript**.

> **Live Demo:** `https://wheeznt.github.io/pathfinder/` *(enable GitHub Pages → Source: GitHub Actions)*

---

## Highlights (V2)

- **Core Engine in Blood → WebAssembly (zero external imports):**
  - **01 A\*** — Binary Min-Heap + Manhattan Heuristic (optimal weighted path, fewest visited nodes)
  - **02 Dijkstra** — Binary Min-Heap (optimal weighted path avoiding Mud 5×)
  - **03 Bidirectional BFS** — Dual layer-by-layer queues meeting in the middle (shortest unweighted hops, half the scan)
  - **04 BFS** — FIFO Queue (shortest unweighted hop count)
  - **05 Greedy Best-First** — Heuristic-only Min-Heap (fast probe toward goal, non-optimal around walls/mud)
  - **06 DFS** — LIFO Stack (deep corridor probe for visual comparison)
  - **Maze & Map Presets** — Iterative Recursive Backtracker (`xorshift64` PRNG) + 3 curated architectural presets (**Swamp**, **Spiral**, **Chokepoint Rooms**)
- **Compare Benchmark Mode (`COMPARE` / `B`):**
  - Runs all 6 Blood WASM algorithms on the current grid simultaneously and displays an editorial comparison table of **Visited**, **Steps**, **Total Cost**, and **Blood WASM Compute Time (`µs`)**. Click any row to visualize it on the 3D board.
- **3D Chase Mini-Game (`PLAY` / `G`):**
  - Move the green Player beacon with `WASD` / Arrow keys to collect golden Amber nodes while dodging the red Hunter AI—whose pursuit path recalculates in real time via **Blood WASM A\*** on every step (with Mud 5× slowing both sides!).
- **Editorial 3D Stage (Three.js):**
  - Single-draw-call `InstancedMesh` rendering (`35 × 19` grid), spring-animated wall extrusions, recessed Mud 5× slabs, floating beacons, glowing 3D path beam, orbit camera, zoom, and smooth `ISO 3D` / `TOP 2D` toggle.
- **Verified with Blood Unit Tests (`14/14` passing):**
  - Automated tests for `Grid`, `MinHeap`, `BFS`, `DFS`, `Dijkstra`, `A*`, `Greedy`, `Bidirectional BFS`, `Maze Generator`, and all 3 `Presets`.

---

## Architecture

```text
pathfinder/
├── engine/                       # Core algorithmic engine (100% Blood -> WASM)
│   ├── package.blood             # Blood manifest & FFI symbol exports
│   ├── lib.blood                 # Shared types: Cell, Pos, SearchResult
│   ├── grid.blood                # Flat 1D row-major Grid & 4-way neighbor lookup
│   ├── heap.blood                # Binary Min-Heap (Priority Queue)
│   ├── bfs.blood                 # BFS + shared path reconstruction
│   ├── algo.blood                # DFS, Dijkstra, A*, Greedy, Bidirectional BFS
│   ├── maze.blood                # Seeded Recursive Backtracker maze generator
│   ├── presets.blood             # Curated Swamp, Spiral, and Rooms map presets
│   ├── wasm_api.blood            # @export("wasm_solve" | "wasm_generate_maze" | "wasm_generate_preset")
│   ├── bfs_tests.blood           # Grid & BFS unit tests
│   └── algo_tests.blood          # Min-Heap, DFS, Dijkstra, A*, Greedy, Bi-BFS, Maze & Preset tests
│
└── web/                          # Frontend app (Vite + TypeScript + Three.js)
    ├── public/wasm/              # Compiled pathfinder.wasm
    └── src/
        ├── wasm/bridge.ts        # Type-safe Blood WASM memory, solve, benchmark & map wrapper
        ├── renderer/board3d.ts   # Three.js InstancedMesh 3D board, Chase beacons & raycasting
        ├── style.css             # Editorial Swiss/minimalist HUD styling
        └── main.ts               # Visualizer, Compare panel, Chase gameplay & keyboard controls
```

---

## Controls & Shortcuts

| Action | Control |
|---|---|
| Draw / erase Walls or Mud | **Left-click & drag** on the board |
| Move Start (`S`) or Goal (`G`) | **Drag** the green or red beacon |
| Orbit 3D camera | **Right-drag**, **Shift + drag**, or drag empty background |
| Zoom | **Scroll wheel** |
| Run / Stop Visualizer | `Space` |
| Open / Close Compare Benchmark | `B` |
| Start / Exit 3D Chase Mode | `G` / `Esc` |
| Move Player in Chase Mode | `W A S D` or Arrow keys (`R` to restart) |
| Generate Maze | `M` |
| Toggle `ISO 3D` / `TOP 2D` | `V` |
| Clear overlay | `C` |
| Switch algorithms (`A*` .. `DFS`) | `1` – `6` |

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
