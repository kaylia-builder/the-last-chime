import test from 'node:test'
import assert from 'node:assert/strict'
import { BellFight, ANCHORS, ROUND_SECONDS } from '../src/game.ts'
const at = { x: 8, z: 3 }
function advance(g: BellFight, seconds: number, p = at) {
  for (let t = 0; t < seconds; t += 0.025) g.tick(Math.min(0.025, seconds - t), p)
}
function hitAnchor(g: BellFight, i: number) {
  for (let n = 0; n < 1500 && g.active; n++) {
    const phase = g.phase
    g.tick(0.025, phase === 'aiming' ? ANCHORS[i] : at)
    if (g.phase === 'impact' || g.phase === 'won') return
  }
  assert.fail('Strike did not arrive')
}
test('start requires arena; aiming follows, locked target stays fixed', () => {
  const g = new BellFight()
  assert.equal(g.start({ x: 0, z: 0 }), false)
  g.start(at); advance(g, 3.55, ANCHORS[0])
  assert.equal(g.phase, 'locked'); assert.deepEqual(g.target, ANCHORS[0])
  advance(g, 0.5, at); assert.deepEqual(g.target, ANCHORS[0])
})
test('six accurately baited strikes break three seals and win without hurting a dodging player', () => {
  const g = new BellFight(); g.start(at)
  for (let i = 0; i < 3; i++) {
    hitAnchor(g, i); assert.equal(g.seals[i], 1)
    advance(g, 0.5)
    hitAnchor(g, i); assert.equal(g.seals[i], 0)
    if (i < 2) advance(g, 0.5)
  }
  assert.equal(g.phase, 'won'); assert.equal(g.health, 4)
  assert.equal(g.drainEvents().filter(e => e.type === 'win').length, 1)
})
test('staying inside the strike deals one hit, not damage every frame', () => {
  const g = new BellFight(); g.start(at); advance(g, 5, at)
  assert.equal(g.health, 3); assert.equal(g.hits, 1)
  advance(g, 0.2, at); assert.equal(g.health, 3)
})
test('broken seals cannot be hit again and a miss does not damage a seal', () => {
  const g = new BellFight(); g.start(at)
  advance(g, 5, at); assert.deepEqual(g.seals, [2, 2, 2])
  g.seals = [0, 2, 2]; advance(g, 0.5)
  hitAnchor(g, 0); assert.deepEqual(g.seals, [0, 2, 2])
})
test('leaving arena pauses the encounter; replay resets all progress', () => {
  const g = new BellFight(); g.start(at); advance(g, 10, { x: 0, z: 0 })
  assert.equal(g.elapsed, 0); assert.equal(g.paused, true)
  g.seals = [0, 1, 2]; g.health = 1; g.start(at)
  assert.deepEqual(g.seals, [2, 2, 2]); assert.equal(g.health, 4); assert.equal(g.elapsed, 0)
})
test('timeout ends encounter; terminal state does not keep attacking', () => {
  const g = new BellFight(); g.start(at); g.elapsed = ROUND_SECONDS - 0.02
  g.tick(0.05, at); assert.equal(g.phase, 'lost')
  const health = g.health; advance(g, 10); assert.equal(g.health, health)
})
test('standing in four strikes loses, restart is playable', () => {
  const g = new BellFight(); g.start(at); advance(g, 40)
  assert.equal(g.phase, 'lost'); assert.equal(g.health, 0)
  g.start(at); assert.equal(g.phase, 'aiming')
})
