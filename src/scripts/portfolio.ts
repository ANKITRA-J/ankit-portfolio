import type { DemoHandle, PadButton } from './demos';
import { isSfxEnabled, playCartridgeClick, playClick, playEject, playUnlock, setSfxEnabled } from './sfx';

export interface ProjectMeta {
  id: string;
  slot: string;
  title: string;
  shortTitle: string;
  codename: string;
  area: string;
  type: string;
  demoId: string | null;
  mediaUrl: string | null;
  posterUrl: string | null;
  mediaCaption: string | null;
  mediaIsVideo: boolean;
  oneLineResult: string;
  tags: string[];
  shellColor?: string;
  labelAccent?: string;
  labelInk?: string;
  repoUrl: string | null;
  liveUrl: string | null;
  updatedAt: string;
  problem: string;
  role: string;
  design: string;
  results: { label: string; value: string }[];
  wouldChange: string;
  hidden: boolean;
  isLocalDraft?: boolean;
}

interface DieBlock {
  id: string;
  pin: number;
  title: string;
  tag: string;
  exp: string;
  note: string;
  matchTags?: string[];
  matchAreas?: string[];
  side: 'left' | 'right';
  slot: number;
  route?: 'over';
  traceIdx: number;
  accent: string;
  linkLabel: string;
  linkHref: string;
}

interface HeroTabDef {
  id: 'FPGA' | 'CPU' | 'GPU' | 'SW';
  label: string;
  coreBtn: string;
  accent: string;
  callouts: DieBlock[];
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const safeHref = (raw: string | null | undefined): string => {
  if (!raw) return '';
  const s = raw.trim();
  if (s.startsWith('/') || s.startsWith('#')) return s;
  try {
    const u = new URL(s);
    return u.protocol === 'https:' || u.protocol === 'http:' ? s : '';
  } catch {
    return '';
  }
};

let busDmaState = 'IDLE';
let busDmaLevel = 0.08;

/* --------------------------------------------------------------------------
   1. Ambient Isometric PCB Trace Background Canvas
   -------------------------------------------------------------------------- */
function initCircuitBg() {
  const canvas = document.getElementById('circuit-bg') as HTMLCanvasElement | null;
  if (!canvas || reducedMotion()) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let w = 0, h = 0, mx = 0.5, my = 0.35, scrollOff = 0;
  const resize = () => {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', (e) => {
    mx = e.clientX / Math.max(1, w);
    my = e.clientY / Math.max(1, h);
  }, { passive: true });
  window.addEventListener('scroll', () => { scrollOff = window.scrollY; }, { passive: true });

  const pulses = Array.from({ length: 12 }, (_, i) => ({
    col: i % 6,
    row: Math.floor(i / 6),
    p: Math.random(),
    spd: 0.002 + (i % 3) * 0.0012,
    dir: i % 2 === 0 ? 1 : -1,
  }));

  const draw = () => {
    requestAnimationFrame(draw);
    if (document.hidden) return;
    ctx.clearRect(0, 0, w, h);

    const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
    const gridCol = isDark ? 'rgba(130, 148, 174, 0.14)' : 'rgba(90, 82, 72, 0.12)';
    const pulseCol = isDark ? 'rgba(255, 107, 43, 0.62)' : 'rgba(255, 90, 31, 0.48)';
    const step = 88;
    const ox = (mx - 0.5) * 16;
    const oy = -((scrollOff * 0.16) % step) + (my - 0.5) * 10;

    ctx.strokeStyle = gridCol;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = -step; x < w + step; x += step) { ctx.moveTo(x + ox, 0); ctx.lineTo(x + ox, h); }
    for (let y = -step; y < h + step; y += step) { ctx.moveTo(0, y + oy); ctx.lineTo(w, y + oy); }
    ctx.stroke();

    ctx.fillStyle = gridCol;
    for (let x = step; x < w; x += step) {
      for (let y = step; y < h; y += step) {
        if (((x + y) / step) % 2 === 0) ctx.fillRect(x + ox - 2, y + oy - 2, 4, 4);
      }
    }

    ctx.fillStyle = pulseCol;
    pulses.forEach((pt) => {
      pt.p = pt.p + pt.spd > 1 ? 0 : pt.p + pt.spd;
      if (pt.dir > 0) {
        const y = ((pt.row + 1) * step * 2 + oy) % (h + step);
        ctx.fillRect(pt.p * w, y - 1.5, 22, 3);
      } else {
        const x = ((pt.col + 1) * step * 2 + ox) % (w + step);
        ctx.fillRect(x - 1.5, pt.p * h, 3, 22);
      }
    });
  };
  requestAnimationFrame(draw);
}

/* --------------------------------------------------------------------------
   2. Theme & SFX toggles + Mobile drawer
   -------------------------------------------------------------------------- */
function initShellControls() {
  const syncThemeUI = () => {
    const theme = document.documentElement.getAttribute('data-theme') || 'dark';
    document.querySelectorAll('[data-theme-label]').forEach((el) => { el.textContent = theme === 'dark' ? 'Dark' : 'Light'; });
    document.querySelectorAll('[data-theme-dot]').forEach((el) => {
      (el as HTMLElement).style.background = theme === 'dark' ? '#efede7' : '#1f1e1c';
    });
  };
  syncThemeUI();

  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      syncThemeUI();
      playClick();
    });
  });

  const syncSfxUI = () => {
    const on = isSfxEnabled();
    document.querySelectorAll('[data-sound-label]').forEach((el) => { el.textContent = on ? 'SFX: ON' : 'SFX: OFF'; });
    document.querySelectorAll('[data-sound-toggle]').forEach((el) => el.setAttribute('aria-pressed', String(on)));
  };
  syncSfxUI();

  document.querySelectorAll('[data-sound-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => { setSfxEnabled(!isSfxEnabled()); syncSfxUI(); });
  });

  const menuBtn = document.getElementById('mobile-menu-btn');
  const drawer = document.getElementById('mobile-drawer');
  if (menuBtn && drawer) {
    const setOpen = (open: boolean) => {
      drawer.hidden = !open;
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.textContent = open ? 'Close' : 'Menu';
    };
    menuBtn.addEventListener('click', () => setOpen(drawer.hidden));
    drawer.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
  }
}

/* --------------------------------------------------------------------------
   3. Live System Bus HUD (real CPU / GPU / MEM / BUS telemetry)
   -------------------------------------------------------------------------- */
function initSystemBus() {
  const msEl = document.getElementById('ft-ms');
  const fpsEl = document.getElementById('ft-fps');
  const cpuVal = document.getElementById('res-cpu-val');
  const cpuSub = document.getElementById('res-cpu-sub');
  const cpuSpark = Array.from(document.querySelectorAll<HTMLElement>('#res-cpu-spark span'));
  const gpuVal = document.getElementById('res-gpu-val');
  const gpuSub = document.getElementById('res-gpu-sub');
  const memVal = document.getElementById('res-mem-val');
  const memBar = document.getElementById('res-mem-bar');
  const memSub = document.getElementById('res-mem-sub');
  const fpsBar = document.getElementById('res-fps-bar');
  const busVal = document.getElementById('res-bus-val');
  const busBar = document.getElementById('res-bus-bar');
  const busNodes = Array.from(document.querySelectorAll<HTMLElement>('[data-bus-node]'));

  if (gpuSub) {
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl');
      if (gl) {
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const rawName = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : 'WebGL Active';
        const inner = rawName.match(/ANGLE Renderer:\s*([^,)]+)/i)?.[1] || rawName.replace(/ANGLE \(|\)/g, '');
        gpuSub.textContent = inner.split(',')[0].trim().slice(0, 26) || 'WebGL Compositor';
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      } else {
        gpuSub.textContent = 'CSS3D + Canvas 2D';
      }
    } catch {
      gpuSub.textContent = 'CSS3D + Canvas 2D';
    }
  }

  let prevScrollY = window.scrollY;
  let scrollVel = 0;
  window.addEventListener('scroll', () => {
    scrollVel = Math.min(1, scrollVel + Math.abs(window.scrollY - prevScrollY) / 900);
    prevScrollY = window.scrollY;
  }, { passive: true });

  const history = new Array(cpuSpark.length).fill(16.7);
  let prev = performance.now(), sum = 0, count = 0, lastPaint = prev, raf = 0;

  function sample(now: number) {
    if (document.hidden) { raf = 0; return; }
    const dt = now - prev;
    prev = now;
    if (dt > 0 && dt < 200) { sum += dt; count++; }
    scrollVel *= 0.94;

    if (now - lastPaint > 420 && count > 0) {
      const avg = sum / count;
      const fps = Math.min(240, Math.round(1000 / avg));
      if (msEl) msEl.textContent = avg.toFixed(1);
      if (fpsEl) fpsEl.textContent = String(fps);
      if (cpuVal) cpuVal.textContent = `${avg.toFixed(1)} ms`;
      if (cpuSub) cpuSub.textContent = `${navigator.hardwareConcurrency || '—'} threads`;
      if (gpuVal) gpuVal.textContent = `${fps} fps`;
      if (fpsBar) fpsBar.style.transform = `scaleX(${Math.max(0.08, Math.min(1, fps / 120)).toFixed(2)})`;

      history.shift();
      history.push(avg);
      const maxH = Math.max(24, ...history);
      cpuSpark.forEach((bar, i) => {
        bar.style.height = `${Math.max(15, Math.min(100, (history[i] / maxH) * 100)).toFixed(0)}%`;
        bar.style.background = history[i] > 28 ? '#fbbf24' : '#38e58d';
      });

      const perfMem = (performance as unknown as { memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number } }).memory;
      if (perfMem && memVal && memBar && memSub) {
        const mb = perfMem.usedJSHeapSize / (1024 * 1024);
        memVal.textContent = `${mb.toFixed(1)} MB`;
        memBar.style.transform = `scaleX(${Math.min(1, perfMem.usedJSHeapSize / Math.max(1, perfMem.jsHeapSizeLimit * 0.2)).toFixed(2)})`;
        memSub.textContent = 'JS heap';
      } else if (memVal && memBar && memSub) {
        const nodes = document.querySelectorAll('*').length;
        memVal.textContent = `${nodes} DOM`;
        memBar.style.transform = `scaleX(${Math.min(1, nodes / 1800).toFixed(2)})`;
        memSub.textContent = 'DOM nodes';
      }

      const busAmt = Math.max(busDmaLevel, scrollVel);
      if (busVal) busVal.textContent = busDmaState !== 'IDLE' ? busDmaState : scrollVel > 0.1 ? 'ACTIVE' : 'IDLE';
      if (busBar) busBar.style.transform = `scaleX(${Math.max(0.08, Math.min(1, busAmt)).toFixed(2)})`;

      const litIdx = busDmaState !== 'IDLE' ? 2 : scrollVel > 0.1 ? 1 : 0;
      busNodes.forEach((n, i) => n.classList.toggle('is-lit', i === litIdx));

      sum = 0; count = 0; lastPaint = now;
    }
    raf = requestAnimationFrame(sample);
  }
  if (!reducedMotion()) {
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !raf) { prev = performance.now(); raf = requestAnimationFrame(sample); }
    });
    raf = requestAnimationFrame(sample);
  } else {
    const nodes = document.querySelectorAll('*').length;
    if (memVal) memVal.textContent = `${nodes} DOM`;
    if (memBar) memBar.style.transform = `scaleX(${Math.min(1, nodes / 1800).toFixed(2)})`;
    if (cpuVal) cpuVal.textContent = 'STATIC';
    if (gpuVal) gpuVal.textContent = 'STATIC';
    busNodes.forEach((n, i) => n.classList.toggle('is-lit', i === 0));
  }
}

