import test from 'node:test'
import assert from 'node:assert/strict'
import { BellFight } from '../src/game.ts'
import { PersonalBest, scoreRun } from '../src/scoring.ts'
function win(seconds = 180, hits = 2) {
  const g = new BellFight(); g.start({ x: 8, z: 3 })
  g.seals = [0, 0, 0]; g.phase = 'won'; g.elapsed = seconds; g.hits = hits
  return g
}
test('three-minute clear with two hits is 2750 with an exact breakdown', () => {
  assert.deepEqual(scoreRun(win()), { strikes: 600, chains: 900, victory: 1000, time: 450, flawless: 0, penalty: 200, total: 2750 })
})
test('failure has no time, clear or flawless bonus; total never goes below zero', () => {
  const g = new BellFight(); g.start({ x: 8, z: 3 }); g.phase = 'lost'; g.hits = 4
  assert.equal(scoreRun(g).total, 0); assert.equal(scoreRun(g).time, 0); assert.equal(scoreRun(g).victory, 0)
})
test('only actual seal damage scores; a broken seal cannot farm points', () => {
  const g = new BellFight(); g.seals = [1, 2, 2]
  assert.equal(scoreRun(g).total, 100)
  g.seals = [0, 2, 2]; assert.equal(scoreRun(g).total, 500)
  assert.equal(scoreRun(g).total, 500)
})
test('a full-health run with recorded hits is not flawless', () => {
  const g = win(); g.health = 4; assert.equal(scoreRun(g).flawless, 0)
  g.hits = 0; assert.equal(scoreRun(g).flawless, 500)
})
test('personal best only records wins, survives retries, and rejects duplicate records', () => {
  const best = new PersonalBest(), g = win()
  assert.equal(best.record(g), true); assert.equal(best.record(g), false)
  const snapshot = best.best
  g.start({ x: 8, z: 3 }); assert.equal(scoreRun(g).total, 0); assert.equal(best.record(g), false)
  assert.deepEqual(best.best, snapshot)
  g.phase = 'lost'; assert.equal(best.record(g), false)
})
test('higher clear replaces best; slower clear does not; session reset clears best', () => {
  const best = new PersonalBest(), g = win()
  best.record(g); g.start({ x: 8, z: 3 }); g.seals = [0,0,0]; g.phase = 'won'; g.elapsed = 120; g.hits = 2
  assert.equal(best.record(g), true); assert.equal(best.best?.score, 3050)
  g.start({ x: 8, z: 3 }); g.seals = [0,0,0]; g.phase = 'won'; g.elapsed = 240; g.hits = 2
  assert.equal(best.record(g), false); assert.equal(new PersonalBest().best, undefined)
})
test('one lethal strike still breaks its target chain', () => {
  const g = new BellFight(); g.start({ x: 3.6, z: 6 }); g.health = 1
  for (let n=0; n<250 && g.active; n++) g.tick(.025, { x: 3.6, z: 6 })
  assert.equal(g.phase, 'lost'); assert.equal(g.seals[0], 1)
})
test('breaking all chains is not a clear until the winding finale is completed', () => {
  const g = new BellFight(); g.start({ x: 3.6, z: 6 }); g.seals = [0,0,0]; g.stage = 'finale'; g.phase = 'windup'; g.remaining=6
  assert.equal(scoreRun(g).victory,0); assert.equal(new PersonalBest().record(g),false)
  g.keyPulls=2
  for(let n=0;n<40 && g.active;n++) g.tick(.025,{...g.keyPosition,y:.3},true)
  assert.equal(g.phase,'won'); assert.equal(scoreRun(g).victory,1000)
})
