import {
  engine, Transform, Material, TextShape, AudioSource, LightSource, SkyboxTime,
  inputSystem, InputAction, PointerEventType, Entity, PointerLock, MainCamera
} from '@dcl/sdk/ecs'
import { Color3, Color4, Quaternion, Vector3 } from '@dcl/sdk/math'
import { BellFight, ROUND_SECONDS, inArena, ANCHORS, WAVE_CENTER } from './game'
import { setupUi } from './ui'
import { state as hud } from './ui/BellHud'
import { scoreRun, PersonalBest } from './scoring'
import { sceneNames } from './entity-names'

const fight = new BellFight()
const personalBest = new PersonalBest()
let newBest = false, hurtTime = 0, feedbackTime = 0
let musicEnabled = true, musicPlaying = false, musicVolume = 0
function feedback(text: string, seconds = 1.6) { hud.feedback = text; feedbackTime = seconds }
const entities: Record<string, Entity> = {}
const colors = { gold: Color3.create(0.91, 0.71, 0.39), locked: Color3.create(0.96, 0.37, 0.29), mint: Color3.create(0.49, 0.85, 0.65), stone: Color3.create(0.19, 0.15, 0.23) }
let time = 0, dialogueTime = 0, shockTime = 0, ending = 0
let previousPhase = '', lastSeals = '', rememberedOutcome = ''
let overheadEnabled = true, cameraBound = false, cameraSeconds = 0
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
  newBest = false; hurtTime = 0; feedbackTime = 0; hud.feedback = ''
  ending = 0; cameraSeconds = 0; shockTime = 0; previousPhase = ''; rememberedOutcome = ''; lastSeals = ''
  for (const side of ['Left', 'Right']) for (let i = 0; i < 3; i++) paint(`WindowGlow_${side}_${i}`, colors.gold, 0.15)
  hud.showAction = false; hud.showResult = false
  PointerLock.createOrReplace(engine.CameraEntity, { isPointerLocked: true })
  say('"Start at the shining seal, little latecomer."', 5)
  console.log('[The Last Chime] Encounter started')
}
function syncSeals() {
  const stamp = `${fight.seals.join(',')}:${fight.activeAnchor}:${fight.stage}`
  if (stamp === lastSeals) return
  lastSeals = stamp
  for (let i = 0; i < 3; i++) {
    const n = fight.seals[i]
    scale(`Chain_${i}`, n > 0 ? 1 : 0)
    scale(`Shackle_${i}`, n > 0 ? 1 : 0)
    paint(`SealHalo_${i}`, n === 0 ? colors.mint : i === fight.activeAnchor ? colors.gold : colors.stone, n === 0 ? 0.25 : i === fight.activeAnchor ? 0.8 : 0.04)
    paint(`SealCore_${i}`, i === fight.activeAnchor && n > 0 ? colors.gold : colors.stone, i === fight.activeAnchor ? 0.35 : 0.05)
    TextShape.getMutable(entity(`SealLabel_${i}`)).text = n === 0 ? 'FREE' : i === fight.activeAnchor ? `TARGET ${['I', 'II', 'III'][i]}` : `WAIT ${['I', 'II', 'III'][i]}`
    LightSource.getMutable(entity(`AnchorLight_${i}`)).active = n > 0 && i === fight.activeAnchor
  }
}
function step(dt: number) {
  hurtTime = Math.max(0, hurtTime - dt); feedbackTime = Math.max(0, feedbackTime - dt)
  if (feedbackTime === 0) hud.feedback = ''
  time += dt; dialogueTime = Math.max(0, dialogueTime - dt)
  if (!Transform.has(engine.PlayerEntity)) return
  const player = Transform.get(engine.PlayerEntity).position
  if (inputSystem.isTriggered(InputAction.IA_SECONDARY, PointerEventType.PET_DOWN)) {
    overheadEnabled = !overheadEnabled
    cameraSeconds = 0
  }
  // Release on leaving, after the ending, or after a bounded camera lease.
  // F always gives the player an immediate native-camera escape.
  const wantsCamera = overheadEnabled && inArena(player) &&
    (fight.phase === 'idle' || fight.active || ending < 5)
  if (wantsCamera) cameraSeconds += dt
  if (cameraSeconds > ROUND_SECONDS + 30) overheadEnabled = false
  const bindCamera = wantsCamera && overheadEnabled
  if (bindCamera !== cameraBound) {
    MainCamera.createOrReplace(engine.CameraEntity, {
      virtualCameraEntity: bindCamera ? entity('ArenaCamera') : undefined
    })
    cameraBound = bindCamera
  }
  if (hud.actionRequested || inputSystem.isTriggered(InputAction.IA_PRIMARY, PointerEventType.PET_DOWN)) {
    hud.actionRequested = false
    if (!fight.active) start()
  }
  fight.tick(dt, player, inputSystem.isPressed(InputAction.IA_PRIMARY))
  if (hud.musicRequested) { hud.musicRequested = false; musicEnabled = !musicEnabled }
  hud.musicLabel = musicEnabled ? 'MUSIC: ON' : 'MUSIC: OFF'
  const wantMusic = musicEnabled && inArena(player) && fight.phase !== 'won' && fight.phase !== 'lost'
  if (wantMusic && !musicPlaying) {
    AudioSource.playSound(entity('MusicAudio'), 'assets/Audio/clockwork-waltz.wav', false)
    musicPlaying = true
  }
  const goalVolume = wantMusic ? (fight.phase === 'waveCue' || fight.phase === 'locked' ? 0.09 : 0.15) : 0
  musicVolume += (goalVolume - musicVolume) * Math.min(1, dt * 4)
  const music = AudioSource.get(entity('MusicAudio'))
  if (Math.abs((music.volume ?? 0) - musicVolume) > 0.002) AudioSource.getMutable(entity('MusicAudio')).volume = musicVolume
  if (!wantMusic && musicPlaying && musicVolume < 0.005) {
    AudioSource.stopSound(entity('MusicAudio'), false); musicPlaying = false
  }
  for (const event of fight.drainEvents()) {
    switch (event.type) {
      case 'lock': break
      case 'sealed': feedback('THAT SEAL IS ASLEEP. FOLLOW THE GOLD LIGHT.', 2.5); break
      case 'wave':
        say(fight.wavePractice ? 'Practice chime! Jump over the ring. No damage this time.' : '"Jump, little latecomer!"', 4)
        sound('BellAudio', 'strike'); break
      case 'practice': feedback('PRACTICE ONLY. PRESS SPACE AS THE RING REACHES YOU.', 3); break
      case 'fall': say('"My chains! My dignity! Stay away from my winding key!"', 5); break
      case 'unwind':
        feedback(`WINDING REMOVED  ${fight.keyPulls} / 3`, 2)
        sound('ChainAudio', 'chain'); say('"You are turning me the WRONG way!"', 3); break
      case 'strike':
        shockTime = 0.65; sound('BellAudio', 'strike'); break
      case 'hurt':
        hurtTime = 0.9; feedback('HIT! -1 RESOLVE / -100 SCORE', 1.7)
        if (fight.health === 1) feedback('ONE LAST CHANCE  |  -100 SCORE', 2.5)
        say('"Mind your feet. Time waits for no one!"', 2.5); break
      case 'crack':
        if (hurtTime === 0) feedback('CHAIN CRACKED  +100')
        sound('ChainAudio', 'chain'); say('"That was NOT where I meant to hit."', 3.5); break
      case 'break':
        if (hurtTime === 0) feedback('CHAIN BROKEN  +400', 2)
        if (event.anchor !== undefined) for (const side of ['Left', 'Right']) paint(`WindowGlow_${side}_${event.anchor}`, colors.gold, 0.65)
        sound('ChainAudio', 'chain'); say(fight.broken === 1 ? '"My chain! You little... TWO can play at that!"' : '"Stop moving! I am trying to be terrifying!"', 4.5); break
      case 'win':
        newBest = personalBest.record(fight)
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
  const target = fight.phase === 'guide' ? ANCHORS[fight.activeAnchor] : fight.target
  reticle.position = Vector3.create(target.x, 0.43, target.z)
  const reticleOn = active && (fight.phase === 'guide' || fight.phase === 'aiming' || fight.phase === 'locked')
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
  else if (fight.phase === 'won' || fight.phase === 'windup') hammer.position.y = 0.3
  else hammer.position.y = 8.7 + Math.sin(time * 1.3) * 0.12
  hammer.rotation = Quaternion.fromEulerDegrees(0, 0, fight.phase === 'aiming' ? Math.sin(time * 2) * 6 : 0)
  const boss = Transform.getMutable(entity('BellRoot'))
  const won = fight.phase === 'won'
  boss.position.y = (fight.phase === 'falling' ? 4.8 - p * 3.3 : fight.stage === 'finale' ? 1.5 : 4.8) + Math.sin(time * 1.2) * 0.07
  boss.rotation = Quaternion.fromEulerDegrees(0, fight.stage === 'finale' ? (fight.keyPulls % 2) * 180 : 0, won ? -8 : Math.sin(time * (fight.broken ? 3.5 : 1.1)) * (fight.broken ? 3 : 1.3))
  const iris = Transform.getMutable(entity('IrisRoot'))
  iris.position.x = Math.max(-0.35, Math.min(0.35, (player.x - 8) * 0.055))
  iris.position.y = Math.max(-0.15, Math.min(0.1, (player.z - 9) * 0.018))
  const blink = Math.sin(time * 0.8) > 0.996 ? 0.1 : 1
  scale('EyeRoot', 1, won ? Math.max(0.025, 1 - ending / 2.8) : blink, 1)
  const brow = fight.phase === 'locked' ? 25 : fight.broken > 0 ? 20 : 12
  Transform.getMutable(entity('EyebrowLeft')).rotation = Quaternion.fromEulerDegrees(0, 0, -brow)
  Transform.getMutable(entity('EyebrowRight')).rotation = Quaternion.fromEulerDegrees(0, 0, brow)
  const waveVisible = fight.phase === 'wave' || fight.phase === 'waveCue'
  const shock = Transform.getMutable(entity('Shockwave'))
  const radius = fight.phase === 'wave' ? Math.max(0.1, fight.waveRadius) : 0.7
  shock.position = Vector3.create(WAVE_CENTER.x, 0.46, WAVE_CENTER.z)
  shock.scale = Vector3.create(waveVisible ? radius : 0, 1, waveVisible ? radius : 0)
  if (waveVisible) for (let i = 0; i < 16; i++) Transform.getMutable(entity(`Shock_${i}`)).scale.z = 0.14 / radius
  const key = Transform.getMutable(entity('WindingKey'))
  key.position = Vector3.create(fight.keyPosition.x, 1.65, fight.keyPosition.z)
  key.rotation = Quaternion.fromEulerDegrees(0, 0, fight.keyProgress * 360)
  scale('WindingKey', fight.stage === 'finale' ? 1 : 0)
  Transform.getMutable(entity('KeyLabel')).position = Vector3.create(fight.keyPosition.x, 2.6, fight.keyPosition.z)
  TextShape.getMutable(entity('KeyLabel')).text = fight.stage !== 'finale' ? '' : fight.phase === 'windup' ? 'HOLD E' : 'WAIT'
  if (won || fight.phase === 'lost') {
    ending += dt
    if (won && ending > 2.8 && rememberedOutcome !== 'chimed') {
      rememberedOutcome = 'chimed'; sound('FinalAudio', 'final')
      for (const side of ['Left', 'Right']) for (let i = 0; i < 3; i++) paint(`WindowGlow_${side}_${i}`, colors.gold, 0.8)
    }
    hud.showResult = !won || ending > 3.2
    hud.showAction = !won || ending > 5
    hud.actionLabel = won ? 'BEAT YOUR SCORE' : 'TRY AGAIN'
    hud.result = won ? 'YOU STOLE BACK THE SILENCE.' : fight.health <= 0 ? 'THE BELL TOLLS FOR YOU.' : 'OUT OF TIME.'
    hud.subResult = won ? `${newBest ? 'NEW PERSONAL BEST! ' : ''}${Math.floor(fight.elapsed)} seconds. Hits taken: ${fight.hits}.` : 'Practice score only. Clear the fight to set a personal best.'
    const breakdown = scoreRun(fight)
    hud.resultScore = `${won ? 'FINAL SCORE' : 'PRACTICE SCORE'}  ${breakdown.total}`
    hud.scoreDetails = `Strikes +${breakdown.strikes}   Chains +${breakdown.chains}   Clear +${breakdown.victory}\nTime +${breakdown.time}   No-hit +${breakdown.flawless}   Damage -${breakdown.penalty}`
  }
  hud.score = `SCORE  ${scoreRun(fight).total}`
  hud.best = personalBest.best ? `SESSION BEST  ${personalBest.best.score}` : 'SESSION BEST  --'
  hud.hurtColor = { r: 0.8, g: 0.22, b: 0.18, a: Math.min(0.8, hurtTime) }
  hud.healthColor = hurtTime > 0 ? { r: 1, g: 0.35, b: 0.27, a: 1 } : { r: 0.93, g: 0.67, b: 0.59, a: 1 }
  hud.veilColor = { r: 0.02, g: 0.015, b: 0.035, a: fight.phase === 'lost' ? Math.min(0.55, ending * 0.6) : 0 }
  const seconds = Math.max(0, Math.ceil(ROUND_SECONDS - fight.elapsed))
  hud.clock = `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`
  hud.health = `RESOLVE  ${fight.health} / 4`
  hud.sealText = fight.stage === 'finale' ? `FINAL WINDING  ${fight.keyPulls} / 3` : `CHAINS BROKEN  ${fight.broken} / 3  |  TARGET ${['I', 'II', 'III'][fight.activeAnchor]}`
  if (fight.paused) {
    hud.status = 'THE CLOCK IS WAITING'; hud.objective = 'Return to the clocktower floor to continue.'
  } else if (fight.phase === 'guide') {
    hud.status = 'STEP ON THE SHINING SEAL'
    hud.objective = 'Follow the gold ring. Stand on TARGET I to wake the bell.'
  } else if (fight.phase === 'waveCue') {
    hud.status = fight.wavePractice ? 'JUMP LESSON - NO DAMAGE' : 'THE CHIME IS COMING'
    hud.objective = 'A ring will spread from the center. SPACE: jump as it reaches your feet.'
  } else if (fight.phase === 'wave') {
    hud.status = fight.wavePractice ? 'PRACTICE: JUMP THE RING' : 'JUMP THE RING!'
    hud.objective = 'Press SPACE just before the ring reaches you. Keep moving.'
  } else if (fight.phase === 'falling') {
    hud.status = 'THE CHAINS ARE GONE. HE IS NOT DONE.'
    hud.objective = 'The bell is falling. Move away, then find the golden winding key.'
  } else if (fight.phase === 'windup') {
    hud.status = `NOW! UNWIND HIM  ${fight.keyPulls} / 3`
    hud.objective = `Go to the golden key behind the bell. Hold E. ${Math.floor(fight.keyProgress / 0.8 * 100)}%`
  } else if (fight.phase === 'aiming') {
    hud.status = fight.secondStrike ? 'AGAIN! HE IS WATCHING.' : 'HE IS WATCHING YOU'
    hud.objective = fight.stage === 'finale' ? 'Bait the hammer away from the bell. Dodge, then run to the key.' : `Lead the ring onto TARGET ${['I', 'II', 'III'][fight.activeAnchor]}. Wait for the cross.`
    hud.statusColor = { r: 0.94, g: 0.76, b: 0.44, a: 1 }
  } else if (fight.phase === 'locked') {
    hud.status = 'LOCKED. MOVE!'; hud.objective = 'Get outside the ring. The hammer cannot follow now.'
    hud.statusColor = { r: 1, g: 0.51, b: 0.42, a: 1 }
  } else if (fight.phase === 'recovery' || fight.phase === 'impact') {
    hud.status = fight.stage === 'finale' ? 'HE TURNS TO PROTECT HIS KEY' : 'FOLLOW THE NEXT SHINING SEAL'
    hud.objective = fight.stage === 'finale' ? 'After the next hammer strike, circle behind him and hold E.' : 'Only the gold TARGET seal can crack. Dark WAIT seals are shielded.'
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
  console.log('[The Last Chime] Ready: English v0.2: rotating seals, chime waves, winding finale, personal score, original music')
}
