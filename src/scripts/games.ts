import type { DemoHandle, PadButton } from './demos';
import { playClick } from './sfx';

const BG = '#0d141d';
const INK = '#f4f7fb';
const DIM = '#7e93aa';

/* Full-color tetromino palette for STACK-16 */
const COLORS = ['', '#38bdf8', '#fbbf24', '#c084fc', '#ff6b2b', '#3b82f6', '#38e58d', '#ff453a'];
const PIECES = [
  { id: 1, m: [[1, 1, 1, 1]] },
  { id: 2, m: [[1, 1], [1, 1]] },
  { id: 3, m: [[0, 1, 0], [1, 1, 1]] },
  { id: 4, m: [[1, 0, 0], [1, 1, 1]] },
  { id: 5, m: [[0, 0, 1], [1, 1, 1]] },
  { id: 6, m: [[0, 1, 1], [1, 1, 0]] },
  { id: 7, m: [[1, 1, 0], [0, 1, 1]] },
];

function rotateCW(mat: number[][]): number[][] {
  const h = mat.length, w = mat[0].length;
  const out = Array.from({ length: w }, () => new Array(h).fill(0));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[x][h - 1 - y] = mat[y][x];
  return out;
}

export function mountStack16(mount: HTMLElement): DemoHandle {
  mount.innerHTML = '';
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 240;
  canvas.style.cssText = 'width:100%;height:100%;display:block;image-rendering:pixelated;';
  mount.appendChild(canvas);
  const ctx = canvas.getContext('2d')!;

  const COLS = 10, ROWS = 18, CELL = 12, OX = 76, OY = 12;
  let board: number[][] = [];
  let piece = { id: 1, m: [[1]] };
  let nextP = { id: 1, m: [[1]] };
  let px = 3, py = 0, score = 0, lines = 0, level = 1, paused = false, gameOver = false, dropAcc = 0, last = 0, raf = 0;

  const rnd = () => {
    const p = PIECES[Math.floor(Math.random() * PIECES.length)];
    return { id: p.id, m: p.m.map((r) => [...r]) };
  };

  function collides(mat: number[][], tx: number, ty: number): boolean {
    for (let y = 0; y < mat.length; y++) for (let x = 0; x < mat[y].length; x++) {
      if (!mat[y][x]) continue;
      const nx = tx + x, ny = ty + y;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
    return false;
  }

  function spawn() {
    piece = nextP; nextP = rnd();
    px = Math.floor((COLS - piece.m[0].length) / 2); py = 0;
    if (collides(piece.m, px, py)) gameOver = true;
  }

  function reset() {
    board = Array.from({ length: ROWS }, () => new Array(COLS).fill(0));
    score = 0; lines = 0; level = 1; paused = false; gameOver = false;
    nextP = rnd(); spawn();
  }

  function lock() {
    for (let y = 0; y < piece.m.length; y++) for (let x = 0; x < piece.m[y].length; x++) {
      if (piece.m[y][x] && py + y >= 0) board[py + y][px + x] = piece.id;
    }
    let cleared = 0;
    for (let y = ROWS - 1; y >= 0; y--) {
      if (board[y].every(Boolean)) { board.splice(y, 1); board.unshift(new Array(COLS).fill(0)); cleared++; y++; }
    }
    if (cleared) { lines += cleared; score += [0, 100, 300, 500, 800][cleared] * level; level = 1 + Math.floor(lines / 8); playClick(); }
    spawn();
  }

  const move = (dx: number, dy: number) => (!collides(piece.m, px + dx, py + dy) ? ((px += dx), (py += dy), true) : false);
  const rotate = () => {
    const rot = rotateCW(piece.m);
    for (const kick of [0, -1, 1, -2, 2]) {
      if (!collides(rot, px + kick, py)) { piece.m = rot; px += kick; playClick(); return; }
    }
  };
  const hardDrop = () => { while (move(0, 1)) score += 2; lock(); };

  function draw(now: number) {
    raf = requestAnimationFrame(draw);
    const dt = last ? Math.min(80, now - last) : 16;
    last = now;
    if (!paused && !gameOver) {
      dropAcc += dt;
      if (dropAcc >= Math.max(120, 680 - (level - 1) * 58)) { dropAcc = 0; if (!move(0, 1)) lock(); }
    }

    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, 320, 240);
    ctx.fillStyle = '#090e15';
    ctx.fillRect(OX, OY, COLS * CELL, ROWS * CELL);
    ctx.strokeStyle = '#33465c';
    ctx.lineWidth = 2;
    ctx.strokeRect(OX - 2, OY - 2, COLS * CELL + 4, ROWS * CELL + 4);

    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const c = board[y][x];
      if (c) {
        ctx.fillStyle = COLORS[c];
        ctx.fillRect(OX + x * CELL + 1, OY + y * CELL + 1, CELL - 2, CELL - 2);
      }
    }

    let gy = py;
    while (!collides(piece.m, px, gy + 1)) gy++;
    ctx.strokeStyle = COLORS[piece.id];
    ctx.lineWidth = 1;
    for (let y = 0; y < piece.m.length; y++) for (let x = 0; x < piece.m[y].length; x++) {
      if (piece.m[y][x]) ctx.strokeRect(OX + (px + x) * CELL + 2, OY + (gy + y) * CELL + 2, CELL - 4, CELL - 4);
    }
    ctx.fillStyle = COLORS[piece.id];
    for (let y = 0; y < piece.m.length; y++) for (let x = 0; x < piece.m[y].length; x++) {
      if (piece.m[y][x]) ctx.fillRect(OX + (px + x) * CELL + 1, OY + (py + y) * CELL + 1, CELL - 2, CELL - 2);
    }

    ctx.fillStyle = '#ff6b2b';
    ctx.font = 'bold 10px "Silkscreen", monospace';
    ctx.fillText('STACK', 12, 26);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('16', 12, 40);
    ctx.fillStyle = INK;
    ctx.font = '9px "IBM Plex Mono", monospace';
    ctx.fillText('SCORE', 214, 28); ctx.fillStyle = '#fbbf24'; ctx.fillText(String(score), 214, 42);
    ctx.fillStyle = INK;
    ctx.fillText('LINES', 214, 68); ctx.fillStyle = '#38e58d'; ctx.fillText(String(lines), 214, 82);
    ctx.fillStyle = INK; ctx.fillText(`LV ${level}`, 214, 108);
    ctx.fillText('NEXT', 214, 134);
    ctx.fillStyle = COLORS[nextP.id];
    nextP.m.forEach((row, ry) => row.forEach((val, rx) => { if (val) ctx.fillRect(214 + rx * 10, 142 + ry * 10, 8, 8); }));
    ctx.fillStyle = DIM;
    ctx.font = '8px "IBM Plex Mono", monospace';
    ctx.fillText('←/→:MOVE', 10, 174);
    ctx.fillText('↑/X:ROT', 10, 188);
    ctx.fillText('SPC:DROP', 10, 202);
    ctx.fillText('ENT:PAUSE', 10, 216);

    if (paused || gameOver) {
      ctx.fillStyle = 'rgba(13, 20, 29, 0.92)';
      ctx.fillRect(OX + 6, 86, COLS * CELL - 12, 46);
      ctx.strokeStyle = '#ff6b2b';
      ctx.strokeRect(OX + 6, 86, COLS * CELL - 12, 46);
      ctx.fillStyle = INK;
      ctx.font = 'bold 10px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(gameOver ? 'GAME OVER' : 'PAUSED', OX + (COLS * CELL) / 2, 106);
      ctx.font = '8px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(gameOver ? 'ENTER / START' : 'ENTER TO RESUME', OX + (COLS * CELL) / 2, 122);
      ctx.textAlign = 'left';
    }
  }

  reset();
  raf = requestAnimationFrame(draw);

  return {
    onPad(btn: PadButton) {
      if (btn === 'start') { if (gameOver) reset(); else paused = !paused; return; }
      if (gameOver) { if (btn === 'a') reset(); return; }
      if (paused) return;
      if (btn === 'left') move(-1, 0);
      else if (btn === 'right') move(1, 0);
      else if (btn === 'down') { if (move(0, 1)) score += 1; }
      else if (btn === 'up' || btn === 'a') rotate();
      else if (btn === 'b') hardDrop();
    },
    destroy() { cancelAnimationFrame(raf); mount.innerHTML = ''; },
  };
}

