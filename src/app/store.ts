/* Lernprofil: Fortschritt, Erfahrungspunkte, Statistiken, Einstellungen.
 * Gespeichert lokal (Gerät) und – wenn verfügbar – privat im Claude-Konto (geräteübergreifend). */
import { useSyncExternalStore } from 'react';
import { getCapability } from './claude';

import { FX3D, KEY_SUFFIX } from '../variant';
export type ThemePref = 'system' | 'hell' | 'dunkel' | 'neon';
export type BoardTheme = 'turnier' | 'holz' | 'schiefer' | 'neon';
/** Farbschema wählen: Neon bringt sein eigenes Brett mit; beim Verlassen kommt das Turnierbrett zurück */
export function applyThemeChoice(st: { theme: ThemePref; board: BoardTheme }, theme: ThemePref) {
  const wasNeon = st.theme === 'neon';
  st.theme = theme;
  if (theme === 'neon') st.board = 'neon';
  else if (wasNeon && st.board === 'neon') st.board = 'turnier';
}

export interface LessonProgress { done: boolean; stars: number; runs: number; lastAt: number; firstTry: number; graded: number }
export interface GameRecord {
  id: string; at: number; mode: 'computer' | 'zwei'; level?: number; color: 'w' | 'b';
  result: 'win' | 'loss' | 'draw'; reason: string; moves: string; plies: number;
  accuracy?: number; errors?: number;
}
export interface Settings {
  theme: ThemePref; board: BoardTheme; sound: boolean; coords: boolean; dests: boolean; anim: boolean; threats: boolean;
  /** nur 3D-Testversion: 3D-Ansicht, epische Effekte, Kamerawinkel in Grad */
  view3d: boolean; fx: boolean; tilt: number;
}
export interface Profile {
  v: 1;
  createdAt: number;
  updatedAt: number;
  xp: number;
  lessons: Record<string, LessonProgress>;
  topics: Record<string, { r: number; w: number }>;
  answers: { r: number; w: number };
  games: { played: number; won: number; lost: number; drawn: number };
  byLevel: Record<string, { w: number; l: number; d: number }>;
  gameLog: GameRecord[];
  puzzles: { solved: number; failed: number; seen: Record<string, number> };
  mistakes: Record<string, number>;
  activity: Record<string, number>;
  goalXp: number;
  coordBest: number;
  settings: Settings;
}

export function defaultProfile(): Profile {
  const now = Date.now();
  return {
    v: 1, createdAt: now, updatedAt: 0, xp: 0, lessons: {}, topics: {}, answers: { r: 0, w: 0 },
    games: { played: 0, won: 0, lost: 0, drawn: 0 }, byLevel: {}, gameLog: [],
    puzzles: { solved: 0, failed: 0, seen: {} }, mistakes: {}, activity: {}, goalXp: 50, coordBest: 0,
    settings: FX3D
      ? { theme: 'neon', board: 'neon', sound: true, coords: true, dests: true, anim: true, threats: true, view3d: true, fx: true, tilt: 38 }
      : { theme: 'system', board: 'turnier', sound: true, coords: true, dests: true, anim: true, threats: true, view3d: false, fx: false, tilt: 38 },
  };
}

/* ---------- Level ---------- */
export const LEVELS = [
  { name: 'Schach-Neuling', xp: 0 },
  { name: 'Schach-Einsteiger', xp: 200 },
  { name: 'Schach-Lernender', xp: 600 },
  { name: 'Schach-Spieler', xp: 1400 },
  { name: 'Fortgeschrittener Spieler', xp: 3000 },
];
export function levelInfo(xp: number) {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1].xp) i++;
  const cur = LEVELS[i], next = LEVELS[i + 1];
  const pct = next ? (xp - cur.xp) / (next.xp - cur.xp) : 1;
  return { index: i, name: cur.name, next: next?.name, toNext: next ? next.xp - xp : 0, pct: Math.max(0, Math.min(1, pct)) };
}

