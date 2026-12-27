---
order: 5
slot: "CART 05"
title: "Shrike-Scope — USB ADC Oscilloscope"
shortTitle: "Shrike-Scope"
codename: "SCOPE-1"
area: "SYS"
type: "wasm"
demoId: "shrike-scope"
oneLineResult: "~500 S/s ESP32-S3 ADC stream with built-in 10 Hz self-test"
tags: ["ESP32-S3", "ADC", "Serial CSV", "Python", "DSP"]
shellColor: "#7f8c72"
labelAccent: "#1f1e1c"
labelInk: "#f6f4ef"
artVariant: "scope"
repoUrl: "https://github.com/ANKITRA-J/shrike-scope"
updatedAt: "2026-10-16"
problem: "Bring up and verify analog signals on the Shrike-Fi bench without hauling out a dedicated oscilloscope, using only a USB-C data cable and a loopback jumper."
role: "Wrote the ESP32-S3 ADC sampling & 10 Hz self-test firmware plus the Python real-time Matplotlib waveform and frequency analyzer."
design: "Samples GPIO1 every 2 ms (~500 S/s), emitting timestamp_us,voltage_mV CSV frames at 115200 baud. A built-in 10 Hz square-wave generator on GPIO4 allows zero-equipment loopback verification into GPIO1 (0–3.1 V safe range)."
results:
  - label: "Sampling interval"
    value: "2 ms (~500 samples/s)"
  - label: "Serial transport"
    value: "115200 baud CSV"
  - label: "Built-in test signal"
    value: "10 Hz square wave (GPIO4)"
  - label: "Plot window / refresh"
    value: "3 s window / ~40 ms frame"
wouldChange: "Switch from ASCII CSV to DMA-driven continuous ADC buffers with binary COBS frames to jump sampling rate orders of magnitude higher without blocking the USB loop."
---

The console screen runs an **interactive software mock of the GPIO4 → GPIO1 self-test loop** (toggle `SQUARE 10HZ`, `SINE`, `NOISE`, pause trigger, and adjust timebase) to demonstrate the 3-second sliding window style of Shrike-Scope.
