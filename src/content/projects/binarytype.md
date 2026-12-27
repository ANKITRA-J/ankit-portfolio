---
order: 9
slot: "CART 09"
title: "BinaryType — Binary Conversion Trainer"
shortTitle: "BinaryType"
codename: "BIN-TYPE"
area: "CPU"
type: "web"
oneLineResult: "MonkeyType-style 8-bit decimal ↔ binary conversion drill"
tags: ["TypeScript", "React", "Express", "Drizzle", "Binary"]
shellColor: "#2d3a4b"
labelAccent: "#e6b84c"
labelInk: "#1f1e1c"
artVariant: "blocks"
repoUrl: "https://github.com/ANKITRA-J/BinaryType"
liveUrl: "https://binarytype.vercel.app"
updatedAt: "2025-06-24"
problem: "Build a fast, distraction-free drill tool for practicing mental conversion between decimal and binary representations — modeled after MonkeyType's minimal keyboard-first workflow."
role: "Implemented the conversion modes, input validators, accuracy tracking hook, reference chart UI, and Express + Drizzle TypeScript project scaffold."
design: "Generates random 8-bit values (1–255) across two modes (dec-to-bin and bin-to-dec) with regex-enforced keystroke validation, Enter-to-submit flow, instant color-coded feedback, and a quick conversion reference chart. Frontend uses React, Vite, Tailwind, Radix/shadcn UI, Wouter, and TanStack Query; server scaffold configures Express, Drizzle ORM, and @neondatabase/serverless."
results:
  - label: "Number range"
    value: "8-bit unsigned (1–255)"
  - label: "Practice modes"
    value: "Dec → Bin & Bin → Dec"
  - label: "Codebase footprint"
    value: "79 files · TypeScript (180 KB)"
  - label: "License"
    value: "MIT"
wouldChange: "Add configurable bit widths (8 / 16-bit, hex, and two's complement), timed blitz rounds, and persistent streak history backed by Neon Postgres."
---

Keyboard-first binary drill inspired by MonkeyType, deployed at **binarytype.vercel.app**. Supports **decimal → binary** and **binary → decimal** modes with real-time input validation and live accuracy tracking.
