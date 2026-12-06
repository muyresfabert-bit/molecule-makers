# Molecule Makers project plan

## Final VAST submission

- [ ] Confirm the CN Tripo account and obtain approval for the 20-credit H3.1 pilot.
- [ ] Generate one untextured lobe and one open cup as GLBs. Record prompts, model version, Task IDs, and actual credits. Validate silhouette, opening, and scale.
- [ ] Use the lobe in the draggable pieces and the cup on the matching anchors. Confirm the imported meshes load on every level and still support drag, snapping and incorrect-fit feedback.
- [x] Refined first-chapter onboarding with a moving practice piece and labeled the grown-up's clue and post-fit question.
- [ ] Capture the final game, then export and inspect one English A4 product sheet. State the intended audience and mechanics without claiming sessions with children.
- [ ] Build and test, publish the release and recheck the actual GitHub Pages URL and assets.

Two dry-runs returned GLB output and estimated 10 credits per model. Both requests use `tripo-v3.1` (`v3.1-20260211`), `texture=false`, `pbr=false`, with one candidate per prompt. New jobs and reruns require approval.

The loader and puzzle mesh integration are ready for the two approved files. `PLAYWRIGHT_REQUIRE_GLBS=1` checks that the running game uses both imported meshes. The current product sheet uses screenshots captured from the playable prototype. Captures will be refreshed after the approved GLBs are integrated. The CN authorization and budget were pending at the time of the last check. No Task ID or charge exists for either dry-run.

## GitHub Pages release

- [x] Recovered Windows terminal and workspace content access. The existing `main` branch had no commits or staged files.
- [x] Prepared the GitHub Actions workflow and the Vite Pages build under `/molecule-makers/`.
- [x] Checked the 23 release files against an explicit allowlist and common secret patterns. Verified ignore rules for local Tripo data, caches, credentials and build output.
- [x] Validated the Pages-mode build at the local subdirectory URL. HTML, JavaScript and CSS returned HTTP 200. Playwright passed seven tests in both the normal local suite and the Pages-mode preview run, with the desktop-only keyboard test skipped in the mobile project.
- [x] Published the initial release under `muyresfabert-bit` and enabled Pages. The repository is public and tracks `main`; the live homepage returned HTTP 200.
- [ ] Confirm the online HTML, JS and CSS load from the project URL and run the desktop and mobile game checks online.

Target deployment is [Molecule Makers on GitHub Pages](https://muyresfabert-bit.github.io/molecule-makers/). The Tripo asset phase stays paused during this release.

The sandbox still rejects writes to the local Git index and the local GitHub CLI login returns HTTP 401. The authenticated GitHub connector can read the published repository.

## Gameplay redesign and UX optimization

Retain the Three.js, TypeScript, Vite and Playwright stack and the original 3D lobe fit check. Tripo generation is paused pending play and UX approval.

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

## Deferred asset phase

No Tripo jobs are in this phase. Prior planning proposed an H3.1 trial with a 10-credit estimate for an untextured GLB. Reassess the asset list for the three dioramas after gameplay approval and obtain fresh approval before paid generation. Confirm any GLB replacements against the existing placement anchors.
