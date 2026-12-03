import { isGameOver, playMove } from './index'
import type { GameState, Move, PlayerFn, RandomFn } from './index'

export function mulberry32(seed: number): RandomFn {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function totalLines(rows: number, cols: number): number {
  return (rows + 1) * cols + rows * (cols + 1)
}

/** Plays a game to completion, throwing if a player stalls or misbehaves. */
export function playFullGame(
  state: GameState,
  playerA: PlayerFn,
  playerB: PlayerFn,
  rng: RandomFn,
): GameState {
  let current = state
  let guard = 0
  while (!isGameOver(current)) {
    const move: Move | null = (current.currentPlayer === 0 ? playerA : playerB)(current, rng)
    if (move === null) {
      throw new Error('Player returned null before the game was over')
    }
    current = playMove(current, move)
    guard += 1
    if (guard > 10000) {
      throw new Error('Game did not terminate')
    }
  }
  return current
}
