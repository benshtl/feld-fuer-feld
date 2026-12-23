/*
 * Feld für Feld – Computergegner
 * Alpha-Beta-Suche (Negamax, PVS, Ruhesuche, Schach-Verlängerung, Transpositionstabelle,
 * Killer-/History-Heuristik) mit einer Bewertung aus Material, Feldtabellen,
 * Bauernstruktur, Läuferpaar, offenen Linien und Mattführung im Endspiel.
 * Schwache Stufen spielen sinnvoll, machen aber typische Anfängerfehler.
 */
import {
  Chess, WHITE, BLACK, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING,
  F_CAPTURE, F_PROMO, F_EP, mFrom, mTo, mPromo, mFlags, START_FEN,
} from './core';

export const MATE = 30000;
const INF = 32000;
const MAX_PLY = 64;

const MG_VAL = [0, 82, 337, 365, 477, 1025, 0];
const EG_VAL = [0, 94, 281, 297, 512, 936, 0];
const PHASE_INC = [0, 0, 1, 1, 2, 4, 0];
const ORDER_VAL = [0, 100, 320, 330, 500, 900, 2000];

// Feldtabellen aus Sicht von Weiß, Index 0 = a8 … 63 = h1
const P_MG = [
  0, 0, 0, 0, 0, 0, 0, 0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
  5, 5, 10, 25, 25, 10, 5, 5,
  0, 0, 0, 20, 20, 0, 0, 0,
  5, -5, -10, 0, 0, -10, -5, 5,
  5, 10, 10, -20, -20, 10, 10, 5,
  0, 0, 0, 0, 0, 0, 0, 0];
const P_EG = [
  0, 0, 0, 0, 0, 0, 0, 0,
  60, 60, 60, 60, 60, 60, 60, 60,
  35, 35, 35, 35, 35, 35, 35, 35,
  20, 20, 20, 20, 20, 20, 20, 20,
  10, 10, 10, 10, 10, 10, 10, 10,
  5, 5, 5, 5, 5, 5, 5, 5,
  0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0];
const N_T = [
  -50, -40, -30, -30, -30, -30, -40, -50,
  -40, -20, 0, 0, 0, 0, -20, -40,
  -30, 0, 10, 15, 15, 10, 0, -30,
  -30, 5, 15, 20, 20, 15, 5, -30,
  -30, 0, 15, 20, 20, 15, 0, -30,
  -30, 5, 10, 15, 15, 10, 5, -30,
  -40, -20, 0, 5, 5, 0, -20, -40,
  -50, -40, -30, -30, -30, -30, -40, -50];
const B_T = [
  -20, -10, -10, -10, -10, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 5, 10, 10, 5, 0, -10,
  -10, 5, 5, 10, 10, 5, 5, -10,
  -10, 0, 10, 10, 10, 10, 0, -10,
  -10, 10, 10, 10, 10, 10, 10, -10,
  -10, 5, 0, 0, 0, 0, 5, -10,
  -20, -10, -10, -10, -10, -10, -10, -20];
const R_T = [
  0, 0, 0, 0, 0, 0, 0, 0,
  5, 10, 10, 10, 10, 10, 10, 5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  0, 0, 0, 5, 5, 0, 0, 0];
const Q_T = [
  -20, -10, -10, -5, -5, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 5, 5, 5, 5, 0, -10,
  -5, 0, 5, 5, 5, 5, 0, -5,
  0, 0, 5, 5, 5, 5, 0, -5,
  -10, 5, 5, 5, 5, 5, 0, -10,
  -10, 0, 5, 0, 0, 0, 0, -10,
  -20, -10, -10, -5, -5, -10, -10, -20];
const K_MG = [
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -20, -30, -30, -40, -40, -30, -30, -20,
  -10, -20, -20, -20, -20, -20, -20, -10,
  20, 20, 0, 0, 0, 0, 20, 20,
  20, 30, 10, 0, 0, 10, 30, 20];
