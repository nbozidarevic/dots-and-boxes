import { render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import App from './App.tsx'
import { encodeGameLink } from './game/share.js'

afterEach(() => {
  window.location.hash = ''
})

test('renders the heading', () => {
  render(<App />)
  expect(screen.getByRole('heading', { name: 'Dots & Boxes' })).toBeInTheDocument()
})

test('opens the setup screen by default', () => {
  render(<App />)
  expect(screen.getByTestId('setup-start')).toBeInTheDocument()
})

test('a shared link opens the game at its position', () => {
  window.location.hash = encodeGameLink(
    { rows: 2, cols: 2, playerA: { kind: 'human' }, playerB: { kind: 'human' } },
    [
      { row: 0, col: 0, direction: 'up' },
      { row: 1, col: 1, direction: 'left' },
    ],
  )
  const { container } = render(<App />)
  expect(container.querySelectorAll('.line-drawn')).toHaveLength(2)
  expect(screen.getByTestId('move-counter')).toHaveTextContent('Move 2 of 2')
  expect(screen.queryByTestId('setup-start')).not.toBeInTheDocument()
})

test('an invalid shared link falls back to setup', () => {
  window.location.hash = '#game=corrupt!!'
  render(<App />)
  expect(screen.getByTestId('setup-start')).toBeInTheDocument()
})
