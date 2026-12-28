---
order: 98
slot: "BONUS 01"
title: "STACK-16 — Block Puzzle"
shortTitle: "STACK-16"
codename: "STK-16"
area: "SYS"
type: "sim"
demoId: "stack16"
oneLineResult: "10×18 falling-block puzzle with wall kicks & ghost piece"
tags: ["Game", "Canvas", "Zero-Deps", "Web Audio"]
shellColor: "#2f3530"
labelAccent: "#d7262b"
labelInk: "#f6f4ef"
artVariant: "blocks"
updatedAt: "2026-12-27"
hidden: true
problem: "Responsive falling-block puzzle rendered directly on the 320×240 display with keyboard and touch controls."
role: "Game loop, collision matrix, 5-offset wall kicks, ghost preview, level speed curve, and synthesized click audio."
design: "10×18 grid with ghost preview, progressive gravity, next-piece box, and zero external assets."
results:
  - label: "Grid geometry"
    value: "10 × 18 cells"
  - label: "External assets"
    value: "0 bytes (procedural)"
  - label: "Controls"
    value: "←/→ Move · ↑/X Rotate · Space Drop"
wouldChange: "Use a 7-bag piece randomizer and deterministic seed replays stored in localStorage."
---

**←/→** move · **↑ / X** rotate · **↓** soft drop · **Space / Z** hard drop · **Enter** pause/restart.