const K_EG = [
  -50, -40, -30, -20, -20, -30, -40, -50,
  -30, -20, -10, 0, 0, -10, -20, -30,
  -30, -10, 20, 30, 30, 20, -10, -30,
  -30, -10, 30, 40, 40, 30, -10, -30,
  -30, -10, 30, 40, 40, 30, -10, -30,
  -30, -10, 20, 30, 30, 20, -10, -30,
  -30, -30, 0, 0, 0, 0, -30, -30,
  -50, -30, -30, -30, -30, -30, -30, -50];

const TABLES_MG = [null, P_MG, N_T, B_T, R_T, Q_T, K_MG];
const TABLES_EG = [null, P_EG, N_T, B_T, R_T, Q_T, K_EG];

// vorberechnet: Wert je Figur (Code 1..14) und 0x88-Feld, aus Sicht von Weiß (Schwarz negativ)
const PST_MG = new Int16Array(16 * 128);
const PST_EG = new Int16Array(16 * 128);
for (let color = 0; color < 2; color++) {
  for (let t = 1; t <= 6; t++) {
    const code = t | (color << 3);
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) continue;
      const r = sq >> 4, f = sq & 7;
      const idx = color === WHITE ? (7 - r) * 8 + f : r * 8 + f;
      const mg = MG_VAL[t] + (TABLES_MG[t] as number[])[idx];
      const eg = EG_VAL[t] + (TABLES_EG[t] as number[])[idx];
      PST_MG[code * 128 + sq] = color === WHITE ? mg : -mg;
      PST_EG[code * 128 + sq] = color === WHITE ? eg : -eg;
    }
  }
}
const PASSED_MG = [0, 5, 10, 15, 25, 40, 60, 0];
const PASSED_EG = [0, 10, 20, 35, 60, 100, 150, 0];

function centerDist(sq: number) {
  const f = sq & 7, r = sq >> 4;
  return Math.max(3 - f, f - 4) + Math.max(3 - r, r - 4);
}
function kingDist(a: number, b: number) {
  return Math.abs((a & 7) - (b & 7)) + Math.abs((a >> 4) - (b >> 4));
}

