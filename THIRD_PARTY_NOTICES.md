# Third-party notices

Original game code and generated scene/audio assets are released under the MIT
license in `LICENSE`. Third-party code retains its own license.

## Decentraland SDK Skills UI interaction helper

`src/ui/interaction.tsx` is copied from the Decentraland SDK Skills
`build-ui/references/interaction-helper.md` helper, maintained by the
Decentraland Foundation and contributors. Its code is unchanged; this project
adds a source/license comment.

Source: https://github.com/decentraland/sdk-skills

License: Apache License 2.0. The full license is included in
`LICENSES/Apache-2.0.txt`.

## SDK and tooling dependencies

Decentraland SDK, React-ECS, and npm tooling dependencies are installed through
`npm ci`, rather than vendored into this repository. Their licenses remain with
their respective packages. Versions and package sources are recorded in
`package-lock.json`.
