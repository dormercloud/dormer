# Dormer design

## World
Bone paper, warm ink, lacquer red. A studio sweep of bone white behind porcelain glass. The landing is one fixed
three.js scene (components/dormer/cx/Scene3D.tsx): 28 cubes, white ceramic and red lacquer, that change shape as
the page scrolls. They start as the hero cube, then become a helix, a row of slabs, a constellation for the spec
table, and finally one cube sorted by colour ("Your desktop, kept.") that fades into the Connect section.
Every other page (docs, live demo, links, legal, auth, settings, the desktop console) uses the same palette, type
and glass, without the 3D.

## Tokens (app/dormer-ui.css, app/dormer-cx.css, app/globals.css)
- Bone #efebe4 (ground), paper #f8f6f1, porcelain #fbfaf7 (surfaces)
- Ink #1a1512, ink-2 #4a413b, mute #6e655d
- Red #d81f35 (the one accent: focus, active, live), red-2 #b8172b (danger), ok #2e7d56
- Hairlines rgba(26,21,18,0.10) and 0.18
- One theme only. next-themes is pinned to light.

## Shape
- Controls are rounded rectangles, not pills: buttons 12px (small 10px), nav links 10px, tabs 9px, chips 8 to 10px.
- Nav capsules 18px, cards and sheets 22 to 28px. Only status dots are round.
- Glass: `.lg` (milky gradient, bright rim, pointer sheen); `--r` sets its radius.

## Type
- Host Grotesk for everything. Display sizes are light (330) and set tight (-0.042em). Text is book weight.
- JetBrains Mono only for code, addresses and tool names.
- Sentence case everywhere. No all-caps labels.

## Rules
- Every element shows real engine data or does something real. No fake logos, stats or sign-ups.
- Code sits on an ink plate. Primary buttons are ink and turn red on hover.
