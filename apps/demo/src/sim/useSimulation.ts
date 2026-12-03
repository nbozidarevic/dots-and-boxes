import { useCallback, useEffect, useRef, useState } from 'react'
import { createGame, getPlayer, isGameOver, playMove } from '@dots-and-boxes/core'

export interface SimConfig {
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

export type SimStatus = 'idle' | 'running' | 'done'

const CHUNK_GAMES = 4

export function useSimulation() {
  const [status, setStatus] = useState<SimStatus>('idle')
  const [progress, setProgress] = useState(0)
  const [results, setResults] = useState<SimResults | null>(null)
  const cancelRef = useRef(false)

  useEffect(() => {
    return () => {
      cancelRef.current = true
    }
  }, [])

  const cancel = useCallback(() => {
    cancelRef.current = true
  }, [])

  const run = useCallback((config: SimConfig) => {
    const playerA = getPlayer(config.playerAId)
    const playerB = getPlayer(config.playerBId)
    if (playerA === null || playerB === null) {
      return
    }
    cancelRef.current = false
    setStatus('running')
    setProgress(0)
    setResults(null)

    let played = 0
    let winsA = 0
    let winsB = 0
    let ties = 0
    let totalA = 0
    let totalB = 0
    const started = performance.now()

    const chunk = () => {
      if (cancelRef.current) {
        setStatus('idle')
        return
      }
      const end = Math.min(played + CHUNK_GAMES, config.games)
      for (; played < end; played++) {
        let state = createGame(config.rows, config.cols)
        let guard = 0
        while (!isGameOver(state)) {
          const move = (state.currentPlayer === 0 ? playerA : playerB).play(state)
          if (move === null) {
            break
          }
          state = playMove(state, move)
          guard += 1
          if (guard > config.rows * config.cols * 4 + 10) {
            break
          }
        }
        totalA += state.scores[0]
        totalB += state.scores[1]
        if (state.scores[0] > state.scores[1]) {
          winsA += 1
        } else if (state.scores[1] > state.scores[0]) {
          winsB += 1
        } else {
          ties += 1
        }
      }
      setProgress(played)
      if (played >= config.games) {
        setResults({
          games: config.games,
          winsA,
          winsB,
          ties,
          avgA: totalA / config.games,
          avgB: totalB / config.games,
          msTotal: performance.now() - started,
        })
        setStatus('done')
        return
      }
      setTimeout(chunk, 0)
    }
    setTimeout(chunk, 0)
  }, [])

  return { status, progress, results, run, cancel }
}
