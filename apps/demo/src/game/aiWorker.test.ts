import { expect, test } from 'vitest'
import { createGame, playMove, serializeState } from '@dots-and-boxes/core'
import { computeAiMove } from './aiWorker'

test('computes a legal move for the requested AI', () => {
  const state = createGame(2, 2)
  const message = computeAiMove({ state: serializeState(state), playerId: 'smart-greedy' })
  expect(message.kind).toBe('move')
  if (message.kind === 'move') {
    expect(message.move).not.toBeNull()
  }
})

test('returns null moves for finished games', () => {
  let state = createGame(1, 1)
  for (const move of [
    { row: 0, col: 0, direction: 'up' },
    { row: 0, col: 0, direction: 'left' },
    { row: 0, col: 1, direction: 'left' },
    { row: 1, col: 0, direction: 'up' },
  ] as const) {
    state = playMove(state, move)
  }
  expect(computeAiMove({ state: serializeState(state), playerId: 'random' })).toEqual({
    kind: 'move',
    move: null,
  })
})

test('reports unknown AIs and corrupt states as errors', () => {
  expect(computeAiMove({ state: serializeState(createGame(2, 2)), playerId: 'nope' }).kind).toBe(
    'error',
  )
  expect(computeAiMove({ state: 'garbage', playerId: 'random' }).kind).toBe('error')
})
