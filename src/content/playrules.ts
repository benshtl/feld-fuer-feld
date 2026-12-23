/* Regeln für Spielaufgaben gegen den Computer – gemeinsam für App und Tests */
import type { Chess, Color, Move } from '../chess/core';
import { material } from '../chess/facts';
import type { PlayGoal } from './types';

export type Verdict = { kind: 'win' | 'lose'; text?: string } | null;

export function matDiff(c: Chess, color: Color) { const m = material(c); return color === 'w' ? m.w - m.b : m.b - m.w; }
const nonKing = (c: Chess, color: Color) => c.pieces().filter((p) => p.color === color && p.type !== 'k');

/** Nach dem eigenen Zug */
export function judgeUser(c: Chess, mv: Move, goal: PlayGoal, user: Color, startDiff: number): Verdict {
  const opp: Color = user === 'w' ? 'b' : 'w';
  const st = c.status();
  if (st.reason === 'matt') return { kind: 'win' };
  if (goal === 'promote' && mv.promotion) return { kind: 'win' };
  if (goal === 'capture-all' && nonKing(c, opp).length === 0) return { kind: 'win' };
  if (st.over) {
    if (goal === 'hold') return { kind: 'win', text: 'Remis – die Stellung ist gehalten.' };
    return { kind: 'lose', text: st.reason === 'patt' ? '**Patt!** Der Gegner hat keinen Zug mehr, steht aber nicht im Schach – das ist nur remis.' : 'Die Partie ist remis ausgegangen.' };
  }
  if (goal === 'mate') {
    const mine = nonKing(c, user);
    if (!mine.some((p) => p.type === 'q' || p.type === 'r' || p.type === 'p') && mine.length < 2) return { kind: 'lose', text: 'Ohne Dame oder Turm kannst du nicht mehr mattsetzen.' };
  }
  if (typeof goal === 'object' && matDiff(c, user) - startDiff >= goal.material && !c.attackersOf(mv.to, opp).length) return { kind: 'win' };
  return null;
}

/** Nach dem Zug des Computers; n = Anzahl eigener Züge bisher */
export function judgeOpp(c: Chess, mv: Move, goal: PlayGoal, user: Color, startDiff: number, n: number, limit?: number): Verdict {
  const st = c.status();
  if (st.reason === 'matt') return { kind: 'lose', text: 'Oh – **du bist mattgesetzt** worden.' };
  if (mv.promotion && (goal === 'promote' || goal === 'hold' || goal === 'capture-all')) return { kind: 'lose', text: 'Der Gegner hat einen Bauern **umgewandelt**.' };
  if (st.over) {
    if (goal === 'hold') return { kind: 'win', text: 'Remis – die Stellung ist gehalten.' };
    return { kind: 'lose', text: 'Die Partie ist remis ausgegangen.' };
  }
  if (goal === 'promote' && !c.pieces().some((p) => p.color === user && p.type === 'p')) return { kind: 'lose', text: 'Du hast keinen Bauern mehr, der sich umwandeln könnte.' };
  if (goal === 'mate') {
    const mine = nonKing(c, user);
    if (!mine.some((p) => p.type === 'q' || p.type === 'r' || p.type === 'p') && mine.length < 2) return { kind: 'lose', text: 'Ohne Dame oder Turm kannst du nicht mehr mattsetzen.' };
  }
  if (typeof goal === 'object' && matDiff(c, user) - startDiff >= goal.material) return { kind: 'win' };
  if (goal === 'hold' && n >= (limit ?? 10)) return { kind: 'win', text: `Du hast ${n} Züge lang gehalten.` };
  if (limit && goal !== 'hold' && n >= limit) return { kind: 'lose', text: `Das Zuglimit von ${limit} Zügen ist erreicht.` };
  return null;
}

export function goalLabel(g: PlayGoal, limit?: number): string {
  const lim = limit ? ` in höchstens ${limit} Zügen` : '';
  if (g === 'mate') return `Setze matt${lim}.`;
  if (g === 'promote') return `Wandle einen Bauern um${lim}.`;
  if (g === 'capture-all') return `Schlage alle gegnerischen Figuren${lim}.`;
  if (g === 'hold') return `Halte die Stellung ${limit ?? 10} Züge lang.`;
  return `Gewinne mindestens ${g.material} ${g.material === 1 ? 'Bauerneinheit' : 'Bauerneinheiten'} Material${lim}.`;
}
