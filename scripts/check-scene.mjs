import assert from 'node:assert/strict'
import { readFileSync, existsSync, statSync } from 'node:fs'
const scene = JSON.parse(readFileSync('scene.json', 'utf8'))
const composite = JSON.parse(readFileSync('assets/scene/main.composite', 'utf8'))
const components = Object.fromEntries(composite.components.map(c => [c.name, c]))
const transforms = components['core::Transform'].data
const names = components['core-schema::Name'].data
assert.equal(scene.runtimeVersion, '7')
assert(scene.scene.parcels.includes(scene.scene.base))
assert.equal(scene.worldConfiguration.name, 'rgl29.dcl.eth')
assert(Object.keys(transforms).length <= 200, 'Authored entity budget exceeded')
const unique = new Set()
function world(id) {
  const t = transforms[id].json
  if (!t.parent) return t.position
  const p = world(String(t.parent)), parent = transforms[t.parent].json
  const q = parent.rotation, v = { x: t.position.x * parent.scale.x, y: t.position.y * parent.scale.y, z: t.position.z * parent.scale.z }
  // Rotate by parent quaternion. This scene has only one rotated ancestor per prop.
  const uv = { x: q.y * v.z - q.z * v.y, y: q.z * v.x - q.x * v.z, z: q.x * v.y - q.y * v.x }
  const uuv = { x: q.y * uv.z - q.z * uv.y, y: q.z * uv.x - q.x * uv.z, z: q.x * uv.y - q.y * uv.x }
  return { x: p.x + v.x + 2 * (q.w * uv.x + uuv.x), y: p.y + v.y + 2 * (q.w * uv.y + uuv.y), z: p.z + v.z + 2 * (q.w * uv.z + uuv.z) }
}
for (const [id, { json: t }] of Object.entries(transforms)) {
  assert(names[id], `Entity ${id} is unnamed`)
  assert(!unique.has(names[id].json.value), 'Duplicate entity name'); unique.add(names[id].json.value)
  assert(!t.parent || transforms[t.parent], 'Missing parent')
  const w = world(id)
  assert(w.x >= 0 && w.x <= 16 && w.z >= 0 && w.z <= 16, `Entity origin out of parcel: ${names[id].json.value}`)
}
// Creator Hub stores editor-only scene metadata on the root entity (0).
const rootMetadata = new Set(['core-schema::Tags', 'inspector::Nodes', 'inspector::SceneMetadata-v6', 'asset-packs::ActionTypes', 'asset-packs::Counter'])
for (const c of composite.components) for (const id of Object.keys(c.data)) {
  if (id === '0' && rootMetadata.has(c.name)) continue
  assert(transforms[id], `Missing transform for ${c.name}/${id}`)
}
for (const entry of Object.values(components['core::AudioSource'].data)) {
  const file = entry.json.audioClipUrl
  assert(existsSync(file) && statSync(file).size > 44, `Audio missing: ${file}`)
  assert.equal(readFileSync(file).subarray(0, 4).toString(), 'RIFF')
}
for (const entry of Object.values(components['core::TextShape'].data)) assert(!/[^\x00-\x7F]/.test(entry.json.text), 'Non-English/non-ASCII scene text')
assert(components['core-schema::Name'].jsonSchema, 'Name schema is required by the composite compiler')
assert(existsSync('bin/index.js') && statSync('bin/index.js').size > 1000)
console.log(`PASS: ${unique.size} named entities; parcel origins, hierarchy, audio, English signs and build output checked.`)
console.log('Render, collider feel, UI fit, audio playback and frame rate still require an Explorer playtest.')