/* --------------------------------------------------------------------------
   4. Word-by-word heading reveals & body fade-ups
   -------------------------------------------------------------------------- */
function initReveals() {
  const headings = document.querySelectorAll<HTMLElement>('[data-split-heading]');
  const dirs = [[-18, 6], [0, -14], [18, 8], [-10, 14], [14, -8]];
  headings.forEach((h) => {
    const raw = h.textContent?.trim() || '';
    const words = raw.split(/\s+/);
    h.textContent = '';
    words.forEach((w, i) => {
      const span = document.createElement('span');
      span.className = 'split-word';
      span.textContent = w;
      const [wx, wy] = dirs[i % dirs.length];
      span.style.setProperty('--wx', `${wx}px`);
      span.style.setProperty('--wy', `${wy}px`);
      span.style.setProperty('--wd', `${i * 50}ms`);
      h.appendChild(span);
    });
  });

  if (reducedMotion() || !('IntersectionObserver' in window)) {
    headings.forEach((h) => h.classList.add('is-visible'));
    document.querySelectorAll('.reveal-fade').forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); } });
    },
    { threshold: 0.14 }
  );
  headings.forEach((h) => io.observe(h));
  document.querySelectorAll('.reveal-fade').forEach((el) => io.observe(el));
}

/* --------------------------------------------------------------------------
   4b. Shared Pointer-Reactive Specular Lighting ("Shader-Like" CSS Vars)
   -------------------------------------------------------------------------- */
function initSpecularLight() {
  if (reducedMotion()) return;
  document.querySelectorAll<HTMLElement>('#silicon-stage, #console-unit').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--lx', `${(((e.clientX - r.left) / Math.max(1, r.width)) * 100).toFixed(1)}%`);
      el.style.setProperty('--ly', `${(((e.clientY - r.top) / Math.max(1, r.height)) * 100).toFixed(1)}%`);
    }, { passive: true });
  });
}

/* --------------------------------------------------------------------------
   5. 3D Hardware & Software Hero — 3-Mode Connected Arrow Diagram
      wide >= 820px: 3-col arrows L & R | mid 520-819px: 2-col arrows R | phone < 520px: pins on model
   -------------------------------------------------------------------------- */