/** Statische Bewertung aus Sicht der Seite am Zug (Zentibauern) */
export function evaluate(pos: Chess): number {
  const b = pos.board;
  let mg = 0, eg = 0, phase = 0;
  const pawnFiles = [new Int8Array(8), new Int8Array(8)];
  const pawnMinRank = [new Int8Array(8).fill(8), new Int8Array(8).fill(8)]; // je Linie: weitester Bauer
  const pawnMaxRank = [new Int8Array(8).fill(-1), new Int8Array(8).fill(-1)];
  let bishops0 = 0, bishops1 = 0;
  const nonPawn = [0, 0], pawns = [0, 0];
  for (let sq = 0; sq < 128; sq++) {
    if (sq & 0x88) { sq += 7; continue; }
    const p = b[sq];
    if (!p) continue;
    mg += PST_MG[p * 128 + sq];
    eg += PST_EG[p * 128 + sq];
    const t = p & 7, c = p >> 3;
    phase += PHASE_INC[t];
    if (t === PAWN) {
      const f = sq & 7, r = sq >> 4;
      pawns[c]++;
      pawnFiles[c][f]++;
      if (r < pawnMinRank[c][f]) pawnMinRank[c][f] = r;
      if (r > pawnMaxRank[c][f]) pawnMaxRank[c][f] = r;
    } else if (t !== KING) {
      nonPawn[c] += EG_VAL[t];
      if (t === BISHOP) { if (c === WHITE) bishops0++; else bishops1++; }
    }
  }
  // Läuferpaar
  if (bishops0 >= 2) { mg += 30; eg += 50; }
  if (bishops1 >= 2) { mg -= 30; eg -= 50; }
  // Bauernstruktur
  for (let f = 0; f < 8; f++) {
    for (let c = 0; c < 2; c++) {
      const n = pawnFiles[c][f];
      if (!n) continue;
      const sign = c === WHITE ? 1 : -1;
      if (n > 1) { mg -= sign * 12 * (n - 1); eg -= sign * 20 * (n - 1); }
      const left = f > 0 ? pawnFiles[c][f - 1] : 0, right = f < 7 ? pawnFiles[c][f + 1] : 0;
      if (!left && !right) { mg -= sign * 10 * n; eg -= sign * 15 * n; }
    }
  }
  // Freibauern
  for (let sq = 0; sq < 128; sq++) {
    if (sq & 0x88) { sq += 7; continue; }
    const p = b[sq];
    if ((p & 7) !== PAWN) continue;
    const c = p >> 3, f = sq & 7, r = sq >> 4;
    let passed = true;
    for (let ff = Math.max(0, f - 1); ff <= Math.min(7, f + 1) && passed; ff++) {
      if (c === WHITE) { if (pawnMaxRank[BLACK][ff] > r) passed = false; }
      else { if (pawnFiles[WHITE][ff] && pawnMinRank[WHITE][ff] < r) passed = false; }
    }
    if (passed) {
      const rel = c === WHITE ? r : 7 - r;
      if (c === WHITE) { mg += PASSED_MG[rel]; eg += PASSED_EG[rel]; }
      else { mg -= PASSED_MG[rel]; eg -= PASSED_EG[rel]; }
    }
  }
  // Türme auf offenen Linien
  for (let sq = 0; sq < 128; sq++) {
    if (sq & 0x88) { sq += 7; continue; }
    const p = b[sq];
    if ((p & 7) !== ROOK) continue;
    const c = p >> 3, f = sq & 7, sign = c === WHITE ? 1 : -1;
    if (!pawnFiles[c][f]) {
      if (!pawnFiles[c ^ 1][f]) { mg += sign * 20; eg += sign * 10; } else { mg += sign * 10; eg += sign * 5; }
    }
  }
  // Königssicherheit im Mittelspiel: Bauernschild
  for (let c = 0; c < 2; c++) {
    const k = pos.kings[c];
    if (k < 0) continue;
    const f = k & 7, r = k >> 4, sign = c === WHITE ? 1 : -1;
    if ((c === WHITE && r > 1) || (c === BLACK && r < 6)) { mg -= sign * 20; continue; }
    let shield = 0;
    for (let ff = Math.max(0, f - 1); ff <= Math.min(7, f + 1); ff++) {
      const s1 = ((r + (c === WHITE ? 1 : -1)) << 4) | ff;
      const s2 = ((r + (c === WHITE ? 2 : -2)) << 4) | ff;
      if (!(s1 & 0x88) && b[s1] === (PAWN | (c << 3))) shield += 2;
      else if (!(s2 & 0x88) && b[s2] === (PAWN | (c << 3))) shield += 1;
    }
    mg += sign * (shield - 4) * 8;
  }
  if (phase > 24) phase = 24;
  // Mattführung: unterlegenen König an den Rand drängen
  const diff = (nonPawn[WHITE] + pawns[WHITE] * 100) - (nonPawn[BLACK] + pawns[BLACK] * 100);
  if (Math.abs(diff) >= 400 && pos.kings[0] >= 0 && pos.kings[1] >= 0) {
    const win = diff > 0 ? WHITE : BLACK, lose = win ^ 1;
    const bonus = 10 * centerDist(pos.kings[lose]) + 4 * (14 - kingDist(pos.kings[0], pos.kings[1]));
    eg += win === WHITE ? bonus : -bonus;
  }
  let score = Math.round((mg * phase + eg * (24 - phase)) / 24);
  // Remisnahe Endspiele: ohne Bauern und mit höchstens einer Leichtfigur kann man nicht gewinnen
  if (pawns[WHITE] === 0 && nonPawn[WHITE] <= EG_VAL[BISHOP] && score > 0) score = Math.round(score / 16);
  if (pawns[BLACK] === 0 && nonPawn[BLACK] <= EG_VAL[BISHOP] && score < 0) score = Math.round(score / 16);
  score += pos.turn === WHITE ? 10 : -10; // Anzugsvorteil
  return pos.turn === WHITE ? score : -score;
}

