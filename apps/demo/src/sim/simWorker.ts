import { createGame, getAI, isGameOver, playMove } from '@dots-and-boxes/core'
import type { AI, GameState, RandomFn } from '@dots-and-boxes/core'

export interface SimJobRequest {
  readonly rows: number
  readonly cols: number
  readonly playerAId: string
  readonly playerBId: string
  readonly games: number
}

export interface SimResults {
  readonly games: number
  readonly winsA: number
  readonly winsB: number
  readonly ties: number
  readonly avgA: number
  readonly avgB: number
  readonly msTotal: number
}

export type SimJobMessage =
  | { readonly kind: 'progress'; readonly played: number; readonly currentPct: number }
  | { readonly kind: 'done'; readonly results: SimResults }

export function playSimGame(
  rows: number,
  cols: number,
  aiA: AI,
  aiB: AI,
  rng: RandomFn,
  onMove?: (state: GameState) => void,
): GameState {
  let state = createGame(rows, cols)
  let guard = 0
  const limit = rows * cols * 4 + 10
  while (!isGameOver(state) && guard <= limit) {
    const move = (state.currentPlayer === 0 ? aiA : aiB)(state, rng)
    if (move === null) {
      break
    }
    state = playMove(state, move)
    onMove?.(state)
    guard += 1
  }
  return state
}

/** Plays every game of the request back to back, reporting progress. Pure: used by the worker and the fallback. */
export function runSimulationJob(
  request: SimJobRequest,
  rng: RandomFn,
  onProgress?: (played: number, currentPct: number) => void,
): SimResults {
  const aiA = getAI(request.playerAId)
  const aiB = getAI(request.playerBId)
  if (aiA === null || aiB === null) {
    throw new Error(`Unknown AI ids: ${request.playerAId}, ${request.playerBId}`)
  }
  const totalLines = (request.rows + 1) * request.cols + request.rows * (request.cols + 1)
  const started = performance.now()
  let winsA = 0
  let winsB = 0
  let ties = 0
  let totalA = 0
  let totalB = 0
  for (let played = 0; played < request.games; played++) {
    let lastBucket = -1
    const final = playSimGame(request.rows, request.cols, aiA.play, aiB.play, rng, (state) => {
      const pct = Math.round((state.moves.length / totalLines) * 100)
      const bucket = Math.floor(pct / 5)
      if (bucket !== lastBucket) {
        lastBucket = bucket
        onProgress?.(played, pct)
      }
    })
    totalA += final.scores[0]
    totalB += final.scores[1]
    if (final.scores[0] > final.scores[1]) {
      winsA += 1
    } else if (final.scores[1] > final.scores[0]) {
      winsB += 1
    } else {
      ties += 1
    }
    onProgress?.(played + 1, 100)
  }
  return {
    games: request.games,
    winsA,
    winsB,
    ties,
    avgA: totalA / request.games,
    avgB: totalB / request.games,
    msTotal: performance.now() - started,
  }
}

// Worker entry point. Workers have `self` but no `document`; the guard keeps this
// inert when tests import the pure functions above.
const scope = globalThis as unknown as {
  onmessage: ((event: MessageEvent<SimJobRequest>) => void) | null
  postMessage: (message: SimJobMessage) => void
}
if (typeof self !== 'undefined' && typeof document === 'undefined') {
  scope.onmessage = (event: MessageEvent<SimJobRequest>) => {
    const results = runSimulationJob(event.data, Math.random, (played, currentPct) => {
      scope.postMessage({ kind: 'progress', played, currentPct })
    })
    scope.postMessage({ kind: 'done', results })
  }
}
