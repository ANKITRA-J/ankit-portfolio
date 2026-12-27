export type PadButton = 'up' | 'down' | 'left' | 'right' | 'a' | 'b' | 'start' | 'select';

export interface DemoHandle {
  onPad(btn: PadButton): void;
  onKey?(key: string): void;
  destroy(): void;
}

/* Vibrant backlit color TFT palette */
const BG = '#0d141d';
const PANEL = '#15202e';
const INK = '#f4f7fb';
const DIM = '#7e93aa';
const ORANGE = '#ff6b2b';
const RED = '#ff453a';
const GREEN = '#38e58d';
const CYAN = '#38bdf8';
const AMBER = '#fbbf24';

function makeCanvas(mount: HTMLElement, w = 320, h = 240): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  mount.innerHTML = '';
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  canvas.style.cssText = 'width:100%;height:100%;display:block;image-rendering:pixelated;';
  mount.appendChild(canvas);
  const ctx = canvas.getContext('2d')!;
  return { canvas, ctx };
}

/* 1. PyroCore — Full-color 64x64x3-bit FPGA Firework Simulator + Logic Waveform */
export function mountPyroCore(mount: HTMLElement): DemoHandle {
  const { ctx } = makeCanvas(mount, 320, 240);
  const FB_SIZE = 64;
  const PALETTE = ['#0a0f16', '#ffffff', '#fbbf24', '#ff6b2b', '#ff453a', '#38bdf8', '#38e58d', '#f472b6'];
  const patterns = ['RADIAL', 'RING', 'WILLOW', 'PISTIL'] as const;
  let patIdx = 0;
  let fbA = new Uint8Array(FB_SIZE * FB_SIZE);
  let fbB = new Uint8Array(FB_SIZE * FB_SIZE);
  let front = 0;
  let tick = 0;
  let crcByte = 0xa7;

  interface Particle {
    x: number; y: number; vx: number; vy: number; life: number; maxLife: number; color: number;
  }
  let particles: Particle[] = [];

  function spawnBurst(cx = 18 + Math.floor(Math.random() * 28), cy = 16 + Math.floor(Math.random() * 18)) {
    const mode = patterns[patIdx];
    const baseCol = 2 + (tick % 6);
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const spd = mode === 'RING' ? 0.94 : mode === 'WILLOW' ? 0.5 + (i % 2) * 0.28 : 0.65 + Math.random() * 0.55;
      particles.push({
        x: cx, y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (mode === 'WILLOW' ? 0.3 : 0.14),
        life: 0,
        maxLife: 24 + (i % 4) * 5,
        color: mode === 'PISTIL' ? (i % 2 === 0 ? 3 : 5) : baseCol,
      });
    }
    crcByte = (crcByte * 31 + cx * 7 + cy * 13 + patIdx) & 0xff;
  }

  spawnBurst(32, 24);
  let raf = 0;
  let last = 0;

  function step(now: number) {
    raf = requestAnimationFrame(step);
    if (now - last < 34) return;
    last = now;
    tick++;

    const back = front === 0 ? fbB : fbA;
    for (let i = 0; i < back.length; i++) {
      if (back[i] && tick % 3 === 0) back[i] = 0;
    }

    const alive: Particle[] = [];
    for (const p of particles) {
      p.life++;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += patterns[patIdx] === 'WILLOW' ? 0.055 : 0.032;
      const ix = Math.round(p.x);
      const iy = Math.round(p.y);
      if (ix >= 0 && ix < FB_SIZE && iy >= 0 && iy < FB_SIZE && p.life < p.maxLife) {
        back[iy * FB_SIZE + ix] = p.life < 4 ? 1 : p.color;
        alive.push(p);
      }
    }
    particles = alive;
    if (particles.length === 0 && tick % 14 === 0) spawnBurst();
    front = 1 - front;

    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, 320, 240);

    ctx.fillStyle = INK;
    ctx.font = 'bold 10px "Silkscreen", monospace';
    ctx.fillText(`PYROCORE  ${patterns[patIdx]}`, 10, 15);
    ctx.fillStyle = GREEN;
    ctx.font = '9px "IBM Plex Mono", monospace';
    ctx.fillText(`FB:${front === 0 ? 'A' : 'B'}  CRC8:0x${crcByte.toString(16).toUpperCase().padStart(2, '0')}  29.4 FPS`, 10, 28);

    const fbDraw = front === 0 ? fbA : fbB;
    const scale = 2.4;
    const ox = 10, oy = 35;
    ctx.fillStyle = '#253242';
    ctx.fillRect(ox - 1, oy - 1, FB_SIZE * scale + 2, FB_SIZE * scale + 2);
    ctx.fillStyle = PALETTE[0];
    ctx.fillRect(ox, oy, FB_SIZE * scale, FB_SIZE * scale);

    for (let y = 0; y < FB_SIZE; y++) {
      for (let x = 0; x < FB_SIZE; x++) {
        const v = fbDraw[y * FB_SIZE + x];
        if (!v) continue;
        ctx.fillStyle = PALETTE[v] || ORANGE;
        ctx.fillRect(ox + x * scale, oy + y * scale, scale, scale);
      }
    }

    ctx.fillStyle = ORANGE;
    ctx.font = 'bold 9px "IBM Plex Mono", monospace';
    ctx.fillText('COLOR SIM FB', 176, 48);
    ctx.fillStyle = DIM;
    ctx.font = '9px "IBM Plex Mono", monospace';
    ctx.fillText('SLG47910 3-BIT', 176, 62);
    ctx.fillText('2x1536 B RAM', 176, 76);
    ctx.fillStyle = AMBER;
    ctx.fillText(`PTS: ${particles.length}/8`, 176, 94);
    ctx.fillStyle = CYAN;
    ctx.fillText('A: LAUNCH', 176, 122);
    ctx.fillText('B: PATTERN', 176, 136);
    ctx.fillText('SEL: CLEAR', 176, 150);

    const wy = 198;
    const sigs = [
      { n: 'CLK', c: CYAN },
      { n: 'HSYNC', c: AMBER },
      { n: 'SWAP', c: ORANGE },
      { n: 'CRC', c: GREEN },
    ];
    sigs.forEach((s, row) => {
      const yBase = wy + 8 + row * 9;
      ctx.fillStyle = DIM;
      ctx.font = '8px "IBM Plex Mono", monospace';
      ctx.fillText(s.n, 10, yBase);
      ctx.strokeStyle = s.c;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < 42; i++) {
        const px = 50 + i * 6;
        let hi = 0;
        if (row === 0) hi = (i + tick) % 2;
        else if (row === 1) hi = (i + tick) % 8 === 0 ? 1 : 0;
        else if (row === 2) hi = ((i + tick) % 20) < 10 ? 1 : 0;
        else hi = particles.length > 0 && i % 5 === 0 ? 1 : 0;
        const py = yBase - hi * 5;
        if (i === 0) ctx.moveTo(px, py);
        else { ctx.lineTo(px, py); ctx.lineTo(px + 6, py); }
      }
      ctx.stroke();
    });
  }
  raf = requestAnimationFrame(step);

  return {
    onPad(btn) {
      if (btn === 'a' || btn === 'start') spawnBurst();
      else if (btn === 'b') { patIdx = (patIdx + 1) % patterns.length; spawnBurst(32, 26); }
      else if (btn === 'select') { fbA.fill(0); fbB.fill(0); particles = []; }
    },
    destroy() { cancelAnimationFrame(raf); },
  };
}

