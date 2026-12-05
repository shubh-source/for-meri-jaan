# A Night Under The Stars

An interactive, real-time 3D night landscape built with **Three.js, JavaScript (ES Modules), HTML, CSS, and custom GLSL shaders**. Two stylized 3D characters sit together on a moonlit grassy hill beneath a starry sky, Milky Way, drifting clouds, glowing fireflies, and a gentle night breeze.

---

## Technology Stack

- **3D Engine**: Three.js (`WebGLRenderer`, `ACESFilmicToneMapping`, `PCFSoftShadowMap`, `EffectComposer`, `UnrealBloomPass`, `ShaderPass`)
- **Shaders**: Custom GLSL vertex & fragment shaders (sky dome, Milky Way, twinkling starfield, cratered Moon, volumetric moon rays, drifting clouds, wind-swaying instanced grass, hair/cloth rim lighting, firefly trails)
- **Audio**: Procedural Web Audio API soundscape (gentle breeze, stereo crickets, ambient pad — off by default)
- **Build Tool**: Vite

---

## Installation & Development

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5190/`).

### Production Build & Local Preview

```bash
npm run build
npm run preview
```

The production bundle is output to `dist/` with `base: './'` for root or subpath hosting.

---

## Deployment

### Vercel
1. Push this project to a Git repository or run `npx vercel` from the project directory.
2. Vercel automatically detects `vercel.json` (`npm run build` -> `dist/`).

### GitHub Pages
1. Push this project to a GitHub repository with default branch `main`.
2. In **Settings → Pages**, set **Source** to **GitHub Actions**.
3. The included `.github/workflows/deploy.yml` workflow builds `dist/` and deploys automatically on push.

---

## Feature Overview

- **Cinematic Intro**: Opens in darkness, progressively revealing stars, deep midnight-blue sky, Moon, mountains, grass, fireflies, and a smooth camera glide behind the couple, with **Skip Intro**, **Explore the Night**, and `prefers-reduced-motion` support.
- **Living Night Sky**: `9,000` independently twinkling stars, procedural Milky Way with dark dust rifts, detailed cratered Moon with soft halo and subtle volumetric rays, drifting clouds, and automatic + on-demand (**Wish**) shooting stars with particle trails.
- **3D Characters & Shared Wind**: Sculpted boy and girl sitting together (her head resting on his shoulder), subtle breathing, moonlit rim lighting, layered wind-swaying hair, and a flowing silk dupatta synchronized with grass, trees, and bushes via `WindSystem` (**Gentle / Normal / Breezy**).
- **Interactive Fireflies**: `560` glowing fireflies with fading trails; tap/click the grass to gather nearby fireflies and tap again to scatter them.
- **Emotional Storytelling & Personalization**: Clickable **Hidden Star**, **3 Memory Points** (Moon, Fireflies, Hill), interactive **Constellation** with golden connecting lines, optional **Personal Note** screen, and a **Customize** panel with live preview and `localStorage` persistence.
- **Camera, Audio & Performance**: Smooth **Landscape / Couple / Sky** camera modes, **Reset**, **Cinematic** mode, **Fullscreen**, **Low / Med / High** quality presets, and separate **Breeze / Crickets / Ambience** volume sliders.
