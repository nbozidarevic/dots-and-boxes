import { useCallback, useEffect, useState } from 'react'
import { createGame, getPlayer, isGameOver, playMove } from '@dots-and-boxes/core'
import type { GameState, Move } from '@dots-and-boxes/core'
import type { GameConfig, Slot } from './types'

export const MAX_AI_DELAY_MS = 2000

export function slotIsHuman(slot: Slot): boolean {
  return slot.kind === 'human'
}

export function slotName(slot: Slot, humanLabel: string): string {
  if (slot.kind === 'human') {
    return humanLabel
  }
  return getPlayer(slot.playerId)?.name ?? slot.playerId
}

function slotFor(state: GameState, config: GameConfig): Slot {
  return state.currentPlayer === 0 ? config.playerA : config.playerB
}

export function useGame(config: GameConfig, aiDelayMs = 0) {
  const [state, setState] = useState<GameState>(() => createGame(config.rows, config.cols))
  const over = isGameOver(state)
  const humanTurn = !over && slotIsHuman(slotFor(state, config))
  const thinking = !over && !humanTurn

  useEffect(() => {
    if (!thinking) {
      return
    }
    const slot = slotFor(state, config)
    const player = slot.kind === 'ai' ? getPlayer(slot.playerId) : null
    if (player === null) {
      return
    }
    const timer = setTimeout(() => {
      setState((prev) => {
        if (isGameOver(prev)) {
          return prev
        }
        const move = player.play(prev)
        return move === null ? prev : playMove(prev, move)
      })
    }, aiDelayMs)
    return () => clearTimeout(timer)
  }, [state, config, thinking, aiDelayMs])

  const humanMove = useCallback(
    (move: Move) => {
      setState((prev) => {
        if (isGameOver(prev) || !slotIsHuman(slotFor(prev, config))) {
          return prev
        }
        try {
          return playMove(prev, move)
        } catch {
          return prev
        }
      })
    },
    [config],
  )

  const restart = useCallback(() => {
    setState(createGame(config.rows, config.cols))
  }, [config])

  return { state, over, humanTurn, thinking, humanMove, restart }
}
