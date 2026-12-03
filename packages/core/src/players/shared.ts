import type { RandomFn } from '../types.js'

export function pickRandom<T>(items: readonly T[], rng: RandomFn = Math.random): T | null {
  if (items.length === 0) {
    return null
  }
  return items[Math.floor(rng() * items.length)]
}

export function shuffled<T>(items: readonly T[], rng: RandomFn): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = result[i]
    result[i] = result[j]
    result[j] = tmp
  }
  return result
}
