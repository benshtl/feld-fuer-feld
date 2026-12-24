/*
 * Feld für Feld – eigene Figurengrafiken (Staunton-Silhouetten, 100×100)
 */
import type { Color, PieceType } from '../chess/core';

interface Style { fill: string; stroke: string; detail: string; eye: string; accent?: string }
const WHITE_STYLE: Style = { fill: '#fbfaf6', stroke: '#24262a', detail: '#24262a', eye: '#24262a' };
const BLACK_STYLE: Style = { fill: '#2c2f35', stroke: '#101114', detail: '#d9dcd6', eye: '#e9ece6' };
/* Neon: die Figuren bleiben klassisch, nur Details leuchten dezent – Weiß in Cyan, Schwarz in Pink */
const WHITE_NEON: Style = { fill: '#eceefa', stroke: '#0b0b14', detail: '#43e6f5', eye: '#0b0b14', accent: '#43e6f5' };
const BLACK_NEON: Style = { fill: '#1d1c2e', stroke: '#a9a6dc', detail: '#ff72d6', eye: '#ff72d6', accent: '#ff72d6' };
const GLOW_DEFS = '<defs><filter id="n" filterUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><feGaussianBlur stdDeviation="1.3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';

/* Hologramm (3D-Version): gläserne Figuren mit Zylinder-Schattierung und leuchtendem Rand */
const WHITE_HOLO: Style = { fill: 'url(#hb)', stroke: '#9ff8ff', detail: '#ffffff', eye: '#0b2a33', accent: '#57e6f2' };
const BLACK_HOLO: Style = { fill: 'url(#hb)', stroke: '#ff7ad9', detail: '#ffd2f3', eye: '#ffd2f3', accent: '#ff72d6' };
function holoDefs(color: Color) {
  const st = color === 'w'
    ? [['0', '#3fb9c9'], ['.32', '#e9fdff'], ['.5', '#b8f4fb'], ['1', '#2a8fa0']]
    : [['0', '#240a2a'], ['.32', '#8a2c86'], ['.5', '#4d1650'], ['1', '#1a0820']];
  const glow = color === 'w' ? '#57e6f2' : '#ff72d6';
  return `<defs><linearGradient id="hb" x1="0" x2="1" y1="0" y2="0">${st.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>` +
    `<filter id="n" filterUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><feGaussianBlur stdDeviation="1.3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>` +
    `<filter id="hg" filterUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><feGaussianBlur in="SourceAlpha" stdDeviation="2.2" result="a"/><feFlood flood-color="${glow}" flood-opacity=".75"/><feComposite in2="a" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;
}

export type PieceSet = 'klassisch' | 'neon' | 'holo';
let currentSet: PieceSet = 'klassisch';
/** Figurensatz wählen (Neon gehört zum Neon-Brett) */
export function setPieceSet(set: PieceSet) { currentSet = set; }
export function getPieceSet() { return currentSet; }

const SW = 3.4; // Strichstärke

/** Leuchtende Akzentlinie – nur im Neon-Satz */
function accent(s: Style, d: string, w = 1.8) {
  return s.accent ? `<path d="${d}" fill="none" stroke="${s.accent}" stroke-width="${w}" stroke-linecap="round" filter="url(#n)"/>` : '';
}
function base(s: Style, x: number, w: number, y = 82, h = 8.5) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3.2" fill="${s.fill}" stroke="${s.stroke}" stroke-width="${SW}"/>` +
    accent(s, `M${x + 6} ${y + h / 2} H${x + w - 6}`);
}
function ring(s: Style, x: number, w: number, y: number, h = 7.5, rx = 2.6) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${s.fill}" stroke="${s.stroke}" stroke-width="${SW}"/>`;
}
function shape(s: Style, d: string) {
  return `<path d="${d}" fill="${s.fill}" stroke="${s.stroke}" stroke-width="${SW}" stroke-linejoin="round"/>`;
}
function line(s: Style, d: string, w = 2.4) {
  return `<path d="${d}" fill="none" stroke="${s.detail}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${s.accent ? ' filter="url(#n)"' : ''}/>`;
}

function pawn(s: Style) {
  return shape(s, 'M31 81 C31 69 39 62 42.5 57 L57.5 57 C61 62 69 69 69 81 Z') +
    base(s, 23, 54) +
    ring(s, 35, 30, 51, 7, 3.5) + accent(s, 'M40.5 54.5 H59.5', 1.6) +
    `<circle cx="50" cy="38" r="13" fill="${s.fill}" stroke="${s.stroke}" stroke-width="${SW}"/>`;
}

function rook(s: Style) {
  return shape(s, 'M32 75 L35 41 L65 41 L68 75 Z') +
    base(s, 19, 62) +
    ring(s, 25, 50, 74) +
    ring(s, 28, 44, 35, 7.5) +
    shape(s, 'M28 35.5 V17 H37.5 V24 H45.5 V17 H54.5 V24 H62.5 V17 H72 V35.5 Z') +
    line(s, 'M36 56 H64', 2.2);
}

