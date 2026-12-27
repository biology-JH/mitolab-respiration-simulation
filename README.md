# MitoLab — Cell Respiration in Motion

IB Biology (First Assessment 2025) · Topic C1.2: Cell Respiration. A classroom-ready 60 fps HTML5 Canvas simulation cloned from the ChloroLab layout and code architecture.

- Three zones: cytoplasm + mitochondrial matrix (glycolysis, link reaction, clockwise Krebs cycle), inner membrane/cristae (Complexes I–IV, CoQ, cytochrome c, ATP synthase), intermembrane space (H⁺ gradient).
- Controls: Play/Pause, 8-step Walkthrough, Speed slider, Reset, Aerobic / Lactate / Ethanol mode toggle, O₂ ON/OFF diagnostic toggle, hover tooltips on every enzyme, complex and molecule.
- Live Molecule Pools: ATP, NADH, FADH₂, Pyruvate, O₂, NAD⁺. Krebs counter per glucose: 4 CO₂ · 6 NADH · 2 FADH₂ · 2 ATP.
- Author credit: giraffe GIF copied byte-for-byte from the ChloroLab/Fieldguide repositories, displayed beside "Created by Ms. Joyce Ho" with generous bottom padding.

## Run
- `pnpm dev:static` — Vite dev server on PORT (default 3000)
- `pnpm build:static` — static build to `dist/public/` (Vercel-ready)

No backend, account, or persistence required.