/* 2. ShrikeFly — Full-Color EPG Compass + Looming Escape Reflex */
export function mountShrikeFly(mount: HTMLElement): DemoHandle {
  const { ctx } = makeCanvas(mount, 320, 240);
  let heading = 0.6, targetHeading = 0.6, loom = 0, escapeFlash = 0, spikes = 0, tick = 0, raf = 0;

  function step() {
    raf = requestAnimationFrame(step);
    tick++;
    heading += (targetHeading - heading) * 0.08;
    if (loom > 0) {
      loom = Math.min(1.05, loom + 0.025);
      if (loom > 0.72) { escapeFlash = 24; loom = 0; targetHeading += Math.PI * 0.65; spikes += 14; }
    }
    if (escapeFlash > 0) escapeFlash--;
    if (tick % 8 === 0) spikes = 3 + Math.floor(Math.random() * 5);

    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, 320, 240);

    ctx.fillStyle = ORANGE;
    ctx.font = 'bold 10px "Silkscreen", monospace';
    ctx.fillText('SHRIKEFLY  Q8V16 SIM', 10, 15);
    ctx.fillStyle = DIM;
    ctx.font = '9px "IBM Plex Mono", monospace';
    ctx.fillText('4,800N / 46,438S  ·  208.35 / 280.64 KiB', 10, 29);

    const cx = 86, cy = 112, r = 54;
    ctx.strokeStyle = '#263547';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
      const diff = Math.abs(Math.atan2(Math.sin(a - heading), Math.cos(a - heading)));
      const active = diff < 0.48;
      ctx.fillStyle = active ? (escapeFlash > 0 ? RED : CYAN) : '#253344';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, active ? 7 : 4, 0, Math.PI * 2);
      ctx.fill();
    }

    if (loom > 0) {
      ctx.fillStyle = RED;
      ctx.beginPath();
      ctx.arc(cx, cy, 4 + loom * 34, 0, Math.PI * 2);
      ctx.fill();
    } else if (escapeFlash > 0) {
      ctx.fillStyle = AMBER;
      ctx.font = 'bold 14px "Silkscreen", monospace';
      ctx.fillText('GF!', cx - 16, cy + 5);
    } else {
      ctx.strokeStyle = ORANGE;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(heading) * 38, cy + Math.sin(heading) * 38);
      ctx.stroke();
    }

    ctx.fillStyle = INK;
    ctx.font = 'bold 9px "IBM Plex Mono", monospace';
    const deg = (((heading * 180) / Math.PI) % 360 + 360) % 360;
    ctx.fillText(`HDG: ${deg.toFixed(0)} deg`, 164, 58);
    ctx.fillStyle = GREEN;
    ctx.fillText('MAE: 4.32 deg', 164, 73);
    ctx.fillText('PARITY: 57/57', 164, 88);
    ctx.fillStyle = escapeFlash > 0 ? RED : AMBER;
    ctx.fillText(`GF: ${escapeFlash > 0 ? 'JUMP!' : 'ARMED'}`, 164, 108);
    ctx.fillStyle = DIM;
    ctx.fillText('L/R: SUN ANGLE', 164, 134);
    ctx.fillText('A: LOOM TEST', 164, 148);

    ctx.fillStyle = DIM;
    ctx.font = '8px "IBM Plex Mono", monospace';
    ctx.fillText('ESP32-S3 BOOT DRAM (280.6 KiB)', 10, 186);
    ctx.strokeStyle = '#33465c';
    ctx.strokeRect(10, 192, 300, 12);
    ctx.fillStyle = ORANGE;
    ctx.fillRect(12, 194, Math.round((208.35 / 280.64) * 296), 8);

    ctx.fillStyle = DIM;
    ctx.fillText('SPIKE RASTER (SIM):', 10, 218);
    for (let i = 0; i < 40; i++) {
      if ((i * 17 + tick + spikes) % (escapeFlash > 0 ? 3 : 9) === 0) {
        ctx.fillStyle = escapeFlash > 0 ? RED : GREEN;
        ctx.fillRect(10 + i * 7.5, 223, 2.5, 9);
      }
    }
  }
  raf = requestAnimationFrame(step);

  return {
    onPad(btn) {
      if (btn === 'left') targetHeading -= 0.35;
      else if (btn === 'right') targetHeading += 0.35;
      else if (btn === 'a' || btn === 'start') loom = 0.08;
      else if (btn === 'b') targetHeading = 0.6;
    },
    destroy() { cancelAnimationFrame(raf); },
  };
}

