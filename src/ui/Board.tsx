import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Color, PieceType } from '../chess/core';
import { pieceUri, PIECE_NAMES } from './pieces';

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

interface PieceEl { id: number; square: string; type: PieceType; color: Color; fresh?: boolean }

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

function diffPieces(prev: PieceEl[], next: { square: string; type: PieceType; color: Color }[]): PieceEl[] {
  const result: PieceEl[] = [];
  const bySq = new Map(prev.map((p) => [p.square, p]));
  const used = new Set<number>();
  const pending: typeof next = [];
  for (const n of next) {
    const p = bySq.get(n.square);
    if (p && p.type === n.type && p.color === n.color) { result.push({ ...p, fresh: false }); used.add(p.id); }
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
      result.push({ ...v, square: n.square, fresh: false });
    } else result.push({ id: idCounter++, ...n, fresh: true });
  }
  return result;
}

function sqXY(square: string, orientation: Color) {
  const f = square.charCodeAt(0) - 97, r = square.charCodeAt(1) - 49;
  return orientation === 'w' ? { x: f, y: 7 - r } : { x: 7 - f, y: r };
}

const ARROW_COLORS: Record<string, string> = { green: '#2f9e62', red: '#e0563b', blue: '#3d7fd8', gold: '#e1a21a' };

export function Board(props: BoardProps) {
  const {
    fen, orientation = 'w', interactive = false, movable = 'w', dests, onMove, onIllegal, isPromotion,
    onSquareTap, lastMove, check, marks, arrows, stars, labels, coords = true, showDests = true,
    animate = true, resetKey, flash, preview, className = '', ariaLabel,
  } = props;

  const boardRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const [pieces, setPieces] = useState<PieceEl[]>(() => parsePlacement(fen).map((p) => ({ id: idCounter++, ...p, fresh: false })));
  const [noAnim, setNoAnim] = useState(true);
  const lastReset = useRef(resetKey);
  const [selected, setSelected] = useState<string | null>(null);
  const [dragFrom, setDragFrom] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<string | null>(null);
  const [promo, setPromo] = useState<{ from: string; to: string; color: Color } | null>(null);
  const drag = useRef<{ from: string; x0: number; y0: number; lx: number; ly: number; id: number; active: boolean; wasSel: boolean } | null>(null);

  // Stellung übernehmen (mit Animation, außer bei neuem resetKey)
  useLayoutEffect(() => {
    const placement = parsePlacement(fen);
    if (lastReset.current !== resetKey) {
      lastReset.current = resetKey;
      setNoAnim(true);
      setPieces(placement.map((p) => ({ id: idCounter++, ...p, fresh: true })));
    } else {
      setPieces((prev) => diffPieces(prev, placement));
    }
    setSelected(null);
    setPromo(null);
  }, [fen, resetKey]);

  useEffect(() => {
    if (!noAnim) return;
    const t = requestAnimationFrame(() => requestAnimationFrame(() => setNoAnim(false)));
    return () => cancelAnimationFrame(t);
  }, [noAnim]);

  const pieceAt = useMemo(() => {
    const m = new Map<string, PieceEl>();
    for (const p of pieces) m.set(p.square, p);
    return m;
  }, [pieces]);

  const destsOf = useCallback((sq: string) => dests?.get(sq) ?? [], [dests]);
  const canMove = (p?: PieceEl) => !!p && interactive && (movable === 'both' || p.color === movable) && destsOf(p.square).length >= 0;

  const squareAt = (cx: number, cy: number): string | null => {
    const el = boardRef.current;
    if (!el) return null;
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

  const moveGhost = (cx: number, cy: number) => {
    const el = boardRef.current, g = ghostRef.current;
    if (!el || !g) return;
    const r = el.getBoundingClientRect();
    const size = r.width / 8;
    g.style.transform = `translate(${cx - r.left - size / 2}px, ${cy - r.top - size * 0.62}px) scale(1.18)`;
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

  const endDrag = (e: React.PointerEvent, cancel = false) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    drag.current = null;
    try { boardRef.current?.releasePointerCapture(e.pointerId); } catch { /* egal */ }
    if (d.active) {
      setDragFrom(null);
      setDragOver(null);
      if (cancel) return;
      const sq = squareAt(e.clientX, e.clientY);
      if (sq && sq !== d.from) {
        if (destsOf(d.from).includes(sq)) finishMove(d.from, sq);
        else { onIllegal?.(d.from, sq); }
      }
    } else if (d.wasSel) {
      setSelected(null);
    }
  };

  useLayoutEffect(() => {
    if (dragFrom && drag.current) moveGhost(drag.current.lx, drag.current.ly);
  }, [dragFrom]);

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

  return (
    <div className={`board-wrap ${className}`}>
      <div
        ref={boardRef}
        className={`board ${noAnim || !animate ? 'no-anim' : ''} ${interactive ? 'is-interactive' : ''} ${onSquareTap && !interactive ? 'is-tappable' : ''}`}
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
            <div key={sq} className={`sq ${dark ? 'dark' : 'light'}`} role="gridcell"
              aria-label={`${sq}${p ? ', ' + (p.color === 'w' ? 'weißer' : 'schwarzer') + ' ' + PIECE_NAMES[p.type] : ''}`}>
              {isLast && <div className="ov ov-last" />}
              {shownSel === sq && <div className="ov ov-sel" />}
              {mark && <div className={`ov ov-${mark}`} />}
              {dragOver === sq && dragFrom && <div className="ov ov-over" />}
              {check === sq && <div className="ov ov-check" />}
              {flash && flash.square === sq && <div key={flash.n} className={`ov ov-flash-${flash.kind}`} />}
              {starSet.has(sq) && <div className="star" aria-label="Stern"><svg viewBox="0 0 24 24"><path d="M12 2.6l2.8 6.1 6.6.7-4.9 4.5 1.4 6.5L12 17.1l-5.9 3.3 1.4-6.5L2.6 9.4l6.6-.7z" /></svg></div>}
              {isDest && <div className={occupied ? 'dest-cap' : 'dest'} />}
              {labels?.[sq] && <div className="sq-label">{labels[sq]}</div>}
              {coords && x === 0 && <span className="coord coord-r">{sq[1]}</span>}
              {coords && y === 7 && <span className="coord coord-f">{sq[0]}</span>}
            </div>
          );
        })}

        {pieces.map((p) => {
          const { x, y } = sqXY(p.square, orientation);
          const hidden = dragFrom === p.square;
          return (
            <div key={p.id}
              className={`piece ${p.fresh ? 'fresh' : ''} ${hidden ? 'dragging-src' : ''}`}
              style={{ transform: `translate(${x * 100}%, ${y * 100}%)`, backgroundImage: `url("${pieceUri(p.color, p.type)}")` }} />
          );
        })}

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
              return <line key={i} x1={sx} y1={sy} x2={ex} y2={ey} stroke={ARROW_COLORS[c]} strokeWidth="17" strokeLinecap="round" opacity="0.82" markerEnd={`url(#ah-${c})`} />;
            })}
          </svg>
        )}

        {dragPiece && (
          <div ref={ghostRef} className="piece ghost" style={{ backgroundImage: `url("${pieceUri(dragPiece.color, dragPiece.type)}")` }} />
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
    </div>
  );
}
