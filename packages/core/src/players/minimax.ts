import type { GameState, Move, RandomFn } from '../types.js'
import type { PlayerInfo } from './index.js'
import { shuffled } from './shared.js'
import { smartGreedyPlayer } from './smartGreedy.js'

/**
 * Depth-limited minimax player with chain analysis, ported from the original
 * OptimizingGreedy behaviour. It understands sacrifices: sometimes giving the
 * opponent a box now leads to more boxes later.
 */
const UP = 0
const RIGHT = 1
const DOWN = 2
const LEFT = 3

const D_ROW = [-1, 0, 1, 0]
const D_COL = [0, 1, 0, -1]

const MAX_DEPTH = 5

/** map[row][col][dir] is true when that side of the box is drawn. */
type MapState = boolean[][][]

interface Chain {
  readonly row: number
  readonly col: number
  readonly length: number
}

interface Chains {
  readonly closed: Chain[]
  readonly open: Chain[]
}

interface ScoredMove {
  readonly move: Move | null
  readonly score: number
}

function buildMap(state: GameState): MapState {
  const map: MapState = []
  for (let row = 0; row < state.rows; row++) {
    const mapRow: boolean[][] = []
    for (let col = 0; col < state.cols; col++) {
      mapRow.push([
        state.horizontalLines[row * state.cols + col] === 1,
        state.verticalLines[row * (state.cols + 1) + col + 1] === 1,
        state.horizontalLines[(row + 1) * state.cols + col] === 1,
        state.verticalLines[row * (state.cols + 1) + col] === 1,
      ])
    }
    map.push(mapRow)
  }
  return map
}

function cloneMap(map: MapState): MapState {
  return map.map((row) => row.map((box) => [...box]))
}

function availableCount(map: MapState, row: number, col: number): number {
  let count = 0
  for (const drawn of map[row][col]) {
    if (!drawn) {
      count += 1
    }
  }
  return count
}

/** Draws the line on box (row, col)'s side, marking the neighbouring box too. */
function drawOnMap(
  map: MapState,
  rows: number,
  cols: number,
  row: number,
  col: number,
  direction: number,
): void {
  map[row][col][direction] = true
  const nextRow = row + D_ROW[direction]
  const nextCol = col + D_COL[direction]
  if (nextRow >= 0 && nextRow < rows && nextCol >= 0 && nextCol < cols) {
    map[nextRow][nextCol][(direction + 2) % 4] = true
  }
}

function drawCanonicalOnMap(map: MapState, rows: number, cols: number, move: Move): void {
  if (move.direction === 'up') {
    if (move.row < rows) {
      map[move.row][move.col][UP] = true
    }
    if (move.row > 0) {
      map[move.row - 1][move.col][DOWN] = true
    }
  } else {
    if (move.col < cols) {
      map[move.row][move.col][LEFT] = true
    }
    if (move.col > 0) {
      map[move.row][move.col - 1][RIGHT] = true
    }
  }
}

function toCanonicalMove(row: number, col: number, direction: number): Move {
  switch (direction) {
    case RIGHT:
      return { row, col: col + 1, direction: 'left' }
    case DOWN:
      return { row: row + 1, col, direction: 'up' }
    case LEFT:
      return { row, col, direction: 'left' }
    case UP:
    default:
      return { row, col, direction: 'up' }
  }
}

function firstAvailableMove(map: MapState, row: number, col: number): Move | null {
  for (let direction = UP; direction <= LEFT; direction++) {
    if (!map[row][col][direction]) {
      return toCanonicalMove(row, col, direction)
    }
  }
  return null
}

/** Counts the boxes a line would complete if drawn on the map now (0, 1 or 2). */
function completionsForLine(
  map: MapState,
  rows: number,
  cols: number,
  row: number,
  col: number,
  direction: number,
): number {
  let count = availableCount(map, row, col) === 1 ? 1 : 0
  const nextRow = row + D_ROW[direction]
  const nextCol = col + D_COL[direction]
  if (
    nextRow >= 0 &&
    nextRow < rows &&
    nextCol >= 0 &&
    nextCol < cols &&
    availableCount(map, nextRow, nextCol) === 1
  ) {
    count += 1
  }
  return count
}

function completionsForMove(map: MapState, rows: number, cols: number, move: Move): number {
  const boxes: Array<{ row: number; col: number }> =
    move.direction === 'up'
      ? [
          ...(move.row > 0 ? [{ row: move.row - 1, col: move.col }] : []),
          ...(move.row < rows ? [{ row: move.row, col: move.col }] : []),
        ]
      : [
          ...(move.col > 0 ? [{ row: move.row, col: move.col - 1 }] : []),
          ...(move.col < cols ? [{ row: move.row, col: move.col }] : []),
        ]
  return boxes.filter((box) => availableCount(map, box.row, box.col) === 1).length
}

interface GroupedLine {
  readonly row: number
  readonly col: number
  readonly direction: number
}

function groupLinesByBoxCount(map: MapState, rows: number, cols: number): GroupedLine[][] {
  const groups: GroupedLine[][] = [[], [], [], [], []]
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const own = availableCount(map, row, col)
      const above = row > 0 ? availableCount(map, row - 1, col) : 4
      const left = col > 0 ? availableCount(map, row, col - 1) : 4
      if (!map[row][col][UP]) {
        groups[Math.min(own, above)].push({ row, col, direction: UP })
      }
      if (!map[row][col][LEFT]) {
        groups[Math.min(own, left)].push({ row, col, direction: LEFT })
      }
      if (row === rows - 1 && !map[row][col][DOWN]) {
        groups[own].push({ row, col, direction: DOWN })
      }
      if (col === cols - 1 && !map[row][col][RIGHT]) {
        groups[own].push({ row, col, direction: RIGHT })
      }
    }
  }
  return groups
}

