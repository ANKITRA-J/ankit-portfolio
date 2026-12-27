---
order: 98
slot: "SECRET 01"
title: "STACK-16 — Falling-Block Puzzle"
shortTitle: "STACK-16"
codename: "STK-16"
area: "SYS"
type: "wasm"
demoId: "stack16"
oneLineResult: "Original LCD falling-block puzzle — keyboard & touch controls"
tags: ["Hidden", "Game", "Canvas", "Zero-Deps"]
shellColor: "#2f3530"
labelAccent: "#d7262b"
labelInk: "#f6f4ef"
artVariant: "blocks"
updatedAt: "2026-12-27"
hidden: true
problem: "Ship a crisp, responsive original falling-block puzzle game inside the console's color TFT screen that loads only when unlocked and works cleanly on desktop keyboards and mobile touch buttons."
role: "Original game loop, collision matrix, wall-kick rules, ghost piece, level speed curve, and Web Audio click synthesis."
design: "10×18 matrix rendered in the color TFT screen palette with zero external assets. Lazy-loaded on demand when the hidden cartridge is unlocked via Konami code or tapping the console power LED 7 times."
results:
  - label: "Grid geometry"
    value: "10 × 18 cells"
  - label: "External assets"
    value: "0 bytes (procedural)"
  - label: "Controls"
    value: "Arrows/WASD + A/B + Touch"
wouldChange: "Add deterministic seed replay recording stored in localStorage so players can share high-score replays as tiny text strings."
---

Unlocked secret cartridge! Use **←/→** (or D-pad) to move, **↑ / A** to rotate, **↓** for soft drop, **Space / B** for hard drop, and **Enter** to pause/restart.
