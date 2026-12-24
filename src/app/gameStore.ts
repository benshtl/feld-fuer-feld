import { KEY_SUFFIX } from '../variant';
/* Laufende Partie – bleibt beim Wechsel der Ansicht erhalten und wird auf dem Gerät zwischengespeichert */
import { useSyncExternalStore } from 'react';
import type { Color } from '../chess/core';

export interface GameState {
  id: string;
  mode: 'computer' | 'zwei';
  level: number;
  userColor: Color;
  startFen: string;
  moves: string[];
  orientation: Color;
  dests: boolean;
  threats: boolean;
  hints: number;
  undos: number;
  startedAt: number;
  result?: { winner?: Color; reason: string };
  recorded?: boolean;
}

const KEY = 'feldfuerfeld-partie-v1' + KEY_SUFFIX;
let game: GameState | null = load();
const listeners = new Set<() => void>();

function load(): GameState | null {
  try { const raw = localStorage.getItem(KEY); return raw ? JSON.parse(raw) : null; } catch { return null; }
}
function persist() {
  try { if (game) localStorage.setItem(KEY, JSON.stringify(game)); else localStorage.removeItem(KEY); } catch { /* egal */ }
}

export function getGame() { return game; }
export function setGame(g: GameState | null) { game = g; persist(); listeners.forEach((l) => l()); }
export function patchGame(p: Partial<GameState>) { if (!game) return; game = { ...game, ...p }; persist(); listeners.forEach((l) => l()); }
export function useGame() {
  return useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, () => game, () => game);
}
export function restoreGame(g: GameState | null | undefined) { if (g && typeof g === 'object' && Array.isArray(g.moves)) setGame(g); }
