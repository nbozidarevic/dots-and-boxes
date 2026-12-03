import { expect, test } from 'vitest'
import { createGame, playMove } from '@dots-and-boxes/core'
import { decodeGameLink, encodeGameLink } from './share'

function twoMoves() {
  let state = createGame(2, 2)
  state = playMove(state, { row: 0, col: 0, direction: 'up' })
  state = playMove(state, { row: 1, col: 1, direction: 'left' })
  return state.moves
}

test('round-trips a config and move log through the hash', () => {
  const moves = [...twoMoves()]
  const hash = encodeGameLink(
    { rows: 2, cols: 2, playerA: { kind: 'human' }, playerB: { kind: 'ai', playerId: 'greedy' } },
    moves,
  )
  expect(hash.startsWith('#game=')).toBe(true)
  expect(decodeGameLink(hash)).toEqual({
    config: {
      rows: 2,
      cols: 2,
      playerA: { kind: 'human' },
      playerB: { kind: 'ai', playerId: 'greedy' },
    },
    moves,
  })
})

test('rejects malformed hashes', () => {
  expect(decodeGameLink('')).toBeNull()
  expect(decodeGameLink('#game=')).toBeNull()
  expect(decodeGameLink('#game=!!!not-base64!!!')).toBeNull()
  expect(decodeGameLink('#other=abc')).toBeNull()
})

test('rejects invalid payloads', () => {
  const encode = (payload: unknown): string =>
    `#game=${btoa(JSON.stringify(payload)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`
  expect(decodeGameLink(encode({}))).toBeNull()
  expect(
    decodeGameLink(encode({ rows: 2, cols: 2, playerA: 'human', playerB: 'nope', moves: [] })),
  ).toBeNull()
  expect(
    decodeGameLink(encode({ rows: 0, cols: 2, playerA: 'human', playerB: 'human', moves: [] })),
  ).toBeNull()
  expect(
    decodeGameLink(
      encode({ rows: 2, cols: 2, playerA: 'human', playerB: 'human', moves: [{ nope: true }] }),
    ),
  ).toBeNull()
  // A log that cannot be replayed legally is rejected wholesale.
  expect(
    decodeGameLink(
      encode({
        rows: 2,
        cols: 2,
        playerA: 'human',
        playerB: 'human',
        moves: [
          { row: 0, col: 0, direction: 'up' },
          { row: 0, col: 0, direction: 'up' },
        ],
      }),
    ),
  ).toBeNull()
})