function bishop(s: Style) {
  return shape(s, 'M38 76 L41 62 L59 62 L62 76 Z') +
    base(s, 21, 58) +
    ring(s, 28, 44, 75) +
    shape(s, 'M50 15.5 C61.5 23.5 68.5 34 66.5 45 C65.4 51.5 61.5 55.5 58 57 L42 57 C38.5 55.5 34.6 51.5 33.5 45 C31.5 34 38.5 23.5 50 15.5 Z') +
    ring(s, 34, 32, 55.5, 7.5, 3.75) +
    `<circle cx="50" cy="12" r="5.2" fill="${s.fill}" stroke="${s.stroke}" stroke-width="${SW}"/>` +
    line(s, 'M56.5 30 L46.5 42', 2.6);
}

function knight(s: Style) {
  return base(s, 21, 58) +
    ring(s, 27, 46, 75) +
    shape(s,
      'M70 76 C73.5 60 73 41 63 27 L61.5 13 L54 22.5 ' +
      'C44 22.5 34.5 30 29 40 L20.5 52 C18.5 55.5 20.5 60.5 25.5 60.5 ' +
      'C30 60.5 35 57.5 39 55.5 C42 54 45 55 46.5 57.5 ' +
      'C41 63 36 69 35 76 Z') +
    `<circle cx="43.5" cy="34" r="2.9" fill="${s.eye}"${s.accent ? ' filter="url(#n)"' : ''}/>` +
    `<circle cx="24.6" cy="54.2" r="1.7" fill="${s.eye}"/>` +
    line(s, 'M64.5 30 C69 41 69.5 55 66.5 70', 2.2);
}

function queen(s: Style) {
  const tips: [number, number][] = [[20, 33], [35, 26], [50, 21.5], [65, 26], [80, 33]];
  return shape(s, 'M31 76 L20.5 36 L35.5 54 L36 29 L47 51 L50 25 L53 51 L64 29 L64.5 54 L79.5 36 L69 76 Z') +
    base(s, 18, 64) +
    ring(s, 25, 50, 74.5) +
    line(s, 'M31.5 64.5 Q50 60 68.5 64.5', 2.4) +
    tips.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.6" fill="${s.fill}" stroke="${s.stroke}" stroke-width="${SW}"/>`).join('');
}

function king(s: Style) {
  return shape(s, 'M33 76 L36 51 L64 51 L67 76 Z') +
    base(s, 18, 64) +
    ring(s, 26, 48, 74.5) +
    shape(s, 'M30.5 51 C25.5 43 26.5 33 36 31.5 C42 30.5 47 33 50 37.5 C53 33 58 30.5 64 31.5 C73.5 33 74.5 43 69.5 51 Z') +
    ring(s, 31, 38, 47.5, 7, 3.5) +
    `<rect x="46.6" y="6" width="6.8" height="27" rx="1.6" fill="${s.fill}" stroke="${s.stroke}" stroke-width="${SW}"/>` +
    `<rect x="39.5" y="12.5" width="21" height="6.8" rx="1.6" fill="${s.fill}" stroke="${s.stroke}" stroke-width="${SW}"/>` +
    line(s, 'M40 62 H60', 2.2);
}

const DRAW: Record<PieceType, (s: Style) => string> = { p: pawn, r: rook, b: bishop, n: knight, q: queen, k: king };

export function pieceSvg(color: Color, type: PieceType, set: PieceSet = currentSet): string {
  if (set === 'holo') {
    const s = color === 'w' ? WHITE_HOLO : BLACK_HOLO;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${holoDefs(color)}<g filter="url(#hg)">${DRAW[type](s)}</g></svg>`;
  }
  const neon = set === 'neon';
  const s = color === 'w' ? (neon ? WHITE_NEON : WHITE_STYLE) : (neon ? BLACK_NEON : BLACK_STYLE);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${neon ? GLOW_DEFS : ''}${DRAW[type](s)}</svg>`;
}

const cache = new Map<string, string>();
export function pieceUri(color: Color, type: PieceType, set: PieceSet = currentSet): string {
  const key = set + color + type;
  let u = cache.get(key);
  if (!u) {
    u = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(pieceSvg(color, type, set));
    cache.set(key, u);
  }
  return u;
}

export const PIECE_NAMES: Record<PieceType, string> = {
  k: 'König', q: 'Dame', r: 'Turm', b: 'Läufer', n: 'Springer', p: 'Bauer',
};
export const PIECE_LETTER_DE: Record<PieceType, string> = { k: 'K', q: 'D', r: 'T', b: 'L', n: 'S', p: '' };
