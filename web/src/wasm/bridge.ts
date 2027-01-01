export const enum CellType {
  Empty = 0,
  Wall = 1,
  Mud = 2,
}

export const enum AlgoId {
  BFS = 0,
  DFS = 1,
  Dijkstra = 2,
  AStar = 3,
}

export interface Pos {
  row: number
  col: number
}

export interface SolveOutput {
  found: boolean
  visited: Uint32Array
  path: Uint32Array
  computeMs: number
}

interface BloodWasmExports {
  memory: WebAssembly.Memory
  __wasm_call_ctors?: () => void
  blood_alloc: (size: number, align: number) => number
  blood_free: (ptr: number, size: number) => void
  wasm_solve: (
    algoId: number,
    width: number,
    height: number,
    startR: number,
    startC: number,
    goalR: number,
    goalC: number,
    cellsPtr: number,
    cellsLen: number,
    visitedPtr: number,
    visitedLen: number,
    pathPtr: number,
    pathLen: number,
    countsPtr: number,
    countsLen: number,
  ) => number
}

/**
 * Type-safe bridge antara TypeScript frontend dan engine Blood WebAssembly.
 * Mengelola alokasi & dealokasi memori scratch di WASM (blood_alloc / blood_free).
 */
export class PathfinderEngine {
  private readonly exports: BloodWasmExports
  public readonly binarySizeBytes: number

  private constructor(exports: BloodWasmExports, binarySizeBytes: number) {
    this.exports = exports
    this.binarySizeBytes = binarySizeBytes
  }

  static async load(wasmUrl = './wasm/pathfinder.wasm'): Promise<PathfinderEngine> {
    const response = await fetch(wasmUrl)
    if (!response.ok) {
      throw new Error(`Gagal memuat ${wasmUrl} (HTTP ${response.status})`)
    }
    const bytes = await response.arrayBuffer()
    const { instance } = await WebAssembly.instantiate(bytes, {})
    const exports = instance.exports as unknown as BloodWasmExports

    if (typeof exports.__wasm_call_ctors === 'function') {
      exports.__wasm_call_ctors()
    }

    return new PathfinderEngine(exports, bytes.byteLength)
  }

  solve(
    algoId: AlgoId,
    width: number,
    height: number,
    start: Pos,
    goal: Pos,
    cells: Uint8Array,
  ): SolveOutput {
    const total = width * height
    if (cells.length < total) {
      throw new Error(`Buffer cells terlalu kecil: ${cells.length} < ${total}`)
    }

    const e = this.exports
    const cellsBytes = total
    const idxBufBytes = total * 4
    const countsBytes = 8 // 2 x u32

    const cellsPtr = e.blood_alloc(cellsBytes, 16) >>> 0
    const visitedPtr = e.blood_alloc(idxBufBytes, 16) >>> 0
    const pathPtr = e.blood_alloc(idxBufBytes, 16) >>> 0
    const countsPtr = e.blood_alloc(countsBytes, 16) >>> 0

    if (!cellsPtr || !visitedPtr || !pathPtr || !countsPtr) {
      if (cellsPtr) e.blood_free(cellsPtr, cellsBytes)
      if (visitedPtr) e.blood_free(visitedPtr, idxBufBytes)
      if (pathPtr) e.blood_free(pathPtr, idxBufBytes)
      if (countsPtr) e.blood_free(countsPtr, countsBytes)
      throw new Error('Alokasi memori Blood WASM gagal')
    }

    try {
      // Salin grid JS ke memori linear WASM
      new Uint8Array(e.memory.buffer, cellsPtr, total).set(cells.subarray(0, total))

      // Panggil fungsi Blood yang di-export dan ukur waktu eksekusi murninya
      const t0 = performance.now()
      const foundFlag =
        e.wasm_solve(
          algoId,
          width,
          height,
          start.row,
          start.col,
          goal.row,
          goal.col,
          cellsPtr,
          total,
          visitedPtr,
          total,
          pathPtr,
          total,
          countsPtr,
          2,
        ) >>> 0
      const computeMs = performance.now() - t0

      // Refresh view memory.buffer (aman jika WASM memicu memory.grow)
      const counts = new Uint32Array(e.memory.buffer, countsPtr, 2)
      const visitedLen = counts[0]
      const pathLen = counts[1]

      // Copy hasil ke array JS sebelum membebaskan memori WASM
      const visited = new Uint32Array(e.memory.buffer, visitedPtr, visitedLen).slice()
      const path = new Uint32Array(e.memory.buffer, pathPtr, pathLen).slice()

      return {
        found: foundFlag === 1,
        visited,
        path,
        computeMs,
      }
    } finally {
      e.blood_free(cellsPtr, cellsBytes)
      e.blood_free(visitedPtr, idxBufBytes)
      e.blood_free(pathPtr, idxBufBytes)
      e.blood_free(countsPtr, countsBytes)
    }
  }
}
