/* Stellungsfakten für Warnungen, Analyse und den KI-Lehrer */
import { Chess, PIECE_VALUE, type Color, type PieceType } from './core';
import { colorName, sanDe } from './german';

export interface Threat {
  square: string; type: PieceType; color: Color;
  attackers: string[]; defenders: string[];
  hanging: boolean; // ungedeckt angegriffen oder von einer billigeren Figur angegriffen
}

export function threatsAgainst(c: Chess, color: Color): Threat[] {
  const out: Threat[] = [];
  const opp: Color = color === 'w' ? 'b' : 'w';
  for (const p of c.pieces()) {
    if (p.color !== color || p.type === 'k') continue;
    const attackers = c.attackersOf(p.square, opp);
    if (!attackers.length) continue;
    const defenders = c.attackersOf(p.square, color);
    const minAtt = Math.min(...attackers.map((s) => PIECE_VALUE[c.get(s)!.type] || 100));
    const hanging = defenders.length === 0 || minAtt < PIECE_VALUE[p.type];
    out.push({ square: p.square, type: p.type, color, attackers, defenders, hanging });
  }
  return out.sort((a, b) => PIECE_VALUE[b.type] - PIECE_VALUE[a.type]);
}

export function material(c: Chess): { w: number; b: number } {
  let w = 0, b = 0;
  for (const p of c.pieces()) { if (p.color === 'w') w += PIECE_VALUE[p.type]; else b += PIECE_VALUE[p.type]; }
  return { w, b };
}

/** Geschlagene Figuren (gegenüber der vollständigen Grundausstattung) */
export function capturedPieces(c: Chess): { w: PieceType[]; b: PieceType[] } {
  const full: Record<PieceType, number> = { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 };
  const have = { w: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 }, b: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 } } as Record<Color, Record<PieceType, number>>;
  for (const p of c.pieces()) have[p.color][p.type]++;
  const res: { w: PieceType[]; b: PieceType[] } = { w: [], b: [] };
  for (const col of ['w', 'b'] as Color[]) {
    for (const t of ['q', 'r', 'b', 'n', 'p'] as PieceType[]) {
      // Umwandlungen: mehr Figuren als üblich gleichen fehlende Bauern aus
      const missing = Math.max(0, full[t] - have[col][t]);
      for (let i = 0; i < missing; i++) res[col].push(t);
    }
  }
  return res;
}

export function asciiBoard(c: Chess): string {
  const rows: string[] = [];
  for (let r = 8; r >= 1; r--) {
    let line = r + ' ';
    for (const f of 'abcdefgh') {
      const p = c.get(f + r);
      line += p ? (p.color === 'w' ? p.type.toUpperCase() : p.type) : '.';
      line += ' ';
    }
    rows.push(line.trimEnd());
  }
  rows.push('  a b c d e f g h');
  return rows.join('\n');
}

export function describeThreats(c: Chess, color: Color): string {
  const t = threatsAgainst(c, color);
  if (!t.length) return 'keine';
  return t.map((x) => `${colorName(x.color, x.type)} auf ${x.square} (angegriffen von ${x.attackers.map((s) => s + ' ' + colorName(c.get(s)!.color, c.get(s)!.type)).join(', ')}; gedeckt: ${x.defenders.length ? x.defenders.join(', ') : 'nein'}${x.hanging ? '; GEFÄHRDET' : ''})`).join('; ');
}

export function legalMovesDe(c: Chess, square?: string): string[] {
  return c.moves(square).map((m) => sanDe(m.san));
}
