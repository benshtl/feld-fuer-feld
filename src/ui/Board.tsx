import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Color, PieceType } from '../chess/core';
import { createPortal } from 'react-dom';
import { pieceUri, PIECE_NAMES } from './pieces';
import { is3d, fxOn, burst, ring, bolts, trail, shake, flash as fxFlash, squareCenter, NEON } from './fx3d';

export type MarkKind = 'sel' | 'good' | 'bad' | 'hint' | 'zone' | 'target' | 'picked' | 'found' | 'last';
export interface Arrow { from: string; to: string; color?: 'green' | 'red' | 'blue' | 'gold' }

export interface BoardProps {
  fen: string;
  orientation?: Color;
  interactive?: boolean;
  movable?: Color | 'both';
  dests?: Map<string, string[]>;
  onMove?: (from: string, to: string, promotion?: PieceType) => void;
  onIllegal?: (from: string, to: string) => void;
  isPromotion?: (from: string, to: string) => boolean;
  onSquareTap?: (sq: string) => void;
  lastMove?: [string, string] | null;
  check?: string | null;
  /** Feld des mattgesetzten Königs – er kippt um */
  mated?: string | null;
  marks?: Record<string, MarkKind>;
  arrows?: Arrow[];
  stars?: string[];
  labels?: Record<string, string>;
  coords?: boolean;
  showDests?: boolean;
  animate?: boolean;
  resetKey?: string | number;
  flash?: { square: string; kind: 'good' | 'bad'; n: number } | null;
  preview?: string;
  className?: string;
  ariaLabel?: string;
}

const FILES = 'abcdefgh';
let idCounter = 1;

interface PieceEl { id: number; square: string; type: PieceType; color: Color; fresh?: boolean; wave?: number; delay?: number; kick?: { x: number; y: number } }
interface Fx { id: number; square: string; kind: 'land' | 'capture'; delay: number; color?: Color }

function parsePlacement(fen: string): { square: string; type: PieceType; color: Color }[] {
  const rows = fen.split(' ')[0].split('/');
  const out: { square: string; type: PieceType; color: Color }[] = [];
  rows.forEach((row, i) => {
    let f = 0;
    for (const ch of row) {
      if (ch >= '1' && ch <= '8') { f += +ch; continue; }
      out.push({ square: FILES[f] + (8 - i), type: ch.toLowerCase() as PieceType, color: ch === ch.toLowerCase() ? 'b' : 'w' });
      f++;
    }
  });
  return out;
}

function sqDist(a: string, b: string) {
  return Math.max(Math.abs(a.charCodeAt(0) - b.charCodeAt(0)), Math.abs(a.charCodeAt(1) - b.charCodeAt(1)));
}

/** Ordnet die neue Stellung den bisherigen Figuren zu, damit gezogene Figuren gleiten können */
function diffPieces(prev: PieceEl[], next: { square: string; type: PieceType; color: Color }[]): { pieces: PieceEl[]; gone: PieceEl[] } {
  const result: PieceEl[] = [];
  const bySq = new Map(prev.map((p) => [p.square, p]));
  const used = new Set<number>();
  const pending: typeof next = [];
  for (const n of next) {
    const p = bySq.get(n.square);
    if (p && p.type === n.type && p.color === n.color) { result.push({ ...p, fresh: false, wave: undefined }); used.add(p.id); }
    else pending.push(n);
  }
  const vanished = prev.filter((p) => !used.has(p.id));
  for (const n of pending) {
    let bi = -1, bd = 99;
    vanished.forEach((v, i) => {
      if (v.type === n.type && v.color === n.color) { const d = sqDist(v.square, n.square); if (d < bd) { bd = d; bi = i; } }
    });
    if (bi >= 0) {
      const v = vanished.splice(bi, 1)[0];
      result.push({ ...v, square: n.square, fresh: false, wave: undefined });
    } else result.push({ id: idCounter++, ...n, fresh: true });
  }
  return { pieces: result, gone: vanished };
}

function sqXY(square: string, orientation: Color) {
  const f = square.charCodeAt(0) - 97, r = square.charCodeAt(1) - 49;
  return orientation === 'w' ? { x: f, y: 7 - r } : { x: 7 - f, y: r };
}