function initSiliconHero() {
  const dataEl = document.getElementById('silicon-data');
  const stage = document.getElementById('silicon-stage');
  const viewport = document.getElementById('die-viewport');
  const rig = document.getElementById('silicon-rig');
  const leftCol = document.getElementById('callouts-left');
  const rightCol = document.getElementById('callouts-right');
  const mobileCol = document.getElementById('mobile-callouts');
  const pinOverlay = document.getElementById('pin-overlay');
  const svg = document.getElementById('callout-svg');
  const readout = document.getElementById('orbit-readout');
  const coreModeBtn = document.getElementById('core-mode-btn');

  if (!dataEl || !stage || !viewport || !rig || !leftCol || !rightCol || !mobileCol || !svg) return;

  const tabs: HeroTabDef[] = JSON.parse(dataEl.textContent || '[]');
  // Built-in catalog; refreshed live when Cloudflare D1 /api/content responds.
  let allCatalog: ProjectMeta[] = [];
  try {
    const pEl = document.getElementById('projects-data');
    const builtIn: ProjectMeta[] = pEl ? JSON.parse(pEl.textContent || '[]') : [];
    allCatalog = builtIn.filter((p) => !p.hidden);
  } catch {}

  const bucketDrawer = document.getElementById('bucket-drawer');
  const bdKicker = document.getElementById('bd-kicker');
  const bdTitle = document.getElementById('bd-title');
  const bdSub = document.getElementById('bd-sub');
  const bdList = document.getElementById('bd-list');
  document.getElementById('bd-close')?.addEventListener('click', () => { if (bucketDrawer) bucketDrawer.hidden = true; });

  function getMatchesForBucket(b: DieBlock): ProjectMeta[] {
    const tagsLower = new Set((b.matchTags || []).map((t) => t.toLowerCase()));
    const areasSet = new Set(b.matchAreas || []);
    const matched = allCatalog.filter((p) => {
      if (areasSet.has(p.area)) return true;
      return (p.tags || []).some((t) => tagsLower.has(t.toLowerCase()));
    });
    return matched.length ? matched : allCatalog.filter((p) => p.id === b.linkHref);
  }

  function openBucketDrawer(b: DieBlock) {
    if (!bucketDrawer || !bdList || !bdTitle || !bdKicker || !bdSub) return;
    const matches = getMatchesForBucket(b);
    bdKicker.textContent = `${activeTab.label} · ${b.tag.toUpperCase()} · ${matches.length} ${matches.length === 1 ? 'PROJECT' : 'PROJECTS'}`;
    bdTitle.textContent = b.title;
    bdSub.textContent = `${b.exp} — ${b.note}`;
    bdList.innerHTML = '';
    matches.forEach((p) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'bucket-item';
      const top = document.createElement('span'); top.className = 'bucket-item-top';
      const s1 = document.createElement('span'); s1.textContent = p.slot || 'PROJECT';
      const s2 = document.createElement('span'); s2.textContent = p.area;
      top.append(s1, s2);
      const st = document.createElement('strong'); st.textContent = p.shortTitle || p.title;
      const desc = document.createElement('p'); desc.textContent = p.oneLineResult;
      const cta = document.createElement('span'); cta.className = 'bucket-item-cta'; cta.textContent = 'Load in Console ↵';
      card.append(top, st, desc, cta);
      card.onclick = () => {
        playClick();
        window.dispatchEvent(new CustomEvent('portfolio:insert-cart', { detail: { id: p.id } }));
      };
      bdList.appendChild(card);
    });
    bucketDrawer.hidden = false;
  }

  // Live Cloudflare D1 hero callout & catalog sync
  window.addEventListener('portfolio:d1-callouts', (e) => {
    const rows = (e as CustomEvent<{ id: string; title?: string; tag?: string; exp?: string; note?: string; linkLabel?: string; linkHref?: string; isActive?: boolean }[]>).detail || [];
    if (!rows.length) return;
    const byKey = new Map(rows.map((r) => [r.id, r]));
    tabs.forEach((t) => t.callouts.forEach((c) => {
      const ov = byKey.get(c.id);
      if (!ov) return;
      if (ov.title) c.title = ov.title;
      if (ov.tag) c.tag = ov.tag;
      if (ov.exp) c.exp = ov.exp;
      if (ov.note) c.note = ov.note;
      if (ov.linkLabel) c.linkLabel = ov.linkLabel;
      if (ov.linkHref) c.linkHref = ov.linkHref;
    }));
    renderCallouts();
    setHotBlock(activeBlockId);
    animateLeadersFor(260);
  });

  window.addEventListener('portfolio:d1-projects', (e) => {
    const list = (e as CustomEvent<ProjectMeta[]>).detail || [];
    if (!list.length) return;
    const merged = new Map(allCatalog.map((p) => [p.id, p]));
    list.forEach((p) => {
      if (p.hidden) merged.delete(p.id);
      else merged.set(p.id, p);
    });
    allCatalog = Array.from(merged.values());
    renderCallouts();
    setHotBlock(activeBlockId);
    animateLeadersFor(200);
  });

  const chipTabs = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-silicon-tab]'));
  const modeBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-3d-mode]'));
  const models = Array.from(document.querySelectorAll<HTMLElement>('[data-model]'));

  let activeTab = tabs[0];
  let activeBlockId = activeTab.callouts[0]?.id || '';
  let layoutMode: 'wide' | 'mid' | 'phone' = 'wide';
  let rx = 22, ry = -20;
  let dragging = false, sx = 0, sy = 0, startRx = rx, startRy = ry;

  const detectLayout = (): 'wide' | 'mid' | 'phone' => {
    const w = stage!.clientWidth || window.innerWidth;
    return w >= 760 ? 'wide' : w >= 470 ? 'mid' : 'phone';
  };

  const applyTilt = (nextRx: number, nextRy: number) => {
    rx = Math.max(-42, Math.min(42, nextRx));
    ry = Math.max(-52, Math.min(52, nextRy));
    rig.style.setProperty('--rx', `${rx.toFixed(1)}deg`);
    rig.style.setProperty('--ry', `${ry.toFixed(1)}deg`);
    if (readout) readout.textContent = `Drag to orbit · X ${rx.toFixed(0)}° · Y ${ry.toFixed(0)}°`;
    scheduleLeaderDraw();
  };

  function navigateTarget(target: string) {
    if (!target) return;
    if (target.startsWith('#')) {
      document.querySelector(target)?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' });
    } else if (/^https?:\/\//i.test(target)) {
      window.open(target, '_blank', 'noopener,noreferrer');
    } else {
      window.dispatchEvent(new CustomEvent('portfolio:select-cart', { detail: { id: target } }));
    }
  }

  function makeCalloutCard(b: DieBlock, showPinNum: boolean): HTMLButtonElement {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `callout-card ${b.id === activeBlockId ? 'is-hot' : ''}`;
    card.dataset.calloutId = b.id;
    card.style.setProperty('--c-col', b.accent);

    const top = document.createElement('span'); top.className = 'callout-top-row';
    const tw = document.createElement('span'); tw.className = 'callout-title-wrap';
    if (showPinNum) {
      const pn = document.createElement('span'); pn.className = 'callout-pin-num'; pn.textContent = String(b.pin);
      tw.appendChild(pn);
    }
    const lbl = document.createElement('span'); lbl.className = 'callout-label'; lbl.textContent = b.title;
    tw.appendChild(lbl);
    const tg = document.createElement('span'); tg.className = 'callout-tag'; tg.textContent = b.tag;
    top.append(tw, tg);

    const exp = document.createElement('span'); exp.className = 'callout-exp'; exp.textContent = b.exp;
    const p = document.createElement('p'); p.className = 'callout-copy'; p.textContent = b.note;
    const matchCount = getMatchesForBucket(b).length;
    const foot = document.createElement('span'); foot.className = 'callout-top-row';
    const lnk = document.createElement('span'); lnk.className = 'callout-link';
    lnk.textContent = matchCount > 0 ? `View ${matchCount} ${matchCount === 1 ? 'project' : 'projects'} ↓` : b.linkLabel;
    const cnt = document.createElement('span'); cnt.className = 'callout-count'; cnt.textContent = `${matchCount}`;
    foot.append(lnk, cnt);
    card.append(top, exp, p, foot);

    card.addEventListener('mouseenter', () => setHotBlock(b.id));
    card.addEventListener('focus', () => setHotBlock(b.id));
    card.addEventListener('click', () => {
      setHotBlock(b.id);
      playClick();
      if (matchCount > 0) openBucketDrawer(b);
      else navigateTarget(b.linkHref);
    });
    return card;
  }

  function renderCallouts() {
    layoutMode = detectLayout();
    stage!.setAttribute('data-layout', layoutMode);
    leftCol!.innerHTML = '';
    rightCol!.innerHTML = '';
    mobileCol!.innerHTML = '';

    if (layoutMode === 'wide') {
      if (activeTab.id === 'SW') {
        activeTab.callouts
          .slice()
          .sort((a, b) => a.slot - b.slot)
          .forEach((b) => rightCol!.appendChild(makeCalloutCard(b, false)));
      } else {
        const lefts = activeTab.callouts.filter((b) => b.side === 'left').sort((a, b) => a.slot - b.slot);
        const rights = activeTab.callouts.filter((b) => b.side === 'right').sort((a, b) => a.slot - b.slot);
        lefts.forEach((b) => leftCol!.appendChild(makeCalloutCard(b, false)));
        rights.forEach((b) => rightCol!.appendChild(makeCalloutCard(b, false)));
      }
    } else if (layoutMode === 'mid') {
      // Split-screen: all callouts stacked cleanly right side next to the 3D rig (zero crossing bottom dump!)
      activeTab.callouts.forEach((b) => rightCol!.appendChild(makeCalloutCard(b, true)));
    } else {
      activeTab.callouts.forEach((b) => mobileCol!.appendChild(makeCalloutCard(b, true)));
    }
  }

  function setHotBlock(id: string) {
    activeBlockId = id;
    document.querySelectorAll<HTMLElement>('[data-die-block]').forEach((el) => {
      el.classList.toggle('is-hot', el.dataset.dieBlock === id);
    });
    document.querySelectorAll<HTMLElement>('[data-callout-id]').forEach((el) => {
      el.classList.toggle('is-hot', el.dataset.calloutId === id);
    });
    const blk = activeTab.callouts.find((b) => b.id === id);
    const traceKey = blk !== undefined ? String(blk.traceIdx) : '0';
    const activeModel = rig!.querySelector<HTMLElement>(`[data-model="${activeTab.id}"]`);
    activeModel?.querySelectorAll<SVGElement>('[data-trace]').forEach((tr) => {
      tr.classList.toggle('is-hot', tr.getAttribute('data-trace') === traceKey);
    });
    scheduleLeaderDraw();
  }

  let leaderRaf = 0;
  let animEndTime = 0;
  function drawLeaders() {
    leaderRaf = 0;
    if (!stage || !svg) return;
    const nextLayout = detectLayout();
    if (nextLayout !== layoutMode) { renderCallouts(); }

    const activeModel = rig!.querySelector<HTMLElement>(`[data-model="${activeTab.id}"]`);
    if (!activeModel) return;

    if (layoutMode === 'phone') {
      svg.innerHTML = '';
      if (pinOverlay) {
        const vpR = viewport!.getBoundingClientRect();
        pinOverlay.innerHTML = '';
        activeTab.callouts.forEach((b) => {
          const anchor = activeModel.querySelector<HTMLElement>(`[data-anchor-for="${b.id}"]`);
          if (!anchor) return;
          const aR = anchor.getBoundingClientRect();
          const pinBtn = document.createElement('button');
          pinBtn.type = 'button';
          pinBtn.dataset.pinFor = b.id;
          pinBtn.tabIndex = -1;
          pinBtn.className = `model-pin${b.id === activeBlockId ? ' is-hot' : ''}`;
          pinBtn.textContent = String(b.pin);
          pinBtn.style.setProperty('--p-col', b.accent);
          pinBtn.style.left = `${(aR.left + aR.width / 2 - vpR.left).toFixed(1)}px`;
          pinBtn.style.top = `${(aR.top + aR.height / 2 - vpR.top).toFixed(1)}px`;
          pinBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
          pinBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            activeBlockId = b.id;
            document.querySelectorAll<HTMLElement>('[data-die-block]').forEach((el) => {
              el.classList.toggle('is-hot', el.dataset.dieBlock === b.id);
            });
            document.querySelectorAll<HTMLElement>('[data-callout-id]').forEach((el) => {
              el.classList.toggle('is-hot', el.dataset.calloutId === b.id);
            });
            pinOverlay.querySelectorAll<HTMLElement>('.model-pin').forEach((el) => {
              el.classList.toggle('is-hot', el === pinBtn);
            });
            playClick();
            if (getMatchesForBucket(b).length > 0) {
              openBucketDrawer(b);
              if (layoutMode === 'phone') {
                bucketDrawer?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
              }
            } else {
              navigateTarget(b.linkHref);
            }
          });
          pinOverlay.appendChild(pinBtn);
        });
      }
      if (performance.now() < animEndTime) scheduleLeaderDraw();
      return;
    }

    if (pinOverlay) pinOverlay.innerHTML = '';
    const sRect = stage.getBoundingClientRect();
    if (sRect.width === 0 || sRect.height === 0) return;
    svg.setAttribute('viewBox', `0 0 ${sRect.width} ${sRect.height}`);

    const markerDefs = activeTab.callouts
      .map(
        (b) =>
          `<marker id="arr-${b.id}" viewBox="0 0 12 8" refX="11.5" refY="4" markerWidth="8" markerHeight="5.5" orient="auto"><path d="M0 1 L6 4 L0 7 Z" fill="${b.accent}"/></marker>`
      )
      .join('');
    const defs = `<defs>
      <marker id="arr-idle" viewBox="0 0 10 8" refX="9" refY="4" markerWidth="6.5" markerHeight="5" orient="auto"><path d="M0 1 L6 4 L0 7 Z" fill="rgba(148,163,184,0.68)"/></marker>
      ${markerDefs}
    </defs>`;

    const boardEl = activeModel.querySelector<HTMLElement>('.cad-board, .die-wafer');
    const boardR = boardEl ? boardEl.getBoundingClientRect() : activeModel.getBoundingClientRect();
    const shroudEl =
      activeTab.id === 'GPU' && rig!.getAttribute('data-mode') === 'explode'
        ? activeModel.querySelector<HTMLElement>('.shroud-shell')
        : null;
    const shroudR = shroudEl ? shroudEl.getBoundingClientRect() : null;
    const parts: string[] = [defs];
    activeTab.callouts.forEach((b) => {
      const anchor = activeModel.querySelector<HTMLElement>(`[data-anchor-for="${b.id}"]`);
      const card = stage.querySelector<HTMLElement>(`.callout-col [data-callout-id="${b.id}"]`);
      if (!anchor || !card) return;
      const aR = anchor.getBoundingClientRect();
      const cR = card.getBoundingClientRect();
      if (aR.width === 0 && aR.height === 0) return;

      const isLeftSide = layoutMode === 'wide' && activeTab.id !== 'SW' && b.side === 'left';
      const ax = aR.left + aR.width / 2 - sRect.left;
      const ay = aR.top + aR.height / 2 - sRect.top;
      const cx = isLeftSide ? cR.right - sRect.left : cR.left - sRect.left;
      const cy = cR.top + cR.height / 2 - sRect.top;
      const kneeX = isLeftSide ? cx + 14 : cx - 14;
      const hot = b.id === activeBlockId;
      const col = hot ? b.accent : 'rgba(148, 163, 184, 0.56)';
      const sw = hot ? 1.9 : 1.15;
      const marker = hot ? `url(#arr-${b.id})` : 'url(#arr-idle)';
      const ring = hot
        ? `<circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="5.5" fill="rgba(6,9,14,0.45)" stroke="${b.accent}" stroke-width="1.4" /><circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="2" fill="${b.accent}" />`
        : `<circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="2.2" fill="${col}" />`;

      let pts: string;
      if (layoutMode === 'wide' && b.route === 'over') {
        let railY = Math.max(14, boardR.top - sRect.top - 10);
        if (shroudR) {
          // GPU Exploded: route cleanly through the open gap BELOW the spinning fan shroud, never over the fans
          const shroudBot = shroudR.bottom - sRect.top;
          const boardTop = boardR.top - sRect.top;
          railY = Math.min(boardTop + 2, Math.max(shroudBot + 5, (shroudBot + boardTop) / 2));
        }
        pts = `${cx.toFixed(1)},${cy.toFixed(1)} ${kneeX.toFixed(1)},${cy.toFixed(1)} ${kneeX.toFixed(1)},${railY.toFixed(1)} ${ax.toFixed(1)},${railY.toFixed(1)} ${ax.toFixed(1)},${ay.toFixed(1)}`;
      } else {
        pts = `${cx.toFixed(1)},${cy.toFixed(1)} ${kneeX.toFixed(1)},${cy.toFixed(1)} ${kneeX.toFixed(1)},${ay.toFixed(1)} ${ax.toFixed(1)},${ay.toFixed(1)}`;
      }

      // Clean orthogonal schematic leader -> straight into exact component pinpoint reticle
      parts.push(
        `<polyline points="${pts}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round" marker-end="${marker}" />` +
        `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="2.5" fill="${col}" />` +
        ring
      );
    });
    svg.innerHTML = parts.join('');
    if (performance.now() < animEndTime) scheduleLeaderDraw();
  }

  function scheduleLeaderDraw() {
    if (!leaderRaf) leaderRaf = requestAnimationFrame(drawLeaders);
  }
  function animateLeadersFor(ms: number) {
    animEndTime = Math.max(animEndTime, performance.now() + ms);
    scheduleLeaderDraw();
  }

  function selectTab(id: 'FPGA' | 'CPU' | 'GPU' | 'SW') {
    const found = tabs.find((c) => c.id === id);
    if (!found) return;
    activeTab = found;
    activeBlockId = found.callouts[0]?.id || '';
    rig!.setAttribute('data-chip', id);
    stage!.setAttribute('data-chip-layout', id);
    chipTabs.forEach((t) => {
      const on = t.dataset.siliconTab === id;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
    });
    models.forEach((m) => { m.hidden = m.dataset.model !== id; });
    if (coreModeBtn) coreModeBtn.textContent = found.coreBtn;
    if (bucketDrawer) bucketDrawer.hidden = true;
    renderCallouts();
    setHotBlock(activeBlockId);
    animateLeadersFor(480);
  }

  chipTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const id = tab.dataset.siliconTab as 'FPGA' | 'CPU' | 'GPU' | 'SW';
      if (id) { selectTab(id); playClick(); }
    });
  });

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = btn.dataset['3dMode'] || 'explode';
      rig.setAttribute('data-mode', m);
      modeBtns.forEach((b) => b.classList.toggle('is-on', b === btn));
      if (m === 'explode') applyTilt(22, -20);
      else applyTilt(8, -6);
      animateLeadersFor(620);
      playClick();
    });
  });

  let suppressBlockClickUntil = 0;

  rig.querySelectorAll<HTMLButtonElement>('[data-die-block]').forEach((blk) => {
    blk.addEventListener('mouseenter', () => setHotBlock(blk.dataset.dieBlock || ''));
    blk.addEventListener('focus', () => setHotBlock(blk.dataset.dieBlock || ''));
    blk.addEventListener('click', () => {
      if (performance.now() < suppressBlockClickUntil) return;
      const id = blk.dataset.dieBlock || '';
      setHotBlock(id);
      playClick();
      const foundBlk = activeTab.callouts.find((c) => c.id === id);
      if (foundBlk && getMatchesForBucket(foundBlk).length > 0) openBucketDrawer(foundBlk);
      else if (blk.dataset.target) navigateTarget(blk.dataset.target);
    });
  });

  rig.addEventListener('transitionend', (e) => { if (e.propertyName === 'transform') scheduleLeaderDraw(); });

  let pointerDown = false;
  let activePointerId = -1;
  viewport.addEventListener('pointerdown', (e) => {
    if ((e.target as HTMLElement).closest('.model-pin')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pointerDown = true;
    dragging = false;
    activePointerId = e.pointerId;
    sx = e.clientX; sy = e.clientY; startRx = rx; startRy = ry;
    if (e.pointerType === 'mouse') e.preventDefault();
  });
  viewport.addEventListener('pointermove', (e) => {
    if (!pointerDown || e.pointerId !== activePointerId) return;
    const dx = e.clientX - sx;
    const dy = e.clientY - sy;
    if (!dragging && Math.hypot(dx, dy) > 5) {
      dragging = true;
      rig.classList.add('is-dragging');
      try { viewport.setPointerCapture(e.pointerId); } catch {}
    }
    if (!dragging) return;
    e.preventDefault();
    applyTilt(startRx - dy * 0.3, startRy + dx * 0.35);
  });
  const endDrag = () => {
    if (!pointerDown) return;
    pointerDown = false;
    if (dragging) {
      dragging = false;
      suppressBlockClickUntil = performance.now() + 180;
      rig.classList.remove('is-dragging');
      scheduleLeaderDraw();
    }
    activePointerId = -1;
  };
  viewport.addEventListener('pointerup', endDrag);
  viewport.addEventListener('pointercancel', endDrag);

  window.addEventListener('resize', () => { renderCallouts(); animateLeadersFor(180); }, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(() => scheduleLeaderDraw()).observe(stage);

  applyTilt(22, -20);
  selectTab('GPU');
}

/* --------------------------------------------------------------------------
   5b. Software / HFT Batching & Cache-Line Visualizers
   -------------------------------------------------------------------------- */
function initSystemsViz() {
  const batchBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-batch-mode]'));
  const cells = Array.from(document.querySelectorAll<HTMLElement>('#batch-track .bt-cell'));
  const setT = (id: string, txt: string) => { const el = document.getElementById(id); if (el) el.textContent = txt; };

  batchBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = btn.dataset.batchMode;
      batchBtns.forEach((b) => b.classList.toggle('is-on', b === btn));
      if (m === 'batched') {
        setT('bs-ms', '45.34 ms'); setT('bs-tiles', '3 swaps'); setT('bs-kib', '12 KiB'); setT('bs-gain', '8.92×');
        cells.forEach((c, i) => { c.className = `bt-cell ${i < 3 ? 'is-active' : 'is-saved'}`; });
      } else {
        setT('bs-ms', '404.27 ms'); setT('bs-tiles', '19 swaps'); setT('bs-kib', '76 KiB'); setT('bs-gain', '1.00×');
        cells.forEach((c) => { c.className = 'bt-cell is-unbatched'; });
      }
      playClick();
    });
  });

  const layoutBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-layout-mode]'));
  const slots = Array.from(document.querySelectorAll<HTMLElement>('#cache-line .cl-slot'));
  layoutBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = btn.dataset.layoutMode;
      layoutBtns.forEach((b) => b.classList.toggle('is-on', b === btn));
      if (m === 'soa') {
        slots.forEach((s, i) => { s.textContent = `px[${i}]`; s.className = 'cl-slot is-hot'; });
        setT('cl-note', 'SoA packs 8 contiguous 8 B price fields per 64 B line.');
      } else {
        const aos = ['px[0]', 'qty[0]', 'meta', 'id', 'px[1]', 'qty[1]', 'meta', 'id'];
        slots.forEach((s, i) => { s.textContent = aos[i]; s.className = `cl-slot ${i % 4 === 0 ? 'is-hot' : 'is-cold'}`; });
        setT('cl-note', 'AoS mixes cold metadata into the 64 B line, pulling 2 hot fields instead of 8.');
      }
      playClick();
    });
  });
}