/* ---------- Eröffnungsbuch (kleine Auswahl klassischer Anfängerlinien) ---------- */
const BOOK_LINES = [
  'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6',
  'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3 f8c5',
  'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6',
  'e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6',
  'e2e4 e7e5 b1c3 g8f6 g1f3 b8c6',
  'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6',
  'e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4',
  'e2e4 e7e6 d2d4 d7d5 b1c3 g8f6',
  'e2e4 e7e6 d2d4 d7d5 e4e5 c7c5',
  'e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5',
  'e2e4 d7d5 e4d5 d8d5 b1c3 d5a5',
  'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7',
  'd2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3',
  'd2d4 d7d5 c1f4 g8f6 e2e3 e7e6 g1f3',
  'd2d4 d7d5 g1f3 g8f6 c1f4 c7c5 e2e3',
  'd2d4 g8f6 c2c4 e7e6 g1f3 d7d5 b1c3',
  'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6',
  'c2c4 e7e5 b1c3 g8f6 g1f3 b8c6',
  'g1f3 d7d5 d2d4 g8f6 c2c4 e7e6',
];

export function bookMove(pos: Chess, playedUci: string[]): string | null {
  if (pos.getStartFen() !== START_FEN || playedUci.length >= 8) return null;
  const prefix = playedUci.join(' ');
  const cands: string[] = [];
  for (const line of BOOK_LINES) {
    const ms = line.split(' ');
    if (ms.length <= playedUci.length) continue;
    if (ms.slice(0, playedUci.length).join(' ') !== prefix) continue;
    cands.push(ms[playedUci.length]);
  }
  if (!cands.length) return null;
  const pick = cands[Math.floor(Math.random() * cands.length)];
  return pos.findMove(pick) >= 0 ? pick : null;
}

/* ---------- Stufen ---------- */
export interface LevelSpec {
  id: number;
  name: string;
  depth?: number;
  timeMs?: number;
  maxDepth?: number;
  blind?: number;   // Anteil der Züge, bei denen der Computer Drohungen übersieht
  temp?: number;    // Zufallsstreuung (Zentibauern)
  topN?: number;
  window?: number;  // nur Züge, die höchstens so viel schlechter sind
  book: boolean;
}
export const LEVELS: LevelSpec[] = [
  { id: 1, name: 'Anfänger', depth: 1, blind: 0.3, temp: 80, topN: 7, window: 400, book: true },
  { id: 2, name: 'Leicht', depth: 2, blind: 0.12, temp: 40, topN: 5, window: 250, book: true },
  { id: 3, name: 'Mittel', depth: 3, blind: 0.03, temp: 15, topN: 3, window: 80, book: true },
  { id: 4, name: 'Fortgeschritten', timeMs: 700, maxDepth: 6, book: true },
  { id: 5, name: 'Experte', timeMs: 2000, maxDepth: 30, book: true },
];

/* ---------- Suche ---------- */
const TT_BITS = 18, TT_SIZE = 1 << TT_BITS, TT_MASK = TT_SIZE - 1;
const TT_EXACT = 1, TT_LOWER = 2, TT_UPPER = 3;

export interface SearchResult { move: number; score: number; depth: number; nodes: number; pv: number[] }

export class Engine {
  pos: Chess;
  nodes = 0;
  private stopAt = Infinity;
  private stopped = false;
  private killers = new Int32Array(MAX_PLY * 2);
  private hist = new Int32Array(16 * 128);
  private ttKey = new Int32Array(TT_SIZE);
  private ttMove = new Int32Array(TT_SIZE);
  private ttScore = new Int16Array(TT_SIZE);
  private ttDepth = new Int8Array(TT_SIZE);
  private ttFlag = new Uint8Array(TT_SIZE);
  private rootBest = 0;

  constructor(pos: Chess) { this.pos = pos; }

  setPosition(pos: Chess) { this.pos = pos; }

  clearTT() { this.ttFlag.fill(0); }

  private isRepetition(): boolean {
    const p = this.pos, st = p.stack, n = st.length;
    const lim = Math.max(0, n - p.halfmove);
    for (let i = n - 2; i >= lim; i -= 2) if (st[i].lo === p.lo && st[i].hi === p.hi) return true;
    return false;
  }

