/* Effekt-Engine der 3D-Version: Neon-Partikel auf einer Zeichenfläche über dem ganzen Bildschirm,
   Schockwellen, Blitze, Lichtblitze und Kamerawackeln. Läuft nur, solange Effekte sichtbar sind. */

export const NEON = { cyan: '#57e6f2', pink: '#ff72d6', violet: '#b48cff', white: '#ffffff', mint: '#6cf5a8', red: '#ff5a8a' };

let view3d = false;
let epic = false;
/** Wird vor dem Zeichnen der Bildschirme gesetzt (wie der Figurensatz) */
export function setFx3d(v: { view3d: boolean; fx: boolean }) { view3d = v.view3d; epic = v.fx; }
export function is3d() { return view3d; }
export function fxOn() {
  if (!epic) return false;
  try {
    if (document.documentElement.classList.contains('no-motion')) return false;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  } catch { /* egal */ }
  return true;
}

type Kind = 'dot' | 'spark' | 'ring' | 'bolt';
interface P {
  kind: Kind; x: number; y: number; vx: number; vy: number; life: number; max: number;
  size: number; color: string; g: number; drag: number; r0?: number; r1?: number; pts?: [number, number][]; flat?: number;
}

let canvas: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;
let dpr = 1;
const parts: P[] = [];
let raf = 0;
let last = 0;
const MAX = 520;
const sprites = new Map<string, HTMLCanvasElement>();

function ensureCanvas() {
  if (canvas) return;
  canvas = document.createElement('canvas');
  canvas.className = 'fx-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  ctx = canvas.getContext('2d');
  const resize = () => {
    if (!canvas) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
  };
  resize();
  addEventListener('resize', resize);
}

/** Vorgerendertes Leuchtpunkt-Bild je Farbe – viel schneller als ein Farbverlauf pro Partikel */
function glow(color: string) {
  let c = sprites.get(color);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, '#ffffff');
    grd.addColorStop(0.18, color);
    grd.addColorStop(0.45, color + '66');
    grd.addColorStop(1, color + '00');
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    sprites.set(color, c);
  }
  return c;
}

function add(p: P) {
  if (parts.length >= MAX) parts.shift();
  parts.push(p);
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
}

