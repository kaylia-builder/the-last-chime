# The Last Chime

An English-language Decentraland SDK7 boss encounter for Game Over 2026.

A crooked clocktower. An ill-tempered bell. No sword. Lead Mr. Ticktock's hammer onto his own golden chain seals, wait for the target to lock, then get out of the ring.

## Run locally

Requires Node.js 22.12+ and the Decentraland desktop client or Creator Hub.

```sh
npm ci
npm run build
npm start
```

The preview uses port 8016 to avoid the existing project on port 8000.

Or open **this `scene` folder** as an existing project in Decentraland Creator Hub and press Play. The parent folder contains development skills and design records; it is not the scene root.

## Play

- Move with WASD. Press E or **RING THE BELL** to start; press F to toggle the elevated camera.
- **Follow the light:** stand on the shining TARGET seal. A ring follows you; when the cross appears and **LOCKED. MOVE!** is shown, leave the ring.
- Only the lit TARGET seal is vulnerable. Every successful strike moves the light to another intact seal. Dark WAIT seals are shielded. Each seal needs two hits.
- **Jump the chime:** after the first broken chain, an isolated slow ring teaches SPACE-to-jump without damage. A later chime ring can hurt you. Jump just before it reaches your feet; a text cue accompanies the ring.
- **Unwind the bell:** after all chains break, the bell descends and exposes a golden key. Dodge its hammer; during the **NOW! UNWIND HIM** opening, circle to the key and hold E for 0.8 seconds. Release, leave the key, or miss the opening and progress for that pull resets.
- Each successful pull turns the bell and moves the key to its other side. Complete three pulls for victory. Chains alone no longer end the fight.
- You have four resolve points and a 4:30 encounter limit. Failed runs can be retried. Leaving the arena pauses this local personal challenge.
- **MUSIC: ON/OFF** toggles background music separately from gameplay sounds. Press Esc for a free cursor.
- This version is client-local single-player. Visitors do not share boss progress or scores.

## Personal score challenge

Each real strike against a chain earns 100 points. Breaking a complete chain adds
300 more; winning adds 1,000. A clear also earns 5 points per full second left
on the 4:30 clock and 500 for taking no hits. Every hit taken deducts 100 points;
the total cannot be negative. Damaging already-broken seals never earns points.

The HUD shows the current score. The result screen itemizes the score and offers
**BEAT YOUR SCORE**. Only successful clears set a session best; failed runs show
a practice score. Tied scores favor fewer hits, then a faster clear. Your best
survives retries within this scene session, but resets when the scene reloads or
you leave and reopen it. No global leaderboard or persistent account score is
implemented.

A hit now shows a brief edge tint, resolve-counter emphasis and a score penalty
notice. At one resolve point the HUD says **ONE LAST CHANCE**. After taking a hit,
you get a two-second damage grace period and at least two seconds of recovery
before the next targeting sequence; movement is never disabled. A strike can
damage you and the chain together. A lethal hit still damages the targeted chain, but the finale now requires
you to survive and remove the winding key before a clear is awarded.

## Validation

```sh
npm test
npm run check:scene
npm run build
```

The deterministic combat tests cover baiting, target locking, damage, broken seals, victory, defeat, timeout and replay. Structural checks validate entity origins, names, parent references and local audio files. These do not establish rendered quality, frame rate, audio playback, UI fit or control feel. An in-world playtest is still pending at the owner's request.

## Editing

All 198 initial entities are authored in `assets/scene/main.composite`, including the boss, towers, chains, seals and hammer. Behavior is in `src/index.ts`; deterministic rules are in `src/game.ts`. The English HUD lives in `src/ui/BellHud.tsx` with a generated-shape UI aggregator.

`scripts/build-scene.mjs` regenerates the scene layout. It replaces the composite and must only run before opening it in Creator Hub, or after closing the scene and deciding to discard visual edits. Never run it while the scene is open in the editor. The game itself does not generate static scenery at runtime.

`scripts/make-audio.py` makes the three original synthesized placeholder effects. They are temporary stylized bell/metal cues, not recorded or final sound design.
`scripts/make-music.py` composes **Clockwork Waltz**, an original 16-bar, 96 BPM,
30-second D-minor music-box loop with circularly mixed note tails. The loop plays
quietly during the encounter, ducks under critical warnings, and fades out on
victory or defeat. Victory retains a quiet gap before the final bell. Music can
be switched off independently. No third-party art or audio was downloaded.
Further sound design can be refined in REAPER; listening and mix verification in
the target client are still pending.

## World target

`scene.json` targets `rgl29.dcl.eth`, as supplied by the owner. Deployment permissions have not yet been verified. No publish has been performed.

When the owner is ready to publish, check the target and existing contents first, then use Creator Hub's World publishing flow or:

```sh
npm run deploy:world
```

This opens the deployment-signing flow. It is a separate step from local preview and publishing this source repository. The jam also requires an itch.io submission and a playable World.

## Cover artwork

The custom promotional cover is `assets/Images/last-chime-cover.jpg` (1920x1080).
It is AI-generated key art made with the built-in Codex imagegen tool, rather
than a gameplay screenshot. `display.navmapThumbnail` points to this custom
filename so Creator Hub's autogenerated screenshot does not replace it.

## License

Original game code and generated scene/audio assets: [MIT](LICENSE).
The reused Decentraland UI interaction helper retains its Apache 2.0 license;
see [third-party notices](THIRD_PARTY_NOTICES.md).

## Published game and screenshots

- Play in Decentraland: https://decentraland.org/jump?realm=rgl29.dcl.eth
- itch.io game page: https://kaylia-kk.itch.io/the-last-chime
- Game jam entry: https://itch.io/jam/game-over-2026/rate/5482239

These cropped gameplay screenshots are also published on the itch.io page.

![Mr. Ticktock close-up](docs/screenshots/boss-closeup.jpg)

![Practice score and retry screen](docs/screenshots/score-screen.jpg)
