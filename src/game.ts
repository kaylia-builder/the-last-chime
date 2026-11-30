// Pure deterministic encounter rules shared by the scene and automated tests.
export interface Point { x: number; z: number }
export interface PlayerPose extends Point { y?: number }
export const ANCHORS: Point[] = [{ x: 3.6, z: 6 }, { x: 12.4, z: 6 }, { x: 8, z: 10 }]
export const WAVE_CENTER = { x: 8, z: 8 }
export const STRIKE_RADIUS = 1.3
export const ROUND_SECONDS = 270
export type Phase = 'idle' | 'guide' | 'aiming' | 'locked' | 'impact' | 'recovery' | 'waveCue' | 'wave' | 'falling' | 'windup' | 'won' | 'lost'
export type GameEvent = { type: 'lock' | 'strike' | 'hurt' | 'crack' | 'break' | 'sealed' | 'wave' | 'practice' | 'fall' | 'unwind' | 'win' | 'lose'; anchor?: number }
export const distance = (a: Point, b: Point) => Math.sqrt((a.x - b.x) ** 2 + (a.z - b.z) ** 2)
export const inArena = (p: Point) => p.x > 1 && p.x < 15 && p.z > 1.5 && p.z < 14.7
export class BellFight {
  phase: Phase = 'idle'
  stage: 'chains' | 'finale' = 'chains'
  remaining = 0
  duration = 0
  elapsed = 0
  health = 4
  seals = [2, 2, 2]
  activeAnchor = 0
  target: Point = { x: 8, z: 5 }
  paused = false
  secondStrike = false
  hits = 0
  round = 0
  hurtCooldown = 0
  waveRadius = 0
  wavePractice = false
  keyPulls = 0
  keyProgress = 0
  private waveTaught = false
  private waveTouched = false
  private pendingWave = false
  private hurtThisStrike = false
  events: GameEvent[] = []
  get secondsLeft() { return Math.max(0, ROUND_SECONDS - this.elapsed) }
  get broken() { return this.seals.filter(n => n === 0).length }
  get active() { return this.phase !== 'idle' && this.phase !== 'won' && this.phase !== 'lost' }
  get progress() { return this.duration ? Math.max(0, Math.min(1, 1 - this.remaining / this.duration)) : 0 }
  get keyPosition(): Point { return { x: 8, z: this.keyPulls % 2 === 0 ? 14.1 : 9.8 } }
  start(player: Point) {
    if (!inArena(player)) return false
    this.round++; this.hurtCooldown = 0; this.hurtThisStrike = false
    this.health = 4; this.elapsed = 0; this.seals = [2, 2, 2]; this.hits = 0
    this.events = []; this.secondStrike = false; this.paused = false
    this.activeAnchor = 0; this.stage = 'chains'; this.keyPulls = 0; this.keyProgress = 0
    this.waveRadius = 0; this.waveTaught = false; this.waveTouched = false; this.pendingWave = false; this.wavePractice = false
    this.target = { ...ANCHORS[0] }; this.enter('guide', 0)
    return true
  }
  private enter(phase: Phase, seconds: number) { this.phase = phase; this.remaining = seconds; this.duration = seconds }
  private hurt() {
    if (this.hurtCooldown > 0) return
    this.health--; this.hits++; this.hurtCooldown = 2; this.hurtThisStrike = true
    this.events.push({ type: 'hurt' })
  }
  private lose() { this.enter('lost', 0); this.events.push({ type: 'lose' }) }
  tick(dt: number, player: PlayerPose, holdKey = false) {
    if (!Number.isFinite(dt) || dt <= 0 || !this.active) return
    this.paused = !inArena(player)
    if (this.paused) return
    let rest = Math.min(dt, 1)
    while (rest > 0 && this.active) {
      const step = Math.min(rest, 1 / 30)
      rest -= step; this.elapsed += step; this.remaining -= step
      this.hurtCooldown = Math.max(0, this.hurtCooldown - step)
      if (this.elapsed >= ROUND_SECONDS) { this.lose(); break }
      if (this.phase === 'guide') {
        if (distance(player, ANCHORS[this.activeAnchor]) < 0.9) this.enter('aiming', 3.5)
        continue
      }
      if (this.phase === 'aiming') this.target = { x: Math.max(2, Math.min(14, player.x)), z: Math.max(2.6, Math.min(14.2, player.z)) }
      if (this.phase === 'wave') {
        const previous = this.waveRadius
        this.waveRadius += step * (this.wavePractice ? 2.2 : 3.1)
        const d = distance(player, WAVE_CENTER)
        const crossing = d >= previous - 0.45 && d <= this.waveRadius + 0.45
        if (!this.waveTouched && crossing) {
          this.waveTouched = true
          if ((player.y ?? 0.3) < 0.95) {
            if (this.wavePractice) this.events.push({ type: 'practice' })
            else this.hurt()
          }
        }
        if (this.health <= 0) { this.lose(); break }
      }
      if (this.phase === 'windup') {
        const near = distance(player, this.keyPosition) < 1.25
        this.keyProgress = near && holdKey ? this.keyProgress + step : 0
        if (this.keyProgress >= 0.8) {
          this.keyPulls++; this.keyProgress = 0; this.events.push({ type: 'unwind' })
          if (this.keyPulls >= 3) { this.enter('won', 0); this.events.push({ type: 'win' }) }
          else this.enter('recovery', 2.2)
          continue
        }
      }
      if (this.remaining > 0) continue
      switch (this.phase) {
        case 'aiming': this.enter('locked', this.secondStrike ? 1.15 : 1.5); this.events.push({ type: 'lock' }); break
        case 'locked': {
          this.enter('impact', 0.45); this.events.push({ type: 'strike' }); this.hurtThisStrike = false
          if (distance(player, this.target) <= STRIKE_RADIUS) this.hurt()
          if (this.stage === 'chains') {
            const i = this.activeAnchor
            if (this.seals[i] > 0 && distance(this.target, ANCHORS[i]) <= 1.15) {
              this.seals[i]--
              const broke = this.seals[i] === 0
              this.events.push({ type: broke ? 'break' : 'crack', anchor: i })
              this.pendingWave = broke && this.broken < 3
              if (this.broken === 3 && this.health > 0) {
                this.enter('falling', 2.8); this.events.push({ type: 'fall' })
              } else {
                for (let j = 1; j <= 3; j++) {
                  const next = (i + j) % 3
                  if (this.seals[next] > 0) { this.activeAnchor = next; break }
                }
              }
            } else if (ANCHORS.some((p, j) => j !== i && this.seals[j] > 0 && distance(this.target, p) <= 1.15)) {
              this.events.push({ type: 'sealed' })
            }
          }
          // Chain damage still resolves on lethal impact, but only the final key pull wins now.
          if (this.health <= 0) this.lose()
          break
        }
        case 'impact':
          if (this.stage === 'finale') this.enter('windup', 6)
          else if (this.pendingWave) {
            this.pendingWave = false; this.wavePractice = !this.waveTaught
            this.enter('waveCue', this.wavePractice ? 3 : 2)
          } else this.enter('recovery', Math.max(this.hurtThisStrike ? 2 : 0, 2.7))
          break
        case 'waveCue':
          this.waveRadius = 0; this.waveTouched = false; this.enter('wave', this.wavePractice ? 6.6 : 4.8)
          this.events.push({ type: 'wave' }); break
        case 'wave':
          this.waveTaught = true; this.waveRadius = 0; this.enter('recovery', 2); break
        case 'falling':
          this.stage = 'finale'; this.secondStrike = false; this.enter('aiming', 3.8); break
        case 'windup':
          this.keyProgress = 0; this.enter('recovery', 1.8); break
        case 'recovery':
          // Faster strikes arrive only after players have seen the wave lesson.
          this.secondStrike = this.stage === 'chains' && this.waveTaught && !this.secondStrike
          this.enter('aiming', this.secondStrike ? 2.2 : this.stage === 'finale' ? 3.2 : 3.5); break
      }
    }
  }
  drainEvents() { const result = this.events; this.events = []; return result }
}