function motionAllowed(animate: boolean) {
  if (!animate) return false;
  try {
    if (document.documentElement.classList.contains('no-motion')) return false;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  } catch { /* egal */ }
  return true;
}

/** Figur gleitet in einem Bogen zum Ziel, hebt sich dabei an und federt beim Aufsetzen */
function moveDuration(d: number) { return Math.round(Math.min(430, 200 + d * 30)); }

function animateMove(el: HTMLElement, from: { x: number; y: number }, to: { x: number; y: number }, flip: boolean, color: Color = 'w'): number {
  const d = Math.hypot(to.x - from.x, to.y - from.y);
  const three = is3d();
  const dur = flip ? 560 : three ? Math.round(moveDuration(d) * 1.25) : moveDuration(d);
  const sqPx = el.offsetWidth || 40;
  const zArc = sqPx * (0.55 + Math.min(d, 6) * 0.16);
  const arc = Math.min(42, 12 + d * 6);
  const frames: Keyframe[] = [];
  const N = flip ? 18 : 12;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    let x: number, y: number;
    if (flip) {
      // Brett drehen: Figuren kreisen um die Brettmitte und bleiben aufrecht
      const a = Math.PI * t, k = 1 - 0.28 * Math.sin(a), rx = (from.x - 3.5) * k, ry = (from.y - 3.5) * k;
      x = (3.5 + rx * Math.cos(a) - ry * Math.sin(a)) * 100;
      y = (3.5 + rx * Math.sin(a) + ry * Math.cos(a)) * 100;
    } else {
      x = (from.x + (to.x - from.x) * t) * 100;
      y = (from.y + (to.y - from.y) * t) * 100 - (three ? 0 : arc * 4 * t * (1 - t));
    }
    // In 3D springt die Figur nach oben aus dem Brett heraus
    frames.push({ transform: three ? `translate3d(${x}%, ${y}%, ${flip ? 0 : (zArc * 4 * t * (1 - t)).toFixed(1)}px)` : `translate(${x}%, ${y}%)` });
  }
  try {
    const anim = el.animate(frames, { duration: dur, easing: flip ? 'cubic-bezier(.6,0,.3,1)' : 'cubic-bezier(.33,.08,.22,1)' });
    el.style.zIndex = '6';
    const done = () => { el.style.zIndex = ''; };
    anim.onfinish = done; anim.oncancel = done;
    const inner = el.querySelector('.pi') as HTMLElement | null;
    if (three && !flip && fxOn()) trail(inner ?? el, dur, color === 'w' ? NEON.cyan : NEON.pink);
    if (inner && !flip) {
      const lift = 'drop-shadow(0 7px 5px rgba(0,0,0,.30))', flat = 'drop-shadow(0 0 0 rgba(0,0,0,0))';
      inner.animate([
        { transform: 'scale(1)', filter: flat },
        { transform: 'scale(1.18)', filter: lift, offset: 0.42 },
        { transform: 'scale(1.06)', filter: lift, offset: 0.82 },
        { transform: 'scale(0.93, 1.05)', filter: flat, offset: 0.92 },
        { transform: 'scale(1)', filter: flat },
      ], { duration: dur + 90, easing: 'ease-out' });
    }
  } catch { /* ohne Web Animations: Figur springt direkt */ }
  return dur;
}

const ARROW_COLORS: Record<string, string> = { green: '#2f9e62', red: '#e0563b', blue: '#3d7fd8', gold: '#e1a21a' };

