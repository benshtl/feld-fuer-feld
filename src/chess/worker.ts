/* Rechen-Thread für den Computergegner (läuft getrennt von der Oberfläche) */
import { Chess } from './core';
import { chooseMove, analyse, analyseGame } from './engine';

interface Req { id: number; kind: 'move' | 'analyse' | 'game'; fen: string; moves: string[]; level?: number; timeMs?: number }

function position(fen: string, moves: string[]): Chess {
  const c = new Chess(fen);
  for (const m of moves) if (!c.move(m)) break;
  return c;
}

self.onmessage = (e: MessageEvent<Req>) => {
  const r = e.data;
  try {
    if (r.kind === 'move') {
      const c = position(r.fen, r.moves);
      const res = chooseMove(c, r.level ?? 3, r.moves);
      (self as unknown as Worker).postMessage({ id: r.id, ok: true, result: res });
    } else if (r.kind === 'analyse') {
      const c = position(r.fen, r.moves);
      const res = analyse(c, r.timeMs ?? 500);
      (self as unknown as Worker).postMessage({ id: r.id, ok: true, result: res });
    } else if (r.kind === 'game') {
      const res = analyseGame(r.fen, r.moves, r.timeMs ?? 150, (done, total) => {
        (self as unknown as Worker).postMessage({ id: r.id, progress: done / total });
      });
      (self as unknown as Worker).postMessage({ id: r.id, ok: true, result: res });
    }
  } catch (err) {
    (self as unknown as Worker).postMessage({ id: r.id, ok: false, error: String(err) });
  }
};
