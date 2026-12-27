---
order: 6
slot: "CART 06"
title: "Shrike-Print — ESP32 Wi-Fi Print Bridge"
shortTitle: "Shrike-Print"
codename: "SPRINT-2"
area: "SYS"
type: "info"
demoId: "shrike-print"
mediaUrl: "/media/shrike-print.webp"
posterUrl: "/media/shrike-print.webp"
mediaCaption: "Wired hardware test bench: Shrike-Fi + powered USB hub + Canon PIXMA G2770"
oneLineResult: "Double-buffered 2×16 KB USB-Host bridge tested on Canon G2770"
tags: ["ESP32-S3", "USB Host", "Kotlin", "zlib", "Android OTG"]
shellColor: "#d9c9a3"
labelAccent: "#d7262b"
labelInk: "#1f1e1c"
artVariant: "bridge"
repoUrl: "https://github.com/ANKITRA-J/shrike-print"
updatedAt: "2026-12-04"
problem: "Make a USB-only Canon PIXMA G2770 printer usable wirelessly from phones and remote clients without dedicating a PC or Raspberry Pi as a CUPS server."
role: "Built the ESP32-S3 USB-Host firmware (LAN :9102 + Cloud wss:// zlib streaming), native Android Kotlin app (USB-C OTG + Wi-Fi), and optional Docker/CUPS web portal."
design: "Uses largest-first allocation with double-buffered 2×16 KB USB OUT transfers, 8 KB non-blocking zlib inflate chunks, Bulk IN throttling, and job-leak cleanup to sustain multi-page raster prints within ESP32-S3 RAM limits."
results:
  - label: "Verified hardware"
    value: "Canon PIXMA G2770 (04a9:18f5)"
  - label: "USB OUT buffering"
    value: "Double-buffered 2×16 KB"
  - label: "Streaming chunk"
    value: "8 KB non-blocking zlib"
  - label: "Supported modes"
    value: "OTG, LAN :9102, Cloud wss://"
wouldChange: "Add automatic printer capability caching and mDNS discovery so setup never requires entering a local IP on fresh phones."
---

Insert this cartridge to view the **data-path block diagram** inside the console screen (Android / Web Client → `wss://` zlib or LAN `:9102` → ESP32-S3 `2×16 KB` double buffer → USB Bulk OUT → Canon G2770).