/* --------------------------------------------------------------------------
   5c. Writing / Research & Kaggle / Hackathons tabs + /admin local entries
   -------------------------------------------------------------------------- */
function initTabsAndCustomContent() {
  const bindTabs = (tabSel: string, paneAttr: string) => {
    const btns = Array.from(document.querySelectorAll<HTMLButtonElement>(tabSel));
    const panes = Array.from(document.querySelectorAll<HTMLElement>(`[data-${paneAttr}]`));
    btns.forEach((b) => b.addEventListener('click', () => {
      const key = b.dataset[paneAttr.replace(/-([a-z])/g, (_, c) => c.toUpperCase()).replace('Pane', 'Tab')];
      btns.forEach((x) => { const on = x === b; x.classList.toggle('is-active', on); x.setAttribute('aria-selected', String(on)); });
      panes.forEach((p) => { p.hidden = p.getAttribute(`data-${paneAttr}`) !== key; });
      playClick();
    }));
  };
  bindTabs('[data-writing-tab]', 'writing-pane');
  bindTabs('[data-proof-tab]', 'proof-pane');
}

async function initLiveD1Sync() {
  try {
    const res = await fetch('/api/content', { headers: { Accept: 'application/json' } });
    if (!res.ok) return;
    const data = (await res.json()) as {
      projects?: ProjectMeta[];
      hero_callouts?: { id: string; title?: string; tag?: string; exp?: string; note?: string; linkLabel?: string; linkHref?: string; isActive?: boolean }[];
      competitions?: { id: string; kind: string; title: string; event: string; date: string; status: string; summary: string; url?: string; hidden?: boolean }[];
      writing_entries?: { id: string; entryType: string; title: string; url: string; date: string; meta: string; summary: string; metrics?: string[]; tags?: string[] }[];
      site_settings?: { key: string; value: unknown }[];
    };

    if (Array.isArray(data.hero_callouts) && data.hero_callouts.length) {
      window.dispatchEvent(new CustomEvent('portfolio:d1-callouts', { detail: data.hero_callouts }));
    }

    if (Array.isArray(data.projects) && data.projects.length) {
      window.dispatchEvent(new CustomEvent('portfolio:d1-projects', { detail: data.projects }));
    }

    if (Array.isArray(data.writing_entries) && data.writing_entries.length) {
      const blogGrid = document.getElementById('medium-articles-grid');
      const paperList = document.getElementById('research-papers-list');
      data.writing_entries.forEach((w) => {
        const href = safeHref(w.url);
        if (!href) return;
        const existing = document.querySelector<HTMLElement>(`[data-writing-id="${CSS.escape(w.id)}"], [data-writing-id="${CSS.escape(w.url)}"]`);
        if (w.entryType === 'paper' && paperList) {
          const a = document.createElement('a');
          a.className = 'hw-panel paper-card';
          a.dataset.writingId = w.id;
          a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer';
          const top = document.createElement('div'); top.className = 'paper-top';
          const v = document.createElement('span'); v.className = 'mono-label'; v.textContent = w.meta || 'Technical Report';
          const d = document.createElement('span'); d.className = 'mono-data paper-date'; d.textContent = w.date || '';
          top.append(v, d);
          const h = document.createElement('h3'); h.textContent = w.title;
          const p = document.createElement('p'); p.textContent = w.summary;
          const mp = document.createElement('div'); mp.className = 'paper-metrics';
          (w.metrics || []).forEach((m) => { const s = document.createElement('span'); s.className = 'metric-pill mono-data'; s.textContent = m; mp.appendChild(s); });
          const tg = document.createElement('div'); tg.className = 'art-tags';
          (w.tags || []).forEach((t) => { const s = document.createElement('span'); s.className = 'tag'; s.textContent = t; tg.appendChild(s); });
          a.append(top, h, p, mp, tg);
          if (existing) existing.replaceWith(a); else paperList.prepend(a);
        } else if (blogGrid) {
          const a = document.createElement('a');
          a.className = 'hw-panel article-card';
          a.dataset.writingId = w.id;
          a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer';
          const m = document.createElement('div'); m.className = 'art-meta mono-data';
          const s1 = document.createElement('span'); s1.textContent = 'MEDIUM';
          const s2 = document.createElement('span'); s2.textContent = `${w.date || ''}${w.meta ? ` · ${w.meta}` : ''}`;
          m.append(s1, s2);
          const h = document.createElement('h3'); h.textContent = w.title;
          const p = document.createElement('p'); p.textContent = w.summary;
          const tg = document.createElement('div'); tg.className = 'art-tags';
          (w.tags || []).forEach((t) => { const s = document.createElement('span'); s.className = 'tag'; s.textContent = t; tg.appendChild(s); });
          const ln = document.createElement('span'); ln.className = 'art-link mono-data'; ln.textContent = 'Read on Medium ↗';
          a.append(m, h, p, tg, ln);
          if (existing) existing.replaceWith(a); else blogGrid.prepend(a);
        }
      });
    }

    if (Array.isArray(data.competitions) && data.competitions.length) {
      const kg = document.getElementById('kaggle-grid');
      const hg = document.getElementById('hack-grid');
      data.competitions.forEach((c) => {
        const host = c.kind === 'hackathon' ? hg : kg;
        if (!host) return;
        const existing = document.querySelector<HTMLElement>(`[data-comp-id="${CSS.escape(c.id)}"]`);
        if (c.hidden) { existing?.remove(); return; }
        host.querySelector('.comp-empty')?.remove();
        const card = document.createElement('div');
        card.className = 'hw-panel comp-card';
        card.dataset.compId = c.id;
        const top = document.createElement('div'); top.className = 'comp-top';
        const ev = document.createElement('span'); ev.className = 'mono-label'; ev.textContent = c.event;
        const st = document.createElement('span'); st.className = 'tag'; st.textContent = c.status;
        top.append(ev, st);
        const h = document.createElement('h3'); h.textContent = c.title;
        const p = document.createElement('p'); p.textContent = c.summary;
        const ft = document.createElement('div'); ft.className = 'comp-foot';
        const dt = document.createElement('span'); dt.className = 'mono-data'; dt.textContent = c.date;
        ft.appendChild(dt);
        const href = safeHref(c.url);
        if (href) {
          const a = document.createElement('a'); a.className = 'btn btn-quiet'; a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer';
          a.textContent = c.kind === 'kaggle' ? 'Open Kaggle ↗' : 'View ↗';
          ft.appendChild(a);
        }
        card.append(top, h, p, ft);
        if (existing) existing.replaceWith(card); else host.prepend(card);
      });
    }

    if (Array.isArray(data.site_settings)) {
      data.site_settings.forEach((s) => {
        if (s.key === 'resume_url' && typeof s.value === 'string') {
          const href = safeHref(s.value);
          if (href) {
            document.querySelectorAll<HTMLAnchorElement>('[data-resume-cta]').forEach((a) => {
              a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = 'Resume PDF ↓';
            });
          }
        }
        if (s.key === 'now_building' && s.value && typeof s.value === 'object') {
          const nb = s.value as { project?: string; lastUpdated?: string; repoUrl?: string; summary?: string; log?: string };
          const lbl = document.getElementById('nb-label');
          const prj = document.getElementById('nb-project');
          const repo = document.getElementById('nb-repo') as HTMLAnchorElement | null;
          const sum = document.getElementById('nb-summary');
          const logs = document.getElementById('nb-logs');
          if (lbl && nb.lastUpdated) lbl.textContent = `Now Building · Updated ${nb.lastUpdated}`;
          if (prj && nb.project) prj.textContent = nb.project;
          if (repo && nb.repoUrl) { const href = safeHref(nb.repoUrl); if (href) repo.href = href; }
          if (sum && nb.summary) sum.textContent = nb.summary;
          if (logs && nb.log) {
            const sp = document.createElement('span');
            const st = document.createElement('strong');
            st.textContent = `${nb.lastUpdated || 'Latest'}: `;
            sp.append(st, document.createTextNode(nb.log));
            logs.prepend(sp);
            while (logs.children.length > 2) logs.lastElementChild?.remove();
          }
        }
      });
    }
  } catch {
    // Graceful fallback to static Astro content when offline
  }
}