export function Board(props: BoardProps) {
  const {
    fen, orientation = 'w', interactive = false, movable = 'w', dests, onMove, onIllegal, isPromotion,
    onSquareTap, lastMove, check, mated, marks, arrows, stars, labels, coords = true, showDests = true,
    animate = true, resetKey, flash, preview, className = '', ariaLabel,
  } = props;

  const boardRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const three = is3d();
  // Beim ersten Anzeigen fallen die Figuren nacheinander aufs Brett
  const [pieces, setPieces] = useState<PieceEl[]>(() => {
    const wave = motionAllowed(animate);
    return parsePlacement(fen).map((p) => {
      const { x, y } = sqXY(p.square, orientation);
      return { id: idCounter++, ...p, fresh: wave, wave: wave ? (x + (7 - y)) * 16 : undefined };
    });
  });
  const [gone, setGone] = useState<PieceEl[]>([]);
  const [fx, setFx] = useState<Fx[]>([]);
  const lastReset = useRef(resetKey);
  const [selected, setSelected] = useState<string | null>(null);
  const [dragFrom, setDragFrom] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<string | null>(null);
  const [promo, setPromo] = useState<{ from: string; to: string; color: Color } | null>(null);
  const drag = useRef<{ from: string; x0: number; y0: number; lx: number; ly: number; id: number; active: boolean; wasSel: boolean } | null>(null);
  const els = useRef(new Map<number, HTMLDivElement>());
  const prevPos = useRef(new Map<number, { x: number; y: number }>());
  const prevOrientation = useRef(orientation);
  const dropped = useRef<{ to: string; at: number } | null>(null);
  const skipAnim = useRef(true);

  const piecesRef = useRef(pieces);
  piecesRef.current = pieces;

  // Stellung übernehmen: Figuren gleiten, geschlagene Figuren verschwinden mit Effekt.
  // Bei einer ganz neuen Stellung (resetKey) fallen die Figuren nacheinander aufs Brett.
  const firstRun = useRef(true);
  useLayoutEffect(() => {
    if (firstRun.current) { firstRun.current = false; return; }
    const placement = parsePlacement(fen);
    const prev = piecesRef.current;
    let fullReset = false;
    if (lastReset.current !== resetKey) {
      lastReset.current = resetKey;
      const before = new Set(prev.map((p) => p.square + p.color + p.type));
      const after = new Set(placement.map((p) => p.square + p.color + p.type));
      let changed = 0;
      for (const k of before) if (!after.has(k)) changed++;
      for (const k of after) if (!before.has(k)) changed++;
      fullReset = changed > 4;
    }
    if (fullReset) {
      skipAnim.current = true;
      const wave = motionAllowed(animate);
      setPieces(placement.map((p) => {
        const { x, y } = sqXY(p.square, orientation);
        return { id: idCounter++, ...p, fresh: wave, wave: wave ? (x + (7 - y)) * 16 : undefined };
      }));
      setGone([]);
    } else {
      const { pieces: next, gone: vanished } = diffPieces(prev, placement);
      setPieces(next);
      if (vanished.length && motionAllowed(animate)) {
        // Geschlagene Figur fliegt erst weg, wenn der Schläger ankommt
        const oldSq = new Map(prev.map((p) => [p.id, p.square]));
        for (const v of vanished) {
          const mover = next.find((n) => n.square === v.square && oldSq.has(n.id) && oldSq.get(n.id) !== n.square);
          const dr = dropped.current;
          if (mover) {
            const a = sqXY(oldSq.get(mover.id)!, orientation), b = sqXY(v.square, orientation);
            const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
            v.kick = { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
            v.delay = Math.round(moveDuration(len) * 0.78);
          } else v.delay = 120;
          if (dr && dr.to === v.square && Date.now() - dr.at < 1500) v.delay = 0;
        }
        setGone((g) => [...g, ...vanished]);
        const ids = new Set(vanished.map((v) => v.id));
        setTimeout(() => setGone((g) => g.filter((v) => !ids.has(v.id))), 900);
      }
    }
    setSelected(null);
    setPromo(null);
  }, [fen, resetKey]); // eslint-disable-line

  // Nach dem Zeichnen: Bewegungen animieren
  useLayoutEffect(() => {
    const allowed = motionAllowed(animate) && !skipAnim.current;
    const flip = prevOrientation.current !== orientation;
    prevOrientation.current = orientation;
    const newFx: Fx[] = [];
    const seen = new Set<number>();
    for (const p of pieces) {
      seen.add(p.id);
      const cur = sqXY(p.square, orientation);
      const prev = prevPos.current.get(p.id);
      prevPos.current.set(p.id, cur);
      const el = els.current.get(p.id);
      if (!allowed || !prev || !el || (prev.x === cur.x && prev.y === cur.y)) continue;
      const dr = dropped.current;
      if (!flip && dr && dr.to === p.square && Date.now() - dr.at < 1500) {
        dropped.current = null;
        try { (el.querySelector('.pi') as HTMLElement | null)?.animate([{ transform: 'scale(1.18)' }, { transform: 'scale(0.95, 1.05)', offset: 0.6 }, { transform: 'scale(1)' }], { duration: 230, easing: 'ease-out' }); } catch { /* egal */ }
        const captured = gone.some((g) => g.square === p.square);
        newFx.push({ id: idCounter++, square: p.square, kind: captured ? 'capture' : 'land', delay: 0, color: p.color });
        continue;
      }
      const dur = animateMove(el, prev, cur, flip, p.color);
      if (!flip) {
        const captured = gone.some((g) => g.square === p.square);
        newFx.push({ id: idCounter++, square: p.square, kind: captured ? 'capture' : 'land', delay: Math.round(dur * 0.82), color: p.color });
      }
    }
    for (const id of [...prevPos.current.keys()]) if (!seen.has(id)) prevPos.current.delete(id);
    // Umwandlung: neue Figur erscheint mit Lichtwirbel
    if (allowed && is3d() && fxOn()) for (const p of pieces) if (p.fresh && p.wave === undefined) {
      setTimeout(() => {
        const c = squareCenter(boardRef.current, p.square);
        if (!c) return;
        burst(c.x, c.y - c.size * 0.3, { n: 50, colors: [NEON.violet, NEON.cyan, NEON.pink, NEON.white], speed: c.size * 5, size: c.size * 0.2, gravity: -60, up: c.size * 2.5, life: 1.1 });
        ring(c.x, c.y, NEON.violet, c.size * 2.6, 0.8, 5);
        fxFlash(NEON.violet, 0.3, 500);
      }, 120);
    }
    skipAnim.current = false;
    if (newFx.length && is3d() && fxOn()) {
      // Epische Effekte beim Aufsetzen und Schlagen
      for (const f of newFx) {
        setTimeout(() => {
          const c = squareCenter(boardRef.current, f.square);
          if (!c) return;
          const col = f.color === 'b' ? NEON.pink : NEON.cyan;
          if (f.kind === 'capture') {
            burst(c.x, c.y, { n: 46, colors: [NEON.pink, NEON.cyan, NEON.white, NEON.violet], speed: c.size * 6.5, size: c.size * 0.2, up: c.size * 2 });
            ring(c.x, c.y, NEON.white, c.size * 2.2, 0.55, 6);
            ring(c.x, c.y, col, c.size * 3.4, 0.8, 4);
            shake(stageRef.current, Math.max(5, c.size * 0.16), 420);
            fxFlash(col, 0.22, 380);
          } else {
            burst(c.x, c.y, { n: 12, colors: [col, NEON.white], speed: c.size * 3.2, size: c.size * 0.14, up: c.size, sparks: 6 });
            ring(c.x, c.y, col, c.size * 1.3, 0.45, 3);
          }
        }, f.delay);
      }
    }
    if (newFx.length) {
      setFx((f) => [...f, ...newFx]);
      const ids = new Set(newFx.map((x) => x.id));
      setTimeout(() => setFx((f) => f.filter((x) => !ids.has(x.id))), 1200);
    }
  }, [pieces, orientation]); // eslint-disable-line

  // Schach: Blitze um den König · Matt: große Explosion und Kamerafahrt
  const prevCheck = useRef<string | null | undefined>(check);
  useEffect(() => {
    const was = prevCheck.current;
    prevCheck.current = check;
    if (!check || check === was || !is3d() || !fxOn()) return;
    const t = setTimeout(() => {
      const c = squareCenter(boardRef.current, check);
      if (!c) return;
      bolts(c.x, c.y - c.size * 0.3, NEON.red, c.size * 1.2, 7);
      ring(c.x, c.y, NEON.red, c.size * 2, 0.6, 4);
      shake(stageRef.current, 4, 300);
    }, 260);
    return () => clearTimeout(t);
  }, [check]);
  useEffect(() => {
    if (!mated || !is3d() || !fxOn()) return;
    const t = setTimeout(() => {
      const c = squareCenter(boardRef.current, mated);
      if (!c) return;
      burst(c.x, c.y - c.size * 0.3, { n: 120, colors: [NEON.pink, NEON.cyan, NEON.violet, NEON.white], speed: c.size * 9, size: c.size * 0.24, up: c.size * 3, life: 1.3 });
      ring(c.x, c.y, NEON.white, c.size * 3, 0.7, 7);
      ring(c.x, c.y, NEON.pink, c.size * 5, 1.1, 5);
      ring(c.x, c.y, NEON.cyan, c.size * 7, 1.4, 3);
      bolts(c.x, c.y - c.size * 0.3, NEON.pink, c.size * 2, 10);
      fxFlash(NEON.pink, 0.45, 700);
      shake(stageRef.current, 12, 700);
      stageRef.current?.classList.remove('mate-cam'); void stageRef.current?.offsetWidth; stageRef.current?.classList.add('mate-cam');
    }, 520);
    return () => clearTimeout(t);
  }, [mated]);
  // Feldgröße als CSS-Variable (für Höhen in 3D)
  useLayoutEffect(() => {
    const el = boardRef.current;
    if (!el || !three || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      el.style.setProperty('--sqz', `${el.clientWidth / 8}px`);
      // Perspektive wächst mit dem Brett – so sieht es auf Handy und Monitor gleich aus
      if (stageRef.current) stageRef.current.style.perspective = `${Math.round(el.clientWidth * 2.3)}px`;
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [three]);

  const pieceAt = useMemo(() => {
    const m = new Map<string, PieceEl>();
    for (const p of pieces) m.set(p.square, p);
    return m;
  }, [pieces]);

  const destsOf = useCallback((sq: string) => dests?.get(sq) ?? [], [dests]);
  const canMove = (p?: PieceEl) => !!p && interactive && (movable === 'both' || p.color === movable);

  const squareAt = (cx: number, cy: number): string | null => {
    const el = boardRef.current;
    if (!el) return null;
    if (is3d()) {
      // Das geneigte Brett: der Browser weiß am besten, was unter dem Finger liegt.
      // Getroffene Figur zählt zuerst – außer, darunter liegt ein erlaubtes Zielfeld der gewählten Figur.
      let piece: string | null = null, floor: string | null = null;
      for (const hit of document.elementsFromPoint(cx, cy)) {
        if (!el.contains(hit)) continue;
        const pc = (hit as HTMLElement).closest?.('.piece[data-sq]') as HTMLElement | null;
        if (pc && !piece) piece = pc.dataset.sq ?? null;
        if ((hit as HTMLElement).classList?.contains('sq') && !floor) floor = (hit as HTMLElement).dataset.sq ?? null;
        if (!floor) { const q = (hit as HTMLElement).closest?.('.sq') as HTMLElement | null; if (q) floor = q.dataset.sq ?? null; }
      }
      const from = drag.current?.from ?? selected;
      if (from && floor && floor !== from && destsOf(from).includes(floor)) return floor;
      return piece ?? floor;
    }
    const r = el.getBoundingClientRect();
    const x = (cx - r.left) / r.width, y = (cy - r.top) / r.height;
    if (x < 0 || x >= 1 || y < 0 || y >= 1) return null;
    let f = Math.floor(x * 8), rk = 7 - Math.floor(y * 8);
    if (orientation === 'b') { f = 7 - f; rk = 7 - rk; }
    return FILES[f] + (rk + 1);
  };

  const finishMove = (from: string, to: string) => {
    const p = pieceAt.get(from);
    if (isPromotion?.(from, to)) { setPromo({ from, to, color: p?.color ?? 'w' }); return; }
    setSelected(null);
    onMove?.(from, to);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || promo) return;
    const sq = squareAt(e.clientX, e.clientY);
    if (!sq) return;
    if (!interactive) { onSquareTap?.(sq); return; }
    const p = pieceAt.get(sq);
    if (selected && sq !== selected && destsOf(selected).includes(sq)) { finishMove(selected, sq); return; }
    if (p && canMove(p)) {
      const wasSel = selected === sq;
      setSelected(sq);
      if (!wasSel && is3d() && fxOn()) {
        const c = squareCenter(boardRef.current, sq);
        if (c) burst(c.x, c.y - c.size * 0.4, { n: 8, colors: [p.color === 'w' ? NEON.cyan : NEON.pink, NEON.white], speed: c.size * 1.6, size: c.size * 0.12, gravity: -120, up: c.size * 1.5, sparks: 0, life: 0.7 });
      }
      drag.current = { from: sq, x0: e.clientX, y0: e.clientY, lx: e.clientX, ly: e.clientY, id: e.pointerId, active: false, wasSel };
      try { boardRef.current?.setPointerCapture(e.pointerId); } catch { /* egal */ }
      e.preventDefault();
      return;
    }
    if (selected && sq !== selected) {
      onIllegal?.(selected, sq);
      setSelected(null);
      return;
    }
    setSelected(null);
    onSquareTap?.(sq);
  };

  const ghostPos = (cx: number, cy: number) => {
    const r = boardRef.current!.getBoundingClientRect();
    const size = r.width / 8;
    return { x: cx - r.left - size / 2, y: cy - r.top - size * 0.62, size };
  };

  const moveGhost = (cx: number, cy: number) => {
    if (!boardRef.current || !ghostRef.current) return;
    if (is3d()) {
      const size = boardRef.current.getBoundingClientRect().width / 8 * 1.35;
      ghostRef.current.style.width = ghostRef.current.style.height = `${size}px`;
      ghostRef.current.style.transform = `translate(${cx - size / 2}px, ${cy - size * 0.98}px)`;
      return;
    }
    const g = ghostPos(cx, cy);
    ghostRef.current.style.transform = `translate(${g.x}px, ${g.y}px)`;
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    d.lx = e.clientX; d.ly = e.clientY;
    if (!d.active) {
      if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 6) return;
      d.active = true;
      setDragFrom(d.from);
    }
    moveGhost(e.clientX, e.clientY);
    const over = squareAt(e.clientX, e.clientY);
    setDragOver((o) => (o === over ? o : over));
  };

  /** Ungültig abgelegt: Figur federt von der Abwurfstelle zurück */
  const snapBack = (from: string, cx: number, cy: number) => {
    const p = pieceAt.get(from);
    const el = p ? els.current.get(p.id) : undefined;
    if (!el || !boardRef.current || !motionAllowed(animate)) return;
    const { x, y } = sqXY(from, orientation);
    if (is3d()) {
      // in 3D: Figur fällt aus der Höhe zurück auf ihr Feld
      try {
        el.animate([
          { transform: `translate3d(${x * 100}%, ${y * 100}%, ${el.offsetWidth * 1.2}px)` },
          { transform: `translate3d(${x * 100}%, ${y * 100}%, 0px)` },
        ], { duration: 320, easing: 'cubic-bezier(.3,1.5,.5,1)' });
      } catch { /* egal */ }
      return;
    }
    const g = ghostPos(cx, cy);
    try {
      el.animate([
        { transform: `translate(${g.x}px, ${g.y}px)` },
        { transform: `translate(${x * 100}%, ${y * 100}%)` },
      ], { duration: 260, easing: 'cubic-bezier(.3,1.35,.5,1)' });
    } catch { /* egal */ }
  };

  const endDrag = (e: React.PointerEvent, cancel = false) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    drag.current = null;
    try { boardRef.current?.releasePointerCapture(e.pointerId); } catch { /* egal */ }
    if (d.active) {
      setDragFrom(null);
      setDragOver(null);
      if (cancel) { snapBack(d.from, e.clientX, e.clientY); return; }
      const sq = squareAt(e.clientX, e.clientY);
      if (sq && sq !== d.from && destsOf(d.from).includes(sq)) {
        dropped.current = { to: sq, at: Date.now() };
        finishMove(d.from, sq);
      } else {
        snapBack(d.from, e.clientX, e.clientY);
        if (sq && sq !== d.from) onIllegal?.(d.from, sq);
      }
    } else if (d.wasSel) {
      setSelected(null);
    }
  };

  useLayoutEffect(() => {
    if (dragFrom && drag.current) moveGhost(drag.current.lx, drag.current.ly);
  }, [dragFrom]); // eslint-disable-line

  // Felder in Anzeige-Reihenfolge
  const squares = useMemo(() => {
    const out: string[] = [];
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const f = orientation === 'w' ? x : 7 - x;
      const r = orientation === 'w' ? 7 - y : y;
      out.push(FILES[f] + (r + 1));
    }
    return out;
  }, [orientation]);

  const shownSel = selected ?? preview ?? null;
  const selDests = shownSel ? destsOf(shownSel) : [];
  const starSet = useMemo(() => new Set(stars ?? []), [stars]);
  const dragPiece = dragFrom ? pieceAt.get(dragFrom) : undefined;
  const fxBySq = useMemo(() => {
    const m = new Map<string, Fx[]>();
    for (const f of fx) { const a = m.get(f.square); if (a) a.push(f); else m.set(f.square, [f]); }
    return m;
  }, [fx]);

  const pieceDiv = (p: PieceEl, extra: string, ref?: boolean) => {
    const { x, y } = sqXY(p.square, orientation);
    return (
      <div key={(ref ? '' : 'g') + p.id}
        ref={ref ? (el) => { if (el) els.current.set(p.id, el); else els.current.delete(p.id); } : undefined}
        className={`piece pc-${p.color} ${extra}`}
        data-sq={ref && three ? p.square : undefined}
        style={{ transform: three ? `translate3d(${x * 100}%, ${y * 100}%, 0px)` : `translate(${x * 100}%, ${y * 100}%)` }}>
        <i className="pb">
          <i className="pi" style={{
            backgroundImage: `url("${pieceUri(p.color, p.type)}")`,
            animationDelay: p.wave !== undefined ? `${p.wave}ms` : p.delay !== undefined ? `${p.delay}ms` : undefined,
            ...(p.kick ? { '--kx': `${Math.round(p.kick.x * 85)}%`, '--ky': `${Math.round(p.kick.y * 85 + 20)}%`, '--kr': `${p.kick.x < 0 ? -1 : 1}` } as React.CSSProperties : {}),
          }} />
          {three && ref && <i className="hit" />}
        </i>
      </div>
    );
  };

  return (
    <div className={`board-wrap ${className}`}>
      <div className="board-stage" ref={stageRef}>
      {three && <div className="floor" aria-hidden="true" />}
      <div
        ref={boardRef}
        className={`board ${interactive ? 'is-interactive' : ''} ${onSquareTap && !interactive ? 'is-tappable' : ''}`}
        role="grid"
        aria-label={ariaLabel ?? 'Schachbrett'}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => endDrag(e)}
        onPointerCancel={(e) => endDrag(e, true)}
        onContextMenu={(e) => e.preventDefault()}
      >
        {squares.map((sq, i) => {
          const fi = sq.charCodeAt(0) - 97, ri = sq.charCodeAt(1) - 49;
          const dark = (fi + ri) % 2 === 0;
          const x = i % 8, y = Math.floor(i / 8);
          const mark = marks?.[sq];
          const isLast = lastMove && (lastMove[0] === sq || lastMove[1] === sq);
          const isDest = showDests && selDests.includes(sq);
          const occupied = pieceAt.has(sq);
          const p = pieceAt.get(sq);
          return (
            <div key={sq} className={`sq ${dark ? 'dark' : 'light'}`} role="gridcell" data-sq={sq}
              aria-label={`${sq}${p ? ', ' + (p.color === 'w' ? 'weißer' : 'schwarzer') + ' ' + PIECE_NAMES[p.type] : ''}`}>
              {isLast && <div className="ov ov-last" />}
              {shownSel === sq && <div className="ov ov-sel" />}
              {mark && <div className={`ov ov-${mark}`} />}
              {dragOver === sq && dragFrom && <div className="ov ov-over" />}
              {check === sq && <div className={`ov ov-check ${mated === sq ? 'is-mate' : ''}`} />}
              {flash && flash.square === sq && <div key={flash.n} className={`ov ov-flash-${flash.kind}`} />}
              {fxBySq.get(sq)?.map((f) => <div key={f.id} className={`fx fx-${f.kind}`} style={{ animationDelay: `${f.delay}ms` }} />)}
              {starSet.has(sq) && <div className="star" aria-label="Stern"><svg viewBox="0 0 24 24"><path d="M12 2.6l2.8 6.1 6.6.7-4.9 4.5 1.4 6.5L12 17.1l-5.9 3.3 1.4-6.5L2.6 9.4l6.6-.7z" /></svg></div>}
              {isDest && <div className={occupied ? 'dest-cap' : 'dest'} />}
              {labels?.[sq] && <div className="sq-label">{labels[sq]}</div>}
              {coords && x === 0 && <span className="coord coord-r">{sq[1]}</span>}
              {coords && y === 7 && <span className="coord coord-f">{sq[0]}</span>}
            </div>
          );
        })}

        {gone.map((p) => pieceDiv(p, 'leaving'))}
        {pieces.map((p) => pieceDiv(p, [
          p.fresh ? (p.wave !== undefined ? 'fresh-wave' : 'fresh-pop') : '',
          dragFrom === p.square ? 'dragging-src' : '',
          selected === p.square && !dragFrom ? 'lifted' : '',
          mated === p.square ? 'fallen' : '',
        ].join(' '), true))}

        {arrows && arrows.length > 0 && (
          <svg className="arrows" viewBox="0 0 800 800" aria-hidden="true">
            <defs>
              {Object.entries(ARROW_COLORS).map(([k, c]) => (
                <marker key={k} id={`ah-${k}`} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto-start-reverse">
                  <path d="M0 0 L10 5 L0 10 z" fill={c} />
                </marker>
              ))}
            </defs>
            {arrows.map((a, i) => {
              const A = sqXY(a.from, orientation), B = sqXY(a.to, orientation);
              const x1 = A.x * 100 + 50, y1 = A.y * 100 + 50, x2 = B.x * 100 + 50, y2 = B.y * 100 + 50;
              const len = Math.hypot(x2 - x1, y2 - y1) || 1;
              const sx = x1 + ((x2 - x1) / len) * 22, sy = y1 + ((y2 - y1) / len) * 22;
              const ex = x2 - ((x2 - x1) / len) * 30, ey = y2 - ((y2 - y1) / len) * 30;
              const c = a.color ?? 'green';
              return <line key={i} className="arrow-line" x1={sx} y1={sy} x2={ex} y2={ey} stroke={ARROW_COLORS[c]} strokeWidth="17" strokeLinecap="round" opacity="0.82" markerEnd={`url(#ah-${c})`} />;
            })}
          </svg>
        )}

        {dragPiece && !three && (
          <div ref={ghostRef} className="piece ghost"><i className="pi" style={{ backgroundImage: `url("${pieceUri(dragPiece.color, dragPiece.type)}")` }} /></div>
        )}
        {three && <div className="rim" aria-hidden="true" />}
        {three && <div className="sweep" aria-hidden="true" />}
      </div>
      </div>

        {dragPiece && three && createPortal(
          <div ref={ghostRef} className={`ghost3d pc-${dragPiece.color}`}><i className="pi" style={{ backgroundImage: `url("${pieceUri(dragPiece.color, dragPiece.type)}")` }} /></div>,
          document.body,
        )}

        {promo && (
          <div className="promo" role="dialog" aria-label="Bauernumwandlung">
            <div className="promo-card">
              <div className="promo-title">Bauernumwandlung: Wähle eine Figur</div>
              <div className="promo-grid">
                {(['q', 'r', 'b', 'n'] as PieceType[]).map((t) => (
                  <button key={t} className="promo-btn" onClick={() => { const pr = promo; setPromo(null); setSelected(null); onMove?.(pr.from, pr.to, t); }}>
                    <span className="promo-img" style={{ backgroundImage: `url("${pieceUri(promo.color, t)}")` }} />
                    <span>{PIECE_NAMES[t]}</span>
                  </button>
                ))}
              </div>
              <button className="promo-cancel" onClick={() => { setPromo(null); setSelected(null); }}>Abbrechen</button>
            </div>
          </div>
        )}
    </div>
  );
}
