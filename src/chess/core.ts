/*
 * Feld für Feld – Schachregeln
 * Vollständige Umsetzung der FIDE-Spielregeln auf einem 0x88-Brett:
 * alle Figurenzüge, Schach, Matt, Patt, Rochade, en passant, Umwandlung,
 * dreifache Stellungswiederholung, 50-Züge-Regel, ungenügendes Material.
 * Geprüft mit den Standard-Perft-Stellungen (test/core.test.ts).
 */

export type Color = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export interface Piece { type: PieceType; color: Color }

export const WHITE = 0, BLACK = 1;
export const PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6;

export const F_CAPTURE = 1, F_DOUBLE = 2, F_EP = 4, F_KCASTLE = 8, F_QCASTLE = 16, F_PROMO = 32;

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export const EMPTY_FEN = '8/8/8/8/8/8/8/8 w - - 0 1';

const TYPE_CHARS = '.pnbrqk';
const SAN_LETTERS = '.PNBRQK';

export const KNIGHT_OFF = [33, 31, 18, 14, -33, -31, -18, -14];
export const KING_OFF = [1, -1, 16, -16, 17, 15, -17, -15];
export const DIAG = [17, 15, -17, -15];
export const ORTH = [16, -16, 1, -1];

const CASTLE_MASK = new Uint8Array(128).fill(15);
CASTLE_MASK[0x00] = 13; CASTLE_MASK[0x07] = 14; CASTLE_MASK[0x04] = 12;
CASTLE_MASK[0x70] = 7; CASTLE_MASK[0x77] = 11; CASTLE_MASK[0x74] = 3;

/* ---------- Zobrist-Schlüssel (deterministisch) ---------- */
function xorshift(seed: number) {
  let s = seed >>> 0;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s | 0; };
}
const rnd = xorshift(0x9e3779b9);
const ZP_LO = new Int32Array(16 * 128), ZP_HI = new Int32Array(16 * 128);
for (let i = 0; i < ZP_LO.length; i++) { ZP_LO[i] = rnd(); ZP_HI[i] = rnd(); }
const ZC_LO = new Int32Array(16), ZC_HI = new Int32Array(16);
for (let i = 0; i < 16; i++) { ZC_LO[i] = rnd(); ZC_HI[i] = rnd(); }
const ZE_LO = new Int32Array(8), ZE_HI = new Int32Array(8);
for (let i = 0; i < 8; i++) { ZE_LO[i] = rnd(); ZE_HI[i] = rnd(); }
const ZS_LO = rnd(), ZS_HI = rnd();

/* ---------- Hilfsfunktionen ---------- */
export const mFrom = (m: number) => m & 127;
export const mTo = (m: number) => (m >> 7) & 127;
export const mPromo = (m: number) => (m >> 14) & 7;
export const mFlags = (m: number) => (m >> 17) & 63;
export const encodeMove = (from: number, to: number, promo: number, flags: number) =>
  from | (to << 7) | (promo << 14) | (flags << 17);

export function sqName(sq: number): string {
  return String.fromCharCode(97 + (sq & 7)) + String.fromCharCode(49 + (sq >> 4));
}
export function sqIndex(name: string): number {
  if (!name || name.length !== 2) return -1;
  const f = name.charCodeAt(0) - 97, r = name.charCodeAt(1) - 49;
  if (f < 0 || f > 7 || r < 0 || r > 7) return -1;
  return (r << 4) | f;
}
/** true, wenn das Feld (z. B. "a1") dunkel ist */
export function isDarkSquare(name: string): boolean {
  const f = name.charCodeAt(0) - 97, r = name.charCodeAt(1) - 49;
  return (f + r) % 2 === 0;
}
export const ALL_SQUARES: string[] = (() => {
  const out: string[] = [];
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) out.push(String.fromCharCode(97 + f) + (r + 1));
  return out;
})();

export interface Move {
  from: string;
  to: string;
  color: Color;
  piece: PieceType;
  captured?: PieceType;
  promotion?: PieceType;
  flags: number;
  san: string;
  uci: string;
  code: number;
}