/* ---------- Datum (lokal) ---------- */
export function dayKey(d = new Date()): string {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
export function streak(p: Profile): number {
  let n = 0;
  const d = new Date();
  if (!p.activity[dayKey(d)]) d.setDate(d.getDate() - 1);
  while (p.activity[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/* ---------- Zustand ---------- */
const MAIN_KEY = 'feldfuerfeld-profil-v1';
const LS_KEY = MAIN_KEY + KEY_SUFFIX;
function loadLocal(): Profile | null {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return normalize(JSON.parse(raw));
    if (FX3D) {
      // Erster Start der 3D-Testversion: Fortschritt der normalen App übernehmen (nur lesen, nie dorthin schreiben)
      const main = localStorage.getItem(MAIN_KEY);
      if (!main) return null;
      const p = normalize(JSON.parse(main));
      p.settings = { ...p.settings, theme: 'neon', board: 'neon', view3d: true, fx: true, tilt: 38 };
      return p;
    }
    return null;
  } catch { return null; }
}
function normalize(p: Partial<Profile>): Profile {
  const d = defaultProfile();
  const out = { ...d, ...p, settings: { ...d.settings, ...(p.settings || {}) } } as Profile;
  out.games = { ...d.games, ...(p.games || {}) };
  out.puzzles = { ...d.puzzles, ...(p.puzzles || {}) };
  out.answers = { ...d.answers, ...(p.answers || {}) };
  return out;
}

let state: Profile = loadLocal() ?? defaultProfile();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function getProfile() { return state; }
export function subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }
export function useProfile(): Profile { return useSyncExternalStore(subscribe, getProfile, getProfile); }

export function updateProfile(fn: (p: Profile) => void) {
  const draft: Profile = JSON.parse(JSON.stringify(state));
  fn(draft);
  draft.updatedAt = Date.now();
  state = draft;
  emit();
  scheduleSave();
}

/* ---------- XP ---------- */
export interface XpEvent { amount: number; at: number }
const xpListeners = new Set<(e: XpEvent) => void>();
export function onXp(fn: (e: XpEvent) => void) { xpListeners.add(fn); return () => { xpListeners.delete(fn); }; }
export function addXp(p: Profile, amount: number) {
  if (amount <= 0) return;
  p.xp += amount;
  const k = dayKey();
  p.activity[k] = (p.activity[k] || 0) + amount;
  const keys = Object.keys(p.activity).sort();
  while (keys.length > 120) delete p.activity[keys.shift() as string];
  const ev = { amount, at: Date.now() };
  setTimeout(() => xpListeners.forEach((l) => l(ev)), 0);
}
export function noteTopic(p: Profile, topic: string, right: boolean) {
  const t = p.topics[topic] || (p.topics[topic] = { r: 0, w: 0 });
  if (right) t.r++; else t.w++;
  if (right) p.answers.r++; else p.answers.w++;
}
export function noteMistake(p: Profile, key: string) { p.mistakes[key] = (p.mistakes[key] || 0) + 1; }

/* ---------- Speichern ---------- */
export type CloudState = 'aus' | 'verbinde' | 'aktiv' | 'fehler';
let cloudState: CloudState = 'verbinde';
const cloudListeners = new Set<() => void>();
export function getCloudState() { return cloudState; }
export function useCloudState() {
  return useSyncExternalStore((f) => { cloudListeners.add(f); return () => { cloudListeners.delete(f); }; }, getCloudState, getCloudState);
}
function setCloud(s: CloudState) { cloudState = s; cloudListeners.forEach((l) => l()); }

let localTimer: ReturnType<typeof setTimeout> | null = null;
let cloudTimer: ReturnType<typeof setTimeout> | null = null;
let cloudDoc: { set: (v: unknown) => Promise<unknown> } | null = null;
let cloudReady = false;
let writing = false, dirty = false;

function saveLocal() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch { /* Speicher nicht verfügbar */ }
}
// sofort lokal sichern – so geht auch beim schnellen Schließen nichts verloren
function scheduleSave() {
  if (localTimer) { clearTimeout(localTimer); localTimer = null; }
  saveLocal();
  if (cloudReady) {
    if (cloudTimer) clearTimeout(cloudTimer);
    cloudTimer = setTimeout(writeCloud, 1500);
  }
}

async function writeCloud() {
  if (!cloudDoc || !cloudReady) return;
  if (writing) { dirty = true; return; }
  writing = true; dirty = false;
  try {
    await cloudDoc.set(JSON.parse(JSON.stringify(state)));
    setCloud('aktiv');
  } catch {
    setCloud('fehler');
  } finally {
    writing = false;
    if (dirty) { dirty = false; setTimeout(writeCloud, 800); }
  }
}

// Beim Verlassen der Seite noch ausstehende Konto-Speicherung anstoßen
try {
  const flush = () => { saveLocal(); if (cloudReady && cloudTimer) { clearTimeout(cloudTimer); cloudTimer = null; writeCloud(); } };
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
} catch { /* egal */ }

function hasProgress(p: Profile) { return p.xp > 0 || Object.keys(p.lessons).length > 0 || p.games.played > 0; }

export function mergeProfiles(a: Profile, b: Profile): Profile {
  const newer = a.updatedAt >= b.updatedAt ? a : b;
  const out: Profile = JSON.parse(JSON.stringify(newer));
  out.createdAt = Math.min(a.createdAt || Date.now(), b.createdAt || Date.now());
  out.xp = Math.max(a.xp, b.xp);
  for (const id of new Set([...Object.keys(a.lessons), ...Object.keys(b.lessons)])) {
    const x = a.lessons[id], y = b.lessons[id];
    if (!x || !y) { out.lessons[id] = JSON.parse(JSON.stringify(x || y)); continue; }
    const best = (x.done ? 10 : 0) + x.stars >= (y.done ? 10 : 0) + y.stars ? x : y;
    out.lessons[id] = { ...best, runs: Math.max(x.runs, y.runs), lastAt: Math.max(x.lastAt, y.lastAt) };
  }
  for (const k of new Set([...Object.keys(a.topics), ...Object.keys(b.topics)])) {
    const x = a.topics[k] || { r: 0, w: 0 }, y = b.topics[k] || { r: 0, w: 0 };
    out.topics[k] = { r: Math.max(x.r, y.r), w: Math.max(x.w, y.w) };
  }
  out.answers = { r: Math.max(a.answers.r, b.answers.r), w: Math.max(a.answers.w, b.answers.w) };
  out.games = {
    played: Math.max(a.games.played, b.games.played), won: Math.max(a.games.won, b.games.won),
    lost: Math.max(a.games.lost, b.games.lost), drawn: Math.max(a.games.drawn, b.games.drawn),
  };
  for (const k of new Set([...Object.keys(a.byLevel), ...Object.keys(b.byLevel)])) {
    const x = a.byLevel[k] || { w: 0, l: 0, d: 0 }, y = b.byLevel[k] || { w: 0, l: 0, d: 0 };
    out.byLevel[k] = { w: Math.max(x.w, y.w), l: Math.max(x.l, y.l), d: Math.max(x.d, y.d) };
  }
  const log = new Map<string, GameRecord>();
  for (const g of [...a.gameLog, ...b.gameLog]) log.set(g.id, g);
  out.gameLog = [...log.values()].sort((x, y) => y.at - x.at).slice(0, 30);
  out.puzzles = {
    solved: Math.max(a.puzzles.solved, b.puzzles.solved), failed: Math.max(a.puzzles.failed, b.puzzles.failed),
    seen: { ...b.puzzles.seen, ...a.puzzles.seen },
  };
  for (const k of new Set([...Object.keys(a.mistakes), ...Object.keys(b.mistakes)])) out.mistakes[k] = Math.max(a.mistakes[k] || 0, b.mistakes[k] || 0);
  for (const k of new Set([...Object.keys(a.activity), ...Object.keys(b.activity)])) out.activity[k] = Math.max(a.activity[k] || 0, b.activity[k] || 0);
  out.coordBest = Math.max(a.coordBest, b.coordBest);
  out.updatedAt = Math.max(a.updatedAt, b.updatedAt);
  return out;
}

interface DbSnap { exists: boolean; data: () => unknown; metadata?: { fromCache?: boolean } }
interface DbDoc { get: () => Promise<DbSnap>; set: (v: unknown) => Promise<unknown> }
interface Db { collection: (path: string) => { doc: (id: string) => DbDoc } }
interface UserCap { id: () => Promise<string> }

/** Verbindet das Profil mit dem privaten Speicher im Claude-Konto */
export async function initCloud() {
  try {
    const [db, user] = await Promise.all([getCapability<Db>('db', 60000), getCapability<UserCap>('user', 60000)]);
    if (!db || !user) { setCloud('aus'); return; }
    const id = await user.id();
    if (!id) { setCloud('aus'); return; }
    const doc = db.collection('data/users/' + id).doc('profil');
    const snap = await Promise.race([
      doc.get(),
      new Promise<null>((r) => setTimeout(() => r(null), 10000)),
    ]);
    if (!snap) { setCloud('fehler'); return; }
    cloudDoc = doc;
    if (snap.exists) {
      const remote = normalize(snap.data() as Partial<Profile>);
      const merged = mergeProfiles(state, remote);
      state = merged;
      emit();
      try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch { /* egal */ }
      cloudReady = true;
      setCloud('aktiv');
      if (JSON.stringify(merged) !== JSON.stringify(remote)) writeCloud();
    } else if (!snap.metadata?.fromCache) {
      cloudReady = true;
      setCloud('aktiv');
      if (hasProgress(state)) writeCloud();
    } else {
      setCloud('fehler');
    }
  } catch {
    setCloud('fehler');
  }
}

export function exportProfile(): string {
  return btoa(unescape(encodeURIComponent(JSON.stringify(state))));
}
export function importProfile(code: string): boolean {
  try {
    const p = normalize(JSON.parse(decodeURIComponent(escape(atob(code.trim())))));
    if (typeof p.xp !== 'number' || typeof p.lessons !== 'object') return false;
    state = mergeProfiles(state, p);
    state.updatedAt = Date.now();
    emit();
    scheduleSave();
    return true;
  } catch { return false; }
}
export function resetProfile() {
  const keep = state.settings;
  state = defaultProfile();
  state.settings = keep;
  state.updatedAt = Date.now();
  emit();
  scheduleSave();
}
