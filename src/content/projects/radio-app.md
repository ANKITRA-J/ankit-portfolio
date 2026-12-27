---
order: 11
slot: "CART 11"
title: "Akashvani Live — Minimal HLS Radio App"
shortTitle: "Radio App"
codename: "AIR-HLS"
area: "SYS"
type: "info"
oneLineResult: "Two-button Android Media3 ExoPlayer HLS radio client with auto-retry"
tags: ["Kotlin", "Android", "Media3", "ExoPlayer", "HLS"]
shellColor: "#6e7c5a"
labelAccent: "#f6f4ef"
labelInk: "#1f1e1c"
artVariant: "scope"
repoUrl: "https://github.com/ANKITRA-J/radio-app"
updatedAt: "2026-11-09"
problem: "Deliver a zero-ad, high-contrast Android radio player for Akashvani Patna that stays usable on low-end phones and recovers cleanly from flaky cellular streams."
role: "Authored the single-screen Kotlin Activity, Media3 ExoPlayer HLS integration, audio-focus and wake-lock lifecycle handling, retry logic, and Lottie antenna indicator."
design: "Built around two large PLAY/STOP controls (Android API 24–34) backed by Media3 ExoPlayer 1.2.0 (`media3-exoplayer-hls`). Configures `AudioFocusRequest`, `WAKE_LOCK`, `FOREGROUND_SERVICE_MEDIA_PLAYBACK`, screen-on behavior during playback, automatic retry up to 5 attempts on failure, and dynamic stream-URL lookup with fallbacks."
results:
  - label: "Media stack"
    value: "AndroidX Media3 ExoPlayer 1.2.0 (HLS)"
  - label: "Android SDK target"
    value: "minSdk 24 · targetSdk 34"
  - label: "Fault recovery"
    value: "Auto-reconnect up to 5 attempts"
  - label: "Codebase footprint"
    value: "Kotlin (27.4 KB) · 2-button UI"
wouldChange: "Move playback into a full MediaSessionService so notification controls persist across background process kills, externalize the release signing keystore out of Git, and validate the live HLS endpoint via CI."
---

Minimal, ad-free **Android HLS radio player** built with **Media3 ExoPlayer 1.2.0** for accessibility and low-end hardware — single-screen PLAY/STOP UI with audio focus, wake lock, and automatic reconnect retries.