  private scoreMoves(moves: number[], ttMove: number, ply: number): Int32Array {
    const b = this.pos.board;
    const sc = new Int32Array(moves.length);
    const k1 = this.killers[ply * 2], k2 = this.killers[ply * 2 + 1];
    for (let i = 0; i < moves.length; i++) {
      const m = moves[i];
      const fl = mFlags(m);
      if (m === ttMove) sc[i] = 1 << 30;
      else if (fl & F_CAPTURE) {
        const victim = fl & F_EP ? PAWN : b[mTo(m)] & 7;
        sc[i] = 100000 + ORDER_VAL[victim] * 10 - ORDER_VAL[b[mFrom(m)] & 7] / 10 + (fl & F_PROMO ? ORDER_VAL[mPromo(m)] : 0);
      } else if (fl & F_PROMO) sc[i] = 90000 + ORDER_VAL[mPromo(m)];
      else if (m === k1) sc[i] = 80000;
      else if (m === k2) sc[i] = 79000;
      else sc[i] = Math.min(70000, this.hist[b[mFrom(m)] * 128 + mTo(m)]);
    }
    return sc;
  }

  private static pick(moves: number[], sc: Int32Array, i: number) {
    let best = i;
    for (let j = i + 1; j < moves.length; j++) if (sc[j] > sc[best]) best = j;
    if (best !== i) {
      const tm = moves[i]; moves[i] = moves[best]; moves[best] = tm;
      const ts = sc[i]; sc[i] = sc[best]; sc[best] = ts;
    }
  }

  private tick(): boolean {
    if ((++this.nodes & 1023) === 0 && Date.now() > this.stopAt) this.stopped = true;
    return this.stopped;
  }

  quiesce(alpha: number, beta: number, ply: number): number {
    if (this.tick()) return 0;
    const pos = this.pos;
    const stand = evaluate(pos);
    if (ply >= MAX_PLY - 1) return stand;
    if (stand >= beta) return stand;
    if (stand > alpha) alpha = stand;
    const moves: number[] = [];
    pos.genPseudo(moves, true);
    const sc = this.scoreMoves(moves, 0, Math.min(ply, MAX_PLY - 1));
    const b = pos.board;
    for (let i = 0; i < moves.length; i++) {
      Engine.pick(moves, sc, i);
      const m = moves[i], fl = mFlags(m);
      if (!(fl & F_PROMO)) {
        const victim = fl & F_EP ? PAWN : b[mTo(m)] & 7;
        if (stand + EG_VAL[victim] + 200 < alpha) continue; // Delta-Pruning
      }
      if (!pos.makeIfLegal(m)) continue;
      const s = -this.quiesce(-beta, -alpha, ply + 1);
      pos.unmake();
      if (this.stopped) return 0;
      if (s >= beta) return s;
      if (s > alpha) alpha = s;
    }
    return alpha;
  }