/* 3. Quantum Shrike (SQC-1) — Color Benchmark Visualizer */
export function mountQuantumShrike(mount: HTMLElement): DemoHandle {
  const { ctx } = makeCanvas(mount, 320, 240);
  const data = {
    ghz10: {
      v1: { tiles: 19, ms: 404.27, wall: 797.63, kib: 76, cycles: '66,560' },
      v2: { tiles: 3, ms: 45.34, wall: 440.09, kib: 12, cycles: '66,560' },
    },
    cross10: {
      v1: { tiles: 9, ms: 195.79, wall: 586.62, kib: 36, cycles: '99,328' },
      v2: { tiles: 9, ms: 127.74, wall: 521.2, kib: 36, cycles: '99,328' },
    },
  };
  let workload: 'ghz10' | 'cross10' = 'ghz10';
  let build: 'v1' | 'v2' = 'v2';
  let tick = 0, raf = 0;

  function draw() {
    raf = requestAnimationFrame(draw);
    tick++;
    const w = data[workload];
    const cur = w[build];
    const maxMs = Math.max(w.v1.ms, w.v2.ms);

    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, 320, 240);

    ctx.fillStyle = CYAN;
    ctx.font = 'bold 10px "Silkscreen", monospace';
    ctx.fillText(`SQC-1  ${workload.toUpperCase()}`, 10, 16);
    ctx.fillStyle = DIM;
    ctx.font = '9px "IBM Plex Mono", monospace';
    ctx.fillText('1,024 Q2.14 · 20 MHz SLG47910 · 2.5 MHz SPI', 10, 30);

    (['v1', 'v2'] as const).forEach((b, idx) => {
      const rowY = 54 + idx * 46;
      const bw = Math.max(12, Math.round((w[b].ms / maxMs) * 200));
      ctx.fillStyle = b === build ? INK : DIM;
      ctx.font = 'bold 9px "IBM Plex Mono", monospace';
      ctx.fillText(`${b.toUpperCase()} (${w[b].tiles} tiles · ${w[b].kib} KiB)`, 10, rowY);
      ctx.fillStyle = PANEL;
      ctx.fillRect(10, rowY + 6, 204, 18);
      ctx.fillStyle = b === 'v2' ? GREEN : RED;
      ctx.fillRect(12, rowY + 8, bw, 14);
      ctx.fillStyle = INK;
      ctx.fillText(`${w[b].ms.toFixed(2)} ms`, 222, rowY + 19);
    });

    ctx.fillStyle = INK;
    ctx.font = '9px "IBM Plex Mono", monospace';
    ctx.fillText(`ACTIVE: ${build.toUpperCase()}  CYCLES: ${cur.cycles}  WALL: ${cur.wall} ms`, 10, 160);
    ctx.strokeStyle = '#33465c';
    ctx.strokeRect(10, 170, 300, 34);
    const activeTile = Math.floor(tick / 14) % cur.tiles;
    const cols = Math.min(cur.tiles, 19);
    const cw = 286 / cols;
    for (let i = 0; i < cols; i++) {
      ctx.fillStyle = i === activeTile ? ORANGE : i < activeTile ? CYAN : '#223041';
      ctx.fillRect(17 + i * cw, 177, Math.max(4, cw - 3), 20);
    }

    ctx.fillStyle = DIM;
    ctx.font = '8px "IBM Plex Mono", monospace';
    ctx.fillText('A: v1/v2   B: GHZ-10 / CROSS-10', 10, 222);
    ctx.fillStyle = AMBER;
    ctx.fillText(`SPEEDUP: ${(w.v1.ms / w.v2.ms).toFixed(2)}x BOARD MEDIAN`, 10, 235);
  }
  raf = requestAnimationFrame(draw);

  return {
    onPad(btn) {
      if (btn === 'a' || btn === 'start') build = build === 'v1' ? 'v2' : 'v1';
      else if (btn === 'b' || btn === 'left' || btn === 'right') workload = workload === 'ghz10' ? 'cross10' : 'ghz10';
    },
    destroy() { cancelAnimationFrame(raf); },
  };
}

