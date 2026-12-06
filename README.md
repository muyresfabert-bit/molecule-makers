# Molecule Makers

Help Lumi find three sparks in a 3D cell adventure for children ages 6–8 and their grown-ups. In each chapter, turn or choose a molecule and fit it into a protein pocket. The game runs entirely in the browser.

[Play Molecule Makers](https://muyresfabert-bit.github.io/molecule-makers/) · [Product brief HTML](https://muyresfabert-bit.github.io/molecule-makers/PRODUCT_BRIEF.html) · [Product brief PDF](PRODUCT_BRIEF.pdf) · [Deployment workflow](.github/workflows/pages.yml)

[Spark Garden](screenshots/spark-garden-desktop.png) · [Bubble Passage reward](screenshots/bubble-passage-reward.png) · [Signal Reef on a phone](screenshots/signal-reef-mobile.png)

## Tripo Studio and Codex workflow

1. We designed and tested the three puzzles with procedural shapes.
2. The project owner generated Lumi, the molecule lobe and two cup candidates in Tripo Studio CN. The Studio balance dropped by 200 credits across those four files, as reported by the owner.
3. Codex inspected the meshes, chose and reoriented the deeper cup, and simplified the three shipped GLBs locally with meshoptimizer. The puzzle pieces use the game's material colors and Lumi keeps its original color map at 1024 × 1024.
4. We attached the assets to the existing puzzle anchors, reran the browser playthroughs and deployed the production build to GitHub Pages.

| Shipped asset | Triangles | GLB size |
| --- | ---: | ---: |
| [Molecule lobe](src/art/molecule-lobe.glb) | 2,200 | 40.7 kB |
| [Protein cup](src/art/protein-cup.glb) | 2,796 | 51.4 kB |
| [Lumi](src/art/lumi.glb) | 12,998 | 417.1 kB |

## Run locally

Use Node.js 24 LTS and a browser with WebGL 2.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. For access from another device on the same network, use `npm run dev -- --host 0.0.0.0` and open the printed network URL.

## Play

- Follow the moving hand and drag the molecule toward the pocket. A correctly turned molecule snaps in when it gets close.
- In later chapters, tap the molecule or choose **Flip** to turn it. Signal Reef adds three shapes to compare.
- For keyboard play, focus the 3D scene. Use the arrow keys to move, Space to flip and Enter to drop.
- Turn on **Together** to read one clue aloud. Take turns making a prediction and trying it.
- Use the music-note button to mute the chimes. The **?** button explains how the story relates to real cells.

## Build and deploy

```sh
npm run build
npm run preview
```

Deploy the contents of `dist/` to a static web host. Asset URLs are relative so the game can be served from a subdirectory. The built game has no account or API requirements.

GitHub Actions uses `npm run build:pages` to build with the `/molecule-makers/` URL prefix. After Pages is set to GitHub Actions, the workflow publishes the static `dist/` output on pushes to `main` and can also be started manually from the Actions tab.

## Test

```sh
npx playwright install chromium
npm test
```

To use an existing Microsoft Edge installation on Windows instead of downloading Chromium, run the following in PowerShell.

```powershell
$env:PLAYWRIGHT_CHANNEL = 'msedge'
$env:PLAYWRIGHT_REQUIRE_GLBS = '1'
npm.cmd test
```

Tests use the production build on port 4173 and cover desktop and emulated Pixel 7 play. Set `PLAYWRIGHT_REQUIRE_GLBS=1` to require the imported art on every chapter. See [PROJECT_PLAN.md](PROJECT_PLAN.md) for the asset audit and performance measurements.

To check an active Pages deployment, set `PLAYWRIGHT_BASE_URL` to its play link and run `npx playwright test`.
