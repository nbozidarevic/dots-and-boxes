import { deserializeState, getAI, isGameOver } from '@dots-and-boxes/core'
import type { Move } from '@dots-and-boxes/core'

export interface AiWorkerRequest {
  readonly state: string
  readonly playerId: string
}

export type AiWorkerMessage =
  | { readonly kind: 'move'; readonly move: Move | null }
  | { readonly kind: 'error'; readonly message: string }

export function computeAiMove(request: AiWorkerRequest): AiWorkerMessage {
  try {
    const ai = getAI(request.playerId)
    if (ai === null) {
      return { kind: 'error', message: `Unknown AI id: ${request.playerId}` }
    }
    const state = deserializeState(request.state)
    if (isGameOver(state)) {
      return { kind: 'move', move: null }
    }
    return { kind: 'move', move: ai.play(state) }
  } catch (error) {
    return { kind: 'error', message: error instanceof Error ? error.message : String(error) }
  }
}

// Worker entry point. Guarded so tests can import the pure function above.
const scope = globalThis as unknown as {
  onmessage: ((event: MessageEvent<AiWorkerRequest>) => void) | null
  postMessage: (message: AiWorkerMessage) => void
}
if (typeof self !== 'undefined' && typeof document === 'undefined') {
  scope.onmessage = (event: MessageEvent<AiWorkerRequest>) => {
    scope.postMessage(computeAiMove(event.data))
  }
}
