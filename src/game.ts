// Deterministic encounter rules. No SDK imports: the same rules run in tests.
export interface Point { x: number; z: number }
export const ANCHORS: Point[] = [{ x: 3.6, z: 6 }, { x: 12.4, z: 6 }, { x: 8, z: 10 }]
export const STRIKE_RADIUS = 1.3
export const ROUND_SECONDS = 270
export type Phase = 'idle' | 'aiming' | 'locked' | 'impact' | 'recovery' | 'won' | 'lost'
export type GameEvent = { type: 'lock' | 'strike' | 'hurt' | 'crack' | 'break' | 'win' | 'lose'; anchor?: number }
export const distance = (a: Point, b: Point) => Math.sqrt((a.x - b.x) ** 2 + (a.z - b.z) ** 2)
export const inArena = (p: Point) => p.x > 1 && p.x < 15 && p.z > 1.5 && p.z < 14.7
export class BellFight {
  phase: Phase = 'idle'
  remaining = 0
  duration = 0
  elapsed = 0
  health = 4
  seals = [2, 2, 2]
  target: Point = { x: 8, z: 5 }
  paused = false
  combo = false
  secondStrike = false
  hits = 0
  events: GameEvent[] = []
  get broken() { return this.seals.filter(n => n === 0).length }
  get active() { return this.phase !== 'idle' && this.phase !== 'won' && this.phase !== 'lost' }
  get progress() { return this.duration ? Math.max(0, Math.min(1, 1 - this.remaining / this.duration)) : 0 }
  start(player: Point) {
    if (!inArena(player)) return false
    this.health = 4; this.elapsed = 0; this.seals = [2, 2, 2]; this.hits = 0
    this.events = []; this.combo = false; this.secondStrike = false; this.paused = false
    this.target = { ...player }; this.enter('aiming', 3.5)
    return true
  }
  private enter(phase: Phase, seconds: number) { this.phase = phase; this.remaining = seconds; this.duration = seconds }
  tick(dt: number, player: Point) {
    if (!Number.isFinite(dt) || dt <= 0 || !this.active) return
    this.paused = !inArena(player)
    if (this.paused) return
    // Advance in small fixed bounds so lag cannot skip the locked warning or strike.
    let rest = Math.min(dt, 1)
    while (rest > 0 && this.active) {
      const step = Math.min(rest, 1 / 30)
      rest -= step; this.elapsed += step; this.remaining -= step
      if (this.phase === 'aiming') this.target = { x: Math.max(2, Math.min(14, player.x)), z: Math.max(2.6, Math.min(13.8, player.z)) }
      if (this.elapsed >= ROUND_SECONDS) { this.enter('lost', 0); this.events.push({ type: 'lose' }); break }
      if (this.remaining > 0) continue
      switch (this.phase) {
        case 'aiming':
          this.enter('locked', this.secondStrike ? 1.0 : 1.3); this.events.push({ type: 'lock' }); break
        case 'locked': {
          this.enter('impact', 0.45); this.events.push({ type: 'strike' })
          if (distance(player, this.target) <= STRIKE_RADIUS) {
            this.health--; this.hits++; this.events.push({ type: 'hurt' })
            if (this.health <= 0) { this.enter('lost', 0); this.events.push({ type: 'lose' }); break }
          }
          let nearest = -1, best = Infinity
          for (let i = 0; i < ANCHORS.length; i++) {
            const d = distance(this.target, ANCHORS[i])
            if (this.seals[i] > 0 && d < best) { best = d; nearest = i }
          }
          if (nearest >= 0 && best <= 1.15) {
            this.seals[nearest]--; this.events.push({ type: this.seals[nearest] === 0 ? 'break' : 'crack', anchor: nearest })
            if (this.broken === 3) { this.enter('won', 0); this.events.push({ type: 'win' }) }
          }
          break
        }
        case 'impact':
          this.enter('recovery', this.broken > 0 && !this.secondStrike ? 0.7 : 2.7); break
        case 'recovery':
          this.secondStrike = this.broken > 0 && !this.secondStrike
          this.combo = this.secondStrike
          this.enter('aiming', this.secondStrike ? 1.45 : 3.2); break
      }
    }
  }
  drainEvents() { const result = this.events; this.events = []; return result }
}
