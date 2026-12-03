import { useCallback, useEffect, useRef, useState } from 'react'
import { createGame, getAI, isGameOver, playMove, serializeState } from 'dots-and-boxes-ai'
import type { GameState, Move } from 'dots-and-boxes-ai'
import type { AiWorkerMessage } from './aiWorker'
import type { GameConfig, Slot } from './types'

export const MAX_AI_DELAY_MS = 2000

export function slotIsHuman(slot: Slot): boolean {
  return slot.kind === 'human'
}

export function slotName(slot: Slot, humanLabel: string): string {
  if (slot.kind === 'human') {
    return humanLabel
  }
  return getAI(slot.playerId)?.name ?? slot.playerId
}

function slotFor(state: GameState, config: GameConfig): Slot {
  return state.currentPlayer === 0 ? config.playerA : config.playerB
}

function replayHistory(config: GameConfig, moves: readonly Move[]): GameState[] {
  const history: GameState[] = [createGame(config.rows, config.cols)]
  for (const move of moves) {
    try {
      history.push(playMove(history[history.length - 1], move))
    } catch {
      break
    }
  }
  return history
}

export function useGame(config: GameConfig, aiDelayMs = 0, initialMoves: readonly Move[] = []) {
  const [history, setHistory] = useState<GameState[]>(() => replayHistory(config, initialMoves))
  const [viewIndex, setViewIndex] = useState(initialMoves.length)
  const seqRef = useRef(0)
  const workerRef = useRef<Worker | null>(null)

  const head = history[history.length - 1]
  const state = history[viewIndex] ?? head
  const atHead = viewIndex === history.length - 1
  const over = isGameOver(state)
  const humanTurn = !over && atHead && slotIsHuman(slotFor(state, config))
  const thinking = !isGameOver(head) && atHead && !slotIsHuman(slotFor(head, config))

  useEffect(() => {
    return () => {
      workerRef.current?.terminate()
      workerRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!thinking) {
      return
    }
    const slot = slotFor(head, config)
    const playerId = slot.kind === 'ai' ? slot.playerId : null
    const ai = playerId === null ? null : getAI(playerId)
    if (ai === null || playerId === null) {
      return
    }
    const seq = ++seqRef.current
    const followFrom = history.length - 1
    const applyMove = (move: Move | null) => {
      if (seq !== seqRef.current || move === null) {
        return
      }
      setHistory((prev) => {
        try {
          return [...prev, playMove(prev[prev.length - 1], move)]
        } catch {
          return prev
        }
      })
      // Follow along unless the user browsed back while the AI was thinking.
      setViewIndex((view) => (view === followFrom ? view + 1 : view))
    }

    if (typeof Worker === 'undefined') {
      const timer = setTimeout(() => {
        if (seq !== seqRef.current) {
          return
        }
        applyMove(ai.play(head))
      }, aiDelayMs)
      return () => clearTimeout(timer)
    }
    const timer = setTimeout(() => {
      if (seq !== seqRef.current) {
        return
      }
      try {
        if (workerRef.current === null) {
          workerRef.current = new Worker(new URL('./aiWorker.ts', import.meta.url), {
            type: 'module',
          })
        }
        const worker = workerRef.current
        worker.onmessage = (event: MessageEvent<AiWorkerMessage>) => {
          const message = event.data
          if (message.kind === 'move') {
            applyMove(message.move)
          } else {
            applyMove(ai.play(head))
          }
        }
        worker.onerror = () => {
          applyMove(ai.play(head))
        }
        worker.postMessage({ state: serializeState(head), playerId })
      } catch {
        applyMove(ai.play(head))
      }
    }, aiDelayMs)
    return () => clearTimeout(timer)
  }, [head, viewIndex, history.length, config, thinking, aiDelayMs])

  const humanMove = useCallback(
    (move: Move) => {
      if (viewIndex !== history.length - 1) {
        return
      }
      if (isGameOver(head) || !slotIsHuman(slotFor(head, config))) {
        return
      }
      let next: GameState
      try {
        next = playMove(head, move)
      } catch {
        return
      }
      seqRef.current += 1
      setHistory((prev) => [...prev, next])
      setViewIndex(history.length)
    },
    [config, head, viewIndex, history.length],
  )

  const goTo = useCallback(
    (index: number) => {
      setViewIndex(Math.min(history.length - 1, Math.max(0, index)))
    },
    [history.length],
  )

  const undo = useCallback(() => {
    if (viewIndex !== history.length - 1 || history.length <= 1) {
      return
    }
    seqRef.current += 1
    setHistory((prev) => prev.slice(0, Math.max(1, prev.length - 1)))
    setViewIndex(history.length - 2)
  }, [viewIndex, history.length])

  const restart = useCallback(() => {
    seqRef.current += 1
    setHistory(replayHistory(config, initialMoves))
    setViewIndex(initialMoves.length)
  }, [config, initialMoves])

  return {
    state,
    over,
    humanTurn,
    thinking,
    humanMove,
    restart,
    goTo,
    undo,
    viewIndex,
    moveTotal: history.length - 1,
    canGoBack: viewIndex > 0,
    canGoForward: viewIndex < history.length - 1,
    canUndo: atHead && history.length > 1,
  }
}
