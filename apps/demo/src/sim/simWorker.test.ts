import { expect, test, vi } from 'vitest'
import { createSeededRng } from '@dots-and-boxes/core'
import { runSimulationJob } from './simWorker'

test('plays the requested games and reports consistent totals', () => {
  const onProgress = vi.fn()
  const results = runSimulationJob(
    { rows: 2, cols: 2, playerAId: 'random', playerBId: 'greedy', games: 10 },
    createSeededRng(1),
    onProgress,
  )
  expect(results.games).toBe(10)
  expect(results.winsA + results.winsB + results.ties).toBe(10)
  expect(results.avgA + results.avgB).toBeCloseTo(4, 10)
  expect(onProgress).toHaveBeenLastCalledWith(10, 100)
  expect(onProgress.mock.calls.length).toBeGreaterThan(0)
  for (const [played, pct] of onProgress.mock.calls) {
    expect(played).toBeGreaterThanOrEqual(0)
    expect(played).toBeLessThanOrEqual(10)
    expect(pct).toBeGreaterThanOrEqual(0)
    expect(pct).toBeLessThanOrEqual(100)
  }
})

test('is deterministic for a fixed seed', () => {
  const request = { rows: 3, cols: 3, playerAId: 'greedy', playerBId: 'smart-greedy', games: 5 }
  const first = runSimulationJob(request, createSeededRng(7))
  const second = runSimulationJob(request, createSeededRng(7))
  expect({ ...second, msTotal: 0 }).toEqual({ ...first, msTotal: 0 })
})

test('rejects unknown AI ids', () => {
  expect(() =>
    runSimulationJob(
      { rows: 2, cols: 2, playerAId: 'random', playerBId: 'nope', games: 1 },
      createSeededRng(1),
    ),
  ).toThrowError('Unknown AI ids')
})
