---
order: 7
slot: "CART 07"
title: "Dancing Crab — Rust 3D Terminal Renderer"
shortTitle: "Dancing Crab"
codename: "CRAB-RS"
area: "GPU"
type: "wasm"
demoId: "dancing-crab"
mediaUrl: "/media/crab-demo.webp"
posterUrl: "/media/crab-demo.webp"
mediaCaption: "Recorded terminal capture: ASCII vs smooth 2×4 Unicode Braille crab renderer"
oneLineResult: "3D shaded ASCII & 2×4 Braille dot renderer in pure Rust"
tags: ["Rust", "3D Math", "ASCII", "Unicode Braille", "CLI"]
shellColor: "#c85b3a"
labelAccent: "#f6f4ef"
labelInk: "#1f1e1c"
artVariant: "crab"
repoUrl: "https://github.com/ANKITRA-J/dancing-crab"
updatedAt: "2026-11-08"
problem: "Render an articulated 3D crab — scuttling, opening pincers, stepping legs, moving eyes — smoothly in a plain monospaced terminal with zero GPU or graphics libraries."
role: "Sole author of the Rust procedural geometry, depth-buffered shading loop, resize handling, and Unicode Braille 2×4 sub-pixel packing."
design: "Inspired by the spinning ASCII donut: computes shaded surface normals in real time, then projects into either classic ASCII characters or Unicode Braille (8 sub-pixels per character cell). Supports --snapshot, --no-color, and live mode switching (M)."
results:
  - label: "Min terminal canvas"
    value: "21 × 10 cells (resizable)"
  - label: "Sub-pixel density (Smooth)"
    value: "2×4 dots per cell (Braille)"
  - label: "Language footprint"
    value: "46.8 KB pure Rust"
  - label: "Display modes"
    value: "ASCII / Smooth Braille"
wouldChange: "Compile the original Rust crate to wasm32-unknown-unknown with a thin canvas bridge so the exact Rust binary runs inside this console instead of the JS port."
---

Insert this cartridge to run a **live port of the ASCII / Braille crab renderer** right inside the color TFT display! Press **M** (or button **B**) to toggle ASCII ↔ Braille, and **Space / A** to pause or resume.
