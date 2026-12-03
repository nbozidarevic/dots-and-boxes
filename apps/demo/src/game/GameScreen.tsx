import { useEffect, useState } from 'react'
import { createAlphaBetaAI } from 'dots-and-boxes-ai'
import type { Move } from 'dots-and-boxes-ai'
import { Board } from 'dots-and-boxes-ai/board'
import { Scoreboard } from './Scoreboard'
import { encodeGameLink } from './share'
import { MAX_AI_DELAY_MS, slotName, useGame } from './useGame'
import type { GameConfig } from './types'

interface GameScreenProps {
  readonly config: GameConfig
  readonly initialMoves?: readonly Move[]
  readonly onExit: () => void
}

export function GameScreen({ config, initialMoves = [], onExit }: GameScreenProps) {
  const [aiDelayMs, setAiDelayMs] = useState(250)
  const [copied, setCopied] = useState(false)
  const [hint, setHint] = useState<Move | null>(null)
  const {
    state,
    over,
    humanTurn,
    thinking,
    humanMove,
    restart,
    goTo,
    undo,
    viewIndex,
    moveTotal,
    canGoBack,
    canGoForward,
    canUndo,
  } = useGame(config, aiDelayMs, initialMoves)
  const bothHuman = config.playerA.kind === 'human' && config.playerB.kind === 'human'
  const hasAi = !bothHuman

  useEffect(() => {
    setHint(null)
  }, [state])

  const showHint = () => {
    setHint(createAlphaBetaAI({ maxDepth: 3, maxNodes: 10000 })(state))
  }
  const nameA = slotName(config.playerA, bothHuman ? 'Player 1' : 'You')
  const nameB = slotName(config.playerB, bothHuman ? 'Player 2' : 'You')
  const browsing = viewIndex !== moveTotal

  const copyLink = async () => {
    if (navigator.clipboard === undefined) {
      return
    }
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}${window.location.pathname}${encodeGameLink(config, state.moves)}`,
      )
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard unavailable; leave the button unchanged.
    }
  }

  return (
    <div className="game-screen">
      <Scoreboard state={state} nameA={nameA} nameB={nameB} />
      <div className="board-wrap">
        <Board state={state} interactive={humanTurn} onMove={humanMove} hint={hint} />
      </div>
      <div className="controls nav-row">
        <button
          type="button"
          className="ghost"
          disabled={!canGoBack}
          onClick={() => goTo(viewIndex - 1)}
          data-testid="nav-back"
        >
          ← Back
        </button>
        <span className="muted" data-testid="move-counter">
          Move {viewIndex} of {moveTotal}
        </span>
        <button
          type="button"
          className="ghost"
          disabled={!canGoForward}
          onClick={() => goTo(viewIndex + 1)}
          data-testid="nav-forward"
        >
          Forward →
        </button>
        <button
          type="button"
          className="ghost"
          disabled={!canUndo}
          onClick={undo}
          data-testid="nav-undo"
        >
          Undo
        </button>
      </div>
      {hasAi && (
        <label className="delay">
          AI move delay: {aiDelayMs} ms{' '}
          <input
            type="range"
            min={0}
            max={MAX_AI_DELAY_MS}
            step={50}
            value={aiDelayMs}
            onChange={(event) => setAiDelayMs(Number(event.target.value))}
            data-testid="ai-delay"
          />
        </label>
      )}
      <p className="status" data-testid="status" aria-live="polite">
        {browsing
          ? `Viewing move ${viewIndex} of ${moveTotal}`
          : over
            ? `${state.moves.length} moves played`
            : thinking
              ? `${state.currentPlayer === 0 ? nameA : nameB} is thinking…`
              : humanTurn
                ? 'Your move — click a line'
                : `Move ${state.moves.length + 1}`}
      </p>
      <div className="controls">
        <button type="button" onClick={restart}>
          Restart
        </button>
        {humanTurn && (
          <button type="button" className="ghost" onClick={showHint} data-testid="hint">
            Hint
          </button>
        )}
        <button type="button" className="ghost" onClick={copyLink} data-testid="copy-link">
          {copied ? 'Copied!' : 'Copy link'}
        </button>
        <button type="button" className="ghost" onClick={onExit}>
          New game
        </button>
      </div>
    </div>
  )
}
