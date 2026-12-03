import type { GameState, Move, Player, RandomFn } from '../types.js'
import {
  countBoxSides,
  getBoxOwner,
  getCompletingMoves,
  getLegalMoves,
  isGameOver,
  isLineDrawn,
  playMove,
  wouldCompleteBox,
} from '../game.js'
import { createSeededRng } from '../rng.js'
import type { PlayerInfo } from './index.js'
import { searchBestMove } from './search.js'
import { smartGreedyPlayer } from './smartGreedy.js'

const GIFT_PLAYOUTS = 50
const EXACT_ENDGAME_LINES = 12
const EXACT_BUDGET = { maxDepth: 64, maxNodes: 1_000_000 }
const SEARCH_BUDGET = { maxDepth: 6, maxNodes: 50_000 }

interface TakeSequence {
  readonly takes: Move[]
  readonly boxesTaken: number
  readonly end: GameState
}

function boxesOf(state: GameState, move: Move): Array<{ row: number; col: number }> {
  if (move.direction === 'up') {
    return [
      ...(move.row > 0 ? [{ row: move.row - 1, col: move.col }] : []),
      ...(move.row < state.rows ? [{ row: move.row, col: move.col }] : []),
    ]
  }
  return [
    ...(move.col > 0 ? [{ row: move.row, col: move.col - 1 }] : []),
    ...(move.col < state.cols ? [{ row: move.row, col: move.col }] : []),
  ]
}

/** Boxes with exactly one undrawn side, as "row,col" keys. */
function takeableBoxes(state: GameState): Set<string> {
  const takeable = new Set<string>()
  for (let row = 0; row < state.rows; row++) {
    for (let col = 0; col < state.cols; col++) {
      if (countBoxSides(state, row, col) === 3) {
        takeable.add(`${row},${col}`)
      }
    }
  }
  return takeable
}

/**
 * Simulates forced captures starting with a move, staying inside the chain it
 * starts: each further take must capture a box the takes enabled (one that
 * became takeable along the way), so adjacent but independent boxes stay out.
 */
function forcedTakes(state: GameState, first: Move): TakeSequence {
  const me = state.currentPlayer
  let current = playMove(state, first)
  const takes: Move[] = [first]
  const enabled = takeableBoxes(current)
  for (const key of takeableBoxes(state)) {
    enabled.delete(key)
  }
  for (;;) {
    const next = getCompletingMoves(current).find((move) =>
      boxesOf(current, move).some(
        (box) =>
          enabled.has(`${box.row},${box.col}`) && countBoxSides(current, box.row, box.col) === 3,
      ),
    )
    if (next === undefined) {
      break
    }
    const before = takeableBoxes(current)
    current = playMove(current, next)
    takes.push(next)
    for (const key of takeableBoxes(current)) {
      if (!before.has(key)) {
        enabled.add(key)
      }
    }
  }
  return { takes, boxesTaken: current.scores[me] - state.scores[me], end: current }
}

function sameLine(a: Move, b: Move): boolean {
  return a.row === b.row && a.col === b.col && a.direction === b.direction
}

/**
 * Builds the "loony" gift for a two-box chain end: instead of taking the last
 * two boxes, draws the far side of the final box so the opponent takes both
 * and must move first afterwards. Returns null when no safe gift exists.
 */
function giftMove(state: GameState, takes: TakeSequence): Move | null {
  if (takes.boxesTaken !== 2 || takes.takes.length < 2) {
    return null
  }
  const first = takes.takes[0]
  const second = takes.takes[1]
  const afterFirst = playMove(state, first)
  const probe = playMove(afterFirst, second)
  const completedBySecond: Array<{ row: number; col: number }> = []
  for (let row = 0; row < state.rows; row++) {
    for (let col = 0; col < state.cols; col++) {
      if (getBoxOwner(afterFirst, row, col) === null && getBoxOwner(probe, row, col) !== null) {
        completedBySecond.push({ row, col })
      }
    }
  }
  if (completedBySecond.length !== 1) {
    return null
  }
  // The gift is the final box's other missing side: drawing it makes the box
  // takeable without completing it, so the opponent takes the last two boxes
  // and must move first afterwards. The chain-facing side (the first take's
  // line) would complete the first box instead, so it is excluded.
  const target = completedBySecond[0]
  const sides: Move[] = [
    { row: target.row, col: target.col, direction: 'up' },
    { row: target.row + 1, col: target.col, direction: 'up' },
    { row: target.row, col: target.col, direction: 'left' },
    { row: target.row, col: target.col + 1, direction: 'left' },
  ]
  for (const side of sides) {
    if (!sameLine(side, first) && !isLineDrawn(state, side) && !wouldCompleteBox(state, side)) {
      return side
    }
  }
  return null
}

/**
 * Average endgame score differential for `perspective` when both sides continue
 * with smart-greedy play. Used to judge sacrifices the exact solver cannot reach.
 */
function playoutValue(start: GameState, perspective: Player, rng: RandomFn): number {
  let total = 0
  for (let i = 0; i < GIFT_PLAYOUTS; i++) {
    const playoutRng = createSeededRng(Math.floor(rng() * 2 ** 31))
    let current = start
    while (!isGameOver(current)) {
      const move = smartGreedyPlayer(current, playoutRng)
      if (move === null) {
        break
      }
      current = playMove(current, move)
    }
    total += current.scores[perspective] - current.scores[(1 - perspective) as Player]
  }
  return total / GIFT_PLAYOUTS
}

export function chainControlPlayer(state: GameState, rng: RandomFn = Math.random): Move | null {
  // Small endgames are solved exactly.
  if (getLegalMoves(state).length <= EXACT_ENDGAME_LINES) {
    return searchBestMove(state, EXACT_BUDGET)?.move ?? smartGreedyPlayer(state, rng)
  }
  // A two-box chain end with more to play for is the classic sacrifice spot:
  // giving away both boxes can win control of everything after.
  const completing = getCompletingMoves(state)
  if (completing.length > 0) {
    const options = completing
      .map((move) => ({ move, takes: forcedTakes(state, move) }))
      .sort((a, b) => a.takes.boxesTaken - b.takes.boxesTaken)
    const chosen = options[0]
    if (chosen.takes.boxesTaken === 2) {
      const gift = giftMove(state, chosen.takes)
      if (gift !== null && !isGameOver(chosen.takes.end)) {
        // Playout differentials already include the boxes taken so far.
        const takeTotal = playoutValue(chosen.takes.end, state.currentPlayer, rng)
        const giftTotal = playoutValue(playMove(state, gift), state.currentPlayer, rng)
        if (giftTotal > takeTotal) {
          return gift
        }
      }
    }
  }
  return searchBestMove(state, SEARCH_BUDGET)?.move ?? smartGreedyPlayer(state, rng)
}

export const chainControlInfo: PlayerInfo = {
  id: 'chain-control',
  name: 'Chain Control',
  description:
    'Searches like alpha-beta, solves small endgames exactly, and sacrifices the last two boxes of a chain whenever playouts show the sacrifice wins control.',
  difficulty: 5,
  details:
    'Chain Control plays the endgame the way theory says to. Positions with 12 or fewer lines left are ' +
    'solved exactly by game-tree search. Earlier, when a chain is down to its last two boxes, it compares ' +
    'taking them against the classic loony sacrifice — giving both boxes away so the opponent must move ' +
    'first afterwards — judging the options with 50 smart-greedy playouts each. All other moves come from ' +
    'the same search alpha-beta uses.',
  play: chainControlPlayer,
}