/* 4. ShrikeEnigma — Color Lampboard 3-Rotor Enigma I Simulator */
export function mountShrikeEnigma(mount: HTMLElement): DemoHandle {
  const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const ROTORS = [
    { w: 'EKMFLGDQVZNTOWYHXUSPAIBRCJ', n: 16 },
    { w: 'AJDKSIRUXBLHWTMCQGZNPYFVOE', n: 4 },
    { w: 'BDFHJLCPRTXVZNYEIWGAKMUSQO', n: 21 },
  ];
  const REFLECTOR = 'YRUHQSLDPXNGOKMIEBFZCWVJAT';
  let pos = [0, 0, 0], plain = '', cipher = '';

  function encryptChar(ch: string): string {
    const idx = ALPHA.indexOf(ch);
    if (idx < 0) return ch;
    const midAtNotch = pos[1] === ROTORS[1].n;
    const rightAtNotch = pos[2] === ROTORS[2].n;
    if (midAtNotch) { pos[0] = (pos[0] + 1) % 26; pos[1] = (pos[1] + 1) % 26; }
    else if (rightAtNotch) { pos[1] = (pos[1] + 1) % 26; }
    pos[2] = (pos[2] + 1) % 26;
    let s = idx;
    for (let r = 2; r >= 0; r--) s = (ALPHA.indexOf(ROTORS[r].w[(s + pos[r]) % 26]) - pos[r] + 26) % 26;
    s = ALPHA.indexOf(REFLECTOR[s]);
    for (let r = 0; r < 3; r++) s = (ROTORS[r].w.indexOf(ALPHA[(s + pos[r]) % 26]) - pos[r] + 26) % 26;
    return ALPHA[s];
  }

  function runSample(word: string) {
    pos = [0, 0, 0]; plain = ''; cipher = '';
    for (const ch of word) { plain += ch; cipher += encryptChar(ch); }
    render();
  }

  mount.innerHTML = '';
  const wrap = document.createElement('div');
  wrap.style.cssText =
    'width:100%;height:100%;background:#0d141d;color:#f4f7fb;padding:12px;display:flex;flex-direction:column;justify-content:space-between;font-family:"IBM Plex Mono",monospace;font-size:11px;box-sizing:border-box;';
  mount.appendChild(wrap);

  function render() {
    const rText = pos.map((p) => ALPHA[p]);
    wrap.innerHTML = `
      <div>
        <div style="font-family:'Silkscreen',monospace;font-size:11px;color:#fbbf24;margin-bottom:4px;">SHRIKE ENIGMA  I-II-III / B</div>
        <div style="font-size:9px;color:#7e93aa;">Type A-Z keys or press A for HELLOWORLD</div>
      </div>
      <div style="display:flex;gap:10px;justify-content:center;">
        ${rText
          .map(
            (l, i) =>
              `<div style="border:2px solid #ff6b2b;border-radius:6px;padding:6px 15px;text-align:center;background:#15202e;"><div style="font-size:8px;color:#38bdf8;">R${i + 1}</div><div style="font-family:'Silkscreen',monospace;font-size:20px;color:#fbbf24;">${l}</div></div>`
          )
          .join('')}
      </div>
      <div style="border:1.5px solid #2d3e52;border-radius:5px;padding:7px 9px;background:#15202e;font-size:10px;line-height:1.5;">
        <div><span style="color:#7e93aa;">IN :</span> <strong style="color:#38bdf8;">${plain.slice(-16) || '_'}</strong></div>
        <div><span style="color:#7e93aa;">OUT:</span> <strong style="color:#38e58d;">${cipher.slice(-16) || '_'}</strong></div>
      </div>
      <div style="display:flex;gap:6px;font-size:9px;color:#7e93aa;justify-content:space-between;">
        <span>A: HELLOWORLD</span>
        <span>B: DECRYPT</span>
        <span>SEL: RESET</span>
      </div>
    `;
  }
  runSample('HELLOWORLD');

  return {
    onPad(btn) {
      if (btn === 'a' || btn === 'start') runSample('HELLOWORLD');
      else if (btn === 'b') runSample('ILBDAAMTAZ');
      else if (btn === 'select') { pos = [0, 0, 0]; plain = ''; cipher = ''; render(); }
      else if (btn === 'up') { pos[2] = (pos[2] + 1) % 26; render(); }
      else if (btn === 'down') { pos[2] = (pos[2] + 25) % 26; render(); }
    },
    onKey(key) {
      if (/^[a-zA-Z]$/.test(key)) { const up = key.toUpperCase(); plain += up; cipher += encryptChar(up); render(); }
      else if (key === 'Backspace') {
        pos = [0, 0, 0]; const prev = plain.slice(0, -1); plain = ''; cipher = '';
        for (const ch of prev) { plain += ch; cipher += encryptChar(ch); }
        render();
      }
    },
    destroy() { mount.innerHTML = ''; },
  };
}

