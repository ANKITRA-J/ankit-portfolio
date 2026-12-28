---
order: 99
slot: "BONUS 02"
title: "RAY-80 — 3D Grid Raycaster"
shortTitle: "RAY-80"
codename: "RAY-80"
area: "CPU"
type: "sim"
demoId: "freedoom"
oneLineResult: "80-ray 320×240 corridor raycaster with live minimap"
tags: ["Game", "Raycaster", "Canvas", "Zero-Deps"]
shellColor: "#752626"
labelAccent: "#edeae3"
labelInk: "#1f1e1c"
artVariant: "doom"
updatedAt: "2026-12-28"
hidden: true
problem: "Render a first-person corridor scene directly on the 320×240 canvas using distance-shaded raycasting and zero external textures or binaries."
role: "Grid raycaster, fisheye correction, wall collision, top-down minimap, and keyboard/D-pad controls."
design: "Casts 80 columns across a 10×8 tile map with cosine fisheye correction, depth-based shading, collision padding, and a live 2D minimap."
results:
  - label: "Renderer"
    value: "80-ray 2D grid raycaster"
  - label: "External assets"
    value: "0 bytes (procedural)"
  - label: "Controls"
    value: "W/S Move · A/D Turn · Arrows"
wouldChange: "Upgrade from fixed-step marching to Amanatides–Woo DDA traversal with textured walls."
---

80-ray corridor raycaster at 320×240. **W / ↑** forward · **S / ↓** back · **A / D / ← / →** turn.
