import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { initCloud } from './app/store';
import { runtime } from './app/claude';
import { getRoute, navigate } from './app/router';
import { getGame, restoreGame } from './app/gameStore';

let started = false;
function start(data: unknown) {
  if (started) return;
  started = true;
  const d = (data || {}) as { route?: string; game?: unknown };
  if (d.game) restoreGame(d.game as Parameters<typeof restoreGame>[0]);
  if (d.route && getRoute() === 'start' && d.route !== 'start') navigate(d.route);
  const el = document.getElementById('root')!;
  el.innerHTML = '';
  createRoot(el).render(<App />);
  setTimeout(() => { initCloud(); }, 0);
}

const hot = runtime()?.hot;
try { hot?.snapshot?.(() => ({ route: getRoute(), game: getGame() })); } catch { /* egal */ }
if (hot?.ready) { try { hot.ready(start); } catch { start({}); } setTimeout(() => start(hot.data ?? {}), 1500); }
else start(hot?.data ?? {});

// Nur in der selbst gehosteten Fassung: offline nutzbar als App auf dem Home-Bildschirm
declare const __PWA__: boolean;
if (__PWA__ && 'serviceWorker' in navigator && !runtime()) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => undefined); });
}
