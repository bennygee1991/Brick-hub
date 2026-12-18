# Credits

Third-party code and assets used in Brick Town, with their licences. Add every
art, sound and music pack here when it is added to `public/assets`, with a link
to its licence file.

## Code

| Library | Licence |
| --- | --- |
| [three.js](https://threejs.org) | MIT |
| [howler.js](https://howlerjs.com) | MIT |
| [Fredoka font](https://fonts.google.com/specimen/Fredoka) via @fontsource/fredoka | SIL Open Font License 1.1 |
| [Vite](https://vitejs.dev), [TypeScript](https://www.typescriptlang.org), [Vitest](https://vitest.dev) (build only) | MIT / Apache-2.0 |
| Reading voice on the home server: [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) model and voice `bf_emma`, run with [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx) and [ONNX Runtime](https://onnxruntime.ai) | Apache-2.0 / MIT |
| [espeak-ng](https://github.com/espeak-ng/espeak-ng) (turns words into sounds for Kokoro, bundled by espeakng-loader) | GPL-3.0 |

## Art and sound

None yet. All models are built in code from rounded shapes, sound effects are
synthesised in code, and the background music (one little tune per game, plus
day and night tunes for the village) is original, composed in code in
`src/core/music.ts`. CC0 packs from Kenney, Quaternius and KayKit are planned
(see BRIEF.md) and will be listed here as they are added.
