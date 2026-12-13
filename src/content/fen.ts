/* Stellungen bequem beschreiben: fenOf('Ke1 Qd1 pe7') – Großbuchstaben = Weiß, klein = Schwarz */
import { sqIndex } from '../chess/core';

export function fenOf(spec: string, turn: 'w' | 'b' = 'w', castling = '-'): string {
  const grid: string[][] = Array.from({ length: 8 }, () => Array(8).fill(''));
  for (const tok of spec.trim().split(/\s+/).filter(Boolean)) {
    const piece = tok[0];
    const sq = tok.slice(1);
    const idx = sqIndex(sq);
    if (!/^[KQRBNPkqrbnp]$/.test(piece) || idx < 0) throw new Error('Ungültige Angabe: ' + tok);
    const f = idx & 7, r = idx >> 4;
    grid[7 - r][f] = piece;
  }
  const rows = grid.map((row) => {
    let s = '', e = 0;
    for (const c of row) { if (!c) e++; else { if (e) { s += e; e = 0; } s += c; } }
    if (e) s += e;
    return s;
  });
  return `${rows.join('/')} ${turn} ${castling} - 0 1`;
}

export const FILES = 'abcdefgh';
export const rankSquares = (r: number) => FILES.split('').map((f) => f + r);
export const fileSquares = (f: string) => [1, 2, 3, 4, 5, 6, 7, 8].map((r) => f + r);
export const zone = (squares: string[], kind: 'zone' | 'hint' | 'good' | 'bad' = 'zone') =>
  Object.fromEntries(squares.map((s) => [s, kind])) as Record<string, 'zone' | 'hint' | 'good' | 'bad'>;
export const diagonal = (from: string, to: string) => {
  const out: string[] = [];
  const df = Math.sign(to.charCodeAt(0) - from.charCodeAt(0)), dr = Math.sign(to.charCodeAt(1) - from.charCodeAt(1));
  let f = from.charCodeAt(0), r = from.charCodeAt(1);
  for (;;) {
    out.push(String.fromCharCode(f) + String.fromCharCode(r));
    if (f === to.charCodeAt(0) && r === to.charCodeAt(1)) break;
    f += df; r += dr;
    if (out.length > 8) break;
  }
  return out;
};
