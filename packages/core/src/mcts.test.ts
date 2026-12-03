import { describe, expect, test } from 'vitest'
import {
  createGame,
  createMctsAI,
  getLegalMoves,
  greedyAI,
  isGameOver,
  isLineDrawn,
  mctsAI,
  playMove,
  wouldCompleteBox,
} from './index.js'
import type { GameState, Move } from './index.js'
import { mulberry32, playFullGame } from './testUtils.js'

function expectLegalMove(state: GameState, move: Move | null): Move {
  expect(move).not.toBeNull()
  const decided = move as Move
  expect(isLineDrawn(state, decided)).toBe(false)
  expect(getLegalMoves(state)).toContainEqual(decided)
  return decided
}

describe('mctsAI', () => {
  test('returns a legal move', () => {
    const state = createGame(3, 3)
    expectLegalMove(state, mctsAI(state, mulberry32(1)))
  })

  test('returns null once the game is over', () => {
    const final = playFullGame(createGame(2, 2), mctsAI, greedyAI, mulberry32(2))
    expect(isGameOver(final)).toBe(true)
    expect(mctsAI(final)).toBeNull()
  })

  test('is deterministic for a fixed seed', () => {
    const state = createGame(3, 3)
    expect(mctsAI(state, mulberry32(3))).toEqual(mctsAI(state, mulberry32(3)))
  })

  test('takes an obvious box', () => {
    let state = createGame(3, 3)
    state = playMove(state, { row: 0, col: 0, direction: 'up' })
    state = playMove(state, { row: 0, col: 0, direction: 'left' })
    state = playMove(state, { row: 1, col: 0, direction: 'up' })
    const move = expectLegalMove(state, mctsAI(state, mulberry32(4)))
    expect(wouldCompleteBox(state, move)).toBe(true)
  })

  test('custom factories stay legal', () => {
    const state = createGame(3, 3)
    expectLegalMove(state, createMctsAI({ iterations: 10 })(state, mulberry32(5)))
    expectLegalMove(
      state,
      createMctsAI({ iterations: 50, playout: 'random' })(state, mulberry32(6)),
    )
    expectLegalMove(
      state,
      createMctsAI({ iterations: 50, playout: 'greedy', exploration: 1 })(state, mulberry32(7)),
    )
  })

  test('beats greedy on 3x3', () => {
    let wins = 0
    for (let game = 0; game < 10; game++) {
      const swap = game % 2 === 1
      const playerA = swap ? greedyAI : mctsAI
      const playerB = swap ? mctsAI : greedyAI
      const final = playFullGame(createGame(3, 3), playerA, playerB, mulberry32(200 + game))
      const mine = swap ? final.scores[1] : final.scores[0]
      const theirs = swap ? final.scores[0] : final.scores[1]
      if (mine > theirs) {
        wins += 1
      }
    }
    expect(wins).toBeGreaterThanOrEqual(7)
  })
})
