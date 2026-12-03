import { describe, expect, test } from 'vitest'
import {
  createDeepeningAI,
  createGame,
  deepeningAI,
  getLegalMoves,
  isGameOver,
  isLineDrawn,
  playMove,
  wouldCompleteBox,
} from './index'
import type { GameState, Move } from './index'
import { mulberry32, playFullGame } from './testUtils'

function expectLegalMove(state: GameState, move: Move | null): Move {
  expect(move).not.toBeNull()
  const decided = move as Move
  expect(isLineDrawn(state, decided)).toBe(false)
  expect(getLegalMoves(state)).toContainEqual(decided)
  return decided
}

const bounded = createDeepeningAI({ timeMs: 60_000, maxDepth: 2 })

describe('deepeningAI', () => {
  test('returns a legal move', () => {
    const state = createGame(3, 3)
    expectLegalMove(state, bounded(state, mulberry32(1)))
  })

  test('returns null once the game is over', () => {
    const final = playFullGame(createGame(2, 2), bounded, bounded, mulberry32(2))
    expect(isGameOver(final)).toBe(true)
    expect(bounded(final)).toBeNull()
  })

  test('is deterministic when the budget never binds', () => {
    const state = createGame(3, 3)
    expect(bounded(state, mulberry32(3))).toEqual(bounded(state, mulberry32(3)))
  })

  test('takes an obvious box', () => {
    let state = createGame(3, 3)
    state = playMove(state, { row: 0, col: 0, direction: 'up' })
    state = playMove(state, { row: 0, col: 0, direction: 'left' })
    state = playMove(state, { row: 1, col: 0, direction: 'up' })
    const move = expectLegalMove(state, bounded(state, mulberry32(4)))
    expect(wouldCompleteBox(state, move)).toBe(true)
  })

  test('falls back to smart-greedy when time expires immediately', () => {
    const instant = createDeepeningAI({ timeMs: 0, maxDepth: 64 })
    const state = createGame(3, 3)
    expectLegalMove(state, instant(state, mulberry32(5)))
  })

  test('default budget finishes a 2x2 game', () => {
    const final = playFullGame(createGame(2, 2), deepeningAI, deepeningAI, mulberry32(6))
    expect(final.scores[0] + final.scores[1]).toBe(4)
  }, 30000)
})
