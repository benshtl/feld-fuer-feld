/* Einfache Navigation über den Anker der Adresse (#lernpfad, #lektion-s1-05 …) */
import { useSyncExternalStore } from 'react';

let current = readHash();
const listeners = new Set<() => void>();

function readHash(): string {
  try { return decodeURIComponent((location.hash || '').replace(/^#/, '')) || 'start'; } catch { return 'start'; }
}

window.addEventListener('hashchange', () => {
  const h = readHash();
  if (h === current) return;
  current = h;
  listeners.forEach((l) => l());
  try { window.scrollTo(0, 0); } catch { /* egal */ }
});

/** Wechselt die Ansicht (Rücksprung immer über ausdrückliche Ziele, nie über history.back) */
export function navigate(route: string) {
  if (route === current) return;
  current = route;
  try { location.hash = route; } catch { /* in manchen Ansichten nicht erlaubt */ }
  listeners.forEach((l) => l());
  try { window.scrollTo(0, 0); } catch { /* egal */ }
}

export function getRoute() { return current; }

export function useRoute(): string {
  return useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, () => current, () => current);
}