/* 5. Shrike-Scope — Multi-Color Oscilloscope */
export function mountShrikeScope(mount: HTMLElement): DemoHandle {
  const { ctx } = makeCanvas(mount, 320, 240);
  const modes = [
    { name: 'SQ 10HZ', col: GREEN },
    { name: 'SINE', col: CYAN },
    { name: 'ADC NOISE', col: AMBER },
  ];
  let modeIdx = 0, hold = false, timebase = 1, phase = 0, raf = 0;

  function draw() {
    raf = requestAnimationFrame(draw);
    if (!hold) phase += 0.08 * timebase;

    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, 320, 240);
    ctx.fillStyle = modes[modeIdx].col;
    ctx.font = 'bold 10px "Silkscreen", monospace';
    ctx.fillText(`SHRIKE-SCOPE  ${modes[modeIdx].name}`, 10, 16);
    ctx.fillStyle = DIM;
    ctx.font = '9px "IBM Plex Mono", monospace';
    ctx.fillText(`GPIO4->GPIO1  ~500 S/s  115200  ${hold ? 'HOLD' : 'RUN'}`, 10, 30);

    const gx = 10, gy = 40, gw = 300, gh = 152;
    ctx.fillStyle = '#090f16';
    ctx.fillRect(gx, gy, gw, gh);
    ctx.strokeStyle = '#1e2e40';
    ctx.lineWidth = 1;
    ctx.strokeRect(gx, gy, gw, gh);
    for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(gx + (gw / 6) * i, gy); ctx.lineTo(gx + (gw / 6) * i, gy + gh); ctx.stroke(); }
    for (let j = 1; j < 4; j++) { ctx.beginPath(); ctx.moveTo(gx, gy + (gh / 4) * j); ctx.lineTo(gx + gw, gy + (gh / 4) * j); ctx.stroke(); }

    ctx.strokeStyle = modes[modeIdx].col;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let x = 0; x <= gw; x += 2) {
      const t = (x / gw) * Math.PI * 6 * timebase + phase;
      const v = modeIdx === 0 ? (Math.sin(t) >= 0 ? 0.82 : 0.14) : modeIdx === 1 ? 0.5 + 0.36 * Math.sin(t) : 0.5 + 0.25 * Math.sin(t * 2.1) + 0.12 * Math.sin(x * 0.45 + phase * 6);
      const py = gy + gh - v * gh;
      if (x === 0) ctx.moveTo(gx + x, py); else ctx.lineTo(gx + x, py);
    }
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.font = '8px "IBM Plex Mono", monospace';
    ctx.fillText(`0 - 3.1 V  |  TB: ${timebase.toFixed(1)}x  |  SELF-TEST SIM`, 10, 212);
    ctx.fillStyle = DIM;
    ctx.fillText('A: WAVE  B: HOLD  U/D: TIMEBASE', 10, 228);
  }
  raf = requestAnimationFrame(draw);

  return {
    onPad(btn) {
      if (btn === 'a') modeIdx = (modeIdx + 1) % modes.length;
      else if (btn === 'b' || btn === 'start') hold = !hold;
      else if (btn === 'up' || btn === 'right') timebase = Math.min(2.4, timebase + 0.3);
      else if (btn === 'down' || btn === 'left') timebase = Math.max(0.5, timebase - 0.3);
    },
    destroy() { cancelAnimationFrame(raf); },
  };
}

