---
order: 4
slot: "CART 04"
title: "ShrikeEnigma — FPGA Cipher Engine"
shortTitle: "ShrikeEnigma"
codename: "ENIG-03"
area: "FPGA"
type: "wasm"
demoId: "shrikenigma"
oneLineResult: "Symmetric hardware Enigma bitstream on SLG47910 + tactile GUI"
tags: ["Verilog", "FPGA", "ESP32-S3", "Python", "Crypto"]
shellColor: "#46494f"
labelAccent: "#d97757"
labelInk: "#f6f4ef"
artVariant: "rotors"
repoUrl: "https://github.com/ANKITRA-J/shrikenigma"
updatedAt: "2026-10-29"
featuredChip: "CPU"
problem: "Implement a faithful Enigma rotor-stepping cipher engine as a flashable FPGA bitstream on the 8 MB Shrike-Fi, pairing deterministic hardware substitution with a tactile desktop interface."
role: "Built the Verilog cipher core, ESP32-S3 SPI/USB bridge and LittleFS bitstream loader, flashing CLI script, and vintage hardware-style Python GUI."
design: "Stores the prebuilt FPGA bitstream inside the ESP32-S3 filesystem so the board self-configures without requiring a separate Go Configure toolchain at runtime. Default rotor settings map HELLOWORLD symmetrically to ILBDAAMTAZ and back."
results:
  - label: "Known-answer test"
    value: "HELLOWORLD ↔ ILBDAAMTAZ"
  - label: "Repo HDL weight"
    value: "94.3 KB Verilog + 43.6 KB C++"
  - label: "Bitstream deployment"
    value: "Self-flashed via ESP32-S3 FS"
  - label: "Target silicon"
    value: "SLG47910 + 8 MB ESP32-S3"
wouldChange: "Add a Verilator-to-WASM build step directly in CI so the exact Verilog rotor core drives the browser cartridge alongside live stepping-carry waveforms."
---

Insert this cartridge to test a **live 3-rotor Enigma I simulator** inside the color TFT display (Rotors I–II–III, Reflector B, default key `AAA`). Type letters or use the buttons to verify `HELLOWORLD` → `ILBDAAMTAZ`.