  negamax(depth: number, alpha: number, beta: number, ply: number): number {
    if (this.tick()) return 0;
    const pos = this.pos;
    if (ply > 0) {
      if (pos.halfmove >= 100 || this.isRepetition()) return 0;
      const a = Math.max(alpha, -MATE + ply), bt = Math.min(beta, MATE - ply - 1);
      if (a >= bt) return a;
    }
    const inCheck = pos.inCheck();
    if (inCheck) depth++;
    if (depth <= 0) return this.quiesce(alpha, beta, ply);
    if (ply >= MAX_PLY - 1) return evaluate(pos);

    const idx = pos.lo & TT_MASK;
    let ttm = 0;
    if (this.ttFlag[idx] && this.ttKey[idx] === pos.hi) {
      ttm = this.ttMove[idx];
      if (ply > 0 && this.ttDepth[idx] >= depth) {
        let s = this.ttScore[idx];
        if (s > MATE - 1000) s -= ply; else if (s < -MATE + 1000) s += ply;
        const fl = this.ttFlag[idx];
        if (fl === TT_EXACT || (fl === TT_LOWER && s >= beta) || (fl === TT_UPPER && s <= alpha)) return s;
      }
    }

    const moves: number[] = [];
    pos.genPseudo(moves);
    const sc = this.scoreMoves(moves, ttm, ply);
    const origAlpha = alpha;
    let best = -INF, bestMove = 0, legal = 0;
    for (let i = 0; i < moves.length; i++) {
      Engine.pick(moves, sc, i);
      const m = moves[i];
      if (!pos.makeIfLegal(m)) continue;
      legal++;
      let s: number;
      if (legal === 1) s = -this.negamax(depth - 1, -beta, -alpha, ply + 1);
      else {
        let r = 0;
        const quiet = !(mFlags(m) & (F_CAPTURE | F_PROMO));
        if (ply > 0 && depth >= 3 && legal > 4 && quiet && !inCheck && !pos.inCheck()) r = legal > 10 ? 2 : 1;
        s = -this.negamax(depth - 1 - r, -alpha - 1, -alpha, ply + 1);
        if (s > alpha && (r > 0 || s < beta)) s = -this.negamax(depth - 1, -beta, -alpha, ply + 1);
      }
      pos.unmake();
      if (this.stopped) return 0;
      if (s > best) { best = s; bestMove = m; if (ply === 0) this.rootBest = m; }
      if (s > alpha) alpha = s;
      if (alpha >= beta) {
        if (!(mFlags(m) & (F_CAPTURE | F_PROMO))) {
          if (this.killers[ply * 2] !== m) { this.killers[ply * 2 + 1] = this.killers[ply * 2]; this.killers[ply * 2] = m; }
          const hi = pos.board[mFrom(m)] * 128 + mTo(m);
          this.hist[hi] = Math.min(60000, this.hist[hi] + depth * depth);
        }
        break;
      }
    }
    if (legal === 0) return inCheck ? -MATE + ply : 0;

    let store = best;
    if (store > MATE - 1000) store += ply; else if (store < -MATE + 1000) store -= ply;
    this.ttKey[idx] = pos.hi;
    this.ttMove[idx] = bestMove;
    this.ttScore[idx] = store;
    this.ttDepth[idx] = depth;
    this.ttFlag[idx] = best <= origAlpha ? TT_UPPER : best >= beta ? TT_LOWER : TT_EXACT;
    return best;
  }

  private pvLine(first: number, max = 8): number[] {
    const pv: number[] = [];
    if (!first) return pv;
    let made = 0;
    let m = first;
    while (m && pv.length < max) {
      const legal = this.pos.legal();
      if (!legal.includes(m)) break;
      pv.push(m);
      this.pos.make(m); made++;
      const idx = this.pos.lo & TT_MASK;
      m = this.ttFlag[idx] && this.ttKey[idx] === this.pos.hi ? this.ttMove[idx] : 0;
    }
    while (made--) this.pos.unmake();
    return pv;
  }

  /** Iterative Vertiefung bis Zeit oder Tiefe erreicht ist */
  search(opts: { depth?: number; timeMs?: number }): SearchResult {
    const maxDepth = Math.min(opts.depth ?? 64, MAX_PLY - 4);
    this.stopAt = opts.timeMs ? Date.now() + opts.timeMs : Infinity;
    this.stopped = false;
    this.nodes = 0;
    this.killers.fill(0);
    for (let i = 0; i < this.hist.length; i++) this.hist[i] >>= 2;
    const legal = this.pos.legal();
    if (!legal.length) return { move: 0, score: this.pos.inCheck() ? -MATE : 0, depth: 0, nodes: 0, pv: [] };
    let bestMove = legal[0], bestScore = 0, done = 0;
    for (let d = 1; d <= maxDepth; d++) {
      this.rootBest = 0;
      const s = this.negamax(d, -INF, INF, 0);
      if (this.stopped && d > 1) break;
      if (this.rootBest) { bestMove = this.rootBest; bestScore = s; done = d; }
      // Matt gefunden: noch etwas tiefer suchen, damit auch ein kürzeres Matt sicher gefunden wird
      if (Math.abs(s) > MATE - 100 && d >= 2 && d >= MATE - Math.abs(s) + 2) break;
      if (this.stopped) break;
    }
    return { move: bestMove, score: bestScore, depth: done, nodes: this.nodes, pv: this.pvLine(bestMove) };
  }

