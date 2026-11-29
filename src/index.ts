import {
  engine, Transform, Material, TextShape, AudioSource, LightSource, SkyboxTime,
  inputSystem, InputAction, PointerEventType, Entity, PointerLock
} from '@dcl/sdk/ecs'
import { Color3, Color4, Quaternion, Vector3 } from '@dcl/sdk/math'
import { BellFight, ROUND_SECONDS, inArena } from './game'
import { setupUi } from './ui'
import { state as hud } from './ui/BellHud'
import { sceneNames } from './entity-names'

const fight = new BellFight()
const entities: Record<string, Entity> = {}
const colors = { gold: Color3.create(0.91, 0.71, 0.39), locked: Color3.create(0.96, 0.37, 0.29), mint: Color3.create(0.49, 0.85, 0.65), stone: Color3.create(0.19, 0.15, 0.23) }
let time = 0, dialogueTime = 0, shockTime = 0, ending = 0
let previousPhase = '', lastSeals = '', rememberedOutcome = ''
function entity(name: string) { return entities[name] }
function say(message: string, seconds = 4) { hud.dialogue = message; dialogueTime = seconds }
function paint(name: string, color: Color3, glow = 0.4) {
  Material.setPbrMaterial(entity(name), { albedoColor: Color4.create(color.r, color.g, color.b, 1), metallic: 0.3, roughness: 0.65, emissiveColor: color, emissiveIntensity: glow })
}
function scale(name: string, x: number, y = x, z = x) { Transform.getMutable(entity(name)).scale = Vector3.create(x, y, z) }
function sound(name: string, clip: string) { AudioSource.playSound(entity(name), `assets/Audio/${clip}.wav`) }
function start() {
  if (!Transform.has(engine.PlayerEntity)) return
  const p = Transform.get(engine.PlayerEntity).position
  if (!fight.start(p)) { say('Step onto the clocktower floor first.'); return }
  ending = 0; shockTime = 0; previousPhase = ''; rememberedOutcome = ''; lastSeals = ''
  hud.showAction = false; hud.showResult = false
  PointerLock.createOrReplace(engine.CameraEntity, { isPointerLocked: true })
  say('"Late again. Stand still while I correct that."', 5)
  console.log('[The Last Chime] Encounter started')
}
function syncSeals() {
  const stamp = fight.seals.join(',')
  if (stamp === lastSeals) return
  lastSeals = stamp
  for (let i = 0; i < 3; i++) {
    const n = fight.seals[i]
    scale(`Chain_${i}`, n > 0 ? 1 : 0)
    scale(`Shackle_${i}`, n > 0 ? 1 : 0)
    paint(`SealHalo_${i}`, n === 0 ? colors.mint : n === 1 ? colors.locked : colors.gold, n === 0 ? 0.25 : 0.65)
    paint(`SealCore_${i}`, n === 0 ? colors.stone : colors.gold, n === 0 ? 0.05 : 0.2)
    TextShape.getMutable(entity(`SealLabel_${i}`)).text = n === 0 ? 'FREE' : n === 1 ? 'CRACKED' : ['I', 'II', 'III'][i]
    LightSource.getMutable(entity(`AnchorLight_${i}`)).active = n > 0
  }
}
function step(dt: number) {
  time += dt; dialogueTime = Math.max(0, dialogueTime - dt)
  if (!Transform.has(engine.PlayerEntity)) return
  const player = Transform.get(engine.PlayerEntity).position
  if (hud.actionRequested || inputSystem.isTriggered(InputAction.IA_PRIMARY, PointerEventType.PET_DOWN)) {
    hud.actionRequested = false
    if (!fight.active) start()
  }
  fight.tick(dt, player)
  for (const event of fight.drainEvents()) {
    switch (event.type) {
      case 'lock': break
      case 'strike':
        shockTime = 0.65; sound('BellAudio', 'strike'); break
      case 'hurt': say('"Mind your feet. Time waits for no one!"', 2.5); break
      case 'crack':
        sound('ChainAudio', 'chain'); say('"That was NOT where I meant to hit."', 3.5); break
      case 'break':
        sound('ChainAudio', 'chain'); say(fight.broken === 1 ? '"My chain! You little... TWO can play at that!"' : '"Stop moving! I am trying to be terrifying!"', 4.5); break
      case 'win':
        ending = 0; AudioSource.stopSound(entity('BellAudio')); AudioSource.stopSound(entity('ChainAudio'))
        say('"Perhaps... just five more minutes..."', 5); console.log('[The Last Chime] Victory', { seconds: fight.elapsed, hits: fight.hits }); break
      case 'lose':
        say(fight.health <= 0 ? '"Punctual. At last."' : '"Your time is up."', 5)
        console.log('[The Last Chime] Defeat', { seconds: fight.elapsed, hits: fight.hits }); break
    }
  }
  syncSeals()
  const active = fight.active && !fight.paused
  const p = fight.progress
  const reticle = Transform.getMutable(entity('ReticleRoot'))
  reticle.position = Vector3.create(fight.target.x, 0.43, fight.target.z)
  const reticleOn = active && (fight.phase === 'aiming' || fight.phase === 'locked')
  reticle.scale = Vector3.create(reticleOn ? 1 : 0, reticleOn ? 1 : 0, reticleOn ? 1 : 0)
  reticle.rotation = Quaternion.fromEulerDegrees(0, fight.phase === 'aiming' ? time * 12 : 0, 0)
  if (fight.phase !== previousPhase) {
    previousPhase = fight.phase
    const locked = fight.phase === 'locked'
    for (let i = 0; i < 16; i++) paint(`Reticle_${i}`, locked ? colors.locked : colors.gold, 0.8)
    scale('ReticleCrossA', locked ? 1 : 0); scale('ReticleCrossB', locked ? 1 : 0)
  }
  const hammer = Transform.getMutable(entity('HammerRoot'))
  hammer.position.x += (fight.target.x - hammer.position.x) * Math.min(1, dt * 8)
  hammer.position.z += (fight.target.z - hammer.position.z) * Math.min(1, dt * 8)
  if (fight.phase === 'locked') {
    // Last 0.32 s is the visible downswing; collision occurs exactly at its end.
    const drop = Math.max(0, 1 - fight.remaining / 0.32)
    hammer.position.y = 8.7 - 8.4 * drop * drop
    hammer.position.x = fight.target.x; hammer.position.z = fight.target.z
  } else if (fight.phase === 'impact') hammer.position.y = 0.3
  else if (fight.phase === 'recovery') hammer.position.y = 0.3 + 8.4 * Math.min(1, p * 2)
  else if (fight.phase === 'won') hammer.position.y = 0.3
  else hammer.position.y = 8.7 + Math.sin(time * 1.3) * 0.12
  hammer.rotation = Quaternion.fromEulerDegrees(0, 0, fight.phase === 'aiming' ? Math.sin(time * 2) * 6 : 0)
  const boss = Transform.getMutable(entity('BellRoot'))
  const won = fight.phase === 'won'
  boss.position.y = 4.8 + Math.sin(time * 1.2) * 0.07
  boss.rotation = Quaternion.fromEulerDegrees(0, 0, won ? -8 : Math.sin(time * (fight.broken ? 3.5 : 1.1)) * (fight.broken ? 3 : 1.3))
  const iris = Transform.getMutable(entity('IrisRoot'))
  iris.position.x = Math.max(-0.35, Math.min(0.35, (player.x - 8) * 0.055))
  iris.position.y = Math.max(-0.15, Math.min(0.1, (player.z - 9) * 0.018))
  const blink = Math.sin(time * 0.8) > 0.996 ? 0.1 : 1
  scale('EyeRoot', 1, won ? Math.max(0.025, 1 - ending / 2.8) : blink, 1)
  const brow = fight.phase === 'locked' ? 25 : fight.broken > 0 ? 20 : 12
  Transform.getMutable(entity('EyebrowLeft')).rotation = Quaternion.fromEulerDegrees(0, 0, -brow)
  Transform.getMutable(entity('EyebrowRight')).rotation = Quaternion.fromEulerDegrees(0, 0, brow)
  if (shockTime > 0) {
    shockTime = Math.max(0, shockTime - dt)
    const shock = Transform.getMutable(entity('Shockwave'))
    shock.position = Vector3.create(fight.target.x, 0.48, fight.target.z)
    const radius = (1 - shockTime / 0.65) * 2.4
    shock.scale = Vector3.create(radius, 1, radius)
  } else scale('Shockwave', 0)
  if (won || fight.phase === 'lost') {
    ending += dt
    if (won && ending > 2.8 && rememberedOutcome !== 'chimed') {
      rememberedOutcome = 'chimed'; sound('FinalAudio', 'final')
      for (const side of ['Left', 'Right']) for (let i = 0; i < 3; i++) paint(`WindowGlow_${side}_${i}`, colors.gold, 0.8)
    }
    hud.showResult = !won || ending > 3.2
    hud.showAction = !won || ending > 5
    hud.actionLabel = won ? 'HEAR IT AGAIN' : 'TRY AGAIN'
    hud.result = won ? 'YOU STOLE BACK THE SILENCE.' : fight.health <= 0 ? 'THE BELL TOLLS FOR YOU.' : 'OUT OF TIME.'
    hud.subResult = won ? `Three chains broken. ${Math.floor(fight.elapsed)} seconds. ${fight.hits === 0 ? 'Not a scratch.' : 'A little wiser. A little bruised.'}` : 'Bait the golden seals. Wait for the cross. Then move.'
  }
  const seconds = Math.max(0, Math.ceil(ROUND_SECONDS - fight.elapsed))
  hud.clock = `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`
  hud.health = `RESOLVE  ${fight.health} / 4`
  hud.sealText = `CHAINS BROKEN  ${fight.broken} / 3`
  if (fight.paused) {
    hud.status = 'THE CLOCK IS WAITING'; hud.objective = 'Return to the clocktower floor to continue.'
  } else if (fight.phase === 'aiming') {
    hud.status = fight.secondStrike ? 'AGAIN! HE IS WATCHING.' : 'HE IS WATCHING YOU'
    hud.objective = 'Lead the ring onto a golden seal. Wait for the cross.'
    hud.statusColor = { r: 0.94, g: 0.76, b: 0.44, a: 1 }
  } else if (fight.phase === 'locked') {
    hud.status = 'LOCKED. MOVE!'; hud.objective = 'Get outside the ring. The hammer cannot follow now.'
    hud.statusColor = { r: 1, g: 0.51, b: 0.42, a: 1 }
  } else if (fight.phase === 'recovery' || fight.phase === 'impact') {
    hud.status = fight.broken > 0 && !fight.secondStrike ? 'WATCH OUT FOR THE SECOND HAMMER' : 'FIND YOUR NEXT GOLDEN SEAL'
    hud.objective = 'Each seal takes two hammer strikes. Broken seals turn green.'
    hud.statusColor = { r: 0.81, g: 0.75, b: 0.88, a: 1 }
  } else if (won) { hud.status = 'THE CLOCK CAN REST'; hud.objective = 'Some endings deserve a moment of quiet.' }
  else if (fight.phase === 'lost') { hud.status = 'A SECOND CHANCE'; hud.objective = 'Press E or click TRY AGAIN.' }
  if (dialogueTime === 0 && active) hud.dialogue = fight.broken > 0 ? '"I am not losing. I am merely running late."' : '"Every second belongs to me."'
  if (!inArena(player) && fight.phase === 'idle') hud.objective = 'Step onto the clocktower floor, then press E or RING THE BELL.'
}
export function main() {
  for (const name of sceneNames) {
    const found = engine.getEntityOrNullByName(name)
    if (found === null || found === undefined) throw new Error(`Scene entity missing: ${name}`)
    entities[name] = found
  }
  SkyboxTime.createOrReplace(engine.RootEntity, { fixedTime: 64800 })
  setupUi()
  engine.addSystem(step)
  console.log('[The Last Chime] Ready: English v0.1, local single-player encounter')
}