function compareChains(a: Chain, b: Chain): number {
  return b.length - a.length
}

function getAllChains(source: MapState, rows: number, cols: number): Chains {
  const map = cloneMap(source)
  const closed: Chain[] = []
  const open: Chain[] = []
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const startRow = row
      const startCol = col
      let length = 0
      let prevDirection: number | null = null
      let walkRow = row
      let walkCol = col
      for (;;) {
        if (walkRow < 0 || walkRow >= rows || walkCol < 0 || walkCol >= cols) {
          open.push({ row: startRow, col: startCol, length })
          break
        }
        if (prevDirection !== null) {
          map[walkRow][walkCol][(prevDirection + 2) % 4] = true
        }
        const available = availableCount(map, walkRow, walkCol)
        if (available === 1) {
          length += 1
          let direction = -1
          const sides = map[walkRow][walkCol]
          for (let dir = UP; dir <= LEFT; dir++) {
            if (!sides[dir]) {
              direction = dir
            }
          }
          if (direction === -1) {
            throw new Error('Unreachable: a box with one available line must have a direction')
          }
          map[walkRow][walkCol][direction] = true
          walkRow += D_ROW[direction]
          walkCol += D_COL[direction]
          prevDirection = direction
          continue
        }
        if (available === 0) {
          if (prevDirection !== null) {
            length += 1
          }
          closed.push({ row: startRow, col: startCol, length })
        } else {
          open.push({ row: startRow, col: startCol, length })
        }
        break
      }
    }
  }
  return {
    closed: closed.filter((chain) => chain.length > 0).sort(compareChains),
    open: open.filter((chain) => chain.length > 0).sort(compareChains),
  }
}

function runMinimax(state: GameState, map: MapState, depth: number, rng: RandomFn): ScoredMove {
  if (depth >= MAX_DEPTH) {
    return { move: null, score: 0 }
  }
  const { rows, cols } = state

  const groups = groupLinesByBoxCount(map, rows, cols)
  if (groups[3].length + groups[4].length > 0) {
    if (groups[1].length > 0) {
      const pick = shuffled(groups[1], rng)[0]
      const gained = completionsForLine(map, rows, cols, pick.row, pick.col, pick.direction)
      drawOnMap(map, rows, cols, pick.row, pick.col, pick.direction)
      return {
        move: toCanonicalMove(pick.row, pick.col, pick.direction),
        score: gained + runMinimax(state, map, depth + 1, rng).score,
      }
    }
    const pool = shuffled([...groups[3], ...groups[4]], rng)
    const pick = pool[0]
    drawOnMap(map, rows, cols, pick.row, pick.col, pick.direction)
    return { move: toCanonicalMove(pick.row, pick.col, pick.direction), score: 0 }
  }

  const chains = getAllChains(map, rows, cols)
  let start: Chain | null = null
  if (chains.open.length > 0) {
    if (chains.open[0].length > 2) {
      start = chains.open[0]
    } else if (chains.open[chains.open.length - 1].length < 2) {
      start = chains.open[chains.open.length - 1]
    }
  } else if (chains.closed.length > 0) {
    if (chains.closed[0].length > 4) {
      start = chains.closed[0]
    } else if (chains.closed[chains.closed.length - 1].length < 4) {
      start = chains.closed[chains.closed.length - 1]
    }
  }
  // Note: the legacy code had a further branch for "multiple chains" here, but it was
  // unreachable (it required both lists above to be empty, yet their union to be non-empty).

  if (start !== null) {
    const move = firstAvailableMove(map, start.row, start.col)
    if (move !== null) {
      const gained = completionsForMove(map, rows, cols, move)
      drawCanonicalOnMap(map, rows, cols, move)
      return { move, score: gained + runMinimax(state, map, depth + 1, rng).score }
    }
  }

  let best: ScoredMove | null = null
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      for (let dir = UP; dir <= LEFT; dir++) {
        if (map[row][col][dir]) {
          continue
        }
        if (
          dir !== UP &&
          dir !== LEFT &&
          !(dir === DOWN && row === rows - 1) &&
          !(dir === RIGHT && col === cols - 1)
        ) {
          continue
        }
        const next = cloneMap(map)
        const gained = completionsForLine(map, rows, cols, row, col, dir)
        drawOnMap(next, rows, cols, row, col, dir)
        const move = toCanonicalMove(row, col, dir)
        const candidate: ScoredMove =
          gained > 0
            ? { move, score: gained + runMinimax(state, next, depth + 1, rng).score }
            : { move, score: -runMinimax(state, next, depth + 1, rng).score }
        if (best === null || candidate.score > best.score) {
          best = candidate
        }
      }
    }
  }
  if (best !== null) {
    return best
  }
  return { move: smartGreedyPlayer(state, rng), score: 0 }
}

export function minimaxPlayer(state: GameState, rng: RandomFn = Math.random): Move | null {
  const result = runMinimax(state, buildMap(state), 1, rng)
  return result.move ?? smartGreedyPlayer(state, rng)
}

export const minimaxInfo: PlayerInfo = {
  id: 'minimax',
  name: 'Minimax',
  description:
    'Analyzes box chains and searches ahead with a depth-limited minimax evaluation to decide when sacrificing boxes pays off later.',
  difficulty: 4,
  details:
    'Minimax reasons about chains: sequences of boxes where capturing one enables capturing the next. ' +
    'It detects open and closed chains, takes boxes while fresh territory remains, and resolves murky ' +
    'endgames with a depth-limited (5 ply) minimax search that scores multi-box moves at face value. ' +
    'It plays a strong positional game on larger boards but can misjudge small, tactical endgames.',
  play: minimaxPlayer,
}
