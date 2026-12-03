import { useEffect } from 'react'
import { getAI } from '@dots-and-boxes/core'

interface AIModalProps {
  readonly playerId: string
  readonly onClose: () => void
}

export function AIModal({ playerId, onClose }: AIModalProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const ai = getAI(playerId)
  if (ai === null) {
    return null
  }

  return (
    <div className="modal-backdrop" data-testid="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={`How ${ai.name} reasons`}
        onClick={(event) => event.stopPropagation()}
        data-testid="ai-modal"
      >
        <h2>
          {ai.name} <span className="muted">({ai.difficulty}/5)</span>
        </h2>
        <p>{ai.details}</p>
        <div className="controls">
          <button type="button" onClick={onClose} data-testid="modal-close">
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
