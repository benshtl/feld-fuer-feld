import { Chess, START_FEN, normSan } from '../src/chess/core';

let fails = 0;
function check(name: string, got: unknown, want: unknown) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}: ${JSON.stringify(got)}${ok ? '' : ' (erwartet ' + JSON.stringify(want) + ')'}`);
}

// --- Perft (Werte aus dem Chess Programming Wiki) ---
const perfts: [string, string, number[]][] = [
  ['Startstellung', START_FEN, [20, 400, 8902, 197281, 4865609]],
  ['Kiwipete', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039, 97862, 4085603]],
  ['Position 3', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812, 43238, 674624]],
  ['Position 4', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467, 422333]],
  ['Position 4 gespiegelt', 'r2q1rk1/pP1p2pp/Q4n2/bbp1p3/Np6/1B3NBn/pPPP1PPP/R3K2R b KQ - 0 1', [6, 264, 9467, 422333]],
  ['Position 5', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486, 62379, 2103487]],
  ['Position 6', 'r4rk1/1pp1qppp/p1np1n2/2b1p1B1/2B1P1b1/P1NP1N2/1PP1QPPP/R4RK1 w - - 0 10', [46, 2079, 89890, 3894594]],
];
const t0 = Date.now();
for (const [name, fen, vals] of perfts) {
  const c = new Chess(fen);
  vals.forEach((v, i) => check(`Perft ${name} Tiefe ${i + 1}`, c.perft(i + 1), v));
}
console.log(`Perft-Zeit: ${((Date.now() - t0) / 1000).toFixed(1)} s`);

// --- Hash bleibt konsistent bei Zufallspartien ---
{
  let ok = true;
  let seed = 12345;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let g = 0; g < 200 && ok; g++) {
    const c = new Chess();
    for (let i = 0; i < 120; i++) {
      const ms = c.legal();
      if (!ms.length) break;
      c.make(ms[Math.floor(rand() * ms.length)]);
      if (!c.verifyHash()) { ok = false; break; }
    }
    while (c.stack.length) { c.unmake(); if (!c.verifyHash()) { ok = false; break; } }
    if (c.fen() !== START_FEN) ok = false;
  }
  check('Zobrist-Hash inkrementell = neu berechnet (200 Zufallspartien, inkl. Zurücknehmen)', ok, true);
}

// --- Notation ---
{
  const c = new Chess();
  const sans = ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Bxc6', 'dxc6', 'O-O'].map((s) => c.move(s)?.san);
  check('SAN Spanische Partie', sans, ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Bxc6', 'dxc6', 'O-O']);
  const d = new Chess('4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1');
  check('Lange Rochade O-O-O', d.move('O-O-O')?.san, 'O-O-O');
  const e = new Chess('7k/8/8/8/8/8/8/R5RK w - - 0 1');
  check('Mehrdeutigkeit Linie (Rgb1? nein: Rab1)', e.moves('a1').find((m) => m.to === 'b1')?.san, 'Rab1');
  const f = new Chess('7k/8/8/8/R7/8/8/R6K w - - 0 1');
  check('Mehrdeutigkeit Reihe', f.moves('a1').find((m) => m.to === 'a2')?.san, 'R1a2');
  const g = new Chess('7k/8/8/8/8/1Q6/8/1Q1Q3K w - - 0 1');
  check('Mehrdeutigkeit Feld (Damen b1, b3, d1)', g.moves('b1').find((m) => m.to === 'c2')?.san, 'Qb1c2');
  const h = new Chess('7k/P7/8/8/8/8/8/7K w - - 0 1');
  check('Umwandlung mit Schach', h.move({ from: 'a7', to: 'a8', promotion: 'q' })?.san, 'a8=Q+');
  const i = new Chess('rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3');
  check('Narrenmatt erkannt', [i.isCheckmate(), i.status()], [true, { over: true, winner: 'b', reason: 'matt' }]);
  const j = new Chess();
  ['f3', 'e5', 'g4'].forEach((s) => j.move(s));
  check('Matt-Notation #', j.move('Qh4')?.san, 'Qh4#');
  check('Deutsche Eingabe Sf3', new Chess().move('Sf3')?.san, 'Nf3');
  check('normSan', [normSan('Dxe5+'), normSan('0-0-0'), normSan('e8=D#')], ['Qxe5', 'O-O-O', 'e8Q']);
}

// --- Sonderregeln ---
{
  const c = new Chess('rnbqkbnr/ppp1p1pp/8/3pPp2/8/8/PPPP1PPP/RNBQKBNR w KQkq f6 0 3');
  const ep = c.moves('e5').find((m) => m.to === 'f6');
  check('en passant e5xf6 verfügbar', ep?.san, 'exf6');
  c.move('exf6');
  check('en passant: Bauer f5 entfernt', c.get('f5'), null);
  c.undo();
  check('en passant zurückgenommen', c.get('f5'), { type: 'p', color: 'b' });
  const d = new Chess('rnbqkbnr/ppp1pppp/8/8/3pP3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 3');
  check('en passant für Schwarz', d.moves('d4').map((m) => m.san).sort(), ['d3', 'dxe3']);
  const e = new Chess('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  check('Beide Rochaden möglich', e.moves('e1').filter((m) => m.san.startsWith('O')).map((m) => m.san).sort(), ['O-O', 'O-O-O']);
  const f = new Chess('r3k2r/8/8/8/8/8/8/R3K1r1 w Qkq - 0 1');
  check('Keine Rochade im Schach', f.moves('e1').filter((m) => m.san.startsWith('O')).length, 0);
  const g = new Chess('r3k2r/8/8/8/8/8/5r2/R3K2R w KQkq - 0 1');
  check('Kurze Rochade verboten, wenn f1 bedroht (lange erlaubt)', g.moves('e1').filter((m) => m.san.startsWith('O')).map((m) => m.san), ['O-O-O']);
  const g2 = new Chess('r3k2r/8/8/8/8/8/1r6/R3K2R w KQkq - 0 1');
  check('Lange Rochade erlaubt, wenn nur b1 bedroht ist', g2.moves('e1').filter((m) => m.san.startsWith('O')).map((m) => m.san).sort(), ['O-O', 'O-O-O']);
  const h = new Chess('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  h.move('Rh2'); h.move('Rh7'); h.move('Rh1'); h.move('Rh8');
  check('Rochaderecht nach Turmzug verloren', h.moves('e1').filter((m) => m.san.startsWith('O')).map((m) => m.san), ['O-O-O']);
  const p = new Chess('8/4P3/8/8/8/8/k7/7K w - - 0 1');
  check('Umwandlung: 4 Möglichkeiten', p.moves('e7').map((m) => m.san).sort(), ['e8=B', 'e8=N', 'e8=Q', 'e8=R']);
  p.move({ from: 'e7', to: 'e8', promotion: 'n' });
  check('Umwandlung in Springer', p.get('e8'), { type: 'n', color: 'w' });
  const pin = new Chess('4k3/4r3/8/8/8/8/4B3/4K3 w - - 0 1');
  check('Gefesselter Läufer darf nicht ziehen', pin.moves('e2').length, 0);
}

// --- Remis ---
{
  const s = new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
  check('Patt', [s.isStalemate(), s.status()], [true, { over: true, reason: 'patt' }]);
  check('K gegen K', new Chess('8/8/8/4k3/8/8/8/4K3 w - - 0 1').status(), { over: true, reason: 'material' });
  check('K+L gegen K', new Chess('8/8/8/4k3/8/8/8/2B1K3 w - - 0 1').isInsufficientMaterial(), true);
  check('K+S gegen K', new Chess('8/8/8/4k3/8/8/8/1N2K3 w - - 0 1').isInsufficientMaterial(), true);
  check('K+L gegen K+L verschiedenfarbig (c1/c4)', new Chess('8/8/8/4k3/2b5/8/8/2B1K3 w - - 0 1').isInsufficientMaterial(), false);
  check('K+L gegen K+L gleichfarbig (c1/d4)', new Chess('8/8/8/4k3/3b4/8/8/2B1K3 w - - 0 1').isInsufficientMaterial(), true);
  check('K+S+S gegen K (kein automatisches Remis)', new Chess('8/8/8/4k3/8/8/8/1N2KN2 w - - 0 1').isInsufficientMaterial(), false);
  check('K+B gegen K', new Chess('8/8/8/4k3/8/8/4P3/4K3 w - - 0 1').isInsufficientMaterial(), false);
  const r = new Chess();
  for (const m of ['Nf3', 'Nf6', 'Ng1', 'Ng8', 'Nf3', 'Nf6', 'Ng1']) r.move(m);
  check('Noch keine dreifache Wiederholung', r.isThreefoldRepetition(), false);
  r.move('Ng8');
  check('Dreifache Wiederholung', [r.isThreefoldRepetition(), r.status().reason], [true, 'wiederholung']);
  check('50-Züge-Regel', new Chess('8/8/8/4k3/8/8/4R3/4K3 w - - 100 80').status(), { over: true, reason: 'fuenfzig' });
}

// --- FEN rund ---
{
  const fens = [START_FEN, 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1'];
  check('FEN unverändert nach Laden', fens.map((f) => new Chess(f).fen()), fens);
  const c = new Chess();
  c.move('e4');
  check('Kein ep-Feld, wenn kein Schlag möglich', c.fen(), 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1');
  let bad = 0;
  for (const f of ['', 'xyz', '8/8/8 w - - 0 1', 'rnbqkbnr/pppppppp/9/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1']) {
    try { new Chess(f); } catch { bad++; }
  }
  check('Ungültige FEN werden abgelehnt', bad, 4);
}

console.log(fails ? `\n${fails} FEHLER` : '\nAlle Tests bestanden.');
process.exit(fails ? 1 : 0);
