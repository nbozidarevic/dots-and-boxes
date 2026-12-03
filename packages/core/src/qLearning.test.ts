import { describe, expect, test } from 'vitest'
import {
  createGame,
  createQLearningAI,
  getLegalMoves,
  greedyAI,
  isGameOver,
  isLineDrawn,
  playMove,
  qLearningAI,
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

describe('qLearningAI', () => {
  test('returns a legal move', () => {
    const state = createGame(3, 3)
    expectLegalMove(state, qLearningAI(state, mulberry32(1)))
  })

  test('returns null once the game is over', () => {
    const final = playFullGame(createGame(2, 2), qLearningAI, greedyAI, mulberry32(2))
    expect(isGameOver(final)).toBe(true)
    expect(qLearningAI(final)).toBeNull()
  })

  test('is deterministic for a fixed seed', () => {
    const state = createGame(3, 3)
    expect(qLearningAI(state, mulberry32(3))).toEqual(qLearningAI(state, mulberry32(3)))
  })

  test('takes an obvious box', () => {
    let state = createGame(3, 3)
    state = playMove(state, { row: 0, col: 0, direction: 'up' })
    state = playMove(state, { row: 0, col: 0, direction: 'left' })
    state = playMove(state, { row: 1, col: 0, direction: 'up' })
    const move = expectLegalMove(state, qLearningAI(state, mulberry32(4)))
    expect(wouldCompleteBox(state, move)).toBe(true)
  })

  test('custom weights change decisions', () => {
    let state = createGame(3, 3)
    state = playMove(state, { row: 0, col: 0, direction: 'up' })
    state = playMove(state, { row: 0, col: 0, direction: 'left' })
    state = playMove(state, { row: 1, col: 0, direction: 'up' })
    const boxHater = createQLearningAI([0, -10, 0])
    const move = expectLegalMove(state, boxHater(state, mulberry32(5)))
    expect(wouldCompleteBox(state, move)).toBe(false)
  })

  test('beats greedy on 3x3', () => {
    let wins = 0
    for (let game = 0; game < 20; game++) {
      const swap = game % 2 === 1
      const aiA = swap ? greedyAI : qLearningAI
      const aiB = swap ? qLearningAI : greedyAI
      const final = playFullGame(createGame(3, 3), aiA, aiB, mulberry32(game * 43 + 3))
      const mine = swap ? final.scores[1] : final.scores[0]
      const theirs = swap ? final.scores[0] : final.scores[1]
      if (mine > theirs) {
        wins += 1
      }
    }
    expect(wins).toBeGreaterThanOrEqual(12)
  })
})
