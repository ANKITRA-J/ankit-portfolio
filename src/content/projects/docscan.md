---
order: 10
slot: "CART 10"
title: "DocScan — Kotlin Multi-Page PDF Scanner"
shortTitle: "DocScan"
codename: "DSCAN-PDF"
area: "SYS"
type: "info"
oneLineResult: "Jetpack Compose Android scanner with perspective crop & AES-128 PDF export"
tags: ["Kotlin", "Jetpack Compose", "CameraX", "iText 7", "AES-128"]
shellColor: "#5b6f82"
labelAccent: "#edeae3"
labelInk: "#1f1e1c"
artVariant: "scope"
repoUrl: "https://github.com/ANKITRA-J/docscan"
updatedAt: "2026-11-24"
problem: "Scan multi-page paper documents on Android into clean, compact PDFs — with corner perspective correction, visual enhancement filters, and optional AES-128 password protection — without cloud upload or ad bloat."
role: "Built the Jetpack Compose Material 3 app screens, ViewModel state, CameraX capture pipeline, perspective-transform image processor, multi-page iText 7 PDF generator, and unit tests."
design: "Targets Android API 24–34 (JVM 17) using CameraX 1.3.1, EXIF orientation handling, Coil 2.5.0, and iText 7 (8.0.2) with Bouncy Castle (bcprov-jdk18on). ImageProcessor applies bounded 4-corner perspective transforms with non-convex quad fallback and five filter modes (Original, Grayscale, Color, Black & White, Magic). PdfGenerator streams pages from disk to avoid OOM and supports A4/Letter/Fit-Image layouts plus AES-128 encryption/unlocking."
results:
  - label: "Android SDK target"
    value: "minSdk 24 · targetSdk 34"
  - label: "Page pipeline"
    value: "Multi-page capture & gallery batch import"
  - label: "PDF security"
    value: "AES-128 encrypt/unlock (PdfSecurityTest)"
  - label: "Checked-in releases"
    value: "APK v1.0.0 & v1.1.0"
wouldChange: "Move signing credentials strictly to CI environment variables with no fallback literal, refresh the repository documentation for CameraX/iText, and add automatic edge detection."
---

Native Android document scanner written in **Kotlin + Jetpack Compose** with multi-page capture, 4-corner perspective crop, five enhancement filters, disk-streamed PDF generation, and **AES-128 encryption** tested via JUnit.
