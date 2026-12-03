import { getBoxOwner, isLineDrawn } from '@dots-and-boxes/core'
import type { GameState, Move } from '@dots-and-boxes/core'
import type { JSX } from 'react'
import './board.css'

interface BoardProps {
  readonly state: GameState
  readonly interactive: boolean
  readonly onMove: (move: Move) => void
}

const GAP = 40
const PAD = 18
const DOT_R = 3.5

export function Board({ state, interactive, onMove }: BoardProps) {
  const width = state.cols * GAP + PAD * 2
  const height = state.rows * GAP + PAD * 2
  const x = (col: number): number => PAD + col * GAP
  const y = (row: number): number => PAD + row * GAP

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
    lines.push(
      <line key={key} x1={x1} y1={y1} x2={x2} y2={y2} className="line-idle" data-testid={key} />,
    )
    if (interactive) {
      lines.push(
        <line
          key={`${key}-hit`}
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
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
      aria-label="Dots and boxes board"
      className="board-svg"
    >
      {boxes}
      {lines}
      {dots}
    </svg>
  )
}