function tick(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!ctx || !canvas) { raf = 0; return; }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.life -= dt;
    if (p.life <= 0) { parts.splice(i, 1); continue; }
    const t = 1 - p.life / p.max;
    const a = Math.max(0, Math.min(1, p.life / p.max * 1.4));
    if (p.kind === 'dot' || p.kind === 'spark') {
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy = p.vy * Math.pow(p.drag, dt * 60) + p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    ctx.globalAlpha = a;
    if (p.kind === 'dot') {
      const s = p.size * (1 - t * 0.5);
      ctx.drawImage(glow(p.color), p.x - s, p.y - s, s * 2, s * 2);
    } else if (p.kind === 'spark') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035);
      ctx.stroke();
    } else if (p.kind === 'ring') {
      const r = p.r0! + (p.r1! - p.r0!) * (1 - Math.pow(1 - t, 3));
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size * (1 - t) + 0.5;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, r, r * (p.flat ?? 0.55), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
    } else if (p.kind === 'bolt' && p.pts) {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      p.pts.forEach(([x, y], k) => (k ? ctx!.lineTo(x, y) : ctx!.moveTo(x, y)));
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  raf = parts.length ? requestAnimationFrame(tick) : 0;
  if (!raf) ctx.clearRect(0, 0, innerWidth, innerHeight);
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

export interface BurstOpts { n?: number; colors?: string[]; speed?: number; life?: number; size?: number; gravity?: number; sparks?: number; up?: number }
/** Explosion aus Leuchtpunkten und Funken */
export function burst(x: number, y: number, o: BurstOpts = {}) {
  if (!fxOn()) return;
  ensureCanvas();
  const n = o.n ?? 30, colors = o.colors ?? [NEON.cyan, NEON.pink, NEON.white], sp = o.speed ?? 260;
  for (let i = 0; i < n; i++) {
    const ang = rnd(0, Math.PI * 2), v = rnd(0.25, 1) * sp;
    const life = rnd(0.45, 1) * (o.life ?? 0.9);
    add({ kind: 'dot', x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v * 0.62 - (o.up ?? 60), life, max: life, size: rnd(0.6, 1.2) * (o.size ?? 9), color: pick(colors), g: o.gravity ?? 380, drag: 0.93 });
  }
  for (let i = 0; i < (o.sparks ?? Math.round(n / 2)); i++) {
    const ang = rnd(0, Math.PI * 2), v = rnd(0.5, 1.2) * sp * 1.3;
    const life = rnd(0.25, 0.55);
    add({ kind: 'spark', x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v * 0.62 - (o.up ?? 60), life, max: life, size: rnd(1.2, 2.4), color: pick(colors), g: (o.gravity ?? 380) * 0.6, drag: 0.9 });
  }
}

/** Schockwelle auf dem Brett (flache Ellipse wegen der Perspektive) */
export function ring(x: number, y: number, color = NEON.cyan, r1 = 70, life = 0.6, width = 5, flat = 0.5) {
  if (!fxOn()) return;
  ensureCanvas();
  add({ kind: 'ring', x, y, vx: 0, vy: 0, life, max: life, size: width, color, g: 0, drag: 1, r0: 4, r1, flat });
}

/** Elektrische Blitze rund um einen Punkt (Schach!) */
export function bolts(x: number, y: number, color = NEON.red, radius = 40, count = 6) {
  if (!fxOn()) return;
  ensureCanvas();
  for (let i = 0; i < count; i++) {
    const a0 = rnd(0, Math.PI * 2), len = rnd(0.7, 1.3) * radius;
    const pts: [number, number][] = [];
    const steps = 6;
    for (let k = 0; k <= steps; k++) {
      const t = k / steps, a = a0 + rnd(-0.35, 0.35);
      const r = len * (0.35 + 0.65 * t);
      pts.push([x + Math.cos(a) * r + rnd(-4, 4), y + Math.sin(a) * r * 0.65 + rnd(-4, 4)]);
    }
    const life = rnd(0.15, 0.35);
    setTimeout(() => add({ kind: 'bolt', x, y, vx: 0, vy: 0, life, max: life, size: rnd(1.4, 2.6), color: Math.random() < 0.3 ? NEON.white : color, g: 0, drag: 1, pts }), i * 55);
  }
}

/** Leuchtspur hinter einer fliegenden Figur */
export function trail(el: Element, ms: number, color: string) {
  if (!fxOn()) return;
  ensureCanvas();
  const end = performance.now() + ms;
  const step = () => {
    const r = el.getBoundingClientRect();
    if (r.width) {
      const x = r.left + r.width / 2, y = r.top + r.height * 0.78;
      for (let i = 0; i < 2; i++) {
        const life = rnd(0.25, 0.5);
        add({ kind: 'dot', x: x + rnd(-5, 5), y: y + rnd(-5, 5), vx: rnd(-20, 20), vy: rnd(-30, 10), life, max: life, size: rnd(4, 8), color, g: 0, drag: 0.9 });
      }
    }
    if (performance.now() < end) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/** Kamera wackelt */
export function shake(el: HTMLElement | null, strength = 6, ms = 380) {
  if (!el || !fxOn()) return;
  const frames: Keyframe[] = [];
  const n = 8;
  for (let i = 0; i <= n; i++) {
    const k = (1 - i / n) * strength;
    frames.push({ transform: i === n ? 'translate(0,0)' : `translate(${rnd(-k, k).toFixed(1)}px, ${rnd(-k, k).toFixed(1)}px) rotate(${rnd(-k, k) * 0.08}deg)` });
  }
  try { el.animate(frames, { duration: ms, easing: 'ease-out' }); } catch { /* egal */ }
}

/** Lichtblitz über den ganzen Bildschirm */
export function flash(color = NEON.white, alpha = 0.35, ms = 420) {
  if (!fxOn()) return;
  const d = document.createElement('div');
  d.className = 'fx-flash';
  d.style.background = `radial-gradient(circle at 50% 45%, ${color}, transparent 70%)`;
  document.body.appendChild(d);
  try {
    d.animate([{ opacity: alpha }, { opacity: 0 }], { duration: ms, easing: 'ease-out' }).onfinish = () => d.remove();
  } catch { d.remove(); }
}

/** Bildschirmmitte eines Brettfelds (funktioniert auch auf dem geneigten 3D-Brett) */
export function squareCenter(board: HTMLElement | null, sq: string): { x: number; y: number; size: number } | null {
  const el = board?.querySelector(`[data-sq="${sq}"]`) as HTMLElement | null;
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, size: r.width };
}