export type GameEndReason = 'matt' | 'patt' | 'wiederholung' | 'fuenfzig' | 'material';
export interface GameStatus {
  over: boolean;
  winner?: Color;
  reason?: GameEndReason;
}

interface Undo { m: number; captured: number; castling: number; ep: number; halfmove: number; lo: number; hi: number }

export function normSan(s: string): string {
  let t = s.trim().replace(/[+#!?]/g, '').replace(/\s*e\.?p\.?$/i, '').replace(/0/g, 'O');
  // Deutsche Figurenbuchstaben (D, T, L, S) in englische (Q, R, B, N)
  t = t.replace(/[DTLS]/g, (c) => ({ D: 'Q', T: 'R', L: 'B', S: 'N' } as Record<string, string>)[c]);
  return t.replace(/=/g, '');
}

export class Chess {
  board = new Int8Array(128);
  turn = WHITE;
  castling = 0;
  ep = -1;
  halfmove = 0;
  fullmove = 1;
  kings: number[] = [-1, -1];
  lo = 0;
  hi = 0;
  stack: Undo[] = [];
  private hist: Move[] = [];
  private startFen = START_FEN;

  constructor(fen: string = START_FEN) {
    if (!this.load(fen)) throw new Error('Ungültige FEN: ' + fen);
  }

  /* ---------- Laden / Ausgeben ---------- */
  load(fen: string): boolean {
    const parts = fen.trim().split(/\s+/);
    const rows = (parts[0] || '').split('/');
    if (rows.length !== 8) return false;
    const b = new Int8Array(128);
    for (let i = 0; i < 8; i++) {
      const rank = 7 - i;
      let file = 0;
      for (const ch of rows[i]) {
        if (ch >= '1' && ch <= '8') { file += ch.charCodeAt(0) - 48; continue; }
        const t = TYPE_CHARS.indexOf(ch.toLowerCase());
        if (t <= 0 || file > 7) return false;
        b[(rank << 4) | file] = t | ((ch === ch.toLowerCase() ? BLACK : WHITE) << 3);
        file++;
      }
      if (file !== 8) return false;
    }
    this.board = b;
    this.turn = parts[1] === 'b' ? BLACK : WHITE;
    this.kings = [-1, -1];
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) continue;
      if (b[sq] === KING && this.kings[WHITE] < 0) this.kings[WHITE] = sq;
      if (b[sq] === (KING | 8) && this.kings[BLACK] < 0) this.kings[BLACK] = sq;
    }
    // Rochaderechte nur, wenn König und Turm wirklich auf ihren Feldern stehen
    let c = 0;
    const cs = parts[2] || '-';
    if (cs.includes('K') && b[0x04] === KING && b[0x07] === ROOK) c |= 1;
    if (cs.includes('Q') && b[0x04] === KING && b[0x00] === ROOK) c |= 2;
    if (cs.includes('k') && b[0x74] === (KING | 8) && b[0x77] === (ROOK | 8)) c |= 4;
    if (cs.includes('q') && b[0x74] === (KING | 8) && b[0x70] === (ROOK | 8)) c |= 8;
    this.castling = c;
    // en passant nur, wenn ein Schlag überhaupt denkbar ist
    this.ep = -1;
    const eps = parts[3] && parts[3] !== '-' ? sqIndex(parts[3]) : -1;
    if (eps >= 0) {
      const us = this.turn, them = us ^ 1;
      const pawnSq = us === WHITE ? eps - 16 : eps + 16;
      const myPawn = PAWN | (us << 3);
      if ((eps >> 4) === (us === WHITE ? 5 : 2) && b[pawnSq] === (PAWN | (them << 3)) && b[eps] === 0 &&
          ((!((pawnSq + 1) & 0x88) && b[pawnSq + 1] === myPawn) || (!((pawnSq - 1) & 0x88) && b[pawnSq - 1] === myPawn))) {
        this.ep = eps;
      }
    }
    this.halfmove = Math.max(0, parseInt(parts[4] || '0', 10) || 0);
    this.fullmove = Math.max(1, parseInt(parts[5] || '1', 10) || 1);
    this.stack = [];
    this.hist = [];
    this.startFen = fen.trim();
    this.computeHash();
    return true;
  }

  private computeHash() {
    let lo = 0, hi = 0;
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) continue;
      const p = this.board[sq];
      if (p) { lo ^= ZP_LO[p * 128 + sq]; hi ^= ZP_HI[p * 128 + sq]; }
    }
    lo ^= ZC_LO[this.castling]; hi ^= ZC_HI[this.castling];
    if (this.ep >= 0) { lo ^= ZE_LO[this.ep & 7]; hi ^= ZE_HI[this.ep & 7]; }
    if (this.turn === BLACK) { lo ^= ZS_LO; hi ^= ZS_HI; }
    this.lo = lo; this.hi = hi;
  }

  /** Hash neu berechnen und mit dem inkrementellen vergleichen (nur für Tests) */
  verifyHash(): boolean {
    const lo = this.lo, hi = this.hi;
    this.computeHash();
    const ok = lo === this.lo && hi === this.hi;
    this.lo = lo; this.hi = hi;
    return ok;
  }

  fen(): string {
    const rows: string[] = [];
    for (let r = 7; r >= 0; r--) {
      let row = '', empty = 0;
      for (let f = 0; f < 8; f++) {
        const p = this.board[(r << 4) | f];
        if (!p) { empty++; continue; }
        if (empty) { row += empty; empty = 0; }
        const ch = TYPE_CHARS[p & 7];
        row += (p >> 3) === WHITE ? ch.toUpperCase() : ch;
      }
      if (empty) row += empty;
      rows.push(row);
    }
    let cs = '';
    if (this.castling & 1) cs += 'K';
    if (this.castling & 2) cs += 'Q';
    if (this.castling & 4) cs += 'k';
    if (this.castling & 8) cs += 'q';
    return `${rows.join('/')} ${this.turn === WHITE ? 'w' : 'b'} ${cs || '-'} ${this.ep >= 0 ? sqName(this.ep) : '-'} ${this.halfmove} ${this.fullmove}`;
  }

  getStartFen(): string { return this.startFen; }

  clone(): Chess {
    const c = Object.create(Chess.prototype) as Chess;
    c.board = new Int8Array(this.board);
    c.turn = this.turn; c.castling = this.castling; c.ep = this.ep;
    c.halfmove = this.halfmove; c.fullmove = this.fullmove;
    c.kings = this.kings.slice(); c.lo = this.lo; c.hi = this.hi;
    c.stack = this.stack.slice(); c.hist = this.hist.slice();
    c.startFen = this.startFen;
    return c;
  }

  /* ---------- Figuren abfragen / setzen ---------- */
  get(square: string): Piece | null {
    const sq = sqIndex(square);
    if (sq < 0) return null;
    const p = this.board[sq];
    if (!p) return null;
    return { type: TYPE_CHARS[p & 7] as PieceType, color: (p >> 3) === WHITE ? 'w' : 'b' };
  }

  pieces(): (Piece & { square: string })[] {
    const out: (Piece & { square: string })[] = [];
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) continue;
      const p = this.board[sq];
      if (p) out.push({ square: sqName(sq), type: TYPE_CHARS[p & 7] as PieceType, color: (p >> 3) === WHITE ? 'w' : 'b' });
    }
    return out;
  }

  turnColor(): Color { return this.turn === WHITE ? 'w' : 'b'; }

  /* ---------- Angriffe ---------- */
  attacked(sq: number, by: number): boolean {
    const b = this.board, cb = by << 3;
    if (by === WHITE) {
      let s = sq - 15; if (!(s & 0x88) && b[s] === PAWN) return true;
      s = sq - 17; if (!(s & 0x88) && b[s] === PAWN) return true;
    } else {
      let s = sq + 15; if (!(s & 0x88) && b[s] === (PAWN | 8)) return true;
      s = sq + 17; if (!(s & 0x88) && b[s] === (PAWN | 8)) return true;
    }
    const kn = KNIGHT | cb, kg = KING | cb;
    for (let i = 0; i < 8; i++) {
      const s = sq + KNIGHT_OFF[i];
      if (!(s & 0x88) && b[s] === kn) return true;
    }
    for (let i = 0; i < 8; i++) {
      const s = sq + KING_OFF[i];
      if (!(s & 0x88) && b[s] === kg) return true;
    }
    const bi = BISHOP | cb, qu = QUEEN | cb, ro = ROOK | cb;
    for (let i = 0; i < 4; i++) {
      const d = DIAG[i];
      let s = sq + d;
      while (!(s & 0x88)) {
        const p = b[s];
        if (p) { if (p === bi || p === qu) return true; break; }
        s += d;
      }
    }
    for (let i = 0; i < 4; i++) {
      const d = ORTH[i];
      let s = sq + d;
      while (!(s & 0x88)) {
        const p = b[s];
        if (p) { if (p === ro || p === qu) return true; break; }
        s += d;
      }
    }
    return false;
  }

  /** Alle Felder mit Figuren der Farbe `by`, die das Feld angreifen */
  attackersOf(square: string, by: Color): string[] {
    const sq = sqIndex(square);
    const out: string[] = [];
    if (sq < 0) return out;
    const b = this.board, byc = by === 'w' ? WHITE : BLACK, cb = byc << 3;
    const pawnOffs = byc === WHITE ? [-15, -17] : [15, 17];
    for (const o of pawnOffs) { const s = sq + o; if (!(s & 0x88) && b[s] === (PAWN | cb)) out.push(sqName(s)); }
    for (const o of KNIGHT_OFF) { const s = sq + o; if (!(s & 0x88) && b[s] === (KNIGHT | cb)) out.push(sqName(s)); }
    for (const o of KING_OFF) { const s = sq + o; if (!(s & 0x88) && b[s] === (KING | cb)) out.push(sqName(s)); }
    for (const d of DIAG) {
      let s = sq + d;
      while (!(s & 0x88)) { const p = b[s]; if (p) { if (p === (BISHOP | cb) || p === (QUEEN | cb)) out.push(sqName(s)); break; } s += d; }
    }
    for (const d of ORTH) {
      let s = sq + d;
      while (!(s & 0x88)) { const p = b[s]; if (p) { if (p === (ROOK | cb) || p === (QUEEN | cb)) out.push(sqName(s)); break; } s += d; }
    }
    return out;
  }

  isAttacked(square: string, by: Color): boolean {
    const sq = sqIndex(square);
    return sq >= 0 && this.attacked(sq, by === 'w' ? WHITE : BLACK);
  }

  inCheck(): boolean {
    const k = this.kings[this.turn];
    return k >= 0 && this.attacked(k, this.turn ^ 1);
  }

  /** Feld des Königs, der gerade im Schach steht (oder null) */
  checkSquare(): string | null {
    return this.inCheck() ? sqName(this.kings[this.turn]) : null;
  }

  /* ---------- Zuggenerator ---------- */
  genPseudo(moves: number[], capturesOnly = false): void {
    const b = this.board, us = this.turn, them = us ^ 1;
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = b[sq];
      if (!p || (p >> 3) !== us) continue;
      const t = p & 7;
      if (t === PAWN) {
        const dir = us === WHITE ? 16 : -16;
        const lastRank = us === WHITE ? 7 : 0;
        const one = sq + dir;
        if (!(one & 0x88) && !b[one]) {
          if ((one >> 4) === lastRank) {
            for (let pr = QUEEN; pr >= KNIGHT; pr--) moves.push(encodeMove(sq, one, pr, F_PROMO));
          } else if (!capturesOnly) {
            moves.push(encodeMove(sq, one, 0, 0));
            const two = one + dir;
            if ((sq >> 4) === (us === WHITE ? 1 : 6) && !b[two]) moves.push(encodeMove(sq, two, 0, F_DOUBLE));
          }
        }
        for (let i = 0; i < 2; i++) {
          const s = sq + (us === WHITE ? (i ? 17 : 15) : (i ? -17 : -15));
          if (s & 0x88) continue;
          const q = b[s];
          if (q && (q >> 3) === them) {
            if ((s >> 4) === lastRank) {
              for (let pr = QUEEN; pr >= KNIGHT; pr--) moves.push(encodeMove(sq, s, pr, F_CAPTURE | F_PROMO));
            } else moves.push(encodeMove(sq, s, 0, F_CAPTURE));
          } else if (s === this.ep) {
            moves.push(encodeMove(sq, s, 0, F_CAPTURE | F_EP));
          }
        }
      } else if (t === KNIGHT || t === KING) {
        const offs = t === KNIGHT ? KNIGHT_OFF : KING_OFF;
        for (let i = 0; i < 8; i++) {
          const s = sq + offs[i];
          if (s & 0x88) continue;
          const q = b[s];
          if (!q) { if (!capturesOnly) moves.push(encodeMove(sq, s, 0, 0)); }
          else if ((q >> 3) === them) moves.push(encodeMove(sq, s, 0, F_CAPTURE));
        }
        if (t === KING && !capturesOnly && this.castling) this.genCastling(sq, moves);
      } else {
        const dirs = t === BISHOP ? DIAG : t === ROOK ? ORTH : KING_OFF;
        for (let i = 0; i < dirs.length; i++) {
          const d = dirs[i];
          let s = sq + d;
          while (!(s & 0x88)) {
            const q = b[s];
            if (!q) { if (!capturesOnly) moves.push(encodeMove(sq, s, 0, 0)); }
            else { if ((q >> 3) === them) moves.push(encodeMove(sq, s, 0, F_CAPTURE)); break; }
            s += d;
          }
        }
      }
    }
  }

  private genCastling(sq: number, moves: number[]) {
    const b = this.board, us = this.turn, them = us ^ 1;
    if (us === WHITE) {
      if (sq !== 0x04) return;
      if ((this.castling & 1) && b[0x07] === ROOK && !b[0x05] && !b[0x06] &&
          !this.attacked(0x04, them) && !this.attacked(0x05, them) && !this.attacked(0x06, them)) {
        moves.push(encodeMove(0x04, 0x06, 0, F_KCASTLE));
      }
      if ((this.castling & 2) && b[0x00] === ROOK && !b[0x01] && !b[0x02] && !b[0x03] &&
          !this.attacked(0x04, them) && !this.attacked(0x03, them) && !this.attacked(0x02, them)) {
        moves.push(encodeMove(0x04, 0x02, 0, F_QCASTLE));
      }
    } else {
      if (sq !== 0x74) return;
      if ((this.castling & 4) && b[0x77] === (ROOK | 8) && !b[0x75] && !b[0x76] &&
          !this.attacked(0x74, them) && !this.attacked(0x75, them) && !this.attacked(0x76, them)) {
        moves.push(encodeMove(0x74, 0x76, 0, F_KCASTLE));
      }
      if ((this.castling & 8) && b[0x70] === (ROOK | 8) && !b[0x71] && !b[0x72] && !b[0x73] &&
          !this.attacked(0x74, them) && !this.attacked(0x73, them) && !this.attacked(0x72, them)) {
        moves.push(encodeMove(0x74, 0x72, 0, F_QCASTLE));
      }
    }
  }

  /* ---------- Ziehen / Zurücknehmen (intern, schnell) ---------- */
  make(m: number): void {
    const b = this.board;
    const from = m & 127, to = (m >> 7) & 127, promo = (m >> 14) & 7, flags = (m >> 17) & 63;
    const us = this.turn, them = us ^ 1;
    const piece = b[from];
    let capSq = to, captured = b[to];
    if (flags & F_EP) { capSq = us === WHITE ? to - 16 : to + 16; captured = b[capSq]; }
    this.stack.push({ m, captured, castling: this.castling, ep: this.ep, halfmove: this.halfmove, lo: this.lo, hi: this.hi });
    let lo = this.lo, hi = this.hi;
    if (this.ep >= 0) { lo ^= ZE_LO[this.ep & 7]; hi ^= ZE_HI[this.ep & 7]; }
    lo ^= ZC_LO[this.castling]; hi ^= ZC_HI[this.castling];
    if (captured) {
      b[capSq] = 0;
      lo ^= ZP_LO[captured * 128 + capSq]; hi ^= ZP_HI[captured * 128 + capSq];
    }
    b[from] = 0;
    lo ^= ZP_LO[piece * 128 + from]; hi ^= ZP_HI[piece * 128 + from];
    const placed = promo ? (promo | (us << 3)) : piece;
    b[to] = placed;
    lo ^= ZP_LO[placed * 128 + to]; hi ^= ZP_HI[placed * 128 + to];
    if (flags & (F_KCASTLE | F_QCASTLE)) {
      const rf = flags & F_KCASTLE ? to + 1 : to - 2;
      const rt = flags & F_KCASTLE ? to - 1 : to + 1;
      const rook = b[rf];
      b[rf] = 0; b[rt] = rook;
      lo ^= ZP_LO[rook * 128 + rf] ^ ZP_LO[rook * 128 + rt];
      hi ^= ZP_HI[rook * 128 + rf] ^ ZP_HI[rook * 128 + rt];
    }
    if ((piece & 7) === KING) this.kings[us] = to;
    this.castling &= CASTLE_MASK[from] & CASTLE_MASK[to];
    lo ^= ZC_LO[this.castling]; hi ^= ZC_HI[this.castling];
    this.ep = -1;
    if (flags & F_DOUBLE) {
      const enemyPawn = PAWN | (them << 3);
      if ((!((to + 1) & 0x88) && b[to + 1] === enemyPawn) || (!((to - 1) & 0x88) && b[to - 1] === enemyPawn)) {
        this.ep = us === WHITE ? from + 16 : from - 16;
        lo ^= ZE_LO[this.ep & 7]; hi ^= ZE_HI[this.ep & 7];
      }
    }
    this.halfmove = ((piece & 7) === PAWN || captured) ? 0 : this.halfmove + 1;
    if (us === BLACK) this.fullmove++;
    this.turn = them;
    lo ^= ZS_LO; hi ^= ZS_HI;
    this.lo = lo; this.hi = hi;
  }

  unmake(): void {
    const u = this.stack.pop();
    if (!u) return;
    const b = this.board, m = u.m;
    const from = m & 127, to = (m >> 7) & 127, promo = (m >> 14) & 7, flags = (m >> 17) & 63;
    this.turn ^= 1;
    const us = this.turn;
    const piece = promo ? (PAWN | (us << 3)) : b[to];
    b[from] = piece;
    b[to] = 0;
    if (flags & F_EP) b[us === WHITE ? to - 16 : to + 16] = u.captured;
    else if (u.captured) b[to] = u.captured;
    if (flags & (F_KCASTLE | F_QCASTLE)) {
      const rf = flags & F_KCASTLE ? to + 1 : to - 2;
      const rt = flags & F_KCASTLE ? to - 1 : to + 1;
      b[rf] = b[rt]; b[rt] = 0;
    }
    if ((piece & 7) === KING) this.kings[us] = from;
    this.castling = u.castling; this.ep = u.ep; this.halfmove = u.halfmove;
    if (us === BLACK) this.fullmove--;
    this.lo = u.lo; this.hi = u.hi;
  }

  /** Zieht nur, wenn der eigene König danach nicht im Schach steht */
  makeIfLegal(m: number): boolean {
    const us = this.turn;
    this.make(m);
    const k = this.kings[us];
    if (k >= 0 && this.attacked(k, us ^ 1)) { this.unmake(); return false; }
    return true;
  }

  legal(): number[] {
    const pseudo: number[] = [];
    this.genPseudo(pseudo);
    const out: number[] = [];
    const us = this.turn;
    for (let i = 0; i < pseudo.length; i++) {
      const m = pseudo[i];
      this.make(m);
      const k = this.kings[us];
      if (k < 0 || !this.attacked(k, us ^ 1)) out.push(m);
      this.unmake();
    }
    return out;
  }

  perft(depth: number): number {
    if (depth === 0) return 1;
    const moves: number[] = [];
    this.genPseudo(moves);
    const us = this.turn;
    let n = 0;
    for (let i = 0; i < moves.length; i++) {
      this.make(moves[i]);
      const k = this.kings[us];
      if (k < 0 || !this.attacked(k, us ^ 1)) n += depth === 1 ? 1 : this.perft(depth - 1);
      this.unmake();
    }
    return n;
  }

  /* ---------- Notation ---------- */
  sanOf(m: number, legal?: number[]): string {
    const flags = mFlags(m), from = mFrom(m), to = mTo(m);
    let s: string;
    if (flags & F_KCASTLE) s = 'O-O';
    else if (flags & F_QCASTLE) s = 'O-O-O';
    else {
      const p = this.board[from], t = p & 7;
      if (t === PAWN) {
        s = (flags & F_CAPTURE) ? sqName(from)[0] + 'x' + sqName(to) : sqName(to);
        if (flags & F_PROMO) s += '=' + SAN_LETTERS[mPromo(m)];
      } else {
        const lm = legal ?? this.legal();
        let amb = false, sameFile = false, sameRank = false;
        for (const o of lm) {
          if (o === m || mTo(o) !== to) continue;
          const of = mFrom(o);
          if (of === from || this.board[of] !== p) continue;
          amb = true;
          if ((of & 7) === (from & 7)) sameFile = true;
          if ((of >> 4) === (from >> 4)) sameRank = true;
        }
        let dis = '';
        if (amb) {
          const n = sqName(from);
          dis = !sameFile ? n[0] : !sameRank ? n[1] : n;
        }
        s = SAN_LETTERS[t] + dis + ((flags & F_CAPTURE) ? 'x' : '') + sqName(to);
      }
    }
    this.make(m);
    if (this.inCheck()) s += this.legal().length === 0 ? '#' : '+';
    this.unmake();
    return s;
  }

  uciOf(m: number): string {
    const pr = mPromo(m);
    return sqName(mFrom(m)) + sqName(mTo(m)) + (pr ? TYPE_CHARS[pr] : '');
  }

  private toMove(m: number, legal?: number[]): Move {
    const from = mFrom(m), to = mTo(m), flags = mFlags(m);
    const p = this.board[from];
    let cap = 0;
    if (flags & F_EP) cap = PAWN;
    else if (this.board[to]) cap = this.board[to] & 7;
    const mv: Move = {
      from: sqName(from), to: sqName(to),
      color: (p >> 3) === WHITE ? 'w' : 'b',
      piece: TYPE_CHARS[p & 7] as PieceType,
      flags, san: this.sanOf(m, legal), uci: this.uciOf(m), code: m,
    };
    if (cap) mv.captured = TYPE_CHARS[cap] as PieceType;
    if (flags & F_PROMO) mv.promotion = TYPE_CHARS[mPromo(m)] as PieceType;
    return mv;
  }

  /* ---------- Öffentliche Zug-Schnittstelle ---------- */
  moves(square?: string): Move[] {
    const legal = this.legal();
    const sq = square ? sqIndex(square) : -1;
    const out: Move[] = [];
    for (const m of legal) if (sq < 0 || mFrom(m) === sq) out.push(this.toMove(m, legal));
    return out;
  }

  /** Zielfelder aller legalen Züge, gruppiert nach Startfeld (schnell, ohne Notation) */
  legalTargets(): Map<string, string[]> {
    const map = new Map<string, string[]>();
    for (const m of this.legal()) {
      const f = sqName(mFrom(m)), t = sqName(mTo(m));
      const arr = map.get(f);
      if (!arr) map.set(f, [t]);
      else if (!arr.includes(t)) arr.push(t);
    }
    return map;
  }

  isPromotion(from: string, to: string): boolean {
    const f = sqIndex(from), t = sqIndex(to);
    if (f < 0 || t < 0) return false;
    for (const m of this.legal()) if (mFrom(m) === f && mTo(m) === t && (mFlags(m) & F_PROMO)) return true;
    return false;
  }

  findMove(input: string | { from: string; to: string; promotion?: string }): number {
    const legal = this.legal();
    if (typeof input === 'string') {
      const s = input.trim();
      if (/^[a-h][1-8][a-h][1-8][qrbnQRBN]?$/.test(s)) {
        const f = sqIndex(s.slice(0, 2)), t = sqIndex(s.slice(2, 4));
        const pr = s.length === 5 ? TYPE_CHARS.indexOf(s[4].toLowerCase()) : 0;
        for (const m of legal) {
          if (mFrom(m) !== f || mTo(m) !== t) continue;
          if ((mFlags(m) & F_PROMO) && mPromo(m) !== (pr || QUEEN)) continue;
          return m;
        }
      }
      const target = normSan(s);
      for (const m of legal) if (normSan(this.sanOf(m, legal)) === target) return m;
      return -1;
    }
    const f = sqIndex(input.from), t = sqIndex(input.to);
    const pr = input.promotion ? TYPE_CHARS.indexOf(input.promotion.toLowerCase()) : 0;
    for (const m of legal) {
      if (mFrom(m) !== f || mTo(m) !== t) continue;
      if ((mFlags(m) & F_PROMO) && mPromo(m) !== (pr > 0 ? pr : QUEEN)) continue;
      return m;
    }
    return -1;
  }

  move(input: string | { from: string; to: string; promotion?: string }): Move | null {
    const m = this.findMove(input);
    if (m < 0) return null;
    const mv = this.toMove(m);
    this.make(m);
    this.hist.push(mv);
    return mv;
  }

  undo(): Move | null {
    const mv = this.hist.pop();
    if (!mv) return null;
    this.unmake();
    return mv;
  }

  history(): Move[] { return this.hist.slice(); }

  /* ---------- Spielende ---------- */
  isCheckmate(): boolean { return this.inCheck() && this.legal().length === 0; }
  isStalemate(): boolean { return !this.inCheck() && this.legal().length === 0; }

  isInsufficientMaterial(): boolean {
    let minors = 0, bishopsLight = 0, bishopsDark = 0, others = 0;
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) continue;
      const p = this.board[sq];
      if (!p) continue;
      const t = p & 7;
      if (t === KING) continue;
      if (t === BISHOP) {
        if ((((sq >> 4) + (sq & 7)) & 1) === 0) bishopsDark++; else bishopsLight++;
        minors++;
      } else if (t === KNIGHT) minors++;
      else others++;
    }
    if (others > 0) return false;
    if (minors <= 1) return true;
    // nur Läufer, alle auf derselben Feldfarbe
    return minors === bishopsDark + bishopsLight && (bishopsDark === 0 || bishopsLight === 0);
  }

  repetitionCount(): number {
    let c = 1;
    for (const u of this.stack) if (u.lo === this.lo && u.hi === this.hi) c++;
    return c;
  }
  isThreefoldRepetition(): boolean { return this.repetitionCount() >= 3; }
  isFiftyMoves(): boolean { return this.halfmove >= 100; }

  status(): GameStatus {
    const hasMoves = this.legal().length > 0;
    if (!hasMoves) {
      if (this.inCheck()) return { over: true, winner: this.turn === WHITE ? 'b' : 'w', reason: 'matt' };
      return { over: true, reason: 'patt' };
    }
    if (this.isInsufficientMaterial()) return { over: true, reason: 'material' };
    if (this.isThreefoldRepetition()) return { over: true, reason: 'wiederholung' };
    if (this.isFiftyMoves()) return { over: true, reason: 'fuenfzig' };
    return { over: false };
  }

  pgn(headers: Record<string, string> = {}): string {
    const h = Object.entries(headers).map(([k, v]) => `[${k} "${v.replace(/"/g, "'")}"]`).join('\n');
    const start = new Chess(this.startFen);
    let n = start.fullmove;
    let out = '';
    let first = true;
    for (const mv of this.hist) {
      if (mv.color === 'w') out += `${n}. `;
      else if (first) out += `${n}... `;
      out += mv.san + ' ';
      if (mv.color === 'b') n++;
      first = false;
    }
    return (h ? h + '\n\n' : '') + out.trim();
  }
}

/** Material in Bauerneinheiten (1/3/3/5/9) für eine Farbe */
export const PIECE_VALUE: Record<PieceType, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

export function materialCount(c: Chess, color: Color): number {
  let sum = 0;
  for (const p of c.pieces()) if (p.color === color) sum += PIECE_VALUE[p.type];
  return sum;
}

/** Stellung mit Weiß am Zug und ohne en-passant-Feld – für Übungsbretter */
export function withTurn(fen: string, color: Color = 'w'): string {
  const p = fen.trim().split(/\s+/);
  return [p[0], color, p[2] || '-', '-', p[4] || '0', p[5] || '1'].join(' ');
}