/* 6. Shrike-Print — Animated Color Block Diagram */
export function mountShrikePrint(mount: HTMLElement): DemoHandle {
  const { ctx } = makeCanvas(mount, 320, 240);
  let raf = 0, tick = 0, mode = 0;
  const modes = ['LAN :9102', 'CLOUD wss://', 'USB-C OTG'];

  function draw() {
    raf = requestAnimationFrame(draw);
    tick++;
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, 320, 240);
    ctx.fillStyle = AMBER;
    ctx.font = 'bold 10px "Silkscreen", monospace';
    ctx.fillText('SHRIKE-PRINT DATAPATH', 10, 16);
    ctx.fillStyle = DIM;
    ctx.font = '9px "IBM Plex Mono", monospace';
    ctx.fillText(`MODE: ${modes[mode]}  ·  CANON G2770`, 10, 30);

    const blocks = [
      { x: 14, y: 66, w: 74, h: 66, t: 'CLIENT', s: mode === 2 ? 'Android' : 'App/Web', c: CYAN },
      { x: 118, y: 56, w: 84, h: 86, t: 'ESP32-S3', s: '2x16KB OUT\n8KB zlib', c: ORANGE },
      { x: 232, y: 66, w: 74, h: 66, t: 'PRINTER', s: '04a9:18f5', c: GREEN },
    ];
    blocks.forEach((b) => {
      ctx.fillStyle = PANEL;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = b.c;
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = b.c;
      ctx.font = 'bold 9px "IBM Plex Mono", monospace';
      ctx.fillText(b.t, b.x + 8, b.y + 24);
      ctx.fillStyle = INK;
      ctx.font = '8px "IBM Plex Mono", monospace';
      b.s.split('\n').forEach((ln, idx) => ctx.fillText(ln, b.x + 8, b.y + 42 + idx * 12));
    });

    const seg = Math.floor(tick / 40) % 2;
    const p = (tick % 40) / 40;
    const px = seg === 0 ? 88 + p * 30 : 202 + p * 30;
    ctx.strokeStyle = '#384b61';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(88, 99); ctx.lineTo(118, 99);
    ctx.moveTo(202, 99); ctx.lineTo(232, 99);
    ctx.stroke();
    ctx.fillStyle = ORANGE;
    ctx.fillRect(px - 4, 93, 8, 12);

    ctx.fillStyle = GREEN;
    ctx.font = '9px "IBM Plex Mono", monospace';
    ctx.fillText('VERIFIED: PHOTO · DUPLEX · NOZZLE CHECK', 14, 178);
    ctx.fillStyle = DIM;
    ctx.font = '8px "IBM Plex Mono", monospace';
    ctx.fillText('A/B: CYCLE TRANSPORT MODE', 14, 212);
  }
  raf = requestAnimationFrame(draw);

  return {
    onPad(btn) {
      if (btn === 'a' || btn === 'b' || btn === 'right') mode = (mode + 1) % modes.length;
      else if (btn === 'left') mode = (mode + modes.length - 1) % modes.length;
    },
    destroy() { cancelAnimationFrame(raf); },
  };
}

