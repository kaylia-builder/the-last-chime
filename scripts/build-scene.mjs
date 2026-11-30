import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
const Quaternion = { fromEulerDegrees(x, y, z) {
 const [a,b,c] = [x,y,z].map(n => n * Math.PI / 360)
 const [sx,cx,sy,cy,sz,cz] = [Math.sin(a),Math.cos(a),Math.sin(b),Math.cos(b),Math.sin(c),Math.cos(c)]
 return { x:sx*cy*cz+cx*sy*sz, y:cx*sy*cz-sx*cy*sz, z:cx*cy*sz-sx*sy*cz, w:cx*cy*cz+sx*sy*sz }
} }
const config = JSON.parse(readFileSync('scene.json', 'utf8'))
if (config.scene.parcels.join() !== '0,0') throw Error('This layout is authored for one 16x16 parcel')
let nextId = 512
const data = new Map()
const names = []
function comp(id, name, value) {
  if (!data.has(name)) data.set(name, {})
  data.get(name)[id] = { json: value }
}
const C = { stone: '#40334d', stone2: '#514258', pale: '#c5b99a', brass: '#aa7841', gold: '#e6b66c', dark: '#211a2b', ink: '#131323', purple: '#57416e', red: '#f28378', white: '#fff0ce', mint: '#94d9b1', blue: '#9ca6c5' }
function rgb(hex) { return { r: parseInt(hex.slice(1, 3), 16) / 255, g: parseInt(hex.slice(3, 5), 16) / 255, b: parseInt(hex.slice(5, 7), 16) / 255 } }
function entity(name, position, scale = [1, 1, 1], shape, color = 'stone', opts = {}) {
  const id = nextId++; names.push({ name, id })
  comp(id, 'core::Transform', { position: { x: position[0], y: position[1], z: position[2] }, scale: { x: scale[0], y: scale[1], z: scale[2] }, rotation: Quaternion.fromEulerDegrees(...(opts.rotation || [0, 0, 0])), parent: opts.parent || 0 })
  comp(id, 'core-schema::Name', { value: name })
  if (shape) {
    comp(id, 'core::MeshRenderer', { mesh: { $case: shape, [shape]: shape === 'box' || shape === 'plane' ? { uvs: [] } : shape === 'cylinder' ? { radiusTop: opts.top ?? 0.5, radiusBottom: opts.bottom ?? 0.5 } : {} } })
    const c = rgb(C[color] || color)
    comp(id, 'core::Material', { material: { $case: 'pbr', pbr: { albedoColor: { ...c, a: 1 }, metallic: ['brass', 'gold'].includes(color) ? 0.6 : 0.05, roughness: 0.7, emissiveColor: c, emissiveIntensity: opts.glow ?? 0.08 } } })
    if (opts.solid) comp(id, 'core::MeshCollider', { mesh: { $case: shape, [shape]: {} }, collisionMask: 2 })
  }
  return id
}
function box(name, p, s, c, opts = {}) { return entity(name, p, s, 'box', c, opts) }
function cyl(name, p, s, c, opts = {}) { return entity(name, p, s, 'cylinder', c, opts) }
function text(name, p, value, size = 5, color = 'white', parent = 0) {
  const id = entity(name, p, [1, 1, 1], undefined, color, { parent })
  comp(id, 'core::TextShape', { text: value, fontSize: size, textColor: { ...rgb(C[color]), a: 1 }, outlineColor: { r: 0.05, g: 0.03, b: 0.08, a: 1 }, outlineWidth: 0.1 })
  return id
}
// A readable arena on a dark storybook plinth. All static geometry is editor-visible.
box('Island', [8, 0.05, 8], [15.6, 0.16, 15.6], 'dark', { solid: true })
box('ArenaFloor', [8, 0.18, 8], [13.4, 0.16, 12.5], 'stone', { solid: true })
for (let i = 0; i < 5; i++) {
  for (let j = 0; j < 5; j++) box(`Paving_${i}_${j}`, [2.6 + i * 2.7, 0.275, 3 + j * 2.4], [2.64, 0.025, 2.34], (i + j) % 3 ? 'stone' : 'stone2')
}
// Low physical boundary prevents walking off without obstructing the boss silhouette.
box('WestRailing', [1.05, 0.8, 8], [0.22, 1.3, 13.6], 'dark', { solid: true })
box('EastRailing', [14.95, 0.8, 8], [0.22, 1.3, 13.6], 'dark', { solid: true })
box('NorthRailing', [8, 0.8, 14.7], [14, 1.3, 0.22], 'dark', { solid: true })
box('SouthRailing', [8, 0.55, 1.4], [14, 0.7, 0.22], 'dark', { solid: true })
for (let i = 0; i < 6; i++) {
  for (const x of [1.05, 14.95]) {
    box(`FencePost_${x}_${i}`, [x, 1.02, 2.4 + i * 2.2], [0.32, 1.55, 0.32], 'brass')
  }
}
for (const [n, x, lean, height] of [['Left', 2, -6, 9.4], ['Right', 14, 5, 10.6]]) {
  const root = entity(`${n}Tower`, [x, 0.35, 13.2], [1, 1, 1], undefined, 'stone', { rotation: [0, 0, lean] })
  box(`${n}TowerBody`, [0, height / 2, 0], [1.65, height, 1.8], 'purple', { parent: root })
  for (let k = 0; k < 3; k++) {
    box(`WindowFrame_${n}_${k}`, [0, 2.7 + k * 2.5, -0.94], [0.85, 1.25, 0.1], 'ink', { parent: root, rotation: [0, 0, k % 2 ? -7 : 6] })
    box(`WindowGlow_${n}_${k}`, [0, 2.7 + k * 2.5, -1.0], [0.56, 0.95, 0.04], 'gold', { parent: root, glow: 0.2 })
  }
  cyl(`${n}Roof`, [0, height + 1, 0], [2.7, 2.4, 2.7], 'dark', { parent: root, top: 0, bottom: 0.5 })
}
box('CrookedCrossbeam', [8, 9.5, 13.2], [11, 0.55, 0.6], 'dark', { rotation: [0, 0, 3] })
box('CrossbeamGold', [8, 9.25, 12.85], [10.4, 0.09, 0.08], 'gold')
const boss = entity('BellRoot', [8, 4.8, 12.1])
cyl('BellShoulder', [0, 2.2, 0], [3.6, 1.6, 2.9], 'brass', { parent: boss, top: 0.28, bottom: 0.5 })
cyl('BellBody', [0, 1.05, 0], [4.7, 1.9, 3.6], 'brass', { parent: boss, top: 0.38, bottom: 0.5 })
cyl('BellRim', [0, 0.05, 0], [5.2, 0.32, 4.0], 'gold', { parent: boss, solid: true })
cyl('BellMouth', [0, -0.13, 0], [4.7, 0.12, 3.5], 'ink', { parent: boss })
cyl('BellCrown', [0, 3.13, 0], [1.0, 0.6, 0.85], 'gold', { parent: boss })
box('BellHanger', [0, 3.8, 0], [0.4, 1.2, 0.4], 'brass', { parent: boss, rotation: [0, 0, 8] })
const eye = entity('EyeRoot', [0, 1.4, -1.6], [1, 1, 1], undefined, 'white', { parent: boss })
entity('EyeWhite', [0, 0, 0], [2.1, 1.55, 0.65], 'sphere', 'white', { parent: eye, glow: 0.35 })
const iris = entity('IrisRoot', [0, 0, -0.32], [1, 1, 1], undefined, 'white', { parent: eye })
entity('Iris', [0, 0, 0], [0.93, 1.02, 0.19], 'sphere', 'mint', { parent: iris, glow: 0.5 })
entity('Pupil', [0, 0, -0.09], [0.38, 0.8, 0.13], 'sphere', 'ink', { parent: iris })
entity('EyeGlint', [-0.18, 0.21, -0.16], [0.18, 0.18, 0.08], 'sphere', 'white', { parent: iris, glow: 0.9 })
box('EyebrowLeft', [-0.55, 0.79, -0.15], [1.16, 0.2, 0.35], 'dark', { parent: eye, rotation: [0, 0, -13] })
box('EyebrowRight', [0.55, 0.79, -0.15], [1.16, 0.2, 0.35], 'dark', { parent: eye, rotation: [0, 0, 13] })
// A clock face around the eye, with the hands set just before midnight.
for (let i = 0; i < 12; i++) {
  const a = i * Math.PI / 6
  box(`HourMark_${i}`, [Math.sin(a) * 1.65, 1.4 + Math.cos(a) * 1.28, -1.78], [0.12, 0.28, 0.1], 'gold', { parent: boss, rotation: [0, 0, -i * 30] })
}
text('BossName', [8, 8.65, 10.7], 'MR. TICKTOCK', 5.3, 'gold')
const anchors = [[3.6, 6], [12.4, 6], [8, 10]]
anchors.forEach(([x, z], i) => {
  const root = entity(`Anchor_${i}`, [x, 0.29, z])
  cyl(`SealStone_${i}`, [0, 0.02, 0], [2.3, 0.09, 2.3], 'dark', { parent: root })
  cyl(`SealHalo_${i}`, [0, 0.08, 0], [1.88, 0.055, 1.88], 'gold', { parent: root, glow: 0.6 })
  cyl(`SealCore_${i}`, [0, 0.13, 0], [1.5, 0.1, 1.5], 'purple', { parent: root })
  const shackle = entity(`Shackle_${i}`, [0, 0.32, 0], [1, 1, 1], undefined, 'gold', { parent: root })
  box(`ShackleFootA_${i}`, [-0.36, 0.15, 0], [0.19, 0.4, 0.3], 'gold', { parent: shackle })
  box(`ShackleFootB_${i}`, [0.36, 0.15, 0], [0.19, 0.4, 0.3], 'gold', { parent: shackle })
  box(`ShackleBridge_${i}`, [0, 0.4, 0], [0.91, 0.18, 0.3], 'gold', { parent: shackle })
  text(`SealLabel_${i}`, [x, 1.0, z - 0.7], ['I', 'II', 'III'][i], 3.1, 'gold')
  const chain = entity(`Chain_${i}`, [0, 0, 0])
  const end = [8 + (i === 0 ? -1.4 : i === 1 ? 1.4 : 0), 5.3, 11.8]
  for (let j = 0; j < 7; j++) {
    const t = (j + 0.3) / 7
    const cx = x + (end[0] - x) * t, cy = 0.85 + (end[1] - 0.85) * t, cz = z + (end[2] - z) * t
    box(`ChainLink_${i}_${j}`, [cx, cy, cz], [0.18, 0.57, 0.18], j % 2 ? 'brass' : 'gold', { parent: chain, rotation: [i === 2 ? -23 : -34, 0, i === 0 ? -29 : 29] })
  }
})
const hammer = entity('HammerRoot', [8, 9.2, 6], [1, 1, 1])
box('HammerHead', [0, 0.45, 0], [1.9, 0.85, 1.55], 'brass', { parent: hammer })
box('HammerBand', [0, 0.45, -0.8], [1.15, 0.6, 0.08], 'gold', { parent: hammer })
cyl('HammerHandle', [0, 1.8, 0], [0.22, 2.3, 0.22], 'dark', { parent: hammer })
const reticle = entity('ReticleRoot', [8, 0.45, 6], [0, 0, 0])
for (let i = 0; i < 16; i++) {
  const a = i * Math.PI / 8
  box(`Reticle_${i}`, [Math.sin(a) * 1.3, 0, Math.cos(a) * 1.3], [0.3, 0.035, 0.1], 'gold', { parent: reticle, rotation: [0, i * 22.5, 0], glow: 0.8 })
}
box('ReticleCrossA', [0, 0.01, 0], [0.95, 0.04, 0.1], 'white', { parent: reticle, glow: 0.8 })
box('ReticleCrossB', [0, 0.01, 0], [0.1, 0.04, 0.95], 'white', { parent: reticle, glow: 0.8 })
const shock = entity('Shockwave', [8, 0.4, 6], [0, 0, 0])
for (let i = 0; i < 16; i++) {
  const a = i * Math.PI / 8
  box(`Shock_${i}`, [Math.sin(a), 0, Math.cos(a)], [0.35, 0.05, 0.09], 'white', { parent: shock, rotation: [0, i * 22.5, 0], glow: 0.9 })
}
text('TitleSign', [8, 2.1, 2.2], 'THE LAST CHIME', 6, 'white')
text('StartSign', [8, 1.55, 2.2], 'Step inside. Press E to begin.', 2.1, 'gold')
for (const [name, clip, volume] of [['BellAudio', 'strike.wav', 0.36], ['ChainAudio', 'chain.wav', 0.3], ['FinalAudio', 'final.wav', 0.5]]) {
  const id = entity(name, [8, 4, 8])
  comp(id, 'core::AudioSource', { audioClipUrl: `assets/Audio/${clip}`, playing: false, loop: false, volume, global: true })
}
// Accent lights; gameplay still uses emissive markers on low lighting profiles.
for (const [i, x, z] of [[0, 3.6, 6], [1, 12.4, 6], [2, 8, 10]]) {
  const id = entity(`AnchorLight_${i}`, [x, 1.3, z])
  comp(id, 'core::LightSource', { type: { $case: 'point', point: {} }, color: rgb(C.gold), intensity: 130, range: 5 })
}
// The winding key is exposed only in the final stage; all props remain editor-visible.
const key = entity('WindingKey', [8, 1.65, 14.1], [0, 0, 0])
box('KeyStem', [0, 0, 0], [0.2, 0.9, 0.2], 'gold', { parent: key, glow: 0.5 })
box('KeyWingLeft', [-0.36, 0.3, 0], [0.65, 0.25, 0.16], 'gold', { parent: key, rotation: [0, 0, 15], glow: 0.5 })
box('KeyWingRight', [0.36, 0.3, 0], [0.65, 0.25, 0.16], 'gold', { parent: key, rotation: [0, 0, -15], glow: 0.5 })
text('KeyLabel', [8, 2.4, 14.1], '', 2.9, 'mint')
const music = entity('MusicAudio', [8, 2, 8])
comp(music, 'core::AudioSource', { audioClipUrl: 'assets/Audio/clockwork-waltz.wav', playing: false, loop: true, global: true, volume: 0.14 })
// Elevated fixed framing keeps the player's feet and the bell in one view.
const cameraTarget = entity('ArenaCameraTarget', [8, 3, 8.3])
const arenaCamera = entity('ArenaCamera', [8, 18.5, 0.5])
comp(arenaCamera, 'core::VirtualCamera', { fov: 64, lookAtEntity: cameraTarget })
const result = { version: 1, components: [...data].map(([name, value]) => ({ name, ...(name === 'core-schema::Name' ? { jsonSchema: { type: 'object', properties: { value: { type: 'string', serializationType: 'utf8-string' } }, serializationType: 'map' } } : {}), data: value })) }
mkdirSync('assets/scene', { recursive: true })
writeFileSync('assets/scene/main.composite', JSON.stringify(result, null, 2) + '\n')
writeFileSync('src/entity-names.ts', '// Generated by scripts/build-scene.mjs\nexport const sceneNames = ' + JSON.stringify(names.map(x => x.name), null, 2) + ' as const\n')
console.log(`Authored ${names.length} editor-visible entities in 16x16m bounds`)
