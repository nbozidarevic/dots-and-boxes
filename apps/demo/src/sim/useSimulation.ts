import { useCallback, useEffect, useRef, useState } from 'react'
import { getAI } from '@dots-and-boxes/core'
import type { SimJobMessage, SimJobRequest, SimResults } from './simWorker'
import { playSimGame } from './simWorker'

export type { SimResults }

export interface SimConfig {
  readonly rows: number
  readonly cols: number
  readonly playerAId: string
  readonly playerBId: string
  readonly games: number
}

export type SimStatus = 'idle' | 'running' | 'done'

const FALLBACK_CHUNK_GAMES = 4

export function useSimulation() {
  const [status, setStatus] = useState<SimStatus>('idle')
  const [progress, setProgress] = useState(0)
  const [results, setResults] = useState<SimResults | null>(null)
  const cancelRef = useRef(false)
  const workerRef = useRef<Worker | null>(null)

  const stopWorker = useCallback(() => {
    workerRef.current?.terminate()
    workerRef.current = null
  }, [])

  useEffect(() => {
    const cancel = cancelRef
    return () => {
      cancel.current = true
      workerRef.current?.terminate()
      workerRef.current = null
    }
  }, [])

  const cancel = useCallback(() => {
    cancelRef.current = true
    stopWorker()
  }, [stopWorker])

  const reset = useCallback(() => {
    cancelRef.current = true
    stopWorker()
    setStatus('idle')
    setProgress(0)
    setResults(null)
  }, [stopWorker])

  const runFallback = useCallback((config: SimConfig) => {
    const aiA = getAI(config.playerAId)
    const aiB = getAI(config.playerBId)
    if (aiA === null || aiB === null) {
      setStatus('idle')
      return
    }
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
      const end = Math.min(played + FALLBACK_CHUNK_GAMES, config.games)
      for (; played < end; played++) {
        const final = playSimGame(config.rows, config.cols, aiA.play, aiB.play, Math.random)
        totalA += final.scores[0]
        totalB += final.scores[1]
        if (final.scores[0] > final.scores[1]) {
          winsA += 1
        } else if (final.scores[1] > final.scores[0]) {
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

  const run = useCallback(
    (config: SimConfig) => {
      if (getAI(config.playerAId) === null || getAI(config.playerBId) === null) {
        return
      }
      cancelRef.current = false
      stopWorker()
      setStatus('running')
      setProgress(0)
      setResults(null)

      if (typeof Worker === 'undefined') {
        runFallback(config)
        return
      }
      const worker = new Worker(new URL('./simWorker.ts', import.meta.url), { type: 'module' })
      workerRef.current = worker
      worker.onmessage = (event: MessageEvent<SimJobMessage>) => {
        const message = event.data
        if (message.kind === 'progress') {
          setProgress(message.played)
        } else {
          setResults(message.results)
          setStatus('done')
          worker.terminate()
          workerRef.current = null
        }
      }
      worker.onerror = () => {
        worker.terminate()
        workerRef.current = null
        runFallback(config)
      }
      const request: SimJobRequest = {
        rows: config.rows,
        cols: config.cols,
        playerAId: config.playerAId,
        playerBId: config.playerBId,
        games: config.games,
      }
      worker.postMessage(request)
    },
    [runFallback, stopWorker],
  )

  return { status, progress, results, run, cancel, reset }
}