  /** Bewertet jeden legalen Zug einzeln (für schwächere Stufen) */
  scoreRootMoves(depth: number, blind: boolean): { move: number; score: number }[] {
    const out: { move: number; score: number }[] = [];
    this.stopAt = Infinity; this.stopped = false;
    for (const m of this.pos.legal()) {
      this.pos.make(m);
      let s: number;
      if (blind) {
        s = this.pos.legal().length === 0 ? (this.pos.inCheck() ? MATE - 1 : 0) : -evaluate(this.pos);
      } else s = -this.negamax(depth - 1, -INF, INF, 1);
      this.pos.unmake();
      out.push({ move: m, score: s });
    }
    out.sort((a, b) => b.score - a.score);
    return out;
  }
}

/** Wählt einen Zug passend zur Spielstärke */
export function chooseMove(pos: Chess, level: number, playedUci: string[], rnd: () => number = Math.random): { uci: string; score: number; depth: number } {
  const L = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, level - 1))];
  if (L.book) {
    const bm = bookMove(pos, playedUci);
    if (bm) return { uci: bm, score: 0, depth: 0 };
  }
  const eng = new Engine(pos);
  if (L.timeMs) {
    const r = eng.search({ timeMs: L.timeMs, depth: L.maxDepth });
    return { uci: pos.uciOf(r.move), score: r.score, depth: r.depth };
  }
  const blind = rnd() < (L.blind ?? 0);
  const scored = eng.scoreRootMoves(L.depth ?? 1, blind);
  if (!scored.length) return { uci: '', score: 0, depth: 0 };
  const best = scored[0].score;
  // Matt in einem Zug wird nie ausgelassen, wenn die Stufe ihn sieht
  if (best > MATE - 100) return { uci: pos.uciOf(scored[0].move), score: best, depth: L.depth ?? 1 };
  const cands = scored.slice(0, L.topN ?? 3).filter((x) => x.score >= best - (L.window ?? 100));
  const temp = Math.max(1, L.temp ?? 10);
  const weights = cands.map((x) => Math.exp((x.score - best) / temp));
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rnd() * total;
  for (let i = 0; i < cands.length; i++) {
    r -= weights[i];
    if (r <= 0) return { uci: pos.uciOf(cands[i].move), score: cands[i].score, depth: L.depth ?? 1 };
  }
  return { uci: pos.uciOf(cands[0].move), score: cands[0].score, depth: L.depth ?? 1 };
}

/** Bester Zug + Bewertung einer Stellung (für Analyse und Lehrer) */
export function analyse(pos: Chess, timeMs: number, depth = 30): { best: string; score: number; depth: number; pv: string[] } {
  const eng = new Engine(pos);
  const r = eng.search({ timeMs, depth });
  const pv: string[] = [];
  const c = pos.clone();
  for (const m of r.pv) { pv.push(c.sanOf(m)); c.make(m); }
  return { best: r.move ? pos.uciOf(r.move) : '', score: r.score, depth: r.depth, pv };
}

/** Bewertet jede Stellung einer Partie (Sicht der Seite am Zug) */
export function analyseGame(startFen: string, uciMoves: string[], perPosMs: number, onProgress?: (done: number, total: number) => void) {
  const c = new Chess(startFen);
  const eng = new Engine(c);
  const out: { score: number; best: string; bestSan: string; reply?: string }[] = [];
  const total = uciMoves.length + 1;
  for (let i = 0; i <= uciMoves.length; i++) {
    const st = c.status();
    if (st.over) {
      out.push({ score: st.reason === 'matt' ? -MATE : 0, best: '', bestSan: '' });
    } else {
      const r = eng.search({ timeMs: perPosMs, depth: 12 });
      out.push({ score: r.score, best: r.move ? c.uciOf(r.move) : '', bestSan: r.move ? c.sanOf(r.move) : '' });
    }
    onProgress?.(i + 1, total);
    if (i < uciMoves.length) {
      const m = c.findMove(uciMoves[i]);
      if (m < 0) break;
      c.make(m);
    }
  }
  return out;
}
