import type { BellFight } from './game'
export interface ScoreBreakdown {
  strikes: number; chains: number; victory: number; time: number; flawless: number; penalty: number; total: number
}
export function scoreRun(run: Pick<BellFight, 'seals' | 'broken' | 'phase' | 'secondsLeft' | 'hits'>): ScoreBreakdown {
  const won = run.phase === 'won'
  const strikes = (6 - run.seals.reduce((sum, value) => sum + value, 0)) * 100
  const chains = run.broken * 300
  const victory = won ? 1000 : 0
  const time = won ? Math.floor(run.secondsLeft) * 5 : 0
  const flawless = won && run.hits === 0 ? 500 : 0
  const penalty = run.hits * 100
  return { strikes, chains, victory, time, flawless, penalty, total: Math.max(0, strikes + chains + victory + time + flawless - penalty) }
}
export interface BestRun { score: number; hits: number; seconds: number }
// Intentionally session-only. No wallet, remote storage or cross-device claims.
export class PersonalBest {
  best: BestRun | undefined
  private lastRound = -1
  record(run: BellFight): boolean {
    if (run.phase !== 'won' || run.round === this.lastRound) return false
    this.lastRound = run.round
    const candidate = { score: scoreRun(run).total, hits: run.hits, seconds: run.elapsed }
    const old = this.best
    if (!old || candidate.score > old.score || (candidate.score === old.score &&
      (candidate.hits < old.hits || (candidate.hits === old.hits && candidate.seconds < old.seconds)))) {
      this.best = candidate; return true
    }
    return false
  }
}
