import type { GameState, Move, Player } from '../types.js'
import {
  countBoxSides,
  getAdjacentBoxes,
  getLegalMoves,
  isGameOver,
  playMove,
  wouldCompleteBox,
} from '../game.js'

export interface SearchOptions {
  /** Number of quiet (non-completing) plies to search; completing moves are free. */
  readonly maxDepth: number
  /** Hard cap on searched nodes; the best move found so far is kept. */
  readonly maxNodes: number
  /** Wall-clock budget in milliseconds; when it binds, the best move so far is kept. */
  readonly maxMs?: number
}

export interface ScoredMove {
  readonly move: Move
  /** Eventual score differential for the player to move, as far as the search sees. */
  readonly value: number
  /** False when a node or time budget stopped the search early. */
  readonly completed: boolean
}

type BoundFlag = 'exact' | 'lower' | 'upper'

interface TableEntry {
  readonly depth: number
  readonly value: number
  readonly flag: BoundFlag
}

/**
 * Transposition key. Only the drawn lines and the player to move matter: the
 * searched value is relative to future gains, so past box ownership is sunk.
 */
function stateKey(state: GameState): string {
  let key = `${state.rows},${state.cols},${state.currentPlayer}|`
  for (const bit of state.horizontalLines) {
    key += bit === 1 ? '1' : '0'
  }
  key += '|'
  for (const bit of state.verticalLines) {
    key += bit === 1 ? '1' : '0'
  }
  return key
}

function isSafeMove(state: GameState, move: Move): boolean {
  return getAdjacentBoxes(state, move).every((box) => countBoxSides(state, box.row, box.col) <= 1)
}

/** Orders moves so the strongest candidates (and cutoffs) come first. */
function orderMoves(state: GameState, moves: Move[]): Move[] {
  const completing: Move[] = []
  const safe: Move[] = []
  const rest: Move[] = []
  for (const move of moves) {
    if (wouldCompleteBox(state, move)) {
      completing.push(move)
    } else if (isSafeMove(state, move)) {
      safe.push(move)
    } else {
      rest.push(move)
    }
  }
  return [...completing, ...safe, ...rest]
}

/**
 * Min/max search over the root player's eventual score differential, with
 * alpha-beta pruning, a transposition table and free tactical extension through
 * forced box completions. With generous limits this solves small positions
 * exactly; otherwise the horizon value is 0 (quiet positions score nothing).
 */
export function searchBestMove(state: GameState, options: SearchOptions): ScoredMove | null {
  const legal = getLegalMoves(state)
  if (legal.length === 0) {
    return null
  }
  const rootPlayer: Player = state.currentPlayer
  const table = new Map<string, TableEntry>()
  const started = performance.now()
  let nodes = 0
  let capped = false

  function search(current: GameState, depth: number, alpha: number, beta: number): number {
    if (isGameOver(current)) {
      return 0
    }
    nodes += 1
    if (nodes > options.maxNodes) {
      capped = true
      return 0
    }
    if (options.maxMs !== undefined && performance.now() - started > options.maxMs) {
      capped = true
      return 0
    }
    const alphaOrig = alpha
    const betaOrig = beta
    const cached = table.get(stateKey(current))
    if (cached !== undefined && cached.depth >= depth) {
      if (cached.flag === 'exact') {
        return cached.value
      }
      if (cached.flag === 'lower' && cached.value > alpha) {
        alpha = cached.value
      } else if (cached.flag === 'upper' && cached.value < beta) {
        beta = cached.value
      }
      if (alpha >= beta) {
        return cached.value
      }
    }
    const maximizing = current.currentPlayer === rootPlayer
    let best = maximizing ? -Infinity : Infinity
    for (const move of orderMoves(current, getLegalMoves(current))) {
      const next = playMove(current, move)
      const gained = next.scores[current.currentPlayer] - current.scores[current.currentPlayer]
      let total: number
      if (depth === 0 && gained === 0) {
        total = 0
      } else {
        const sign = current.currentPlayer === rootPlayer ? 1 : -1
        total = sign * gained + search(next, gained > 0 ? depth : depth - 1, alpha, beta)
      }
      if (capped) {
        return 0
      }
      if (maximizing ? total > best : total < best) {
        best = total
      }
      if (maximizing) {
        if (best > alpha) {
          alpha = best
        }
      } else if (best < beta) {
        beta = best
      }
      if (alpha >= beta) {
        break
      }
    }
    let flag: BoundFlag = 'exact'
    if (best <= alphaOrig) {
      flag = 'upper'
    } else if (best >= betaOrig) {
      flag = 'lower'
    }
    table.set(stateKey(current), { depth, value: best, flag })
    return best
  }

  let bestMove: Move | null = null
  let bestValue = -Infinity
  for (const move of orderMoves(state, legal)) {
    const next = playMove(state, move)
    const gained = next.scores[rootPlayer] - state.scores[rootPlayer]
    const total =
      gained +
      search(next, gained > 0 ? options.maxDepth : options.maxDepth - 1, bestValue, Infinity)
    if (capped) {
      break
    }
    if (total > bestValue) {
      bestValue = total
      bestMove = move
    }
  }
  if (bestMove === null) {
    return null
  }
  return { move: bestMove, value: bestValue, completed: !capped }
}

/** The searched game value for the player to move (0 when the game is over). */
export function searchValue(state: GameState, options: SearchOptions): number {
  return searchBestMove(state, options)?.value ?? 0
}
