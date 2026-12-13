import { Chess } from '../src/chess/core';
import { analyse } from '../src/chess/engine';
import { PUZZLES } from '../src/content/puzzles';

let fails = 0;
for (const p of PUZZLES) {
  const c = new Chess(p.fen);
  if (p.theme === 'matt1') {
    const mates = c.moves().filter((m) => { const d = c.clone(); d.move(m.uci); return d.isCheckmate(); }).map((m) => m.san);
    const ok = mates.length > 0 && !c.inCheck();
    if (!ok) fails++;
    console.log(`${ok ? 'OK  ' : 'FAIL'} ${p.id} ${p.title}: Mattzüge ${mates.join(', ') || '—'}`);
  } else {
    const legal = (p.solutions ?? []).every((s) => c.findMove(s) >= 0);
    const r = analyse(c, 1500);
    const ok = legal && (p.solutions ?? []).includes(r.best);
    if (!ok) fails++;
    console.log(`${ok ? 'OK  ' : 'FAIL'} ${p.id} ${p.title}: Engine ${r.best} (${r.score}), Lösung ${p.solutions?.join(',')}`);
  }
}
console.log(fails ? `\n${fails} FEHLER` : '\nAlle Aufgaben geprüft.');
process.exit(fails ? 1 : 0);
