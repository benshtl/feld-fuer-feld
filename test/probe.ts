/* Hilfswerkzeug: Stellungen untersuchen (Züge, Drohungen, Engine) */
import { Chess } from '../src/chess/core';
import { Engine, analyse } from '../src/chess/engine';
import { threatsAgainst } from '../src/chess/facts';
import { asciiBoard } from '../src/chess/facts';
for (const fen of process.argv.slice(2)) {
  const c = new Chess(fen);
  console.log('\n' + fen + '\n' + asciiBoard(c));
  console.log(`am Zug: ${c.turnColor()}  Schach: ${c.inCheck()}  Status: ${JSON.stringify(c.status())}`);
  for (const col of ['w', 'b'] as const) {
    const t = threatsAgainst(c, col).filter((x) => x.hanging).map((x) => x.square + x.type);
    console.log(`gefährdet ${col}: ${t.join(' ') || '–'}`);
  }
  const mates = c.moves().filter((m) => { const d = c.clone(); d.move(m.uci); return d.isCheckmate(); }).map((m) => m.san);
  console.log('Matt in 1: ' + (mates.join(' ') || '–'));
  if (!c.status().over) {
    const e = new Engine(c);
    const sc = e.scoreRootMoves(5, false).slice(0, 8).map((x) => `${c.sanOf(x.move)}:${x.score}`);
    console.log('Engine (T5): ' + sc.join('  '));
    const a = analyse(c, 1500);
    console.log(`Analyse: ${a.score} T${a.depth} ${a.pv.join(' ')}`);
  }
}
