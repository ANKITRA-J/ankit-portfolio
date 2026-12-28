export interface TimelineItem {
  period: string;
  role: string;
  org: string;
  location: string;
  summary: string;
  placeholder?: boolean;
}

export interface RoadmapSlot {
  slot: string;
  codename: string;
  title: string;
  area: 'FPGA' | 'CPU' | 'GPU' | 'AI';
  note: string;
}

export interface ResearchPaper {
  title: string;
  venue: string;
  date: string;
  summary: string;
  metrics: string[];
  url: string;
  tags: string[];
}

export interface CompetitionEntry {
  id: string;
  kind: 'kaggle' | 'hackathon';
  title: string;
  event: string;
  date: string;
  status: string;
  summary: string;
  url?: string;
  placeholder?: boolean;
}

export const SITE = {
  name: 'Ankit Raj',
  handle: 'ANKITRA-J',
  siteUrl: 'https://ankitraj.is-a.dev',
  roleLine: 'Low-level systems, FPGA, embedded & quantized AI hardware.',
  location: 'Gurgaon, India',
  githubUrl: 'https://github.com/ANKITRA-J',
  kaggleHandle: 'AnkitRaj4004',
  kaggleUrl: 'https://www.kaggle.com/AnkitRaj4004',
  mediumUrl: 'https://medium.com/@ankitoffical24',
  linkedinUrl: 'https://www.linkedin.com/in/ankit-r-432400241/',
  email: 'ankitoffical24@gmail.com',
  emailIsPlaceholder: false,
  resumeUrl: '', // Placeholder: drop PDF in public/resume.pdf and set '/resume.pdf'
  heroStatement:
    'Hardware-software systems on tight silicon budgets — quantized neural circuits in microcontroller SRAM, FPGA particle pipelines in Verilog, tile-scheduled SPI bridges, and low-latency C++/Rust.',
  aboutParagraphs: [
    'I build low-level software and FPGA designs governed by memory maps, clock cycles, and bus bandwidth. Most recent hardware targets the Vicharak Shrike-Fi (ESP32-S3 + Renesas ForgeFPGA), shrinking laptop- and GPU-class workloads into a few hundred kilobytes of SRAM.',
    'No black-box wrappers: integer math, fixed-point state machines, and inspectable wire protocols verified for bit-exact parity across Python, C++, Verilog, and silicon. When an SPI design takes 404 ms, I trace the tile transfers down to 45 ms.',
  ],
  nowBuilding: {
    project: 'Omega — Jane Street Tiny Tapeout ASIC',
    repoUrl: 'https://github.com/ANKITRA-J',
    lastUpdated: '2026-12-27',
    status: 'RTL design & verification (repo pending)',
    summary:
      'Omega for the Jane Street Tiny Tapeout challenge: RTL design, simulation, and silicon-area verification, alongside ShrikeFly SNN work on ESP32-S3.',
    logs: [
      {
        date: '2026-12-27',
        entry: 'Omega RTL architecture review for Jane Street Tiny Tapeout.',
      },
      {
        date: '2026-12-16',
        entry: 'ShrikeFly: audited Q8V16 quantization sweep, 208.35 KiB SRAM footprint, and USB capture.',
      },
    ],
  },
  researchPapers: [
    {
      title: 'Scheduling quantum gates on a 2 KiB FPGA state buffer',
      venue: 'SQC-1 Technical Report (GitHub)',
      date: '2026-12-21',
      summary:
        'Measured GHZ-10 and cross10 benchmarks across aligned 2.5 MHz SPI tile transfers on ESP32-S3FN8 + ForgeFPGA SLG47910. All 1,024 Q2.14 complex amplitudes matched the software reference byte for byte.',
      metrics: ['404.27 → 45.34 ms (8.92×)', '76 → 12 KiB SPI payload', '66,560 cycles unchanged'],
      url: 'https://github.com/ANKITRA-J/quantum-shrike/blob/main/docs/TECHNICAL_REPORT.md',
      tags: ['FPGA', 'SPI Batching', 'Q2.14'],
    },
    {
      title: 'ShrikeFly — Quantized Connectome Model Card & Hardware Results',
      venue: 'ShrikeFly Docs & CITATION.cff (FlyWire v783)',
      date: '2026-12-16',
      summary:
        'Documents post-training salience-preserving pruning, Q8V16 fixed-point calibration, SRAM budgets across UART vs Dual-USB CDC builds, and cites Dorkenwald et al. & Schlegel et al. (Nature 2024).',
      metrics: ['528.5 → 208.35 KiB (2.54×)', '4.32° MAE heading error', '57/57 bit-exact parity'],
      url: 'https://github.com/ANKITRA-J/shrikefly/blob/main/docs/hardware_results.md',
      tags: ['SNN', 'INT8', 'ESP32-S3', 'Quantization'],
    },
    {
      title: 'Post-Quantum Cryptography Guide (ML-KEM, NTT & SLH-DSA)',
      venue: 'SQC-1 Documentation',
      date: '2026-12-21',
      summary:
        'Mosca’s theorem, ML-KEM, Number Theoretic Transform (NTT), ESP32-S3 hardware SHA-256 SLH-DSA-SHA2-128f, and hybrid key exchange.',
      metrics: ['ML-KEM + SLH-DSA', 'ESP32-S3 HW SHA-256'],
      url: 'https://github.com/ANKITRA-J/quantum-shrike/blob/main/docs/PQC_GUIDE.md',
      tags: ['PQC', 'ML-KEM', 'SLH-DSA', 'NTT'],
    },
  ] satisfies ResearchPaper[],
  competitions: [
    {
      id: 'kaggle-profile',
      kind: 'kaggle',
      title: 'Kaggle Competitions & Notebooks',
      event: 'kaggle.com/AnkitRaj4004',
      date: 'Active',
      status: 'PUBLIC PROFILE',
      summary:
        'Notebooks, submissions, and competition write-ups on Kaggle.',
      url: 'https://www.kaggle.com/AnkitRaj4004',
      placeholder: false,
    },
    {
      id: 'dtu-seva-mask-grid',
      kind: 'hackathon',
      title: 'MASK-Grid — Microgrid Control Software',
      event: 'DTU Seva Hackathon',
      date: 'Dec 2026',
      status: 'IN PROGRESS',
      summary:
        'Microgrid control software designed to detect network outages, auto-manage loads, and auto-correct faults when the grid drops.',
      placeholder: false,
    },
  ] satisfies CompetitionEntry[],
  roadmapSlots: [
    {
      slot: 'NEXT 01',
      codename: 'RV32-PIPE',
      title: 'Pipelined RISC-V Core (Verilator → WASM)',
      area: 'CPU',
      note: 'Minimal pipelined RISC-V core with live pipeline waveforms.',
    },
    {
      slot: 'NEXT 02',
      codename: 'FPGA-RAST',
      title: 'Programmable Tile Rasterizer on ForgeFPGA',
      area: 'GPU',
      note: 'Programmable tile rasterizer built on PyroCore’s dual 64×64×3-bit framebuffer.',
    },
    {
      slot: 'NEXT 03',
      codename: 'LOB-ZERO',
      title: 'Deterministic Order-Book Matching Benchmark',
      area: 'CPU',
      note: 'C++/Rust cache-line-aligned order-book matching benchmark with p50/p99/p99.9 histograms.',
    },
  ] satisfies RoadmapSlot[],
  timeline: [
    {
      period: '2026 — Present',
      role: 'Independent Hardware & Systems Builder',
      org: 'Personal R&D · Gurgaon',
      location: 'Gurgaon, India',
      summary:
        'Shipped ShrikeFly, Quantum Shrike (SQC-1), PyroCore, ShrikeEnigma, Shrike-Scope, Shrike-Print, and DocScan. Developing Omega for Jane Street Tiny Tapeout.',
      placeholder: false,
    },
  ] satisfies TimelineItem[],
  nav: [
    { id: 'hero', label: 'Hardware', stage: 'FETCH' },
    { id: 'projects', label: 'Cartridges', stage: 'DECODE' },
    { id: 'systems', label: 'Systems', stage: 'EXEC' },
    { id: 'writing', label: 'Writing', stage: 'EXEC' },
    { id: 'github', label: 'GitHub', stage: 'MEM' },
    { id: 'proof', label: 'Kaggle & Hacks', stage: 'MEM' },
    { id: 'timeline', label: 'About', stage: 'WB' },
    { id: 'contact', label: 'Contact', stage: 'WB' },
  ],
} as const;
