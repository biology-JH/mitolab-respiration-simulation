# MitoLab architecture and design

**Design movement:** contemporary science editorial, pairing an instrument-panel clarity with luminous biological illustration — warm amber/crimson matrix, deep indigo/violet intermembrane space, gold ATP, cyan NADH/FADH₂/electrons, magenta protons, emerald carbon spheres.

**Layout paradigm:** compact editorial masthead and control strip above a large three-zone Canvas, with glycolysis/link/Krebs above the membrane and the proton gradient below it; a compact key and reaction summary beneath. On phones, controls wrap and canvas scales responsively.

**Architecture:** React + Vite static app. Home owns interactive control state and renders one Canvas effect for all diagrams and particles in a normalized 1200×675 design space scaled to the element, requestAnimationFrame with delta-time, pointer hit regions, and a synchronous full-scene redraw on every state change/resize including while paused (canvas never goes blank). Walkthrough is a pure module (`walkthrough.ts`) with transition tests; its semantic HTML card sits outside the canvas while a halo marks the active subject. Carbon molecules are linked glowing spheres with dark pill-backed labels. Author signoff uses the exact giraffe GIF copied from the owner-designated Fieldguide/ChloroLab repositories with generous bottom padding so the floating badge never overlaps it.