/* 7. Dancing Crab — Rust-Orange ASCII / 2x4 Braille 3D Renderer */
export function mountDancingCrab(mount: HTMLElement): DemoHandle {
  mount.innerHTML = '';
  const wrap = document.createElement('div');
  wrap.style.cssText =
    'width:100%;height:100%;background:#0d141d;color:#ff6b2b;display:flex;flex-direction:column;justify-content:space-between;padding:8px 10px;box-sizing:border-box;';
  const head = document.createElement('div');
  head.style.cssText = 'font-family:"Silkscreen",monospace;font-size:9px;display:flex;justify-content:space-between;color:#38bdf8;';
  const pre = document.createElement('pre');
  pre.style.cssText =
    'margin:0;font-family:"IBM Plex Mono",monospace;font-size:10px;line-height:1.08;text-align:center;font-weight:700;white-space:pre;overflow:hidden;color:#ff6b2b;';
  const foot = document.createElement('div');
  foot.style.cssText = 'font-family:"IBM Plex Mono",monospace;font-size:8px;color:#7e93aa;text-align:center;';
  foot.textContent = 'A: PAUSE  ·  B/M: ASCII / BRAILLE';
  wrap.append(head, pre, foot);
  mount.appendChild(wrap);

  let smooth = false, paused = false, t = 0, raf = 0, last = 0;
  const BRAILLE_BITS = [0x01, 0x02, 0x04, 0x40, 0x08, 0x10, 0x20, 0x80];
  const ASCII_RAMP = ' .:-=+*#%@';

  function sampleCrab(px: number, py: number, phase: number): number {
    const cx = px - Math.sin(phase * 1.4) * 0.16;
    const y = py + Math.sin(phase * 2.8) * 0.04;
    const sx = cx / 0.42, sy = (y - 0.05) / 0.24;
    if (sx * sx + sy * sy < 1) return 0.35 + Math.sqrt(Math.max(0, 1 - sx * sx - sy * sy)) * 0.65;
    const eyeY = -0.24 + Math.cos(phase * 2.1) * 0.025;
    if (Math.hypot(cx + 0.15, y - eyeY) < 0.07 || Math.hypot(cx - 0.15, y - eyeY) < 0.07) return 0.95;
    if ((Math.abs(cx + 0.15) < 0.03 || Math.abs(cx - 0.15) < 0.03) && y > eyeY && y < -0.1) return 0.6;
    const pinch = Math.sin(phase * 3.5) * 0.08;
    for (const sgn of [-1, 1]) {
      const px0 = sgn * 0.64, py0 = -0.22 + pinch * sgn;
      if (Math.hypot(cx - px0, y - py0) < 0.14 && !(y < py0 - 0.02 && Math.abs(cx - px0) < 0.055)) return 0.85;
      const ax = Math.min(Math.max((cx - sgn * 0.34) / (sgn * 0.28), 0), 1);
      if (Math.abs(cx - (sgn * 0.34 + ax * sgn * 0.28)) < 0.04 && Math.abs(y - (0.04 - ax * 0.22)) < 0.05) return 0.65;
    }
    for (let k = 0; k < 3; k++) {
      for (const sgn of [-1, 1]) {
        const step = Math.sin(phase * 4.5 + k * 1.4 + sgn) * 0.06;
        const bx = sgn * (0.28 + k * 0.1), ex = sgn * (0.58 + k * 0.14), ey = 0.42 + step;
        const u = Math.min(Math.max((y - 0.16) / Math.max(0.05, ey - 0.16), 0), 1);
        if (y >= 0.16 && y <= ey && Math.abs(cx - (bx + (ex - bx) * u)) < 0.035) return 0.72;
      }
    }
    return 0;
  }

  function renderFrame(now: number) {
    raf = requestAnimationFrame(renderFrame);
    if (now - last < 50) return;
    last = now;
    if (!paused) t += 0.07;

    head.innerHTML = '';
    const h1 = document.createElement('span');
    h1.textContent = `CRAB-RS [${smooth ? 'BRAILLE' : 'ASCII'}]`;
    const h2 = document.createElement('span');
    h2.textContent = paused ? 'PAUSED' : 'RUN';
    h2.style.color = paused ? '#fbbf24' : '#38e58d';
    head.append(h1, h2);

    const cols = 38, rows = 15;
    let out = '';
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!smooth) {
          const v = sampleCrab((c / (cols - 1)) * 2 - 1, (r / (rows - 1)) * 1.45 - 0.72, t);
          out += ASCII_RAMP[Math.min(ASCII_RAMP.length - 1, Math.floor(v * (ASCII_RAMP.length - 1)))];
        } else {
          let mask = 0;
          for (let dx = 0; dx < 2; dx++) {
            for (let dy = 0; dy < 4; dy++) {
              if (sampleCrab(((c + dx * 0.5) / cols) * 2 - 1, ((r + dy * 0.25) / rows) * 1.45 - 0.72, t) > 0.22) {
                mask |= BRAILLE_BITS[dx * 4 + dy];
              }
            }
          }
          out += String.fromCharCode(0x2800 + mask);
        }
      }
      out += '\n';
    }
    pre.textContent = out;
  }
  raf = requestAnimationFrame(renderFrame);

  return {
    onPad(btn) { if (btn === 'a' || btn === 'start') paused = !paused; else if (btn === 'b') smooth = !smooth; },
    onKey(key) { if (key === 'm' || key === 'M') smooth = !smooth; else if (key === ' ') paused = !paused; },
    destroy() { cancelAnimationFrame(raf); mount.innerHTML = ''; },
  };
}