/* --------------------------------------------------------------------------
   6. Pipeline Section Nav
   -------------------------------------------------------------------------- */
function initPipelineNav() {
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-nav-link]'));
  const stageOut = document.getElementById('rail-stage');
  const mobileStage = document.getElementById('mobile-stage');
  const pipeNodes = Array.from(document.querySelectorAll<HTMLElement>('[data-pipe]'));
  const order = ['FETCH', 'DECODE', 'EXEC', 'MEM', 'WB'];

  const setActive = (id: string, stage: string) => {
    links.forEach((a) => a.classList.toggle('active', a.dataset.navLink === id));
    if (stageOut) stageOut.textContent = stage;
    if (mobileStage) mobileStage.textContent = stage;
    const idx = order.indexOf(stage);
    pipeNodes.forEach((n) => {
      const ni = order.indexOf(n.dataset.pipe || '');
      n.classList.toggle('is-active', ni === idx);
      n.classList.toggle('is-past', ni < idx);
    });
  };

  const sections = links
    .map((a) => ({ el: document.getElementById(a.dataset.navLink || ''), a }))
    .filter((x): x is { el: HTMLElement; a: HTMLAnchorElement } => Boolean(x.el));
  if (!sections.length) return;

  let lockedId: string | null = null;
  let lockTimer: number | null = null;
  let raf = 0;

  const updateActive = () => {
    raf = 0;
    if (lockedId) return;
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 60;
    if (atBottom) {
      const last = sections[sections.length - 1];
      setActive(last.a.dataset.navLink || 'contact', last.a.dataset.stage || 'WB');
      return;
    }
    const anchorY = window.innerHeight * 0.3;
    let current = sections[0];
    for (const s of sections) {
      if (s.el.getBoundingClientRect().top <= anchorY) {
        current = s;
      }
    }
    setActive(current.a.dataset.navLink || 'hero', current.a.dataset.stage || 'FETCH');
  };

  const scheduleUpdate = () => {
    if (!raf) raf = requestAnimationFrame(updateActive);
  };

  links.forEach((a) => {
    a.addEventListener('click', () => {
      const id = a.dataset.navLink || '';
      const stage = a.dataset.stage || 'FETCH';
      if (id) {
        setActive(id, stage);
        lockedId = id;
        if (lockTimer) clearTimeout(lockTimer);
        lockTimer = window.setTimeout(() => { lockedId = null; scheduleUpdate(); }, 750);
      }
    });
  });

  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate, { passive: true });
  updateActive();
}

/* --------------------------------------------------------------------------
   7. Live Oscilloscope Waveform Dividers
   -------------------------------------------------------------------------- */
function initWaveDividers() {
  const canvases = Array.from(document.querySelectorAll<HTMLCanvasElement>('[data-wave-mode]'));
  if (!canvases.length) return;
  const isStatic = reducedMotion();

  canvases.forEach((canvas) => {
    const mode = canvas.dataset.waveMode || 'sine';
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let visible = false, phase = 0, raf = 0;

    const draw = () => {
      const parent = canvas.parentElement;
      const w = Math.max(40, Math.floor(canvas.getBoundingClientRect().width || (parent ? parent.clientWidth - 140 : 240)));
      const h = 30;
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      const styles = getComputedStyle(document.documentElement);
      const lineCol = styles.getPropertyValue('--seam-strong').trim() || '#666';
      const accentCol = styles.getPropertyValue('--orange').trim() || '#ff5a1f';

      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = lineCol;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 2) {
        const t = x * 0.045 + phase;
        let y = h / 2;
        if (mode === 'digital') y = Math.sin(t * 0.85) >= 0 ? 7 : h - 7;
        else if (mode === 'spike') {
          const m = (x + Math.floor(phase * 18)) % 92;
          y = m > 36 && m < 44 ? 4 : m >= 44 && m < 50 ? h - 5 : h / 2 + Math.sin(t * 0.5) * 1.5;
        } else if (mode === 'step') y = Math.round(Math.sin(t * 0.6) * 2) * 4 + h / 2;
        else y = h / 2 + Math.sin(t) * 8 + Math.sin(t * 2.3) * 2;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      const dotX = ((phase * 42) % w + w) % w;
      ctx.fillStyle = accentCol;
      ctx.fillRect(dotX - 2, h / 2 - 2, 4, 4);
    };

    draw();
    window.addEventListener('resize', draw, { passive: true });
    if (isStatic) return;

    const loop = () => { if (!visible) { raf = 0; return; } phase += 0.045; draw(); raf = requestAnimationFrame(loop); };
    new IntersectionObserver((e) => { visible = e[0]?.isIntersecting ?? false; if (visible && !raf) raf = requestAnimationFrame(loop); }).observe(canvas);
  });
}

/* --------------------------------------------------------------------------
   8. Cartridge Deck (Shelf Above + Tabbed Fixed-Height Spec + Drag Down!)
   -------------------------------------------------------------------------- */
