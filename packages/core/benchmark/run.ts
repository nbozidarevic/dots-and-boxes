import { createGame, createSeededRng, isGameOver, playMove, players } from '../src/index.js'
import type { PlayerFn } from '../src/index.js'

interface Standing {
  wins: number
  losses: number
  ties: number
  moveMs: number
  moves: number
}

function playGame(
  playerA: PlayerFn,
  playerB: PlayerFn,
  seed: number,
  timings: Map<string, Standing>,
): number[] {
  const byFn = new Map<PlayerFn, string>(players.map((player) => [player.play, player.id]))
  const rng = createSeededRng(seed)
  let state = createGame(3, 3)
  let guard = 0
  while (!isGameOver(state)) {
    const current = state.currentPlayer === 0 ? playerA : playerB
    const started = performance.now()
    const move = current(state, rng)
    const elapsed = performance.now() - started
    const id = byFn.get(current) ?? 'unknown'
    const standing = timings.get(id)
    if (standing !== undefined) {
      standing.moveMs += elapsed
      standing.moves += 1
    }
    if (move === null) {
      throw new Error('Player returned null before game over')
    }
    state = playMove(state, move)
    guard += 1
    if (guard > 500) {
      throw new Error('Game did not terminate')
    }
  }
  return [...state.scores]
}

const standings = new Map<string, Standing>(
  players.map((player) => [player.id, { wins: 0, losses: 0, ties: 0, moveMs: 0, moves: 0 }]),
)

for (let i = 0; i < players.length; i++) {
  for (let j = i + 1; j < players.length; j++) {
    for (let game = 0; game < 2; game++) {
      const swap = game === 1
      const scores = playGame(
        swap ? players[j].play : players[i].play,
        swap ? players[i].play : players[j].play,
        i * 100 + j * 10 + game,
        standings,
      )
      const scoreI = swap ? scores[1] : scores[0]
      const scoreJ = swap ? scores[0] : scores[1]
      const a = standings.get(players[i].id)
      const b = standings.get(players[j].id)
      if (a === undefined || b === undefined) {
        throw new Error('Missing standing')
      }
      if (scoreI > scoreJ) {
        a.wins += 1
        b.losses += 1
      } else if (scoreJ > scoreI) {
        b.wins += 1
        a.losses += 1
      } else {
        a.ties += 1
        b.ties += 1
      }
    }
  }
}

const rows = players
  .map((player) => {
    const standing = standings.get(player.id)
    if (standing === undefined) {
      throw new Error('Missing standing')
    }
    return { id: player.id, ...standing }
  })
  .sort((a, b) => b.wins - a.wins || a.losses - b.losses)
console.log('3x3 round-robin, 2 games per pairing:')
console.log('player          W  L  T   ms/move')
for (const row of rows) {
  console.log(
    `${row.id.padEnd(15)} ${String(row.wins).padStart(2)} ${String(row.losses).padStart(2)} ${String(row.ties).padStart(2)}   ${(row.moveMs / Math.max(1, row.moves)).toFixed(2)}`,
  )
}
