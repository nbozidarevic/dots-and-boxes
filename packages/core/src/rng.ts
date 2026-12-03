import type { RandomFn } from './types.js'

/**
 * Deterministic random source (mulberry32). Pass the result as `rng` to any
 * player for reproducible games, simulations and tests.
 */
export function createSeededRng(seed: number): RandomFn {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