function initCartridgeSystem() {
  const dataEl = document.getElementById('projects-data');
  const shelf = document.getElementById('cartridge-shelf');
  if (!dataEl || !shelf) return;

  const builtInProjects: ProjectMeta[] = JSON.parse(dataEl.textContent || '[]');
  const projects: ProjectMeta[] = [...builtInProjects];
  const byId = new Map(projects.map((p) => [p.id, p]));

  const buildCartButton = (p: ProjectMeta): HTMLButtonElement => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cartridge';
    btn.setAttribute('role', 'option');
    btn.setAttribute('aria-selected', 'false');
    btn.dataset.cartId = p.id;
    btn.dataset.cartHidden = p.hidden ? 'true' : 'false';
    btn.style.setProperty('--cart-color', p.shellColor || '#ff5a1f');
    btn.style.setProperty('--cart-ink', p.labelInk || '#f6f4ef');

    const ribs = document.createElement('span');
    ribs.className = 'cart-ribs';
    ribs.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 3; i++) ribs.appendChild(document.createElement('span'));

    const box = document.createElement('span');
    box.className = 'cart-label-box';

    const meta = document.createElement('span');
    meta.className = 'cart-meta-row';
    const mSlot = document.createElement('span'); mSlot.className = 'mono-data'; mSlot.textContent = p.slot || 'CUSTOM';
    const mTag = document.createElement('span'); mTag.className = 'mono-data'; mTag.textContent = p.area || 'PROJECT';
    meta.append(mSlot, mTag);

    const thumbWrap = document.createElement('span');
    thumbWrap.className = 'cart-thumb-wrap';
    const media = safeHref(p.posterUrl || p.mediaUrl);
    if (media) {
      const img = document.createElement('img');
      img.src = media;
      img.alt = '';
      img.className = 'cart-thumb';
      img.loading = 'lazy';
      thumbWrap.appendChild(img);
    } else {
      thumbWrap.style.cssText = 'display:grid;place-items:center;color:#ff6b2b;font-family:monospace;font-size:11px;';
      thumbWrap.textContent = p.codename || 'CUSTOM';
    }

    const title = document.createElement('span'); title.className = 'cart-title'; title.textContent = p.shortTitle || p.title;
    const result = document.createElement('span'); result.className = 'cart-result'; result.textContent = p.oneLineResult || '';
    const tags = document.createElement('span'); tags.className = 'cart-tags';
    (p.tags || []).slice(0, 2).forEach((t) => { const s = document.createElement('span'); s.textContent = t; tags.appendChild(s); });
    box.append(meta, thumbWrap, title, result, tags);

    const grip = document.createElement('span'); grip.className = 'cart-grip'; grip.setAttribute('aria-hidden', 'true'); grip.textContent = `▼ ${p.codename || 'CUSTOM'}`;
    const pins = document.createElement('span'); pins.className = 'cart-gold-pins'; pins.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 6; i++) pins.appendChild(document.createElement('span'));

    btn.append(ribs, box, grip, pins);
    return btn;
  };

  // Tabbed spec sheet switching
  const specTabs = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-spec-tab]'));
  const specPanes = Array.from(document.querySelectorAll<HTMLElement>('[data-spec-pane]'));
  const specBody = document.getElementById('spec-tab-body');
  specTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.specTab;
      specTabs.forEach((t) => {
        const on = t === tab;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', String(on));
      });
      specPanes.forEach((pane) => { pane.hidden = pane.dataset.specPane !== target; });
      if (specBody) specBody.scrollTop = 0;
      playClick();
    });
  });

  const slotLip = document.getElementById('cart-slot-target');
  const slotHint = document.getElementById('slot-hint');
  const insertedTab = document.getElementById('inserted-tab');
  const insertedTabLabel = document.getElementById('inserted-tab-label');
  const consoleUnit = document.getElementById('console-unit');
  const consoleLed = document.getElementById('console-led');
  const cartBadge = document.getElementById('screen-cart-badge');
  const idleEl = document.getElementById('screen-idle');
  const loadingEl = document.getElementById('screen-loading');
  const loadTitle = document.getElementById('load-title');
  const errEl = document.getElementById('screen-error');
  const errMsg = document.getElementById('screen-error-msg');
  const mediaEl = document.getElementById('screen-media-view');
  const runtimeEl = document.getElementById('screen-runtime');
  const modeRow = document.getElementById('display-mode-row');
  const modeRealBtn = document.getElementById('mode-real-btn');
  const modeSimBtn = document.getElementById('mode-sim-btn');
  const btnEject = document.getElementById('btn-eject') as HTMLButtonElement | null;
  const btnReset = document.getElementById('btn-reset') as HTMLButtonElement | null;
  const btnFullscreen = document.getElementById('btn-fullscreen') as HTMLButtonElement | null;
  const modal = document.getElementById('screen-modal');
  const modalBody = document.getElementById('screen-modal-body');
  const modalTitle = document.getElementById('modal-title');
  const toastEl = document.getElementById('unlock-toast');
  const specInsertBtn = document.getElementById('spec-insert-btn') as HTMLButtonElement | null;
  const specRepo = document.getElementById('spec-repo-link') as HTMLAnchorElement | null;
  const specLive = document.getElementById('spec-live-link') as HTMLAnchorElement | null;
  const specDraftBadge = document.getElementById('spec-draft-badge');

  let selectedId = projects.find((p) => !p.hidden)?.id || projects[0]?.id || '';
  let insertedId: string | null = null;
  let activeDisplayMode: 'real' | 'sim' = 'real';
  let activeDemo: DemoHandle | null = null;
  let bootTimer: number | null = null;
  let secretsUnlocked = false;

  const cartBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-cart-id]'));

  function renderSpec(p: ProjectMeta) {
    const setText = (id: string, txt: string) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    setText('spec-slot', p.slot);
    setText('spec-area', p.area);
    setText('spec-type', p.type.toUpperCase());
    setText('spec-title', p.title);
    setText('spec-result', p.oneLineResult);
    setText('spec-problem', p.problem);
    setText('spec-role', p.role);
    setText('spec-design', p.design);
    setText('spec-change', p.wouldChange);
    if (specDraftBadge) specDraftBadge.hidden = !p.isLocalDraft;
    if (specInsertBtn) {
      specInsertBtn.dataset.targetId = p.id;
      specInsertBtn.textContent = insertedId === p.id ? 'Eject Cartridge ⏏' : 'Insert Cartridge ↵';
    }
    if (specRepo) { specRepo.hidden = !p.repoUrl; if (p.repoUrl) specRepo.href = p.repoUrl; }
    if (specLive) { specLive.hidden = !p.liveUrl; if (p.liveUrl) specLive.href = p.liveUrl; }

    const metrics = document.getElementById('spec-metrics');
    if (metrics) {
      metrics.innerHTML = '';
      (p.results || []).forEach((r) => {
        const cell = document.createElement('div');
        cell.className = 'metric-cell hw-panel-inset';
        const l = document.createElement('span'); l.className = 'mono-label'; l.textContent = r.label;
        const v = document.createElement('strong'); v.className = 'mono-data'; v.textContent = r.value;
        cell.append(l, v); metrics.appendChild(cell);
      });
    }
    const tags = document.getElementById('spec-tags');
    if (tags) {
      tags.innerHTML = '';
      (p.tags || []).forEach((t) => { const s = document.createElement('span'); s.className = 'tag'; s.textContent = t; tags.appendChild(s); });
    }
    if (specBody) specBody.scrollTop = 0;
  }

  function selectCartridge(id: string) {
    const p = byId.get(id);
    if (!p) return;
    selectedId = id;
    cartBtns.forEach((b) => {
      const on = b.dataset.cartId === id;
      b.classList.toggle('is-selected', on);
      b.setAttribute('aria-selected', String(on));
    });
    renderSpec(p);
  }

  function cleanupDemo() {
    if (bootTimer) { clearTimeout(bootTimer); bootTimer = null; }
    if (activeDemo) { try { activeDemo.destroy(); } catch {} activeDemo = null; }
    if (mediaEl) mediaEl.innerHTML = '';
  }

  function showModal(open: boolean) {
    if (!modal || !modalBody || !runtimeEl || !mediaEl) return;
    if (open) {
      if (!insertedId) return;
      const p = byId.get(insertedId);
      if (modalTitle && p) modalTitle.textContent = `${p.codename} · ${p.shortTitle}`;
      modalBody.appendChild(activeDisplayMode === 'real' && !mediaEl.hidden ? mediaEl : runtimeEl);
      modal.hidden = false;
      document.body.style.overflow = 'hidden';
    } else {
      const vp = document.getElementById('screen-viewport');
      if (vp) vp.append(mediaEl, runtimeEl);
      modal.hidden = true;
      document.body.style.overflow = '';
    }
  }

  async function mountSim(p: ProjectMeta) {
    if (!runtimeEl || !mediaEl || !errEl) return;
    mediaEl.hidden = true;
    runtimeEl.hidden = false;
    errEl.hidden = true;
    if (activeDemo) { try { activeDemo.destroy(); } catch {} activeDemo = null; }
    busDmaState = 'SIM RUN'; busDmaLevel = 0.72;

    if (p.demoId === 'stack16' || p.demoId === 'freedoom') {
      const games = await import('./games');
      activeDemo = p.demoId === 'stack16' ? games.mountStack16(runtimeEl) : games.mountFreedoom(runtimeEl);
      return;
    }
    const demos = await import('./demos');
    switch (p.demoId) {
      case 'pyrocore': activeDemo = demos.mountPyroCore(runtimeEl); break;
      case 'shrikefly': activeDemo = demos.mountShrikeFly(runtimeEl); break;
      case 'quantum-shrike': activeDemo = demos.mountQuantumShrike(runtimeEl); break;
      case 'shrikenigma': activeDemo = demos.mountShrikeEnigma(runtimeEl); break;
      case 'shrike-scope': activeDemo = demos.mountShrikeScope(runtimeEl); break;
      case 'shrike-print': activeDemo = demos.mountShrikePrint(runtimeEl); break;
      case 'dancing-crab': activeDemo = demos.mountDancingCrab(runtimeEl); break;
      default: {
        runtimeEl.innerHTML = '';
        const box = document.createElement('div');
        box.style.cssText = 'height:100%;display:grid;place-items:center;padding:18px;text-align:center;font-family:"IBM Plex Mono",monospace;color:#f4f7fb;font-size:11px;gap:8px;background:radial-gradient(circle at 50% 40%,#172434,#0b1119 72%);';
        const inner = document.createElement('div');
        const cn = document.createElement('strong');
        cn.style.cssText = 'color:#ff6b2b;display:block;font-size:14px;margin-bottom:6px;letter-spacing:0.06em;';
        cn.textContent = p.codename;
        const res = document.createElement('div');
        res.style.cssText = 'color:#cbd5e1;font-size:10px;line-height:1.45;margin-bottom:10px;';
        res.textContent = p.oneLineResult;
        inner.append(cn, res);
        const safeUrl = (u: string | null) => u && /^(https?:\/\/|\/)/i.test(u) ? u : '';
        const linkUrl = safeUrl(p.liveUrl) || safeUrl(p.repoUrl);
        if (linkUrl) {
          const a = document.createElement('a');
          a.href = linkUrl;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          const isLive = Boolean(safeUrl(p.liveUrl));
          a.style.cssText = `display:inline-block;padding:5px 11px;border:1.5px solid ${isLive ? '#38bdf8' : '#38e58d'};color:${isLive ? '#38bdf8' : '#38e58d'};text-decoration:none;border-radius:4px;font-size:10px;`;
          a.textContent = isLive ? 'Live site ↗' : 'Source ↗';
          inner.appendChild(a);
        }
        box.appendChild(inner);
        runtimeEl.appendChild(box);
      }
    }
  }

  function showRealMedia(p: ProjectMeta) {
    if (!mediaEl || !runtimeEl || !errEl || !p.mediaUrl) return;
    if (!/^(https?:\/\/|\/)/i.test(p.mediaUrl)) return;
    if (activeDemo) { try { activeDemo.destroy(); } catch {} activeDemo = null; }
    runtimeEl.hidden = true;
    errEl.hidden = true;
    mediaEl.hidden = false;
    busDmaState = 'MEDIA'; busDmaLevel = 0.56;

    const isVideo = p.mediaIsVideo || /\.(mp4|webm|mov)(\?|$)/i.test(p.mediaUrl);
    mediaEl.innerHTML = '';
    if (isVideo) {
      const vid = document.createElement('video');
      vid.src = p.mediaUrl;
      if (p.posterUrl && /^(https?:\/\/|\/)/i.test(p.posterUrl)) vid.poster = p.posterUrl;
      vid.autoplay = true; vid.loop = true; vid.muted = true; vid.playsInline = true; vid.controls = true;
      mediaEl.appendChild(vid);
    } else {
      const img = document.createElement('img');
      img.src = p.mediaUrl;
      img.alt = p.mediaCaption || p.title;
      mediaEl.appendChild(img);
    }
    if (p.mediaCaption) {
      const cap = document.createElement('div');
      cap.className = 'screen-media-caption';
      cap.textContent = p.mediaCaption;
      mediaEl.appendChild(cap);
    }
  }

  function setDisplayMode(mode: 'real' | 'sim') {
    if (!insertedId) return;
    const p = byId.get(insertedId);
    if (!p) return;
    activeDisplayMode = mode;
    modeRealBtn?.classList.toggle('is-on', mode === 'real');
    modeSimBtn?.classList.toggle('is-on', mode === 'sim');
    if (mode === 'real' && p.mediaUrl) showRealMedia(p);
    else mountSim(p).catch((err) => { if (errEl && errMsg) { errEl.hidden = false; errMsg.textContent = String(err); } });
    playClick();
  }

  function finishBoot(p: ProjectMeta) {
    if (bootTimer) { clearTimeout(bootTimer); bootTimer = null; }
    if (!loadingEl || !errEl) return;
    loadingEl.hidden = true;
    errEl.hidden = true;

    const hasMedia = Boolean(p.mediaUrl);
    const hasSim = Boolean(p.demoId);
    if (modeRow) modeRow.hidden = !(hasMedia && hasSim);

    if (hasMedia) {
      activeDisplayMode = 'real';
      modeRealBtn?.classList.add('is-on');
      modeSimBtn?.classList.remove('is-on');
      showRealMedia(p);
    } else {
      activeDisplayMode = 'sim';
      mountSim(p).catch((err) => {
        if (errEl && errMsg) { errEl.hidden = false; errMsg.textContent = err instanceof Error ? err.message : 'Boot error.'; }
      });
    }
  }

  let activeSlotCleanup: (() => void) | null = null;
  const slotCavity = slotLip?.querySelector<HTMLElement>('.slot-cavity') || null;

  function playSlotInjectionAnimation(sourceBtn: HTMLButtonElement | undefined, onSeated: () => void) {
    if (activeSlotCleanup) { activeSlotCleanup(); activeSlotCleanup = null; }
    if (!sourceBtn || !slotLip || reducedMotion()) { onSeated(); return; }

    const cavityRect = (slotCavity || slotLip).getBoundingClientRect();
    const srcRect = sourceBtn.getBoundingClientRect();
    const ghostW = Math.min(srcRect.width * 0.92, Math.max(120, cavityRect.width - 14));
    const scale = ghostW / Math.max(1, srcRect.width);
    const ghostH = srcRect.height * scale;
    const alignLeft = cavityRect.left + (cavityRect.width - ghostW) / 2;
    const hoverTop = cavityRect.top - ghostH - 12;

    // Step 1: smooth flight from exact shelf position straight to centered above the slot mouth
    const flyer = sourceBtn.cloneNode(true) as HTMLElement;
    flyer.setAttribute('aria-hidden', 'true');
    const cColor = sourceBtn.style.getPropertyValue('--cart-color');
    const cInk = sourceBtn.style.getPropertyValue('--cart-ink');
    flyer.style.cssText = `position:fixed;left:${srcRect.left}px;top:${srcRect.top}px;width:${srcRect.width}px;height:${srcRect.height}px;pointer-events:none;z-index:72;margin:0;transform-origin:top left;--cart-color:${cColor};--cart-ink:${cInk};box-shadow:0 24px 48px rgba(0,0,0,0.52);will-change:transform;`;
    document.body.appendChild(flyer);

    let clipHost: HTMLElement | null = null;
    let currentAnim: Animation | null = null;
    let cancelled = false;

    const cleanup = () => {
      cancelled = true;
      currentAnim?.cancel();
      flyer.remove();
      clipHost?.remove();
      slotCavity?.classList.remove('is-seating');
    };
    activeSlotCleanup = cleanup;

    const dx = alignLeft - srcRect.left;
    const dy = hoverTop - srcRect.top;
    const offScreen = srcRect.width === 0 || srcRect.bottom < 0 || srcRect.top > window.innerHeight;

    const startSlotDrop = () => {
      if (cancelled) return;
      flyer.remove();
      const liveCavity = (slotCavity || slotLip).getBoundingClientRect();
      const liveLeft = liveCavity.left + (liveCavity.width - ghostW) / 2;

      // Step 2: real clipped portal mask aligned strictly to the slot mouth bottom edge
      // so the cartridge slides seamlessly INSIDE the dark cavity with zero gap!
      clipHost = document.createElement('div');
      clipHost.setAttribute('aria-hidden', 'true');
      const maskTop = Math.max(0, liveCavity.top - ghostH - 22);
      const maskBottom = liveCavity.bottom - 2;
      clipHost.style.cssText = `position:fixed;left:${liveLeft - 10}px;top:${maskTop}px;width:${ghostW + 20}px;height:${Math.max(40, maskBottom - maskTop)}px;overflow:hidden;pointer-events:none;z-index:72;`;

      const dropper = sourceBtn.cloneNode(true) as HTMLElement;
      dropper.setAttribute('aria-hidden', 'true');
      dropper.style.cssText = `position:absolute;left:10px;top:${Math.max(0, liveCavity.top - maskTop - ghostH - 12)}px;width:${ghostW}px;height:${ghostH}px;pointer-events:none;margin:0;--cart-color:${cColor};--cart-ink:${cInk};box-shadow:0 18px 34px rgba(0,0,0,0.48);will-change:transform;`;
      clipHost.appendChild(dropper);
      document.body.appendChild(clipHost);
      slotCavity?.classList.add('is-seating');

      const dropDist = liveCavity.bottom - (liveCavity.top - ghostH - 12) - 8;
      currentAnim = dropper.animate(
        [
          { transform: 'translateY(0px) scale(1)', easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
          { transform: `translateY(${Math.round(dropDist * 0.48)}px) scale(0.99)`, offset: 0.46, easing: 'ease-out' },
          { transform: `translateY(${Math.round(dropDist * 0.44)}px) scale(0.99)`, offset: 0.6, easing: 'cubic-bezier(0.55, 0, 0.85, 0.25)' },
          { transform: `translateY(${Math.round(dropDist)}px) scale(0.985)` },
        ],
        { duration: 340, fill: 'forwards' }
      );
      currentAnim.onfinish = () => {
        if (cancelled) return;
        // Seat the physical tab immediately BEFORE removing the dropper so zero frame ever blinks empty
        onSeated();
        slotCavity?.classList.remove('is-seating');
        clipHost?.remove();
        clipHost = null;
        if (activeSlotCleanup === cleanup) activeSlotCleanup = null;
      };
    };

    if (offScreen) {
      startSlotDrop();
      return;
    }

    currentAnim = flyer.animate(
      [
        { transform: 'translate(0px, 0px) scale(1)' },
        { transform: `translate(${(dx * 0.35).toFixed(1)}px, ${(Math.min(dy * 0.25, -20)).toFixed(1)}px) scale(1.03)`, offset: 0.36 },
        { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${scale.toFixed(3)})` },
      ],
      { duration: 240, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
    );
    currentAnim.onfinish = startSlotDrop;
  }

  function insertCartridge(id: string) {
    const p = byId.get(id);
    if (!p) return;
    selectCartridge(id);
    cleanupDemo();
    showModal(false);

    insertedId = id;
    busDmaState = 'DMA LOAD'; busDmaLevel = 0.94;
    const srcBtn = cartBtns.find((b) => b.dataset.cartId === id);
    cartBtns.forEach((b) => b.classList.toggle('is-inserted', b.dataset.cartId === id));
    if (consoleUnit) {
      const col = srcBtn?.style.getPropertyValue('--cart-color') || '#22242a';
      consoleUnit.style.setProperty('--active-cart-color', col);
    }

    if (idleEl) idleEl.hidden = true;
    if (errEl) errEl.hidden = true;
    if (mediaEl) mediaEl.hidden = true;
    if (runtimeEl) runtimeEl.hidden = true;
    if (modeRow) modeRow.hidden = true;

    playSlotInjectionAnimation(srcBtn, () => {
      if (consoleUnit) {
        consoleUnit.classList.remove('is-shaking');
        void consoleUnit.offsetWidth;
        consoleUnit.classList.add('is-shaking');
      }
      if (insertedTab && insertedTabLabel && slotHint) {
        insertedTab.hidden = false;
        insertedTabLabel.textContent = `${p.codename} LOADED`;
        slotHint.style.opacity = '0';
      }
      consoleLed?.setAttribute('data-on', 'true');
      if (cartBadge) cartBadge.textContent = p.codename;
      if (btnEject) btnEject.disabled = false;
      if (btnReset) btnReset.disabled = false;
      if (btnFullscreen) btnFullscreen.disabled = false;
      if (specInsertBtn) specInsertBtn.textContent = 'Eject Cartridge ⏏';
      playCartridgeClick();
      if (loadingEl) { loadingEl.hidden = false; if (loadTitle) loadTitle.textContent = `LOADING ${p.codename}...`; }
      const delay = reducedMotion() ? 20 : 180;
      bootTimer = window.setTimeout(() => finishBoot(p), delay);
    });
  }

  // Single persistent skip listener — never leaks stale closures across cartridge swaps
  document.getElementById('skip-insert-btn')?.addEventListener('click', () => {
    const p = insertedId ? byId.get(insertedId) : null;
    if (p) finishBoot(p);
  });

  function ejectCartridge() {
    if (activeSlotCleanup) { activeSlotCleanup(); activeSlotCleanup = null; }
    if (!insertedId) return;
    cleanupDemo();
    showModal(false);
    insertedId = null;
    busDmaState = 'IDLE'; busDmaLevel = 0.08;
    cartBtns.forEach((b) => b.classList.remove('is-inserted'));
    if (insertedTab && slotHint) { insertedTab.hidden = true; slotHint.style.opacity = '1'; }
    consoleLed?.setAttribute('data-on', 'false');
    if (cartBadge) cartBadge.textContent = 'STANDBY';
    if (idleEl) idleEl.hidden = false;
    if (loadingEl) loadingEl.hidden = true;
    if (errEl) errEl.hidden = true;
    if (mediaEl) { mediaEl.hidden = true; mediaEl.innerHTML = ''; }
    if (runtimeEl) { runtimeEl.hidden = true; runtimeEl.innerHTML = ''; }
    if (modeRow) modeRow.hidden = true;
    if (btnEject) btnEject.disabled = true;
    if (btnReset) btnReset.disabled = true;
    if (btnFullscreen) btnFullscreen.disabled = true;
    if (specInsertBtn) specInsertBtn.textContent = 'Insert Cartridge ↵';
    playEject();
  }

  modeRealBtn?.addEventListener('click', () => setDisplayMode('real'));
  modeSimBtn?.addEventListener('click', () => setDisplayMode('sim'));

  // Click OR drag DOWN from the shelf into the slot directly below
  cartBtns.forEach((btn) => {
    const id = btn.dataset.cartId || '';
    let startY = 0, startX = 0, dragging = false;
    btn.addEventListener('click', () => {
      if (dragging) return;
      if (insertedId === id) { if (window.innerWidth <= 680) showModal(true); return; }
      insertCartridge(id);
    });
    btn.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return;
      startX = e.clientX; startY = e.clientY; dragging = false;
      let ghost: HTMLElement | null = null;
      const onMove = (ev: PointerEvent) => {
        const dy = ev.clientY - startY, dx = ev.clientX - startX;
        if (dy > 18 && Math.abs(dy) > Math.abs(dx)) {
          if (!dragging) {
            dragging = true;
            const rect = btn.getBoundingClientRect();
            ghost = btn.cloneNode(true) as HTMLElement;
            ghost.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px;pointer-events:none;z-index:60;opacity:0.94;transform:rotate(-2deg) scale(1.03);margin:0;transition:none;--cart-color:${btn.style.getPropertyValue('--cart-color')};--cart-ink:${btn.style.getPropertyValue('--cart-ink')};`;
            document.body.appendChild(ghost);
            btn.style.opacity = '0.35';
          }
          if (ghost) ghost.style.transform = `translate(${dx * 0.45}px, ${dy}px) rotate(${Math.max(-6, Math.min(6, dx * 0.04))}deg) scale(0.95)`;
          slotLip?.classList.add('is-drop-ready');
        }
      };
      const onUp = (ev: PointerEvent) => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        slotLip?.classList.remove('is-drop-ready');
        if (ghost) { ghost.remove(); ghost = null; }
        btn.style.opacity = '';
        if (dragging && ev.clientY - startY > 72) insertCartridge(id);
        window.setTimeout(() => { dragging = false; }, 40);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
  });

  specInsertBtn?.addEventListener('click', () => {
    const id = specInsertBtn.dataset.targetId || selectedId;
    if (insertedId === id) ejectCartridge(); else insertCartridge(id);
  });
  btnEject?.addEventListener('click', ejectCartridge);
  btnReset?.addEventListener('click', () => insertedId && insertCartridge(insertedId));
  btnFullscreen?.addEventListener('click', () => showModal(true));
  document.getElementById('modal-close-btn')?.addEventListener('click', () => showModal(false));
  document.getElementById('modal-reset-btn')?.addEventListener('click', () => insertedId && insertCartridge(insertedId));
  document.getElementById('retry-boot-btn')?.addEventListener('click', () => insertedId && insertCartridge(insertedId));
  modal?.addEventListener('click', (e) => { if (e.target === modal) showModal(false); });

  document.getElementById('shelf-prev')?.addEventListener('click', () => shelf.scrollBy({ left: -220, behavior: reducedMotion() ? 'auto' : 'smooth' }));
  document.getElementById('shelf-next')?.addEventListener('click', () => shelf.scrollBy({ left: 220, behavior: reducedMotion() ? 'auto' : 'smooth' }));

  shelf.addEventListener('keydown', (e) => {
    const visible = cartBtns.filter((b) => !b.hidden);
    const idx = visible.findIndex((b) => b.dataset.cartId === selectedId);
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = visible[(idx + 1) % visible.length];
      if (next?.dataset.cartId) { selectCartridge(next.dataset.cartId); next.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' }); }
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = visible[(idx - 1 + visible.length) % visible.length];
      if (prev?.dataset.cartId) { selectCartridge(prev.dataset.cartId); prev.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' }); }
    } else if ((e.key === 'Enter' || e.key === ' ') && selectedId) {
      e.preventDefault(); insertCartridge(selectedId);
    }
  });

  const triggerPad = (btn: PadButton) => { playClick(); activeDemo?.onPad(btn); };
  document.querySelectorAll<HTMLButtonElement>('[data-pad]').forEach((el) => {
    el.addEventListener('click', () => { const p = el.dataset.pad as PadButton; if (p) triggerPad(p); });
  });

  const KEY_TO_PAD: Record<string, PadButton> = {
    ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down',
    ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right',
    x: 'a', X: 'a', j: 'a', J: 'a', z: 'b', Z: 'b', k: 'b', K: 'b', Enter: 'start', Shift: 'select',
  };

  const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let konamiPos = 0, ledTaps = 0, ledTimer: number | null = null;

  const secretBanner = document.getElementById('secret-banner');
  const secretBannerMsg = document.getElementById('secret-banner-msg');

  let toastClearTimer: number | null = null;
  function flashToast(txt: string, ms = 2400) {
    if (!toastEl) return;
    toastEl.textContent = txt;
    if (toastClearTimer) clearTimeout(toastClearTimer);
    toastClearTimer = window.setTimeout(() => { if (toastEl) toastEl.textContent = ''; }, ms);
  }

  function unlockSecrets() {
    if (secretsUnlocked) {
      if (secretBanner) secretBanner.hidden = false;
      return;
    }
    secretsUnlocked = true;
    cartBtns.forEach((b) => { if (b.dataset.cartHidden === 'true') b.hidden = false; });
    const note = document.getElementById('secret-status-note');
    if (note) note.textContent = ' · +2 BONUS';
    flashToast('UNLOCKED', 2600);
    if (secretBanner && secretBannerMsg) {
      secretBannerMsg.textContent = 'STACK-16 (block puzzle) and RAY-80 (3D raycaster) added.';
      secretBanner.hidden = false;
    }
    playUnlock();
  }

  document.getElementById('play-stack16-btn')?.addEventListener('click', () => {
    if (secretBanner) secretBanner.hidden = true;
    document.getElementById('projects')?.scrollIntoView({ behavior: 'instant' });
    insertCartridge('stack16');
  });
  document.getElementById('play-freedoom-btn')?.addEventListener('click', () => {
    if (secretBanner) secretBanner.hidden = true;
    document.getElementById('projects')?.scrollIntoView({ behavior: 'instant' });
    insertCartridge('freedoom');
  });
  document.getElementById('close-secret-banner')?.addEventListener('click', () => {
    if (secretBanner) secretBanner.hidden = true;
  });

  document.getElementById('power-led-btn')?.addEventListener('click', () => {
    ledTaps++;
    if (ledTimer) clearTimeout(ledTimer);
    ledTimer = window.setTimeout(() => { ledTaps = 0; }, 3000);
    if (!secretsUnlocked && ledTaps >= 4 && ledTaps < 7) flashToast(`${ledTaps}/7`, 1400);
    if (ledTaps >= 7) {
      unlockSecrets();
      ledTaps = 0;
    }
    playClick();
  });

  window.addEventListener('keydown', (e) => {
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const kNorm = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (kNorm === KONAMI[konamiPos]) { konamiPos++; if (konamiPos === KONAMI.length) { unlockSecrets(); konamiPos = 0; } }
    else konamiPos = kNorm === KONAMI[0] ? 1 : 0;

    if (e.key === 'Escape') {
      if (modal && !modal.hidden) showModal(false);
      else if (insertedId) ejectCartridge();
      return;
    }
    if (insertedId === 'shrikenigma' && activeDemo?.onKey && /^[a-zA-Z]$/.test(e.key)) { activeDemo.onKey(e.key); return; }
    if (activeDemo?.onKey && (e.key === 'm' || e.key === 'M' || e.key === 'Backspace')) { activeDemo.onKey(e.key); return; }
    if (e.key === ' ' && insertedId && activeDisplayMode === 'sim') {
      e.preventDefault();
      if (activeDemo?.onKey && insertedId === 'dancing-crab') { activeDemo.onKey(' '); return; }
      const targetPad: PadButton = insertedId === 'pyrocore' ? 'a' : 'b';
      document.querySelectorAll(`[data-pad="${targetPad}"]`).forEach((b) => b.classList.add('is-pressed'));
      triggerPad(targetPad);
      return;
    }

    const pad = KEY_TO_PAD[e.key];
    if (pad) {
      document.querySelectorAll(`[data-pad="${pad}"]`).forEach((b) => b.classList.add('is-pressed'));
      if (insertedId && e.key.startsWith('Arrow')) e.preventDefault();
      if (insertedId && activeDisplayMode === 'sim') activeDemo?.onPad(pad);
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.key === ' ') {
      document.querySelectorAll('[data-pad="a"], [data-pad="b"]').forEach((b) => b.classList.remove('is-pressed'));
    }
    const pad = KEY_TO_PAD[e.key];
    if (pad) document.querySelectorAll(`[data-pad="${pad}"]`).forEach((b) => b.classList.remove('is-pressed'));
  });

  window.addEventListener('portfolio:select-cart', (e) => {
    const id = (e as CustomEvent<{ id: string }>).detail?.id;
    if (id && byId.has(id)) {
      selectCartridge(id);
      document.getElementById('projects')?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' });
    }
  });

  window.addEventListener('portfolio:d1-projects', (e) => {
    const list = (e as CustomEvent<ProjectMeta[]>).detail || [];
    list.forEach((p) => {
      const existing = shelf.querySelector<HTMLButtonElement>(`[data-cart-id="${CSS.escape(p.id)}"]`);
      byId.set(p.id, p);
      if (p.hidden) {
        if (existing) existing.hidden = true;
        return;
      }
      if (existing) {
        existing.hidden = false;
        existing.style.setProperty('--cart-color', p.shellColor || '#ff5a1f');
        existing.style.setProperty('--cart-ink', p.labelInk || '#f6f4ef');
        const t = existing.querySelector('.cart-title'); if (t) t.textContent = p.shortTitle || p.title;
        const r = existing.querySelector('.cart-result'); if (r) r.textContent = p.oneLineResult || '';
      } else {
        const btn = buildCartButton(p);
        btn.addEventListener('click', () => {
          selectCartridge(p.id);
          playClick();
        });
        shelf.appendChild(btn);
      }
    });
  });

  window.addEventListener('portfolio:insert-cart', (e) => {
    const id = (e as CustomEvent<{ id: string }>).detail?.id;
    if (id && byId.has(id)) {
      document.getElementById('projects')?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' });
      insertCartridge(id);
    }
  });

  document.getElementById('copy-email-btn')?.addEventListener('click', (e) => {
    const btn = e.currentTarget as HTMLButtonElement;
    const email = btn.dataset.email || '';
    navigator.clipboard?.writeText(email).then(() => {
      btn.textContent = 'Copied!';
      setTimeout(() => { btn.textContent = 'Copy email'; }, 1600);
    }).catch(() => { btn.textContent = email; });
    playClick();
  });
}

function initGithubRepoToggle() {
  const btn = document.getElementById('gh-toggle-all') as HTMLButtonElement | null;
  const grid = document.getElementById('gh-repos-grid');
  if (!btn || !grid) return;
  const extras = Array.from(grid.querySelectorAll<HTMLElement>('.is-extra-repo'));
  const totalCount = grid.querySelectorAll('[href]').length;
  btn.addEventListener('click', () => {
    const expanded = btn.dataset.expanded === 'true';
    const next = !expanded;
    extras.forEach((el) => { el.hidden = !next; });
    btn.dataset.expanded = String(next);
    btn.textContent = next ? 'Show fewer ↑' : `Show all ${totalCount} repositories ↓`;
    playClick();
  });
}

/* Boot */
initCircuitBg();
initShellControls();
initSpecularLight();
initSystemBus();
initReveals();
initSiliconHero();
initSystemsViz();
initTabsAndCustomContent();
initGithubRepoToggle();
initPipelineNav();
initWaveDividers();
initCartridgeSystem();
initLiveD1Sync();
