# Pathfinder — Blood WebAssembly 3D Visualizer

An interactive **3D Pathfinding & Maze Visualizer** whose entire algorithmic engine is written in **[Blood](https://github.com/anomalyco/blood)** (`v0.0.30`), compiled to a standalone **18.5 KB WebAssembly** module, and rendered on an editorial 3D architectural stage with **Three.js + TypeScript**.

> **Live Demo:** `https://wheeznt.github.io/pathfinder/` *(enable GitHub Pages → Source: GitHub Actions)*

---

## Highlights

- **Core Engine in Blood → WebAssembly (`18.5 KB`, zero external imports):**
  - **A\*** (Binary Min-Heap + Manhattan Heuristic — optimal weighted path, fewest visited nodes)
  - **Dijkstra** (Binary Min-Heap — optimal weighted path avoiding Mud 5× tiles)
  - **BFS** (FIFO Queue — shortest unweighted hop count)
  - **DFS** (LIFO Stack — deep corridor exploration for visual comparison)
  - **Maze Generator** (Iterative Recursive Backtracker with deterministic `xorshift64` PRNG + loop openings)
- **3D Architectural Stage (Three.js):**
  - Single-draw-call `InstancedMesh` rendering (`35 × 19` grid) with spring-animated extrusions, scan wave ripples, recessed Mud 5× terrain, floating Start/Goal beacons, and a glowing 3D path beam.
  - Full 3D raycasted drawing (Walls & Mud 5×), drag-to-move Start/Goal, orbit camera, zoom, and smooth `ISO 3D` / `TOP 2D` toggle.
- **Verified with Blood Unit Tests (`11/11` passing):**
  - Verifies Min-Heap ordering, wall avoidance, shortest-path optimality, weighted Mud detours (Dijkstra & A\* vs BFS), A\* efficiency vs Dijkstra, and guaranteed maze solvability.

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
│   ├── algo.blood                # DFS, Dijkstra, A*, Manhattan heuristic & path cost
│   ├── maze.blood                # Seeded Recursive Backtracker maze generator
│   ├── wasm_api.blood            # @export("wasm_solve") & @export("wasm_generate_maze")
│   ├── bfs_tests.blood           # Grid & BFS unit tests
│   └── algo_tests.blood          # Min-Heap, DFS, Dijkstra, A*, & Maze unit tests
│
└── web/                          # Frontend app (Vite + TypeScript + Three.js)
    ├── public/wasm/              # Compiled pathfinder.wasm (18.5 KB)
    └── src/
        ├── wasm/bridge.ts        # Type-safe Blood WASM memory & call wrapper
        ├── renderer/board3d.ts   # Three.js InstancedMesh 3D board & raycasting
        ├── style.css             # Editorial Swiss/minimalist HUD styling
        └── main.ts               # State controller, animation loop & shortcuts
```

### Data Flow

```text
User draws on 3D Board (Three.js Raycaster)
  └─▶ Uint8Array grid copied into Blood WASM linear memory (blood_alloc)
        └─▶ Blood runs A* / Dijkstra / BFS / DFS in microseconds
              └─▶ Returns visited[] + path[] + totalCost
                    └─▶ Three.js animates 3D ripple waves & glowing path beam
```

---

## Controls & Shortcuts

| Action | Control |
|---|---|
| Draw / erase Walls or Mud | **Left-click & drag** on the board |
| Move Start (`S`) or Goal (`G`) | **Drag** the green or red beacon |
| Orbit 3D camera | **Right-drag**, **Shift + drag**, or drag empty background |
| Zoom | **Scroll wheel** |
| Run / Stop | `Space` |
| Generate Maze | `M` |
| Toggle `ISO 3D` / `TOP 2D` | `V` |
| Clear search overlay | `C` |
| Switch algorithms (`A*`, `Dijkstra`, `BFS`, `DFS`) | `1`, `2`, `3`, `4` |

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
