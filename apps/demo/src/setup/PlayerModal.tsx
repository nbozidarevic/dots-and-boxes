import { useEffect } from 'react'
import { getPlayer } from '@dots-and-boxes/core'

interface PlayerModalProps {
  readonly playerId: string
  readonly onClose: () => void
}

export function PlayerModal({ playerId, onClose }: PlayerModalProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const player = getPlayer(playerId)
  if (player === null) {
    return null
  }

  return (
    <div className="modal-backdrop" data-testid="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={`How ${player.name} reasons`}
        onClick={(event) => event.stopPropagation()}
        data-testid="player-modal"
      >
        <h2>
          {player.name} <span className="muted">({player.difficulty}/5)</span>
        </h2>
        <p>{player.details}</p>
        <div className="controls">
          <button type="button" onClick={onClose} data-testid="modal-close">
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
