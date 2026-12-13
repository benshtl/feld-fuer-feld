import { Chess, START_FEN } from '../src/chess/core';
import { Engine, chooseMove, analyse, evaluate, LEVELS, MATE } from '../src/chess/engine';

let fails = 0;
function check(name: string, ok: boolean, info = '') {
  if (!ok) fails++;
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${info ? ' – ' + info : ''}`);
}

// Buchlinien legal?
{
  const lines = [
    'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6', 'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3 f8c5', 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6',
    'e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6', 'e2e4 e7e5 b1c3 g8f6 g1f3 b8c6', 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6',
    'e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4', 'e2e4 e7e6 d2d4 d7d5 b1c3 g8f6', 'e2e4 e7e6 d2d4 d7d5 e4e5 c7c5',
    'e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5', 'e2e4 d7d5 e4d5 d8d5 b1c3 d5a5', 'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7',
    'd2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3', 'd2d4 d7d5 c1f4 g8f6 e2e3 e7e6 g1f3', 'd2d4 d7d5 g1f3 g8f6 c1f4 c7c5 e2e3',
    'd2d4 g8f6 c2c4 e7e6 g1f3 d7d5 b1c3', 'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6', 'c2c4 e7e5 b1c3 g8f6 g1f3 b8c6', 'g1f3 d7d5 d2d4 g8f6 c2c4 e7e6',
  ];
  let ok = true;
  for (const l of lines) { const c = new Chess(); for (const m of l.split(' ')) if (!c.move(m)) { ok = false; console.log('  illegal in', l, m); break; } }
  check('Eröffnungsbuch: alle Linien legal', ok);
}

// Matt in 1 auf allen Stufen (Grundreihenmatt)
{
  const fen = '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1';
  for (const L of LEVELS) {
    let found = 0;
    for (let i = 0; i < 10; i++) { const c = new Chess(fen); const r = chooseMove(c, L.id, ['x']); if (r.uci === 'd1d8') found++; }
    // Stufe 1 übersieht in "blinden" Zügen manchmal ein Matt – das ist gewollt
    check(`Matt in 1 gefunden – Stufe ${L.id} (${L.name})`, L.id === 1 ? found >= 5 : found >= 9, `${found}/10`);
  }
}

// Matt in 2 (Fortgeschritten / Experte)
{
  // Klassisch: 1. Dg6+?? – hier: Dame opfern nicht nötig; einfache Treppenmatt-Stellung
  const fen = 'k7/8/1K6/8/8/8/8/7R w - - 0 1'; // 1. Rh7 Kb8 2. Rh8#  oder 1. Kc7? ...
  const c = new Chess(fen);
  const r = analyse(c, 1500);
  check('Matt in 2 erkannt (Turm + König)', r.score > MATE - 10, `Zug ${r.best}, Bewertung ${r.score}, Tiefe ${r.depth}`);
}

// Figur nicht einfach einstellen: Stufe 3+ nimmt keinen gedeckten Bauern mit der Dame
{
  const fen = 'rnb1kbnr/pppp1ppp/8/4p3/4P3/5q2/PPPP1PPP/RNBQKBNR w KQkq - 0 3'; // Schwarze Dame hängt auf f3
  let took = 0;
  for (let i = 0; i < 5; i++) { const c = new Chess(fen); const r = chooseMove(c, 3, ['x']); if (r.uci.endsWith('f3')) took++; }
  check('Stufe Mittel schlägt hängende Dame', took === 5, `${took}/5`);
}

// Geschwindigkeit
{
  const c = new Chess();
  const e = new Engine(c);
  const t = Date.now();
  const r = e.search({ timeMs: 2000 });
  const ms = Date.now() - t;
  check('Suche Startstellung 2 s', r.depth >= 5, `Tiefe ${r.depth}, ${r.nodes} Knoten, ${Math.round(r.nodes / (ms / 1000))} Knoten/s, Zug ${c.uciOf(r.move)}`);
  const k = new Chess('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1');
  const r2 = new Engine(k).search({ timeMs: 2000 });
  check('Suche Kiwipete 2 s', r2.depth >= 4, `Tiefe ${r2.depth}, Zug ${k.uciOf(r2.move)}, Bewertung ${r2.score}`);
}

// Endspiele zu Ende spielen: Dame bzw. Turm gegen König
function playOut(fen: string, attackerLevel: number, defenderLevel: number, maxPlies = 120) {
  const c = new Chess(fen);
  const played: string[] = ['x'];
  for (let i = 0; i < maxPlies; i++) {
    const st = c.status();
    if (st.over) return { st, plies: i };
    const lvl = c.turnColor() === 'w' ? attackerLevel : defenderLevel;
    const r = chooseMove(c, lvl, played);
    if (!c.move(r.uci)) return { st: { over: false }, plies: i, err: 'illegal ' + r.uci };
    played.push(r.uci);
  }
  return { st: c.status(), plies: maxPlies };
}
{
  const t = Date.now();
  const q = playOut('8/8/8/4k3/8/8/8/3QK3 w - - 0 1', 4, 5);
  check('König+Dame gegen König: Fortgeschritten setzt matt', q.st.reason === 'matt' && q.st.winner === 'w', `${q.plies} Halbzüge`);
  const r = playOut('8/8/8/4k3/8/8/8/R3K3 w - - 0 1', 4, 5, 140);
  check('König+Turm gegen König: Fortgeschritten setzt matt', r.st.reason === 'matt' && r.st.winner === 'w', `${r.plies} Halbzüge`);
  const r3 = playOut('8/8/8/4k3/8/8/8/R3K3 w - - 0 1', 3, 5, 140);
  check('König+Turm gegen König: Mittel setzt matt', r3.st.reason === 'matt' && r3.st.winner === 'w', `${r3.plies} Halbzüge`);
  console.log(`  (Endspiele: ${((Date.now() - t) / 1000).toFixed(1)} s)`);
}

// Komplette Partien zwischen Stufen: laufen fehlerfrei durch, Zeit je Zug
{
  const pairs: [number, number][] = [[1, 1], [2, 1], [3, 2], [4, 3], [5, 4]];
  for (const [w, b] of pairs) {
    const c = new Chess();
    const played: string[] = [];
    let maxMs = 0, err = '';
    const t = Date.now();
    for (let i = 0; i < 160; i++) {
      if (c.status().over) break;
      const t1 = Date.now();
      const r = chooseMove(c, c.turnColor() === 'w' ? w : b, played);
      maxMs = Math.max(maxMs, Date.now() - t1);
      if (!c.move(r.uci)) { err = 'illegal ' + r.uci; break; }
      played.push(r.uci);
    }
    const st = c.status();
    check(`Partie Stufe ${w} gegen ${b}`, !err, `${err || (st.over ? (st.winner ? (st.winner === 'w' ? 'Weiß gewinnt' : 'Schwarz gewinnt') : 'Remis') + ' (' + st.reason + ')' : 'nicht beendet')} nach ${played.length} Halbzügen, längster Zug ${maxMs} ms, gesamt ${((Date.now() - t) / 1000).toFixed(1)} s`);
  }
}

// Bewertung symmetrisch
{
  const a = new Chess('r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3');
  const b = new Chess('rnbqkb1r/pppp1ppp/5n2/4p3/4P3/2N5/PPPP1PPP/R1BQKBNR b KQkq - 2 3');
  check('Bewertung spiegelsymmetrisch', evaluate(a) === evaluate(b), `${evaluate(a)} / ${evaluate(b)}`);
  check('Startstellung ausgeglichen', Math.abs(evaluate(new Chess(START_FEN))) <= 15, `${evaluate(new Chess(START_FEN))}`);
}

console.log(fails ? `\n${fails} FEHLER` : '\nAlle Engine-Tests bestanden.');
process.exit(fails ? 1 : 0);
