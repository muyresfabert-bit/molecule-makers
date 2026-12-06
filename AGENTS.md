# Molecule Makers project guide

- Work from GAME_DESIGN.md and update PROJECT_PLAN.md with decisions, evidence and open work.
- Keep the English experience approachable for North American children ages 6–8 and their grown-ups.
- Preserve the Observe → Choose → Match → Activate → Progress loop with real 3D position and orientation checks.
- Keep runtime static and self-contained. Use Three.js, TypeScript and Vite. Keep account tools and credentials outside the runtime.
- Use the CN Tripo profile. Obtain explicit approval before a billable generation or rerun. Keep credentials and temporary task output out of source control.
- Keep model presentation independent of gameplay anchors. Retest the original puzzle after each GLB swap.
- Run `npm run build` and `npm test` before marking a browser feature verified.
