# Molecule Makers project plan

## Final asset integration and delivery

- [x] Inspect the four Studio exports and verify byte-identical local backups in the ignored originals directory.
- [x] Simplify both cup candidates and compare them from multiple angles. Integrate the deeper, rounder cup with the molecule lobe on all three boards.
- [x] Simplify Lumi, retain the mapped original colors, and animate the imported character with idle motion, match feedback and a celebration jump.
- [x] Check desktop and phone-emulation screenshots. Refresh the English HTML and one-page A4 PDF.
- [x] Build the Pages package and verify the strict GLB playthrough locally.
- [x] Verify the final deployment and the live strict GLB playthrough.

The project owner supplied four Tripo Studio CN exports and reported a balance drop from 600 to 400 Studio credits. Model versions, task IDs and individual job charges were not supplied. Local optimization and integration used 0 additional Tripo credits.

| Model | Original triangles | Optimized triangles | Original GLB bytes | Optimized GLB bytes | Disposition |
| --- | ---: | ---: | ---: | ---: | --- |
| Molecule lobe | 1,968,376 | 2,200 | 57,160,300 | 40,700 | Shipped, tinted by the game |
| Protein cup | 1,956,751 | 2,796 | 57,215,360 | 51,352 | Shipped, opening reoriented |
| Alternate cup | 1,941,062 | 2,798 | 56,880,296 | 51,320 | Local candidate only |
| Lumi | 1,998,982 | 12,998 | 58,264,308 | 417,068 | Shipped, original mapped colors |

The three shipped meshes went from 5,924,109 to 17,994 triangles and from 172,639,968 to 509,120 GLB bytes. Meshoptimizer retained the source surfaces. The lobe and cup use runtime colors, so their original 4096 ? 4096 base-color maps were removed. Sharp resized Lumi?s original JPEG color map from 4096 ? 4096 to 1024 ? 1024, retaining UV coordinates and normals. Lumi faces the camera after reorientation.

Both cups had a raised interior and an off-axis opening. The primary cup had a rounder, deeper recess after alignment. At the selected orientation, a top-down center ray hit 64% below its upper bounds versus about 24% for the alternate at its sampled orientation. The cup is rotated toward +Y and the runtime seat is scaled vertically. A comparison of the two normalized surfaces showed that the lower center was clear within 0.006 of a lobe radius, with peripheral contact at the rim. The goal and assisted snap still use the existing lobe anchors. The optimized alternate and every original remain outside the published tree.

### Browser and performance evidence

Local Pages production build, Windows Edge headless, Intel Iris Xe renderer, idle first chapter after a one-second warm-up. Frame metrics count render submissions during a 4.5-second capture.

| Viewport | Rendered frames/s | Median render submission CPU time | Draw calls/frame | Triangles/frame |
| --- | ---: | ---: | ---: | ---: |
| Desktop, 1440 ? 900 | 29.8 | 0.9 ms | 114 | 139,292 |
| Pixel 7 emulation, 390 ? 740 | 30.0 | 0.8 ms | 112 | 136,860 |

The renderer targets roughly 30 submissions per second. Local GLB fetches took 2.6?3.6 ms per file. These timings do not represent physical phone performance or public network latency. No raw-mesh browser benchmark was run. Actual phone testing, Safari and child usability sessions remain open.

The production Playwright suite in strict GLB mode passed seven tests locally and seven on the deployed site. The desktop-only keyboard check was skipped in the mobile project. Both profiles verified the imported lobe, cup and Lumi across the three chapters, including assisted snaps, wrong fits, Together mode and replay. The initial online pass exposed an async startup race in the test. The game now shows a loading message and enables settings after it is ready. The corrected tests wait for the scene to load and use touch input on mobile.

## GitHub Pages release

The existing `main` workflow published commit `4ba9ba7` using the /molecule-makers/ Vite base. [Pages deployment](https://github.com/muyresfabert-bit/molecule-makers/actions/runs/47624276415). The live game and product brief load successfully. Each of the three live GLBs returned HTTP 200 and matched the local release file SHA-256. The GitHub PDF matches the verified one-page A4 export.

## Gameplay redesign and UX optimization

The redesign established the Three.js, TypeScript, Vite and Playwright stack and the 3D lobe fit check that the final asset integration retains.

- [x] Read the existing design, implementation and tests and define Lumi's new play loop.
- [x] Write browser acceptance cases for assisted placement, distinct chapters, the wrong pose and wrong shape, touch layout, co-play, replay and keyboard input.
- [x] Add a bounded snap step around the geometry check in src/puzzles.ts. Keep geometry, scene art and UI state separate.
- [x] Build the dioramas in src/world.ts and use src/lab.ts for gestures, pose changes and animation time.
- [x] Replace the workbench UI with a single-screen adventure in src/main.ts and src/style.css. Add progressive hints, scene-specific rewards and optional adult prompts.
- [x] Run the build and Playwright suite. Capture and inspect desktop and mobile screenshots, iterate and record what changed.
- [ ] Validate the under-30-second first chapter and 3–5-minute session targets with first-time children and grown-ups.

## Redesign verification and iteration

- Ran `npm run build` and `npm test` under Node.js 24 with Edge as the Playwright Chromium channel. Seven checks passed across desktop and emulated Pixel 7. The desktop keyboard check was intentionally skipped in the touch project.
- Covered animated onboarding, drops outside and inside the attraction radius, rejection of a wrong orientation and a wrong structure, escalating hints, all rewards, replay, Together mode and the 320 × 568 viewport. The desktop keyboard path ran with reduced motion enabled.
- Compared desktop 1440 × 900 and phone screenshots. Lowered the framing to keep the island base on screen, added a visible trail to the gesture demonstration and a text label to the phone's Together control. Reworked the smallest header to remove horizontal overflow.
- Reproduced a suppressed Chromium touch click immediately after drag. Inspection showed button pointer and touch events arriving without a synthesized click. The action controls now handle deliberate same-button touch taps at touchend. The full mobile playthrough verifies the first tap after each drop.
- Independent review exercised the fit logic against 24 orientations and a 33 × 33 placement grid. Neither decoy matched. Refined the hint when an incorrect pose is already within magnetic range and confirmed that dragging past the scene edge leaves an 800 × 450 viewport unchanged.
- [Spark Garden desktop](screenshots/spark-garden-desktop.png) · [Bubble Passage reward](screenshots/bubble-passage-reward.png) · [Signal Reef mobile](screenshots/signal-reef-mobile.png)
- First-time child play, audio perception, real phones and Safari remain unverified. Vite reports a bundle size warning at about 594 kB minified and 153 kB gzipped. No Tripo credits were spent during this phase.

## Previous phase

The original greybox shipped the 3D criteria and verification framework. Four Playwright checks passed on Edge desktop and emulated Pixel 7. The first play review identified too many camera and rotation controls and a workbench presentation that felt like a lab tool. The redesign retains its shape data, fit logic and build/test framework.