/* Bonus 2: RAY-80 — 80-Ray 2D Grid Raycaster */
export function mountFreedoom(mount: HTMLElement): DemoHandle {
  mount.innerHTML = '';
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 240;
  canvas.style.cssText = 'width:100%;height:100%;display:block;image-rendering:pixelated;';
  mount.appendChild(canvas);
  const ctx = canvas.getContext('2d')!;

  const MAP = [
    '1111111111',
    '1000002001',
    '1022000001',
    '1010001001',
    '1000001001',
    '1002100001',
    '1000000201',
    '1111111111',
  ];
  let px = 1.5, py = 1.5, pa = 0.25, raf = 0, dirty = true;

  const hit = (x: number, y: number) => {
    const mx = Math.floor(x), my = Math.floor(y);
    if (my < 0 || my >= MAP.length || mx < 0 || mx >= MAP[0].length) return '1';
    return MAP[my][mx] !== '0' ? MAP[my][mx] : '';
  };

  function stepMove(dist: number) {
    const pad = 0.14;
    const nx = px + Math.cos(pa) * dist;
    const ny = py + Math.sin(pa) * dist;
    if (!hit(nx + Math.sign(Math.cos(pa) * dist) * pad, py)) px = nx;
    if (!hit(px, ny + Math.sign(Math.sin(pa) * dist) * pad)) py = ny;
    dirty = true;
  }

  function draw() {
    raf = requestAnimationFrame(draw);
    if (!dirty) return;
    dirty = false;
    ctx.fillStyle = '#18141c';
    ctx.fillRect(0, 0, 320, 120);
    ctx.fillStyle = '#252124';
    ctx.fillRect(0, 120, 320, 120);

    const FOV = 1.05, RAYS = 80, colW = 320 / RAYS;
    for (let i = 0; i < RAYS; i++) {
      const ra = pa - FOV / 2 + (i / RAYS) * FOV;
      const dx = Math.cos(ra), dy = Math.sin(ra);
      let d = 0.05, cell = '';
      while (d < 12 && !(cell = hit(px + dx * d, py + dy * d))) d += 0.03;
      const corr = d * Math.cos(ra - pa);
      const h = Math.min(220, 165 / Math.max(0.25, corr));
      const f = Math.max(0.22, 1 - corr / 7.5);
      const r = cell === '2' ? Math.round(255 * f) : Math.round(140 * f);
      const g = cell === '2' ? Math.round(98 * f) : Math.round(122 * f);
      const b = cell === '2' ? Math.round(45 * f) : Math.round(108 * f);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(i * colW, 120 - h / 2, Math.ceil(colW), h);
    }

    const ms = 5;
    MAP.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        ctx.fillStyle = row[rx] === '2' ? '#ff6b2b' : row[rx] === '1' ? '#94a3b8' : 'rgba(13,20,29,0.7)';
        ctx.fillRect(10 + rx * ms, 26 + ry * ms, ms - 0.5, ms - 0.5);
      }
    });
    ctx.fillStyle = '#38e58d';
    ctx.fillRect(10 + px * ms - 1.5, 26 + py * ms - 1.5, 3, 3);

    ctx.fillStyle = 'rgba(13,20,29,0.9)';
    ctx.fillRect(0, 0, 320, 20);
    ctx.fillRect(0, 218, 320, 22);
    ctx.fillStyle = '#ff6b2b';
    ctx.font = 'bold 8px "Silkscreen", monospace';
    ctx.fillText('RAY-80 · GRID RAYCASTER', 8, 13);
    ctx.fillStyle = '#38bdf8';
    ctx.font = '8px "IBM Plex Mono", monospace';
    ctx.fillText('WASD / ARROWS · MOVE & TURN', 8, 232);
  }
  raf = requestAnimationFrame(draw);

  return {
    onPad(btn: PadButton) {
      if (btn === 'up' || btn === 'a') stepMove(0.28);
      else if (btn === 'down' || btn === 'b') stepMove(-0.22);
      else if (btn === 'left') { pa -= 0.24; dirty = true; }
      else if (btn === 'right') { pa += 0.24; dirty = true; }
    },
    destroy() { cancelAnimationFrame(raf); mount.innerHTML = ''; },
  };
}
