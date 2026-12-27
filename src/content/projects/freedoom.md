---
order: 99
slot: "SECRET 02"
title: "DOOM (Freedoom Slot)"
shortTitle: "Freedoom"
codename: "FDM-WASM"
area: "CPU"
type: "wasm"
demoId: "freedoom"
oneLineResult: "Lazy-loaded WASM port hook for Freedoom (BSD-licensed assets)"
tags: ["Hidden", "WASM", "Freedoom", "BSD License"]
shellColor: "#752626"
labelAccent: "#edeae3"
labelInk: "#1f1e1c"
artVariant: "doom"
updatedAt: "2026-12-27"
hidden: true
problem: "Provide a lightweight, license-compliant classic FPS showcase using Freedoom (BSD-licensed assets) — loaded strictly on demand so the main portfolio stays fast."
role: "Lazy-load slot architecture, license compliance notice, and built-in original raycaster demo inside the console screen."
design: "No multi-MB binaries are preloaded on initial page load. When Freedoom assets are available under /wasm/freedoom/, the slot mounts them on demand; otherwise it launches a built-in original corridor raycaster demo immediately with full keyboard and on-screen controls."
results:
  - label: "Asset policy"
    value: "Freedoom BSD (0 MB preloaded)"
  - label: "Boot fallback"
    value: "Built-in corridor raycaster"
  - label: "Controls"
    value: "WASD / Arrows + A/B"
wouldChange: "Host the compiled PrBoom/Chocolate Doom WASM module and Freedoom WAD on a dedicated static route with COOP/COEP headers isolated from third-party embeds."
---

License note: **Freedoom** assets are released under a modified BSD license (freedoom.github.io); **DOOM** engine source ports are GPL-2.0. To keep initial page loads lean, zero multi-megabyte WAD binaries are bundled — inserting this cartridge runs an original lightweight corridor raycaster inside the color display.
