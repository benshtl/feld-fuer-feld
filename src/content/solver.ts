/* Kürzester Weg für Sternchen- und Schlagaufgaben (Breitensuche) */
import { Chess, withTurn } from '../chess/core';

function placement(fen: string) { return fen.split(' ')[0]; }

export function minMoves(fen: string, mode: 'stars' | 'capture', stars: string[] = [], maxDepth = 12): number {
  const start = withTurn(fen, 'w');
  const goalMask = (1 << stars.length) - 1;
  const blackCount = (f: string) => (placement(f).match(/[a-z]/g) || []).length;
  const key = (f: string, mask: number) => placement(f) + '|' + mask;
  const done = (f: string, mask: number) => (mode === 'stars' ? mask === goalMask : blackCount(f) === 0);
  if (done(start, 0)) return 0;
  let frontier: { fen: string; mask: number }[] = [{ fen: start, mask: 0 }];
  const seen = new Set<string>([key(start, 0)]);
  for (let d = 1; d <= maxDepth; d++) {
    const next: { fen: string; mask: number }[] = [];
    for (const s of frontier) {
      const c = new Chess(s.fen);
      for (const m of c.moves()) {
        if (m.color !== 'w') continue;
        c.move(m.uci);
        const nf = withTurn(c.fen(), 'w');
        c.undo();
        let mask = s.mask;
        const si = stars.indexOf(m.to);
        if (si >= 0) mask |= 1 << si;
        if (done(nf, mask)) return d;
        const k = key(nf, mask);
        if (seen.has(k)) continue;
        seen.add(k);
        next.push({ fen: nf, mask });
      }
    }
    frontier = next;
    if (!frontier.length) break;
  }
  return -1;
}
