/* Deutsche Bezeichnungen und Notation */
import type { Color, GameEndReason, Move, PieceType } from './core';

export const NAME: Record<PieceType, string> = { k: 'König', q: 'Dame', r: 'Turm', b: 'Läufer', n: 'Springer', p: 'Bauer' };
const ART_NOM: Record<PieceType, string> = { k: 'der', q: 'die', r: 'der', b: 'der', n: 'der', p: 'der' };
const ART_AKK: Record<PieceType, string> = { k: 'den', q: 'die', r: 'den', b: 'den', n: 'den', p: 'den' };
const AKK_NAME: Record<PieceType, string> = { k: 'König', q: 'Dame', r: 'Turm', b: 'Läufer', n: 'Springer', p: 'Bauern' };
const INDEF: Record<PieceType, string> = { k: 'ein', q: 'eine', r: 'ein', b: 'ein', n: 'ein', p: 'ein' };
const INDEF_AKK: Record<PieceType, string> = { k: 'einen', q: 'eine', r: 'einen', b: 'einen', n: 'einen', p: 'einen' };

export const nomDef = (t: PieceType) => `${ART_NOM[t]} ${NAME[t]}`;
export const akkDef = (t: PieceType) => `${ART_AKK[t]} ${AKK_NAME[t]}`;
export const nomIndef = (t: PieceType) => `${INDEF[t]} ${NAME[t]}`;
export const akkIndef = (t: PieceType) => `${INDEF_AKK[t]} ${AKK_NAME[t]}`;

/** "weißer Springer" / "schwarze Dame" (Nominativ, ohne Artikel) */
export function colorName(c: Color, t: PieceType): string {
  const fem = t === 'q';
  const adj = c === 'w' ? (fem ? 'weiße' : 'weißer') : (fem ? 'schwarze' : 'schwarzer');
  return `${adj} ${NAME[t]}`;
}

export function sanDe(san: string): string {
  return san.replace(/[QRBN]/g, (c) => ({ Q: 'D', R: 'T', B: 'L', N: 'S' } as Record<string, string>)[c]);
}

export const colorWord = (c: Color) => (c === 'w' ? 'Weiß' : 'Schwarz');

export const REASON_TEXT: Record<GameEndReason | 'aufgabe', string> = {
  matt: 'Schachmatt',
  patt: 'Patt – der Spieler am Zug hat keinen erlaubten Zug, steht aber nicht im Schach',
  wiederholung: 'Dreifache Stellungswiederholung',
  fuenfzig: '50-Züge-Regel: 50 Züge lang kein Schlagen und kein Bauernzug',
  material: 'Zu wenig Material – niemand kann noch mattsetzen',
  aufgabe: 'Aufgegeben',
};

/** Zugliste "1. e4 e5 2. Sf3 …" */
export function moveListDe(moves: Move[], startMoveNo = 1, startColor: Color = 'w'): { no: number; w?: string; b?: string }[] {
  const rows: { no: number; w?: string; b?: string }[] = [];
  let no = startMoveNo;
  let row: { no: number; w?: string; b?: string } | null = null;
  moves.forEach((m, i) => {
    const color = i === 0 ? startColor : m.color;
    if (color === 'w' || !row) { row = { no }; rows.push(row); }
    if (m.color === 'w') row.w = sanDe(m.san); else { row.b = sanDe(m.san); no++; row = null; }
  });
  return rows;
}

export function pawnsWord(n: number) { return n === 1 ? '1 Bauer' : `${n} Bauern`; }
