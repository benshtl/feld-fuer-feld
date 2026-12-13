/* Verbindung zum Rechen-Thread – mit Rückfallebene, falls Worker nicht erlaubt sind */
import { Chess } from './core';
import { chooseMove, analyse, analyseGame } from './engine';

type Pending = { resolve: (v: unknown) => void; reject: (e: unknown) => void; progress?: (p: number) => void };

class EngineClient {
  private worker: Worker | null = null;
  private seq = 1;
  private pending = new Map<number, Pending>();
  private failed = false;

  private ensure(): Worker | null {
    if (this.worker || this.failed) return this.worker;
    try {
      const w = new Worker('engine.js');
      w.onmessage = (e: MessageEvent) => {
        const d = e.data as { id: number; ok?: boolean; result?: unknown; error?: string; progress?: number };
        const p = this.pending.get(d.id);
        if (!p) return;
        if (typeof d.progress === 'number') { p.progress?.(d.progress); return; }
        this.pending.delete(d.id);
        if (d.ok) p.resolve(d.result); else p.reject(new Error(d.error));
      };
      w.onerror = () => {
        this.failed = true;
        this.worker = null;
        const all = [...this.pending.values()];
        this.pending.clear();
        all.forEach((p) => p.reject(new Error('worker')));
      };
      this.worker = w;
    } catch {
      this.failed = true;
    }
    return this.worker;
  }

  private call<T>(msg: Record<string, unknown>, fallback: () => T, progress?: (p: number) => void): Promise<T> {
    const w = this.ensure();
    if (!w) return new Promise((res, rej) => setTimeout(() => { try { res(fallback()); } catch (e) { rej(e); } }, 40));
    const id = this.seq++;
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, { resolve: resolve as (v: unknown) => void, reject, progress });
      w.postMessage({ ...msg, id });
    }).catch((e) => {
      if (this.failed) return fallback();
      throw e;
    });
  }

  private pos(fen: string, moves: string[]) {
    const c = new Chess(fen);
    for (const m of moves) c.move(m);
    return c;
  }

  bestMove(fen: string, moves: string[], level: number) {
    return this.call(
      { kind: 'move', fen, moves, level },
      () => chooseMove(this.pos(fen, moves), Math.min(level, 4), moves),
    );
  }

  analyse(fen: string, moves: string[], timeMs: number) {
    return this.call({ kind: 'analyse', fen, moves, timeMs }, () => analyse(this.pos(fen, moves), Math.min(timeMs, 400)));
  }

  analyseGame(fen: string, moves: string[], perMs: number, progress?: (p: number) => void) {
    return this.call({ kind: 'game', fen, moves, timeMs: perMs }, () => analyseGame(fen, moves, Math.min(perMs, 60)), progress);
  }
}

export const engine = new EngineClient();
