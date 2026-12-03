import { getBoxOwner, getLegalMoves, isLineDrawn } from '../game.js'
import type { GameState, Move } from '../types.js'
import { useState } from 'react'
import type { JSX, KeyboardEvent } from 'react'

export interface BoardProps {
  readonly state: GameState
  readonly interactive: boolean
  readonly onMove: (move: Move) => void
  readonly hint?: Move | null
}

function moveKey(move: Move): string {
  return `${move.row},${move.col},${move.direction}`
}

function sameLine(a: Move, b: Move): boolean {
  return a.row === b.row && a.col === b.col && a.direction === b.direction
}

const GAP = 40
const PAD = 18
const DOT_R = 3.5
const HIT_WIDTH = 16
const HIT_PAD = 5

export function Board({ state, interactive, onMove, hint = null }: BoardProps) {
  const [focusKey, setFocusKey] = useState<string | null>(null)
  const width = state.cols * GAP + PAD * 2
  const height = state.rows * GAP + PAD * 2
  const x = (col: number): number => PAD + col * GAP
  const y = (row: number): number => PAD + row * GAP

  const legal = interactive ? getLegalMoves(state) : []
  const focusIndex = legal.findIndex((move) => moveKey(move) === focusKey)
  const focused = focusIndex >= 0 ? legal[focusIndex] : null

  const onKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    if (!interactive || legal.length === 0) {
      return
    }
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault()
      const next = focusIndex < 0 ? 0 : (focusIndex + 1) % legal.length
      setFocusKey(moveKey(legal[next]))
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault()
      const next =
        focusIndex < 0 ? legal.length - 1 : (focusIndex + legal.length - 1) % legal.length
      setFocusKey(moveKey(legal[next]))
    } else if ((event.key === 'Enter' || event.key === ' ') && focused !== null) {
      event.preventDefault()
      onMove(focused)
    }
  }

  const boxes: JSX.Element[] = []
  for (let row = 0; row < state.rows; row++) {
    for (let col = 0; col < state.cols; col++) {
      const owner = getBoxOwner(state, row, col)
      boxes.push(
        <rect
          key={`box-${row}-${col}`}
          data-testid={`box-${row}-${col}`}
          x={x(col) + 4}
          y={y(row) + 4}
          width={GAP - 8}
          height={GAP - 8}
          rx={5}
          className={owner === null ? 'box-open' : `box-owner-${owner}`}
        />,
      )
    }
  }

  const lines: JSX.Element[] = []
  const pushLine = (move: Move, x1: number, y1: number, x2: number, y2: number) => {
    const drawn = isLineDrawn(state, move)
    const key = `line-${move.row}-${move.col}-${move.direction}`
    if (drawn) {
      lines.push(
        <line key={key} x1={x1} y1={y1} x2={x2} y2={y2} className="line-drawn" data-testid={key} />,
      )
      return
    }
    const classes = ['line-idle']
    if (focused !== null && sameLine(focused, move)) {
      classes.push('line-focused')
    }
    if (hint !== null && sameLine(hint, move)) {
      classes.push('line-hint')
    }
    lines.push(
      <line
        key={key}
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        className={classes.join(' ')}
        data-testid={key}
      />,
    )
    if (interactive) {
      // Transparent rect hit areas: fill-based hit testing is unambiguous in
      // every browser, unlike transparent strokes.
      const vertical = move.direction === 'left'
      const hx = vertical ? x1 - HIT_WIDTH / 2 : Math.min(x1, x2) - HIT_PAD
      const hy = vertical ? Math.min(y1, y2) - HIT_PAD : y1 - HIT_WIDTH / 2
      const hw = vertical ? HIT_WIDTH : Math.abs(x2 - x1) + HIT_PAD * 2
      const hh = vertical ? Math.abs(y2 - y1) + HIT_PAD * 2 : HIT_WIDTH
      lines.push(
        <rect
          key={`${key}-hit`}
          x={hx}
          y={hy}
          width={hw}
          height={hh}
          className="line-hit"
          data-testid={`${key}-hit`}
          onClick={() => onMove(move)}
        />,
      )
    }
  }
  for (let row = 0; row <= state.rows; row++) {
    for (let col = 0; col < state.cols; col++) {
      pushLine({ row, col, direction: 'up' }, x(col), y(row), x(col + 1), y(row))
    }
  }
  for (let row = 0; row < state.rows; row++) {
    for (let col = 0; col <= state.cols; col++) {
      pushLine({ row, col, direction: 'left' }, x(col), y(row), x(col), y(row + 1))
    }
  }

  const dots: JSX.Element[] = []
  for (let row = 0; row <= state.rows; row++) {
    for (let col = 0; col <= state.cols; col++) {
      dots.push(
        <circle
          key={`dot-${row}-${col}`}
          data-testid={`dot-${row}-${col}`}
          cx={x(col)}
          cy={y(row)}
          r={DOT_R}
          className="dot"
        />,
      )
    }
  }

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Dots and boxes board. Arrow keys choose a line, Enter plays it."
      className="board-svg"
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={onKeyDown}
    >
      {boxes}
      {lines}
      {dots}
    </svg>
  )
}
