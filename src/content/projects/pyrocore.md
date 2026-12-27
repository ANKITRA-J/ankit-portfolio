---
order: 3
slot: "CART 03"
title: "PyroCore — FPGA Mini-GPU & Firework Accelerator"
shortTitle: "PyroCore GPU"
codename: "PYRO-64"
area: "GPU"
type: "wasm"
demoId: "pyrocore"
mediaUrl: "/media/pyrocore-demo.webp"
posterUrl: "/media/pyrocore-poster.webp"
mediaCaption: "Recorded board output: PyroCore mini-GPU running live on Shrike-Fi ForgeFPGA SLG47910"
oneLineResult: "Fixed-function FPGA mini-GPU: dual 64×64×3-bit FBs at ~29.4 FPS"
tags: ["FPGA GPU", "Verilog", "SLG47910", "Framebuffer", "Fixed-Point", "CRC-8"]
shellColor: "#d7262b"
labelAccent: "#f6f4ef"
labelInk: "#1f1e1c"
artVariant: "fireworks"
repoUrl: "https://github.com/ANKITRA-J/pyrocore"
updatedAt: "2026-11-08"
featuredChip: "GPU"
problem: "Build a self-contained, fixed-function FPGA mini-GPU — handling particle kinematics, rasterization, and double-buffered scanout — inside the tight LUT and BRAM budget of a Renesas ForgeFPGA SLG47910V Rev BB, streaming frames reliably to a desktop host via ESP32-S3."
role: "Wrote the Verilog fixed-point particle engine, dual-buffered 64×64×3-bit display memory, CRC-8 frame integrity checker, ESP32-S3 transport firmware, and Python control host."
design: "Renders up to eight particles per burst with fixed-point velocity, gravity, lifetime, trails, and color-retaining glitter across Radial, Ring, Willow, and dual-color Pistil patterns (six material presets). Two 1,536-byte framebuffers ping-pong inside dedicated FPGA memory while frames carry CRC-8 checks."
results:
  - label: "Measured frame rate"
    value: "~29.4 FPS at 30 FPS setting"
  - label: "Framebuffer geometry"
    value: "Dual 64×64 × 3-bit (1,536 B each)"
  - label: "Color palette"
    value: "8 colors (incl. black)"
  - label: "Link integrity"
    value: "CRC-8 per FPGA frame"
  - label: "Selectable rate presets"
    value: "30 / 18 / 7 / 5 FPS"
wouldChange: "Generalize the fixed firework drawing unit into a minimal command-driven line/span rasterizer so the same dual framebuffer core can draw arbitrary primitives from the ESP32 host."
---

The console runs a **faithful 64×64×3-bit dual-buffered pixel simulation** of PyroCore's patterns (Radial, Ring, Willow, Pistil) alongside a **live simulated signal waveform strip** (`CLK`, `HSYNC`, `FB_SWAP`, `CRC8_OK`). Press **A / Space** to launch a burst, **B** to cycle pattern, or **Clear** to reset the framebuffer.
