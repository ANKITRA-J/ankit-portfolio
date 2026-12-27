---
order: 12
slot: "CART 12"
title: "Spotlight — Auto-Framing Webcam Prototype"
shortTitle: "Spotlight"
codename: "SPOT-CV"
area: "AI"
type: "info"
oneLineResult: "Python OpenCV + PyQt5 face-tracking auto-crop webcam prototype"
tags: ["Python", "OpenCV", "PyQt5", "Computer Vision", "MIT"]
shellColor: "#5e4b75"
labelAccent: "#edeae3"
labelInk: "#1f1e1c"
artVariant: "scope"
repoUrl: "https://github.com/ANKITRA-J/spotlight"
updatedAt: "2024-11-13"
problem: "Experiment with an open-source desktop alternative to Apple's Center Stage that keeps a moving speaker centered inside a fixed 640×480 webcam frame."
role: "Wrote the OpenCV face-tracking crop module (`spotlight_core.py`), PyQt5 preview GUI (`gui.py`), and High-DPI launcher (`main.py`)."
design: "Captures mirrored 640×480 webcam frames via OpenCV and detects the largest face with Haar cascades (`scaleFactor=1.3`, `minNeighbors=4`). Smooths bounding-box jitter with linear interpolation (`smooth_factor=0.3`), crops a 1.8× window around the face center (expanding to 2.0× around the last known box if tracking drops), and previews frames via a PyQt5 QTimer loop with a debug bounding box."
results:
  - label: "Codebase footprint"
    value: "6 files · Python (8.8 KB)"
  - label: "Frame geometry"
    value: "640 × 480 mirrored webcam feed"
  - label: "Smoothing / crop"
    value: "Lerp 0.3 · 1.8× active / 2.0× hold"
  - label: "License"
    value: "MIT"
wouldChange: "Wire the detected frames into pyvirtualcam (already listed in requirements.txt) to expose a real virtual webcam device, swap Haar cascades for MediaPipe face detection, and hide the green debug box behind a toggle."
---

Compact experimental **Python + OpenCV + PyQt5** prototype inspired by Center Stage — tracks the largest face in real time, smooths crop motion via linear interpolation, and renders a live auto-framed preview window.
