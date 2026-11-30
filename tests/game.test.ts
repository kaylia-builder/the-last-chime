import test from 'node:test'
import assert from 'node:assert/strict'
import { BellFight, ANCHORS, ROUND_SECONDS } from '../src/game.ts'
const safe = { x: 2.5, z: 3, y: 0.3 }
function advance(g: BellFight, seconds: number, p = safe, hold = false) {
  for (let t = 0; t < seconds; t += .025) g.tick(Math.min(.025, seconds - t), p, hold)
}
function strike(g: BellFight, target = ANCHORS[g.activeAnchor]) {
  for (let n=0; n<1800 && g.active; n++) {
    const before = g.phase
    const p = before === 'guide' ? ANCHORS[g.activeAnchor] : before === 'aiming' ? target : safe
    g.tick(.025, p)
    if (before === 'locked' && g.phase !== 'locked') return
  }
  assert.fail('No strike arrived')
}
test('safe opening teaches standing on the lit seal before attacking', () => {
  const g = new BellFight(); assert.equal(g.start({x:0,z:0}),false); g.start(safe)
  advance(g,5); assert.equal(g.phase,'guide'); assert.equal(g.hits,0)
  advance(g,.05, {...ANCHORS[0], y: .3}); assert.equal(g.phase,'aiming')
})
test('target stops following at lock; the player can dodge', () => {
  const g = new BellFight(); g.start(safe); advance(g,3.55,ANCHORS[0])
  assert.equal(g.phase,'locked'); advance(g,.5,safe); assert.deepEqual(g.target,ANCHORS[0])
  advance(g,1.1,safe); assert.equal(g.health,4); assert.equal(g.seals[0],1)
})
test('a real hit rotates the vulnerable seal; a dark seal rejects damage', () => {
  const g = new BellFight(); g.start(safe); strike(g)
  assert.equal(g.seals[0],1); assert.equal(g.activeAnchor,1)
  advance(g,.5); strike(g,ANCHORS[0]); assert.deepEqual(g.seals,[1,2,2])
  assert(g.drainEvents().some(e=>e.type==='sealed'))
})
test('standing in the hammer deals one hit, with damage grace', () => {
  const g = new BellFight(); g.start(ANCHORS[0]); advance(g,5.2,{...ANCHORS[0],y:.3})
  assert.equal(g.health,3); assert.equal(g.hits,1); assert(g.hurtCooldown>0)
  advance(g,.2,ANCHORS[0]); assert.equal(g.health,3)
})
test('first wave is a harmless lesson; later waves damage once', () => {
  for (const practice of [true,false]) {
    const g = new BellFight(); g.start(safe); g.phase='wave'; g.remaining=6.6; g.duration=6.6; g.wavePractice=practice
    advance(g,1.5,{x:8,z:10,y:.3}); assert.equal(g.health,practice?4:3)
    advance(g,1,{x:8,z:10,y:.3}); assert.equal(g.hits,practice?0:1)
  }
})
test('jumping above the ring clears the collision', () => {
  const g = new BellFight(); g.start(safe); g.phase='wave'; g.remaining=6; g.duration=6
  advance(g,1.5,{x:8,z:10,y:1.2}); assert.equal(g.health,4)
})
test('six routed strikes reach the finale; three timed key pulls are required to win', () => {
  const g = new BellFight(); g.start(safe)
  let sawLesson=false, sawRealWave=false, sawFinale=false, sawAllChainsWithoutWin=false
  for (let n=0;n<12000 && g.active;n++) {
    const pose = g.phase==='guide' || (g.phase==='aiming' && g.stage==='chains') ? {...ANCHORS[g.activeAnchor],y:.3}
      : g.phase==='aiming' ? {x:8,z:3,y:.3}
      : g.phase==='wave' ? {...safe,y:1.2}
      : g.phase==='windup' ? {...g.keyPosition,y:.3} : safe
    sawLesson ||= g.phase==='wave' && g.wavePractice
    sawRealWave ||= g.phase==='wave' && !g.wavePractice
    sawFinale ||= g.stage==='finale'
    sawAllChainsWithoutWin ||= g.broken===3 && g.phase!=='won'
    g.tick(.025,pose,g.phase==='windup')
  }
  assert.equal(g.phase,'won'); assert.equal(g.keyPulls,3); assert.equal(g.health,4)
  assert(sawLesson && sawRealWave && sawFinale && sawAllChainsWithoutWin)
  assert(g.elapsed<ROUND_SECONDS)
  assert.equal(g.drainEvents().filter(e=>e.type==='win').length,1)
})
test('winding requires proximity, an open window, and a continuous hold', () => {
  const g = new BellFight(); g.start(safe); g.stage='finale'; g.phase='windup'; g.remaining=6
  advance(g,.5,{...g.keyPosition,y:.3},true); assert(g.keyProgress>.4)
  advance(g,.1,safe,true); assert.equal(g.keyProgress,0)
  advance(g,1,safe,true); assert.equal(g.keyPulls,0)
  advance(g,.85,{...g.keyPosition,y:.3},true); assert.equal(g.keyPulls,1); assert.equal(g.keyPosition.z,9.8)
  advance(g,.5,{...g.keyPosition,y:.3},true); assert.equal(g.keyPulls,1)
})
test('leaving pauses; retry resets all new stages', () => {
  const g = new BellFight(); g.start(safe); advance(g,10,{x:0,z:0,y:0})
  assert.equal(g.elapsed,0); assert.equal(g.paused,true)
  g.keyPulls=2; g.stage='finale'; g.start(safe)
  assert.equal(g.stage,'chains'); assert.equal(g.keyPulls,0); assert.equal(g.phase,'guide'); assert.equal(g.waveRadius,0)
})
test('timeout and defeat stop attacks; chain damage still resolves on a lethal strike', () => {
  const g = new BellFight(); g.start(ANCHORS[0]); g.health=1
  advance(g,6,{...ANCHORS[0],y:.3}); assert.equal(g.phase,'lost'); assert.equal(g.seals[0],1)
  g.start(safe); g.elapsed=ROUND_SECONDS-.01; g.tick(.05,safe); assert.equal(g.phase,'lost')
  const hits=g.hits; advance(g,10); assert.equal(g.hits,hits)
})
