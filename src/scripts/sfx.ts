// Tiny zero-asset Web Audio synthesizer for tactile button/cartridge clicks.
// Off by default; respects user toggle persisted in localStorage.

const KEY = 'ar09-sfx';
let ctx: AudioContext | null = null;
let enabled = false;

try {
  enabled = localStorage.getItem(KEY) === 'on';
} catch {
  enabled = false;
}

export function isSfxEnabled(): boolean {
  return enabled;
}

export function setSfxEnabled(next: boolean): void {
  enabled = next;
  try {
    localStorage.setItem(KEY, next ? 'on' : 'off');
  } catch {
    // ignore storage errors
  }
  if (next) playTone(620, 0.035, 'square', 0.035);
}

function getCtx(): AudioContext | null {
  if (!enabled || typeof window === 'undefined') return null;
  if (!ctx) {
    const AudioCtor =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    ctx = new AudioCtor();
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function playTone(freq: number, dur: number, type: OscillatorType, gainPeak: number, delay = 0): void {
  const c = getCtx();
  if (!c) return;
  const now = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(now);
  osc.stop(now + dur + 0.01);
}

export function playClick(): void {
  playTone(740, 0.028, 'triangle', 0.05);
}

export function playCartridgeClick(): void {
  playTone(180, 0.05, 'square', 0.045, 0);
  playTone(460, 0.06, 'triangle', 0.055, 0.045);
  playTone(920, 0.09, 'square', 0.03, 0.1);
}

export function playEject(): void {
  playTone(540, 0.04, 'triangle', 0.04, 0);
  playTone(210, 0.08, 'square', 0.04, 0.045);
}

export function playUnlock(): void {
  playTone(523.25, 0.07, 'square', 0.035, 0);
  playTone(659.25, 0.07, 'square', 0.035, 0.08);
  playTone(783.99, 0.07, 'square', 0.035, 0.16);
  playTone(1046.5, 0.16, 'square', 0.04, 0.24);
}
