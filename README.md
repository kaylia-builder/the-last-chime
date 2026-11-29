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

- Move with WASD or your client's movement controls.
- Press **E** or click **RING THE BELL** to begin.
- Stand on a golden seal while the targeting ring follows you.
- When the cross appears and the HUD says **LOCKED. MOVE!**, leave the ring. The locked strike no longer tracks you.
- Each of the three seals takes two hammer strikes. Broken seals turn green.
- Once a chain breaks, Mr. Ticktock adds a second, faster strike. Read each new warning.
- You have four resolve points and a 4:30 encounter limit. Expert runs can finish sooner; the game does not force waiting.
- Press E or the retry button after a loss. Leaving the arena pauses your encounter.
- This first version is client-local single-player. Other visitors do not share your boss progress.

## Validation

```sh
npm test
npm run check:scene
npm run build
```

The deterministic combat tests cover baiting, target locking, damage, broken seals, victory, defeat, timeout and replay. Structural checks validate entity origins, names, parent references and local audio files. These do not establish rendered quality, frame rate, audio playback, UI fit or control feel. An in-world playtest is still pending at the owner's request.

## Editing

All 186 initial entities are authored in `assets/scene/main.composite`, including the boss, towers, chains, seals and hammer. Behavior is in `src/index.ts`; deterministic rules are in `src/game.ts`. The English HUD lives in `src/ui/BellHud.tsx` with a generated-shape UI aggregator.

`scripts/build-scene.mjs` regenerates the scene layout. It replaces the composite and must only run before opening it in Creator Hub, or after closing the scene and deciding to discard visual edits. Never run it while the scene is open in the editor. The game itself does not generate static scenery at runtime.

`scripts/make-audio.py` makes the three original synthesized placeholder effects. They are temporary stylized bell/metal cues, not recorded or final sound design. No third-party art or audio was downloaded.

## World target

`scene.json` targets `rgl29.dcl.eth`, as supplied by the owner. Deployment permissions have not yet been verified. No publish has been performed.

When the owner is ready to publish, check the target and existing contents first, then use Creator Hub's World publishing flow or:

```sh
npm run deploy:world
```

This opens the deployment-signing flow. It is a separate step from local preview and publishing this source repository. The jam also requires an itch.io submission and a playable World.

## License

Original game code and generated scene/audio assets: [MIT](LICENSE).
The reused Decentraland UI interaction helper retains its Apache 2.0 license;
see [third-party notices](THIRD_PARTY_NOTICES.md).
