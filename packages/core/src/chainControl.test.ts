import { describe, expect, test } from 'vitest'
import {
  chainControlPlayer,
  createGame,
  createSeededRng,
  getCompletingMoves,
  getLegalMoves,
  greedyPlayer,
  isGameOver,
  isLineDrawn,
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

describe('chainControlPlayer', () => {
  test('returns a legal move', () => {
    const state = createGame(3, 3)
    expectLegalMove(state, chainControlPlayer(state, mulberry32(1)))
  })

  test('returns null once the game is over', () => {
    const final = playFullGame(createGame(2, 2), chainControlPlayer, greedyPlayer, mulberry32(2))
    expect(isGameOver(final)).toBe(true)
    expect(chainControlPlayer(final)).toBeNull()
  })

  test('is deterministic for a fixed seed', () => {
    const state = createGame(3, 3)
    expect(chainControlPlayer(state, mulberry32(3))).toEqual(
      chainControlPlayer(state, mulberry32(3)),
    )
  })

  test('takes an obvious box', () => {
    let state = createGame(3, 3)
    state = playMove(state, { row: 0, col: 0, direction: 'up' })
    state = playMove(state, { row: 0, col: 0, direction: 'left' })
    state = playMove(state, { row: 1, col: 0, direction: 'up' })
    const move = expectLegalMove(state, chainControlPlayer(state, mulberry32(4)))
    expect(wouldCompleteBox(state, move)).toBe(true)
  })

  test('sacrifices a two-box chain end to win control', () => {
    // Found by scanning random 4x4 endgames for non-completing replies: with a
    // two-box chain left and more to play for, giving both boxes away wins
    // control of the remainder under playout evaluation.
    const prefix: Move[] = [
      { row: 4, col: 1, direction: 'up' },
      { row: 0, col: 3, direction: 'left' },
      { row: 1, col: 1, direction: 'left' },
      { row: 4, col: 3, direction: 'up' },
      { row: 1, col: 2, direction: 'left' },
      { row: 1, col: 4, direction: 'left' },
      { row: 3, col: 1, direction: 'up' },
      { row: 0, col: 1, direction: 'left' },
      { row: 2, col: 3, direction: 'left' },
      { row: 2, col: 2, direction: 'left' },
      { row: 2, col: 1, direction: 'left' },
      { row: 1, col: 3, direction: 'left' },
      { row: 0, col: 3, direction: 'up' },
    ]
    let state = createGame(4, 4)
    for (const move of prefix) {
      state = playMove(state, move)
    }
    expect(getCompletingMoves(state).length).toBeGreaterThan(0)
    const gift = expectLegalMove(state, chainControlPlayer(state, createSeededRng(199)))
    expect(wouldCompleteBox(state, gift)).toBe(false)
    expect(gift).toEqual({ row: 1, col: 1, direction: 'up' })
  })

  test('beats greedy on 3x3', () => {
    let wins = 0
    for (let game = 0; game < 10; game++) {
      const swap = game % 2 === 1
      const playerA = swap ? greedyPlayer : chainControlPlayer
      const playerB = swap ? chainControlPlayer : greedyPlayer
      const final = playFullGame(createGame(3, 3), playerA, playerB, mulberry32(100 + game))
      const mine = swap ? final.scores[1] : final.scores[0]
      const theirs = swap ? final.scores[0] : final.scores[1]
      if (mine > theirs) {
        wins += 1
      }
    }
    expect(wins).toBeGreaterThanOrEqual(7)
  })

  test('completes games on several board sizes', () => {
    for (const [rows, cols] of [
      [2, 2],
      [3, 4],
      [4, 4],
    ]) {
      const final = playFullGame(
        createGame(rows, cols),
        chainControlPlayer,
        chainControlPlayer,
        mulberry32(rows * 17 + cols),
      )
      expect(final.scores[0] + final.scores[1]).toBe(rows * cols)
    }
  })
})
